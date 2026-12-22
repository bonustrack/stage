import { useCallback, useId, useLayoutEffect, useMemo, useRef, type Ref } from 'react';
import type { SdkFamily, SdkHandle, SdkOptions, SdkSlotProps } from './sdk-bridge';
import type { MountedSdk } from './sdk-registry.web';

type Registry = typeof import('./sdk-registry.web');

let registry: Registry | undefined;
let loading: Promise<Registry | undefined> | undefined;

async function loadRegistry(): Promise<Registry | undefined> {
  try {
    registry = await import('./sdk-registry.web');
    return registry;
  } catch {
    loading = undefined;
    console.warn('Kit could not load UI SDK registry.');
    return undefined;
  }
}

function withRegistry(run: (mod: Registry) => (() => void) | undefined): () => void {
  if (registry) {
    const clean = run(registry);
    return () => {
      clean?.();
    };
  }
  let active = true;
  let clean: (() => void) | undefined;
  loading ??= loadRegistry();
  void loading.then((mod) => {
    if (active && mod) clean = run(mod);
  });
  return () => {
    active = false;
    clean?.();
  };
}

interface SlotRecord {
  name: string;
  props?: SdkSlotProps;
  owned?: string[];
  element: HTMLElement | null;
  mergeRef?: Ref<unknown>;
  unbind?: () => void;
  refFn: (node: unknown) => void;
}

function assignRef(ref: Ref<unknown> | undefined, value: unknown): void {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as { current: unknown }).current = value;
}

function bindRecord(sdk: MountedSdk | null, record: SlotRecord): void {
  record.unbind?.();
  record.unbind = undefined;
  if (sdk && record.element) {
    record.unbind = sdk.mount(record.element, record.name, record.props, record.owned);
  }
}

export function useSdk(family: SdkFamily, options?: SdkOptions): SdkHandle {
  const id = useId();
  const instanceRef = useRef<MountedSdk | null>(null);
  const optionsRef = useRef<SdkOptions>(options ?? {});
  const slotsRef = useRef(new Map<string, SlotRecord>());
  optionsRef.current = options ?? {};

  useLayoutEffect(() => {
    return withRegistry((mod) => {
      const created = mod.createSdkInstance(family, id, optionsRef.current);
      if (!created) return undefined;
      instanceRef.current = created;
      for (const record of slotsRef.current.values()) bindRecord(created, record);
      return () => {
        for (const record of slotsRef.current.values()) {
          record.unbind?.();
          record.unbind = undefined;
        }
        created.destroy();
        if (instanceRef.current === created) instanceRef.current = null;
      };
    });
  }, [family, id]);

  useLayoutEffect(() => {
    instanceRef.current?.setOptions?.({ ...optionsRef.current, id });
  }, [options, id]);

  const slot = useCallback<SdkHandle['slot']>((name, props, mergeRef, owned) => {
    const key = `${name}:${JSON.stringify(props ?? null)}:${JSON.stringify(owned ?? null)}`;
    let record = slotsRef.current.get(key);
    if (!record) {
      const next: SlotRecord = {
        name,
        props,
        owned,
        element: null,
        mergeRef,
        refFn(node: unknown) {
          assignRef(next.mergeRef, node);
          const element = node instanceof HTMLElement ? node : null;
          if (next.element === element) return;
          next.element = element;
          bindRecord(instanceRef.current, next);
        },
      };
      slotsRef.current.set(key, next);
      record = next;
    } else {
      record.mergeRef = mergeRef;
    }
    return record.refFn;
  }, []);

  return useMemo(() => ({ slot }), [slot]);
}
