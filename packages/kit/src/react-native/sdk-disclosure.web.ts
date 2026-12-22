import { createColorScheme, type ColorSchemeValue, type Part, type PrimitiveInstance } from '@ui-sdk/core';
import { accordion } from '@ui-sdk/core/accordion';
import { collapsible } from '@ui-sdk/core/collapsible';
import { meter } from '@ui-sdk/core/meter';
import { progress } from '@ui-sdk/core/progress';
import { scrollArea } from '@ui-sdk/core/scroll-area';
import { separator } from '@ui-sdk/core/separator';
import { stepper } from '@ui-sdk/core/stepper';
import { timeline } from '@ui-sdk/core/timeline';
import { createToaster, toastRegion } from '@ui-sdk/core/toast';
import { mountPart } from './sdk-parts';
import type { SdkOptions } from './sdk-bridge';

export interface MountedSdk {
  mount: (element: HTMLElement, slot: string, props?: Record<string, unknown>, owned?: string[]) => (() => void) | undefined;
  setOptions?: (options: SdkOptions) => void;
  destroy: () => void;
}

export type SdkFactory = (id: string, options: SdkOptions) => MountedSdk;

export function wrapPrimitive(instance: PrimitiveInstance): MountedSdk {
  return {
    mount(element, slot, props, owned) {
      try {
        const nextProps = slot === 'content' ? { inline: true, ...props } : props;
        const part: Part = instance.part(slot, nextProps);
        return mountPart(element, part, owned);
      } catch {
        return undefined;
      }
    },
    setOptions(next) {
      instance.setOptions(next);
    },
    destroy() {
      instance.destroy();
    },
  };
}

export function fromPrimitive(create: (options: never) => PrimitiveInstance): SdkFactory {
  return (id, options) => wrapPrimitive(create({ ...options, id } as never));
}

function createPreferencesMount(_id: string, options: SdkOptions): MountedSdk {
  const initial = typeof options.value === 'string' ? (options.value as ColorSchemeValue) : 'system';
  const onChange = options.onValueChange as ((value: ColorSchemeValue) => void) | undefined;
  const applyToDocument = options.documentElement === true;
  const scheme = createColorScheme({
    defaultValue: initial,
    onValueChange(next) {
      onChange?.(next);
    },
  });
  let target: HTMLElement | null = null;
  const paint = () => {
    if (!target) return;
    const state = scheme.get();
    target.dataset.slot = 'preferences';
    target.dataset.colorScheme = state.resolved;
    target.dataset.preference = state.value;
    if (applyToDocument) target.ownerDocument.documentElement.dataset.colorScheme = state.resolved;
  };
  const stop = scheme.subscribe(paint);
  return {
    mount(element, slot) {
      if (slot !== 'root') return undefined;
      target = element;
      paint();
      return () => {
        if (target === element) target = null;
      };
    },
    setOptions(next) {
      if (typeof next.value === 'string') scheme.set(next.value as ColorSchemeValue);
    },
    destroy() {
      stop();
    },
  };
}

function createToastMount(id: string, options: SdkOptions): MountedSdk {
  const toaster = createToaster();
  const label = typeof options.label === 'string' ? options.label : 'Notifications';
  return wrapPrimitive(toastRegion({ id, toaster, label }));
}

export const DISCLOSURE_FACTORIES: Record<string, SdkFactory> = {
  accordion: fromPrimitive(accordion),
  collapsible: fromPrimitive(collapsible),
  meter: fromPrimitive(meter),
  progress: fromPrimitive(progress),
  separator: fromPrimitive(separator),
  stepper: fromPrimitive(stepper),
  timeline: fromPrimitive(timeline),
  toast: createToastMount,
  'scroll-area': fromPrimitive(scrollArea),
  preferences: createPreferencesMount,
};
