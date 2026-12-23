import { agentTools, type AgentStep } from '@ui-sdk/core/agent';
import { registerTool, permitted, type ToolResult } from './webmcp';
import { validInput } from './action-policy';
import type { KitAction } from './interaction.types';

interface Entry {
  revision?: () => number;
  ref: string;
  element: HTMLElement;
  component: string;
  parent?: string;
  actions: () => KitAction[];
  current: () => boolean;
  execute: (action: string, input: object, signal?: AbortSignal) => Promise<ToolResult>;
}

interface Registry {
  lifetime: AbortController;
  entries: Map<string, Entry>;
}

const pages = new WeakMap<Document, Registry>();
const captions = new Map([
  ['input', 'Text field'],
  ['textarea', 'Multiline text field'],
  ['choice', 'Choice option'],
  ['tabs', 'Tab'],
  ['layout', 'Interactive area'],
  ['pressable', 'Press target'],
  ['list-item', 'List item'],
  ['frame', 'Interactive frame'],
]);
const publicLabel =
  /^(?:add|apply|back|cancel|clear|close|confirm|copy|create|delete|done|edit|filter|filter options|hide|more|next|no|notifications|open|pause|play|previous|refresh|remove|reset|save|search|select|send|settings|show|sign|submit|toggle|volume|yes)(?: (?:all|menu|options|changes|dialog|notifications|settings))?$/i;
const navigationLabel = /^(?:clear search|continue|get started|go back|home|sign in|sign out|sign up|stage home)$/i;

export function safeLabel(component: string, element: HTMLElement): string {
  const label =
    element.getAttribute('aria-label') ?? element.getAttribute('placeholder') ?? (component === 'button' ? element.textContent : '');
  const text = label?.trim();
  if (text && (publicLabel.test(text) || navigationLabel.test(text))) return text;
  return captions.get(component) ?? component.replaceAll('-', ' ').replace(/^./, (letter) => letter.toUpperCase());
}

function rangeState(range?: KitAction) {
  const value = range?.read?.();
  if (typeof value !== 'number' || !Number.isFinite(value)) return {};
  return { value, min: range?.value?.minimum, max: range?.value?.maximum, step: range?.step };
}

export function safeState(element: HTMLElement, component: string, actions: KitAction[]) {
  const state: Record<string, boolean | number> = {};
  for (const key of ['selected', 'checked', 'pressed', 'expanded', 'invalid', 'busy']) {
    const attr = element.getAttribute(`aria-${key}`);
    if (attr === 'true' || attr === 'false') state[key] = attr === 'true';
  }
  if (component === 'slider' || component === 'color') Object.assign(state, rangeState(actions[0]));
  return state;
}

function describe({ ref, element, component, parent, actions, revision }: Entry) {
  return {
    ref,
    component,
    revision: revision?.(),
    label: safeLabel(component, element),
    parent,
    actions: actions().map((a) => a.name),
    ...safeState(element, component, actions()),
  };
}

function object(input: unknown, keys: string[]): input is Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const proto: unknown = Object.getPrototypeOf(input);
  return (
    (proto === null || proto === Object.prototype) &&
    Reflect.ownKeys(input).every(
      (key) => typeof key === 'string' && keys.includes(key) && Object.hasOwn(Object.getOwnPropertyDescriptor(input, key) ?? {}, 'value'),
    )
  );
}

function word(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 128;
}

function validQuery(input: unknown): input is { kind?: string; text?: string; within?: string; from?: number } {
  if (!object(input, ['kind', 'text', 'within', 'from', 'closed'])) return false;
  if (input.closed !== undefined && input.closed !== false) return false;
  if (input.from !== undefined && (!Number.isSafeInteger(input.from) || Number(input.from) < 0)) return false;
  return [input.kind, input.text, input.within].every((key) => key === undefined || word(key));
}

function query(page: Registry, input: unknown): ToolResult {
  if (!validQuery(input)) return { status: 'invalid' };
  const { kind, text, within, from = 0 } = input;
  const rows = [...page.entries.values()]
    .filter((entry) => entry.current() && (!kind || entry.component === kind) && (!within || entry.parent === within))
    .map(describe)
    .filter((item) => !text || item.label.toLowerCase().includes(text.toLowerCase()));
  return { status: 'ready', components: rows.slice(from, from + 100), more: Math.max(0, rows.length - from - 100) };
}

function step(input: unknown): input is AgentStep {
  if (!object(input, ['ref', 'action', 'args']) || !word(input.ref) || !word(input.action)) return false;
  return (
    input.args === undefined ||
    (Array.isArray(input.args) &&
      input.args.length <= 1 &&
      (!input.args.length || Object.hasOwn(Object.getOwnPropertyDescriptor(input.args, 0) ?? {}, 'value')))
  );
}

function expectState(entry: Entry, expected: unknown): ToolResult {
  if (typeof expected !== 'boolean' && typeof expected !== 'number') return { status: 'invalid' };
  const state = safeState(entry.element, entry.component, entry.actions());
  const observed = state.value ?? state.checked ?? state.selected ?? state.pressed;
  return { status: observed === expected ? 'ready' : 'not-applied', state };
}

async function apply(page: Registry, input: AgentStep, signal?: AbortSignal): Promise<ToolResult> {
  const entry = page.entries.get(input.ref);
  if (!entry?.current() || signal?.aborted) return { status: 'stale' };
  const args = input.args ?? [];
  if (input.action === 'expect') return expectState(entry, args[0]);
  const action = entry.actions().find(({ name }) => name === input.action);
  const data = args.length ? { value: args[0] } : {};
  if (!action || !validInput(action, data)) return { status: 'invalid' };
  return entry.execute(action.name, data, signal);
}

async function act(page: Registry, input: unknown, signal?: AbortSignal): Promise<ToolResult> {
  if (!object(input, ['steps']) || !Array.isArray(input.steps) || !input.steps.length || input.steps.length > 10)
    return { status: 'invalid' };
  const steps: unknown[] = [];
  for (let index = 0; index < input.steps.length; index++) steps.push(Object.getOwnPropertyDescriptor(input.steps, index)?.value);
  if (!steps.every(step)) return { status: 'invalid' };
  const results: ToolResult[] = [];
  for (const item of steps) {
    const result = await apply(page, item, signal);
    results.push(result);
    if (!['committed', 'unchanged', 'ready'].includes(result.status)) return { status: result.status, results };
  }
  return { status: 'ready', results };
}

export async function kitAgent(doc: Document, name: string, input: unknown, signal?: AbortSignal): Promise<ToolResult> {
  const page = pages.get(doc);
  const view = doc.defaultView;
  if (!view || !permitted(view, view.origin)) return { status: 'denied' };
  if (!page || signal?.aborted) return { status: 'stale' };
  if (name === 'act') return act(page, input, signal);
  if (name === 'query' || (name === 'snapshot' && object(input, []))) return query(page, input);
  return { status: 'invalid' };
}

function register(view: Window) {
  const page: Registry = { lifetime: new AbortController(), entries: new Map() };
  pages.set(view.document, page);
  for (const { name, inputSchema } of agentTools) {
    const lifetime = new AbortController();
    page.lifetime.signal.addEventListener('abort', () => {
      lifetime.abort();
    });
    const description =
      name === 'act'
        ? 'Run up to ten Kit actions by live ref from query. Use args: [value] for setters or expect (boolean or slider number), no args for presses. Each write needs a person. Stops at the first unverified result.'
        : 'Read visible Kit controls and frame relationships, without text values. Use query with from to page, within for a frame. Closed controls are excluded.';
    void registerTool(
      view,
      {
        name,
        inputSchema,
        description,
        readOnly: name !== 'act',
        execute: (input, options) => kitAgent(view.document, name, input, options?.signal),
      },
      lifetime,
    );
  }
  return page;
}

export function discover(view: Window, entry: Entry) {
  const page = pages.get(view.document) ?? register(view);
  page.entries.set(entry.ref, entry);
  return () => {
    if (page.entries.get(entry.ref) !== entry) return;
    page.entries.delete(entry.ref);
    if (!page.entries.size) {
      page.lifetime.abort();
      pages.delete(view.document);
    }
  };
}
