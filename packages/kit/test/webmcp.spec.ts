import { describe, expect, test } from 'bun:test';
import { invoke, validInput } from '../src/react-native/action-policy';
import { discover, safeLabel } from '../src/react-native/agent-registry';
import { fieldActions } from '../src/react-native/field-actions';
import type { KitAction } from '../src/react-native/interaction.types';
import { pressAction } from '../src/react-native/press-action';
import { inputSchema, registerTool, type ToolResult } from '../src/react-native/webmcp';

const origin = 'https://example.test';
const tool = {
  name: 'kit_frame_f1',
  description: 'Inspect a frame',
  readOnly: true,
  inputSchema: inputSchema(),
  execute: (): Promise<ToolResult> => Promise.resolve({ status: 'ready', revision: 1, actions: [] }),
};

interface Descriptor {
  name: string;
  execute: (args: object, context?: { signal?: AbortSignal; origin?: string }) => Promise<ToolResult>;
  naturalLanguageProperties?: object;
}

function browser(draft: boolean, chrome: boolean) {
  const registered = new Map<string, Descriptor>();
  const api = {
    registerTool(descriptor: Descriptor, { signal }: { signal: AbortSignal }) {
      if (registered.has(descriptor.name)) throw new Error('Duplicate tool');
      registered.set(descriptor.name, descriptor);
      signal.addEventListener('abort', () => {
        registered.delete(descriptor.name);
      });
    },
  };
  const view = {
    origin,
    location: { origin },
    isSecureContext: true,
    toolManager: draft ? api : undefined,
    document: { modelContext: chrome ? api : undefined },
  };
  return { view: Object.assign(view, { top: view }) as unknown as Window, registered, api };
}

describe('named WebMCP tools', () => {
  for (const draft of [true, false]) {
    test(draft ? 'prefers draft properties when both APIs exist' : 'uses the flat Chrome descriptor', async () => {
      const { view, registered } = browser(draft, true);
      const lifetime = new AbortController();
      expect(await registerTool(view, tool, lifetime)).toBe(true);
      const descriptor = registered.get(tool.name);
      if (!descriptor) throw new Error('Missing frame');
      expect('naturalLanguageProperties' in descriptor).toBe(draft);
      expect('description' in descriptor).toBe(!draft);
      expect(descriptor.naturalLanguageProperties ?? descriptor).toMatchObject({
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: { readOnlyHint: true, consequentialHint: false },
        outputSchema: { additionalProperties: false },
      });
      expect(await descriptor.execute({})).toEqual({ status: 'ready', revision: 1, actions: [] });
      expect(await descriptor.execute({}, { origin: 'https://unrelated.test' })).toEqual({ status: 'denied' });
      expect(await descriptor.execute({}, { signal: AbortSignal.abort() })).toEqual({ status: 'stale' });
      lifetime.abort();
      expect(registered.size).toBe(0);
      expect(await descriptor.execute({})).toEqual({ status: 'stale' });
    });
  }

  test('names navigation controls without disclosing personalized labels', () => {
    const control = (label: string) => ({ getAttribute: (name: string) => (name === 'aria-label' ? label : null) }) as HTMLElement;
    expect(safeLabel('pressable', control('Stage home'))).toBe('Stage home');
    expect(safeLabel('button', control('Get started'))).toBe('Get started');
    expect(safeLabel('pressable', control('Morgan home'))).toBe('Press target');
    expect(safeLabel('button', control('Get started with user@example.org'))).toBe('Button');
  });

  test('shares the aggregate tools until the last target leaves and never revives retained calls', async () => {
    const { view, registered } = browser(true, false);
    Object.assign(view.document, { defaultView: view });
    const mount = (ref: string) =>
      discover(view, {
        ref,
        component: 'button',
        element: { getAttribute: () => null, textContent: 'private message content' } as unknown as HTMLElement,
        actions: () => [{ name: 'activate' }],
        current: () => true,
        execute: tool.execute,
      });
    const first = mount('kit_c1');
    const second = mount('kit_c2');
    expect([...registered.keys()].sort()).toEqual(['act', 'query', 'snapshot']);
    const snapshot = registered.get('snapshot');
    first();
    expect(await snapshot?.execute({})).toMatchObject({ status: 'ready', components: [{ ref: 'kit_c2', label: 'Button' }] });
    second();
    expect(registered.size).toBe(0);
    const third = mount('kit_c3');
    expect(await snapshot?.execute({})).toEqual({ status: 'stale' });
    expect(await registered.get('snapshot')?.execute({})).toMatchObject({ status: 'ready', components: [{ ref: 'kit_c3' }] });
    third();
  });

  test('refuses missing APIs, insecure, opaque and embedded documents', async () => {
    const unsupported = browser(false, false);
    expect(await registerTool(unsupported.view, tool, new AbortController())).toBe(false);
    for (const patch of [{ isSecureContext: false }, { top: {} }, { origin: 'null' }, { location: { origin: 'https://other.test' } }]) {
      const { view, registered } = browser(true, false);
      expect(await registerTool(Object.assign(view, patch), tool, new AbortController())).toBe(false);
      expect(registered.size).toBe(0);
    }
  });

  test('isolates rejected registrations and revokes on navigation', async () => {
    const { view, registered, api } = browser(false, true);
    const lifetime = new AbortController();
    expect(await registerTool(view, tool, lifetime)).toBe(true);
    expect(await registerTool(view, tool, new AbortController())).toBe(false);
    api.registerTool = () => Promise.reject(new Error('unavailable'));
    expect(await registerTool(view, { ...tool, name: 'other' }, new AbortController())).toBe(false);
    Object.assign(view.location, { origin: 'https://other.test' });
    expect(await registered.get(tool.name)?.execute({})).toEqual({ status: 'denied' });
    lifetime.abort();
  });
});

describe('shared SDK and WebMCP action policy', () => {
  test('rejects extra properties, accessors, invalid ranges and values between slider steps', () => {
    const range: KitAction = {
      name: 'setValue',
      value: { type: 'number', minimum: 0, maximum: 8 },
      accepts: (n) => typeof n === 'number' && n % 2 === 0,
    };
    expect(validInput(range, { value: 4 })).toBe(true);
    for (const input of [
      [],
      null,
      {},
      { value: 2, approved: true },
      {
        get value() {
          throw new Error('getter');
        },
      },
    ]) {
      expect(validInput(range, input)).toBe(false);
    }
    for (const value of [Infinity, NaN, '2', true, -2, 10, 3]) expect(validInput(range, { value })).toBe(false);
    expect(validInput({ name: 'open' }, { userActivation: true })).toBe(false);
  });

  test('credentials allow no value argument or submission and never expose existing content', () => {
    for (const label of ['PIN', 'Password', 'One time code', 'Recovery phrase', 'Card number', 'API token']) {
      const actions = fieldActions({ label, value: 'private', onChangeText: String, onSubmit: String });
      expect(actions).toEqual([{ name: 'edit' }]);
    }
    expect(fieldActions({ inputProps: { readOnly: true } })).toEqual([]);
    expect(fieldActions({ disabled: true })).toEqual([]);
    expect(fieldActions({ variant: 'obscured' })).toEqual([{ name: 'edit' }]);
  });

  test('excludes private messages, PINs, recovery details and autofill fields from setters', () => {
    for (const props of [
      { label: 'Chat message' },
      { placeholder: 'Message' },
      { name: 'composer' },
      { accessibility: { label: 'Wallet backup phrase' } },
      { inputProps: { accessibilityLabel: 'Private key' } },
      { inputProps: { autoComplete: 'one-time-code' as const } },
      { inputProps: { secureTextEntry: true } },
    ]) {
      expect(fieldActions({ ...props, value: 'private', onChangeText: String, onSubmit: String })).toEqual([{ name: 'edit' }]);
    }
  });

  test('constrains writes to the field contract and does not synthesize a press event', () => {
    const [action] = fieldActions({ value: 'private', maxLength: 5, variant: 'number', onChangeText: String });
    if (!action) throw new Error('Missing field action');
    expect(JSON.stringify(action)).not.toContain('private');
    expect(validInput(action, { value: '1.25' })).toBe(true);
    for (const value of ['300000', 'abc', '1\n', String.fromCodePoint(0x202e), 4]) expect(validInput(action, { value })).toBe(false);
    expect(pressAction('activate', (event) => event.nativeEvent).run).toBeUndefined();
  });

  test('leaves payments, signatures, sends, deletion and shared-model writes to a person', async () => {
    let calls = 0;
    for (const label of [
      'Pay now',
      'Confirm payment',
      'Sign transaction',
      'Send message',
      'Delete account',
      'Withdraw',
      'Remove contact',
      'Transfer ETH',
      'Revoke permission',
    ]) {
      const element = {
        isConnected: true,
        closest: () => null,
        matches: () => false,
        getAttribute: () => null,
        textContent: label,
        ownerDocument: { querySelector: () => null },
      } as unknown as HTMLElement;
      const request = {
        element,
        family: 'button',
        signals: [],
        inFrame: false,
        current: () => true,
        action: pressAction('activate', () => ++calls),
      };
      expect(await invoke(request, {})).toEqual({ status: 'needs-person' });
      element.textContent = 'Edit';
      expect(await invoke({ ...request, inFrame: true, sharesModel: true, action: { ...request.action, local: true } }, {})).toEqual({
        status: 'needs-person',
      });
    }
    expect(calls).toBe(0);
  });

  test('stale actions, canceled requests and unsafe frame dispatch never call the host', async () => {
    let calls = 0;
    const element = {
      isConnected: true,
      matches: () => false,
      closest: () => null,
      ownerDocument: { querySelector: () => null },
    } as unknown as HTMLElement;
    const request = {
      element,
      family: 'button',
      action: pressAction('activate', () => ++calls),
      signals: [],
      current: () => true,
      inFrame: true,
    };
    expect(await invoke(request, {})).toEqual({ status: 'needs-person' });
    expect(await invoke({ ...request, inFrame: false, signals: [AbortSignal.abort()] }, {})).toEqual({ status: 'stale' });
    expect(await invoke({ ...request, current: () => false }, {})).toEqual({ status: 'stale' });
    expect(await invoke(request, { confirm: true })).toEqual({ status: 'invalid' });
    expect(calls).toBe(0);
  });
});
