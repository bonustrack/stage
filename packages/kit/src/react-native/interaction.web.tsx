import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, type Ref } from 'react';
import { available, invoke, validInput } from './action-policy';
import type { FrameProps, KitAction } from './interaction.types';
import { stageField } from './form-tool';
import { behavior } from './control-behavior';
import { bindActions } from './ui-sdk';
import { discover, safeLabel, safeState, kitAgent } from './agent-registry';
import { inputSchema, permitted, registerTool, type ToolResult } from './webmcp';

interface Frame extends Omit<FrameProps, 'children' | 'owner'> {
  id: string;
  actions: Set<string>;
}

const FrameContext = createContext<Frame | null>(null);
let next = 0;
const handle = () => (++next).toString(36);
const watches = new WeakMap<Document, { observer: MutationObserver; listeners: Set<() => void> }>();

function observe(doc: Document) {
  const listeners = new Set<() => void>();
  const observer = new MutationObserver(() => {
    for (const run of listeners) run();
  });
  observer.observe(doc, {
    subtree: true,
    childList: true,
    attributeFilter: [
      'style',
      'class',
      'inert',
      'hidden',
      'aria-modal',
      'aria-hidden',
      'aria-disabled',
      'aria-busy',
      'disabled',
      'readonly',
      'aria-readonly',
      'open',
      'data-agent-hidden',
      'data-agent-secret',
    ],
  });
  const watch = { observer, listeners };
  watches.set(doc, watch);
  return watch;
}

function whileVisible(element: HTMLElement, visible: () => boolean, start: (view: Window) => () => void) {
  const doc = element.ownerDocument;
  const view = doc.defaultView;
  if (!view) return;
  let stop: (() => void) | undefined;
  const { listeners, observer } = watches.get(doc) ?? observe(doc);
  const sync = () => {
    if (visible()) stop ??= start(view);
    else {
      stop?.();
      stop = undefined;
    }
  };
  listeners.add(sync);
  sync();
  return () => {
    listeners.delete(sync);
    if (!listeners.size) {
      observer.disconnect();
      watches.delete(doc);
    }
    stop?.();
  };
}

function frameVisible(frame: Frame, element: HTMLElement) {
  return (
    !frame.disabled && frame.current() && Array.from(element.children).some((child) => child instanceof HTMLElement && available(child))
  );
}

function mountFrame(element: HTMLElement, frame: Frame) {
  const visible = () => frameVisible(frame, element);
  return whileVisible(element, visible, (view) => {
    const lifetime = new AbortController();
    const origin = view.origin;
    const name = `kit_frame_${frame.id}`;
    const inspect = { name: 'inspect' };
    const execute = (input: unknown): Promise<ToolResult> => {
      if (lifetime.signal.aborted || !visible()) return Promise.resolve({ status: 'stale' });
      if (!permitted(view, origin)) return Promise.resolve({ status: 'denied' });
      if (!validInput(inspect, input)) return Promise.resolve({ status: 'invalid' });
      return kitAgent(element.ownerDocument, 'query', { within: name }).then((result) => ({
        ...result,
        revision: frame.revision,
        actions: [...frame.actions],
      }));
    };
    const forget = discover(view, {
      ref: name,
      element,
      component: 'frame',
      actions: () => [inspect],
      revision: () => frame.revision,
      current: visible,
      execute: (_, input) => execute(input),
    });
    const unbind = bindActions(element, name, 'frame', safeLabel('frame', element), [inspect], (_, input) => execute(input));
    void registerTool(
      view,
      {
        name,
        description: 'List the live Kit actions on this frame without reading its content.',
        inputSchema: inputSchema(),
        readOnly: true,
        execute,
      },
      lifetime,
    );
    return () => {
      lifetime.abort();
      forget();
      unbind();
    };
  });
}

export function InteractionFrame({ children, owner, revision, current, disabled, sharesModel }: FrameProps): React.ReactElement {
  const node = useRef<HTMLDivElement>(null);
  const id = useMemo(() => `f${handle()}`, [owner]);
  const frame = useMemo(() => ({ id, actions: new Set<string>(), revision, current, disabled, sharesModel }), [id, disabled, sharesModel]);
  useLayoutEffect(() => {
    Object.assign(frame, { revision, current });
  }, [frame, revision, current]);
  useLayoutEffect(() => {
    return node.current ? mountFrame(node.current, frame) : undefined;
  }, [frame]);
  return (
    <FrameContext.Provider value={frame}>
      <div ref={node} style={{ display: 'contents' }}>
        {children}
      </div>
    </FrameContext.Provider>
  );
}

interface Control {
  element: HTMLElement;
  family: string;
  actions: KitAction[];
  frame: Frame | null;
  subscribers: Set<() => void>;
}

async function settle(control: Control, action: KitAction, value: unknown) {
  if (action.read && action.read() !== value && control.actions.includes(action)) {
    await new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timeout);
        control.subscribers.delete(finish);
        resolve();
      };
      const timeout = setTimeout(finish, 400);
      control.subscribers.add(finish);
    });
  } else await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

function selection(state: Record<string, boolean | number>) {
  return state.pressed ?? state.checked ?? state.selected;
}

function selectionOutcome(action: KitAction, state: Record<string, boolean | number>, before: boolean | number | undefined): ToolResult {
  const after = selection(state);
  if (!['select', 'pick'].includes(action.name) || typeof after !== 'boolean' || typeof before !== 'boolean')
    return { status: 'pending', state };
  if (before !== after) return { status: 'committed', state };
  return { status: after ? 'unchanged' : 'not-applied', state };
}

async function outcome(control: Control, action: KitAction, value: unknown, before: boolean | number | undefined): Promise<ToolResult> {
  await settle(control, action, value);
  const { element, family } = control;
  if (!available(element)) return { status: 'pending' };
  const state = safeState(element, family, control.actions);
  if (action.read) {
    const after = control.actions.find((item) => item.name === action.name)?.read?.();
    if (after !== value) return { status: 'not-applied', state };
    return { status: after === action.read() ? 'unchanged' : 'committed', state };
  }
  return selectionOutcome(action, state, before);
}

function connect(control: Control, view: Window) {
  const { frame, element, family } = control;
  const id = `kit_${frame ? `${frame.id}_` : ''}c${handle()}`;
  const lifetime = new AbortController();
  const origin = view.origin;
  const call = (name: string, input: unknown, signal?: AbortSignal): Promise<ToolResult> => {
    const actions = control.actions;
    const action = actions.find((item) => item.name === name);
    const revision = frame?.revision;
    if (!action) return Promise.resolve({ status: 'stale' });
    const before = selection(safeState(element, family, actions));
    return invoke(
      {
        family,
        element,
        action,
        signals: signal ? [lifetime.signal, signal] : [lifetime.signal],
        current: () => actions === control.actions && revision === frame?.revision && permitted(view, origin) && (frame?.current() ?? true),
        inFrame: frame !== null,
        sharesModel: frame?.sharesModel,
        outcome: (applied, value) => outcome(control, applied, value, before),
      },
      input,
    );
  };
  const forget = discover(view, {
    ref: id,
    element,
    component: family,
    parent: frame ? `kit_frame_${frame.id}` : undefined,
    actions: () => control.actions,
    current: () => !lifetime.signal.aborted && available(element) && (frame?.current() ?? true),
    execute: call,
  });
  const unbind = bindActions(element, id, family, safeLabel(family, element), control.actions, call);
  const edit = control.actions.find(({ name }) => name === 'setValue');
  const removeForm =
    edit?.value?.type === 'string' && !frame?.sharesModel
      ? stageField(view, id, safeLabel(family, element), edit.value.maxLength ?? 1024, (input) => call('setValue', input))
      : undefined;
  const tools = control.actions.map((action) => {
    const name = `${id}_${action.name}`;
    const registration = new AbortController();
    void registerTool(
      view,
      {
        name,
        description: `${action.name} on ${safeLabel(family, element)} (${family}). Requires a person.`,
        readOnly: false,
        inputSchema: inputSchema(action.value),
        execute: (input, options) => call(action.name, input, options?.signal),
      },
      registration,
    ).then((registered) => {
      if (registered && !registration.signal.aborted) frame?.actions.add(name);
    });
    return () => {
      frame?.actions.delete(name);
      registration.abort();
    };
  });
  return () => {
    lifetime.abort();
    forget();
    removeForm?.();
    for (const remove of tools) remove();
    unbind();
  };
}

interface Binding {
  control: Control;
  signature: string;
  remove: () => void;
  sync: () => void;
}

function same(previous: Binding, element: HTMLElement | null, frame: Frame | null, family: string, signature: string) {
  const { control } = previous;
  return control.element === element && control.frame === frame && control.family === family && previous.signature === signature;
}

export function useActions<T>(family: string, actions: KitAction[], ref?: Ref<T>): Ref<T> | undefined {
  const frame = useContext(FrameContext);
  const node = useRef<HTMLElement | null>(null);
  const live = useRef<Binding | null>(null);
  const disconnect = useCallback(() => {
    live.current?.remove?.();
    live.current = null;
  }, []);
  const attach = useCallback(
    (value: T | null) => {
      node.current = value instanceof HTMLElement ? value : null;
      if (typeof ref === 'function') return ref(value);
      if (ref) ref.current = value;
    },
    [ref],
  );
  useLayoutEffect(() => disconnect, [disconnect]);
  useLayoutEffect(() => {
    const element = node.current;
    const previous = live.current;
    const signature = JSON.stringify(actions.map(({ name, value, reversible, step, field }) => [name, value, reversible, step, field]));
    if (previous && same(previous, element, frame, family, signature)) {
      previous.control.actions = actions;
      previous.sync();
      for (const notify of previous.control.subscribers) notify();
      return;
    }
    disconnect();
    if (!element || !actions.length || frame?.disabled) return;
    const control = { frame, family, element, actions, subscribers: new Set<() => void>() };
    const binding = behavior(control, `kit-b${handle()}`);
    const hide = whileVisible(
      element,
      () => available(element) && (frame?.current() ?? true),
      (view) => connect(control, view),
    );
    live.current = {
      control,
      signature,
      sync: () => {
        binding.sync();
      },
      remove() {
        hide?.();
        binding.destroy();
      },
    };
  });
  return actions.length ? attach : ref;
}
