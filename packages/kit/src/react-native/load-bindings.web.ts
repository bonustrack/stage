type Bindings = typeof import('./bindings.web');
type Mount = (bindings: Bindings) => (() => void) | undefined;

let bindings: Bindings | undefined;
let loading: Promise<Bindings | undefined> | undefined;

async function load() {
  try {
    bindings = await import('./bindings.web');
    return bindings;
  } catch {
    loading = undefined;
    console.warn('Kit could not load web interactions.');
    return undefined;
  }
}

export function loadBindings() {
  loading ??= load();
  return loading;
}

export function withBindings(mount: Mount) {
  if (bindings) return mount(bindings);
  let pending: Mount | undefined = mount;
  let remove: (() => void) | undefined;
  void loadBindings().then((module) => {
    if (module) remove = pending?.(module);
    pending = undefined;
  });
  return () => {
    pending = undefined;
    remove?.();
  };
}
