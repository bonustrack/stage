import { useCallback, useId, useLayoutEffect, useRef } from 'react';
import { avatar } from '@ui-sdk/core/avatar';
import { colorPicker } from '@ui-sdk/core/color-picker';
import { scrollArea } from '@ui-sdk/core/scroll-area';
export { useCalendar } from './calendar.web';
import type { View, ScrollView } from 'react-native';
import type { PrimitiveInstance } from '@ui-sdk/core';
import { dialog } from '@ui-sdk/core/dialog';
import { menu } from '@ui-sdk/core/menu';
import { progress } from '@ui-sdk/core/progress';
import { radioGroup } from '@ui-sdk/core/radio';
import { segmentedControl } from '@ui-sdk/core/segmented-control';
import { separator } from '@ui-sdk/core/separator';
import { tabs } from '@ui-sdk/core/tabs';
import { tooltip } from '@ui-sdk/core/tooltip';
import { mountPart } from './sdk-parts';
import type { PartKind, UsePart, UseSwatches, UseViewport } from './parts';

function group(kind: PartKind, id: string, selected: number, choose?: (index: number) => void) {
  const options = {
    id,
    value: selected < 0 ? null : String(selected),
    onValueChange(value: string | null, details: { event?: Event }) {
      if (value !== null && details.event?.isTrusted) choose?.(Number(value));
    },
  };
  if (kind === 'radio') return { instance: radioGroup(options), root: 'group', item: 'root' };
  if (kind === 'segmented') return { instance: segmentedControl(options), root: 'root', item: 'item' };
  if (kind === 'menu') return { instance: menu({ id, open: true, modal: false }), root: 'content', item: 'item' };
  return { instance: tabs(options), root: 'list', item: 'tab' };
}

function single(kind: PartKind, id: string) {
  if (kind === 'dialog') return { instance: dialog({ id, open: true, modal: false }), root: 'content' };
  if (kind === 'tooltip') return { instance: tooltip({ id, open: true }), root: 'content' };
  if (kind === 'progress') return { instance: progress({ id, value: null }), root: 'root' };
  return { instance: separator({ id, orientation: kind === 'vertical' ? 'vertical' : 'horizontal' }), root: 'root' };
}

interface Parts {
  instance: PrimitiveInstance;
  root: string;
  item?: string;
}

function attach(element: HTMLElement, { instance, root, item }: Parts) {
  const remove = [mountPart(element, instance.part(root, { inline: true }))];
  if (item) {
    const items = element.querySelectorAll<HTMLElement>(':scope > [role="tab"], :scope > [role="radio"], :scope > [role="menuitem"]');
    items.forEach((node, index) => {
      const disabled = node.getAttribute('aria-disabled') === 'true';
      remove.push(mountPart(node, instance.part(item, { value: String(index), disabled })));
    });
  }
  return () => {
    for (const unbind of remove.reverse()) unbind();
    instance.destroy();
  };
}

export const usePart: UsePart = (kind, selected, choose) => {
  const id = useId();
  const ref = useRef<View>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!kind || !(element instanceof HTMLElement)) return;
    return attach(element, selected === undefined ? single(kind, id) : group(kind, id, selected, choose));
  }, [kind, id, selected, choose]);
  return ref;
};

export const useSwatches: UseSwatches = (value, swatches, choose) => {
  const id = useId();
  const ref = useRef<View>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!(element instanceof HTMLElement)) return;
    const instance = colorPicker({
      id,
      value,
      format: 'hex',
      onValueChange(next, details) {
        if (details.event?.isTrusted) choose?.(swatches.find((hex) => hex.toLowerCase() === next.toLowerCase()) ?? next);
      },
    });
    const remove = [mountPart(element, instance.part('swatches'))];
    swatches.forEach((color, index) => {
      const item = element.children[index];
      if (item instanceof HTMLElement) remove.push(mountPart(item, instance.part('swatch-item', { value: color })));
    });
    return () => {
      for (const detach of remove.reverse()) detach();
      instance.destroy();
    };
  }, [id, value, swatches, choose]);
  return ref;
};

export function useAvatar(active: boolean) {
  const id = useId();
  const bind = useCallback(
    (element: unknown) => {
      if (!(element instanceof HTMLElement)) return;
      const instance = avatar({ id });
      const remove = mountPart(element, instance.part('root'));
      let unwatch: (() => void) | undefined;
      let current: HTMLImageElement | null = null;
      const sync = () => {
        const image = element.querySelector('img');
        if (image === current) return;
        unwatch?.();
        current = image;
        unwatch = image ? mountPart(image, instance.part('image')) : undefined;
      };
      const observer = new MutationObserver(sync);
      observer.observe(element, { childList: true, subtree: true });
      sync();
      return () => {
        observer.disconnect();
        unwatch?.();
        remove();
        instance.destroy();
      };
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
    const instance = scrollArea({ id });
    const remove = mountPart(viewport, instance.part('viewport'));
    return () => {
      remove();
      instance.destroy();
    };
  }, [id]);
  return attach;
};
