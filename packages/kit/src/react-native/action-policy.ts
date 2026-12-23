import { alertDialog } from '@ui-sdk/core/dialog';
import { applyAttrs, attrs } from '@ui-sdk/core/renderer';
import { withSource } from '@ui-sdk/core/observe';
import type { KitAction } from './interaction.types';
import type { ToolResult } from './webmcp';

const blocked =
  '[hidden], [inert], [data-agent-hidden], [data-agent-secret]:not([data-agent-secret="kit-text"]), [aria-hidden="true"], [aria-disabled="true"], [aria-busy="true"]';
const privateControl = '[type="password" i], [autocomplete*="password" i], [autocomplete*="one-time-code" i], [autocomplete*="cc-" i]';
const personOnly = `a[href], [data-agent-confirm], [role="alertdialog"], ${privateControl}`;

export function available(element: HTMLElement): boolean {
  if (!element.isConnected || element.closest(blocked) || element.matches(':disabled, [readonly], [aria-readonly="true"]')) return false;
  if (typeof element.checkVisibility === 'function' && !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }))
    return false;
  const modal =
    element.ownerDocument.querySelector(':modal:not([data-kit-approval])') ??
    element.ownerDocument.querySelector('[aria-modal="true"]:not([data-kit-approval])');
  return !modal || modal.contains(element);
}

function record(input: unknown): input is object {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return false;
  const proto: unknown = Object.getPrototypeOf(input);
  return proto === Object.prototype || proto === null;
}

function valueOf(input: object): unknown {
  return Object.getOwnPropertyDescriptor(input, 'value')?.value;
}

export function validInput(action: KitAction, input: unknown): input is object {
  if (!record(input)) return false;
  const keys = Reflect.ownKeys(input);
  if (!action.value) return keys.length === 0;
  if (keys.length !== 1 || keys[0] !== 'value') return false;
  const value = valueOf(input);
  if (typeof value !== action.value.type) return false;
  return validValue(value, action.value) && (action.accepts?.(value) ?? true);
}

function validValue(value: unknown, schema: NonNullable<KitAction['value']>): boolean {
  if (typeof value === 'string') return value.length <= (schema.maxLength ?? 1024) && !/\p{Bidi_Control}/u.test(value);
  if (typeof value === 'number')
    return Number.isFinite(value) && value >= (schema.minimum ?? -Infinity) && value <= (schema.maximum ?? Infinity);
  return typeof value === 'boolean';
}

const prompts = new WeakSet<Document>();

function approve(doc: Document, text: string, signals: AbortSignal[]): Promise<boolean> {
  const dialog = doc.createElement('dialog');
  if (typeof dialog.showModal !== 'function' || prompts.has(doc)) return Promise.resolve(false);
  const review = alertDialog({ id: 'kit-approval', open: true });
  const title = doc.createElement('strong');
  title.textContent = 'Review agent request';
  applyAttrs(title, attrs(review.part('title')));
  const question = doc.createElement('p');
  applyAttrs(question, attrs(review.part('description')));
  question.textContent = text;
  const cancel = doc.createElement('button');
  cancel.textContent = 'Cancel';
  cancel.autofocus = true;
  const allow = doc.createElement('button');
  allow.textContent = 'Allow once';
  applyAttrs(dialog, attrs(review.part('content', { inline: true })));
  dialog.setAttribute('aria-describedby', question.id);
  dialog.dataset.kitApproval = '';
  dialog.dataset.agentHidden = '';
  dialog.append(title, question, cancel, allow);
  prompts.add(doc);
  const cleanup = new AbortController();
  const { signal } = cleanup;
  return new Promise<boolean>((resolve) => {
    const deny = () => {
      resolve(false);
    };
    const timeout = setTimeout(deny, 30000);
    signal.addEventListener('abort', () => {
      clearTimeout(timeout);
    });
    dialog.oncancel = dialog.onclose = cancel.onclick = deny;
    allow.onclick = (event) => {
      resolve(
        event.isTrusted &&
          dialog.open &&
          doc.defaultView?.navigator.userActivation?.isActive === true &&
          doc.visibilityState === 'visible' &&
          doc.hasFocus(),
      );
    };
    for (const source of signals) source.addEventListener('abort', deny, { signal });
    doc.addEventListener('visibilitychange', deny, { signal });
    doc.defaultView?.addEventListener('pagehide', deny, { signal });
    doc.body.append(dialog);
    dialog.showModal();
  }).finally(() => {
    cleanup.abort();
    prompts.delete(doc);
    dialog.close();
    dialog.remove();
    review.destroy();
  });
}

interface Request {
  action: KitAction;
  family: string;
  element: HTMLElement;
  signals: AbortSignal[];
  current: () => boolean;
  inFrame: boolean;
  sharesModel?: boolean;
  outcome?: (action: KitAction, value: unknown) => Promise<ToolResult>;
}

function manual({ action, element, inFrame, sharesModel }: Request): boolean {
  if (!action.run || sharesModel || (inFrame && !action.local) || element.closest(personOnly)) return true;
  return sensitive(element, action.name);
}

function sensitive(element: HTMLElement, name: string): boolean {
  const label = [element.getAttribute('aria-label'), element.getAttribute('title'), element.textContent].join(' ');
  if (
    /\b(approve|allow|authorize|confirm|delete|destroy|erase|transfer|send|pay|payment|sign|signature|revoke|remove|withdraw|purchase|buy|submit|publish|reset|disconnect|export)\b/i.test(
      label,
    )
  )
    return true;
  return name === 'activate' && !label.trim();
}

function live({ current, signals, element }: Request): boolean {
  return current() && !signals.some((signal) => signal.aborted) && available(element);
}

function confirmation({ element, family, action, inFrame }: Request, value: unknown): string {
  const target = element.getAttribute('aria-label') ?? element.getAttribute('placeholder') ?? element.textContent?.trim() ?? family;
  const label = target.replace(/\p{Bidi_Control}/gu, '').slice(0, 140);
  const change = action.value ? ` to ${JSON.stringify(value)}` : '';
  const source = inFrame ? 'embedded frame' : element.ownerDocument.location.origin;
  return `An agent wants to ${action.name} on ${family} ${JSON.stringify(label)}${change} (${source}). This can change data or notify the app.`;
}

function unchanged(request: Request, input: object, value: unknown, text: string): boolean {
  return (
    live(request) &&
    !manual(request) &&
    validInput(request.action, input) &&
    valueOf(input) === value &&
    confirmation(request, value) === text
  );
}

async function perform({ action, outcome }: Request, value: unknown): Promise<ToolResult> {
  const result = withSource('agent', () => action.run?.(value));
  if (result instanceof Promise) await result;
  if (outcome) return outcome(action, value);
  return { status: result instanceof Promise ? 'completed' : 'pending' };
}

export async function invoke(request: Request, input: unknown): Promise<ToolResult> {
  const { action, signals, element } = request;
  try {
    if (!live(request)) return { status: 'stale' };
    if (!validInput(action, input)) return { status: 'invalid' };
    if (manual(request)) return { status: 'needs-person' };
    const value = valueOf(input);
    const text = confirmation(request, value);
    if (!(await approve(element.ownerDocument, text, signals))) return { status: 'denied' };
    if (!unchanged(request, input, value, text)) return { status: 'stale' };
    return await perform(request, value);
  } catch {
    return { status: 'denied' };
  }
}
