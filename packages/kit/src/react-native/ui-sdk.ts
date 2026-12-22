import { definePrimitive } from '@ui-sdk/core';
import { bind } from '@ui-sdk/core/renderer';
import type { KitAction } from './interaction.types';
import type { ToolResult } from './webmcp';

type Call = (name: string, input: unknown) => Promise<ToolResult>;

function primitive(family: string, actions: KitAction[]) {
  return definePrimitive({
    name: `kit-${family}`,
    options: { invoke: 'callback', visible: 'boolean' },
    state: (options: { invoke: Call; visible: boolean }) => ({ visible: options.visible }),
    sync: ({ visible }) => ({ visible }),
    agent: { actions: actions.map(({ name }) => name), secret: true, shown: (state) => state.visible },
    api: ({ options }) => {
      const api: Record<string, (...args: unknown[]) => Promise<ToolResult>> = {};
      for (const { name, value } of actions) {
        api[name] = (...args) => {
          if (args.length !== (value ? 1 : 0)) return Promise.resolve({ status: 'invalid' });
          return options().invoke(name, value ? { value: args[0] } : {});
        };
      }
      return api;
    },
    slots: (slot) => ({ target: slot({}), label: slot({}) }),
  });
}

export function bindActions(element: HTMLElement, id: string, family: string, title: string, actions: KitAction[], invoke: Call) {
  const create = primitive(
    family,
    actions.map(({ name, value }) => ({ name, value })),
  );
  const instance = create({ id, invoke, visible: true });
  const label = element.ownerDocument.createElement('span');
  label.style.display = 'none';
  label.textContent = title;
  element.ownerDocument.body.append(label);
  const unlabel = bind(instance.part('label'), label);
  const unbind = bind(instance.part('target'), element);
  return () => {
    instance.setOptions({ id, invoke, visible: false });
    unbind();
    unlabel();
    label.remove();
    instance.destroy();
  };
}
