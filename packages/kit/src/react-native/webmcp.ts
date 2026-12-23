export interface ToolResult {
  status: 'denied' | 'invalid' | 'needs-person' | 'stale' | 'ready' | 'committed' | 'unchanged' | 'pending' | 'completed' | 'not-applied';
  revision?: number;
  actions?: string[];
  components?: object[];
  results?: ToolResult[];
  more?: number;
  state?: object;
}

interface Execution {
  signal?: AbortSignal;
  origin?: string;
}
type Execute = (input: unknown, options?: Execution) => Promise<ToolResult>;
interface Registrar {
  registerTool: (tool: object, options: { signal: AbortSignal }) => Promise<void> | void;
  waitForToolsUntil?: (promise: Promise<void>) => void;
}

interface Tool {
  name: string;
  description: string;
  inputSchema: object;
  readOnly: boolean;
  execute: Execute;
}

export function inputSchema(value?: object): object {
  return { type: 'object', properties: value ? { value } : {}, required: value ? ['value'] : [], additionalProperties: false };
}

const outputSchema = {
  type: 'object',
  properties: {
    status: { type: 'string' },
    revision: { type: 'integer' },
    actions: { type: 'array', items: { type: 'string' } },
    components: { type: 'array', items: { type: 'object' } },
    results: { type: 'array', items: { type: 'object' } },
    more: { type: 'integer' },
    state: { type: 'object' },
  },
  required: ['status'],
  additionalProperties: false,
};

export function permitted(view: Window, origin: string): boolean {
  return view.isSecureContext && view.top === view && origin !== 'null' && view.origin === origin && view.location.origin === origin;
}

function encode(tool: Tool, execute: Execute, draft: boolean) {
  const { name, description, inputSchema, readOnly } = tool;
  const annotations = { readOnlyHint: readOnly, consequentialHint: !readOnly };
  const properties = { description, inputSchema, outputSchema, annotations };
  return draft ? { name, execute, naturalLanguageProperties: properties } : { name, execute, ...properties };
}

export function registerTool(view: Window, tool: Tool, lifetime: AbortController): Promise<boolean> {
  const { signal } = lifetime;
  try {
    const origin = view.origin;
    if (signal.aborted || !permitted(view, origin)) return Promise.resolve(false);
    const manager = (view as Window & { toolManager?: Registrar }).toolManager;
    const draft = typeof manager?.registerTool === 'function';
    const registrar = draft ? manager : (view.document as Document & { modelContext?: Registrar }).modelContext;
    if (typeof registrar?.registerTool !== 'function') return Promise.resolve(false);
    const execute: Execute = async (input, context) => {
      try {
        if (signal.aborted || context?.signal?.aborted) return { status: 'stale' };
        if (!permitted(view, context?.origin ?? origin) || view.origin !== origin) return { status: 'denied' };
        return await tool.execute(input, context);
      } catch {
        return { status: 'denied' };
      }
    };
    const pending = Promise.resolve(registrar.registerTool(encode(tool, execute, draft), { signal }));
    const settled = pending.catch(() => {
      lifetime.abort();
    });
    registrar.waitForToolsUntil?.(settled);
    return settled.then(() => !signal.aborted);
  } catch {
    lifetime.abort();
    return Promise.resolve(false);
  }
}
