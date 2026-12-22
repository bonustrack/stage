import { available, invoke, validInput } from './action-policy';
import type { FrameProps, KitAction } from './interaction.types';
import { stageField } from './form-tool';
import { behavior } from './control-behavior';
import { bindActions } from './ui-sdk';
import { discover, safeLabel, safeState, kitAgent } from './agent-registry';
import { inputSchema, permitted, registerTool, type ToolResult } from './webmcp';

export { observe } from '@ui-sdk/core/observe';
export { kitAgent };
export { mountCalendar } from './calendar-behavior.web';
export { mountAvatar, mountDisplay, mountSwatches, mountViewport } from './part-bindings';

export interface Frame extends Omit<FrameProps, 'children' | 'owner'> {
  id: string;
  actions: Set<string>;
}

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

export function mountFrame(element: HTMLElement, frame: Frame) {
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

export interface Control {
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

export function mountControl(control: Control) {
  const { element, frame } = control;
  const binding = behavior(control, `kit-b${handle()}`);
  const sync = () => {
    binding.sync();
  };
  control.subscribers.add(sync);
  const hide = whileVisible(
    element,
    () => available(element) && (frame?.current() ?? true),
    (view) => connect(control, view),
  );
  return () => {
    hide?.();
    control.subscribers.delete(sync);
    binding.destroy();
  };
}
