import type { PrimitiveInstance } from '@ui-sdk/core';
import { field } from '@ui-sdk/core/field';
import { input, textarea } from '@ui-sdk/core/input';
import { label } from '@ui-sdk/core/label';
import { passwordInput } from '@ui-sdk/core/password-input';
import { mountPart } from './sdk-parts';
import type { KitAction } from './interaction.types';

function mark(element: HTMLElement, label?: string) {
  const marked = !element.hasAttribute('data-agent-secret');
  const named = !element.hasAttribute('aria-label') && !!label;
  if (marked) element.setAttribute('data-agent-secret', 'kit-text');
  if (named) element.setAttribute('aria-label', label);
  return () => {
    if (named && element.getAttribute('aria-label') === label) element.removeAttribute('aria-label');
    if (marked && element.getAttribute('data-agent-secret') === 'kit-text') element.removeAttribute('data-agent-secret');
  };
}

function bindLabel(doc: Document, id: string | undefined, controlId: string) {
  const el = id && doc.getElementById(id);
  if (!el || !id) return;
  const instance = label({ id });
  el.setAttribute('for', controlId);
  const remove = mountPart(el, instance.part('root'), []);
  return () => {
    remove();
    el.removeAttribute('for');
    instance.destroy();
  };
}

export function textControl(element: HTMLElement, id: string, actions: () => KitAction[]) {
  const metadata = actions()[0]?.field;
  const unmark = mark(element, metadata?.label);
  const controlId = element.id || id;
  const secret = element.matches('input[type=password]');
  const options = () => {
    const value = actions()[0]?.read?.();
    return { id, value: typeof value === 'string' ? value : undefined };
  };
  const instance: PrimitiveInstance = secret
    ? passwordInput({ id })
    : element.localName === 'textarea'
      ? textarea(options())
      : input(options());
  const unbind = mountPart(element, instance.part(secret ? 'control' : 'root', { id: controlId }));
  const owner = field({ id: `${id}-field`, invalid: metadata?.invalid });
  const control = owner.part('control', { id: controlId, label: element.getAttribute('aria-label') ?? undefined });
  const detach = mountPart(element, control);
  const unlabel = bindLabel(element.ownerDocument, metadata?.labelId, controlId);
  return {
    sync() {
      if (!secret) instance.setOptions(options());
    },
    destroy() {
      unlabel?.();
      detach();
      owner.destroy();
      unbind();
      instance.destroy();
      unmark();
    },
  };
}
