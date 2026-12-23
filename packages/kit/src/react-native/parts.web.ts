import { useCallback, useId, useLayoutEffect, useRef } from 'react';
import type { View, ScrollView } from 'react-native';
import { withBindings } from './load-bindings.web';
import type { UseCalendar, UsePart, UseSwatches, UseViewport } from './parts';

export const usePart: UsePart = (kind, selected, choose) => {
  const id = useId();
  const ref = useRef<View>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!kind || !(element instanceof HTMLElement)) return;
    return withBindings(({ mountDisplay }) => mountDisplay(element, id, kind, selected, choose));
  }, [kind, id, selected, choose]);
  return ref;
};

export const useSwatches: UseSwatches = (value, swatches, choose) => {
  const id = useId();
  const ref = useRef<View>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!(element instanceof HTMLElement)) return;
    return withBindings(({ mountSwatches }) => mountSwatches(element, id, value, swatches, choose));
  }, [id, value, swatches, choose]);
  return ref;
};

export function useAvatar(active: boolean) {
  const id = useId();
  const bind = useCallback(
    (element: unknown) => {
      if (!(element instanceof HTMLElement)) return;
      return withBindings(({ mountAvatar }) => mountAvatar(element, id));
    },
    [id],
  );
  return active ? bind : undefined;
}

export const useViewport: UseViewport = (ref) => {
  const id = useId();
  const node = useRef<HTMLElement | null>(null);
  const attach = useCallback(
    (value: ScrollView | null) => {
      node.current = value instanceof HTMLElement ? value : null;
      if (typeof ref === 'function') return ref(value);
      if (ref) ref.current = value;
    },
    [ref],
  );
  useLayoutEffect(() => {
    const viewport = node.current;
    if (!viewport) return;
    return withBindings(({ mountViewport }) => mountViewport(viewport, id));
  }, [id]);
  return attach;
};

export const useCalendar: UseCalendar = (props) => {
  const id = useId();
  const ref = useRef<View>(null);
  const focus = useRef<string | null>(null);
  useLayoutEffect(() => {
    const grid = ref.current;
    if (!(grid instanceof HTMLElement)) return;
    return withBindings(({ mountCalendar }) => mountCalendar(grid, id, props, focus));
  }, [props, id]);
  return ref;
};
