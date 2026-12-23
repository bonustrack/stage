import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, type Ref } from 'react';
import type { FrameProps, KitAction } from './interaction.types';
import type { Control, Frame } from './bindings.web';
import { withBindings } from './load-bindings.web';

const FrameContext = createContext<Frame | null>(null);
let nextFrame = 0;

export function InteractionFrame({ children, owner, revision, current, disabled, sharesModel }: FrameProps): React.ReactElement {
  const node = useRef<HTMLDivElement>(null);
  const id = useMemo(() => `f${(++nextFrame).toString(36)}`, [owner]);
  const frame = useMemo(() => ({ id, actions: new Set<string>(), revision, current, disabled, sharesModel }), [id, disabled, sharesModel]);
  useLayoutEffect(() => {
    Object.assign(frame, { revision, current });
  }, [frame, revision, current]);
  useLayoutEffect(() => {
    const element = node.current;
    return element ? withBindings(({ mountFrame }) => mountFrame(element, frame)) : undefined;
  }, [frame]);
  return (
    <FrameContext.Provider value={frame}>
      <div ref={node} style={{ display: 'contents' }}>
        {children}
      </div>
    </FrameContext.Provider>
  );
}

interface Binding {
  control: Control;
  signature: string;
  remove?: () => void;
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
      for (const notify of previous.control.subscribers) notify();
      return;
    }
    disconnect();
    if (!element || !actions.length || frame?.disabled) return;
    const control = { frame, family, element, actions, subscribers: new Set<() => void>() };
    const remove = withBindings(({ mountControl }) => mountControl(control));
    live.current = { control, signature, remove };
  });
  return actions.length ? attach : ref;
}
