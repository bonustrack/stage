import { createUndoStack, type PrimitiveInstance } from '@ui-sdk/core';
import { button } from '@ui-sdk/core/button';
import { checkbox } from '@ui-sdk/core/checkbox';
import { slider } from '@ui-sdk/core/slider';
import { switchPrimitive } from '@ui-sdk/core/switch';
import { toggle } from '@ui-sdk/core/toggle';
import type { KitAction } from './interaction.types';
import { textControl } from './field-behavior';
import { mountPart } from './sdk-parts';

export interface ControlTarget {
  element: HTMLElement;
  family: string;
  actions: KitAction[];
}

function keyboard(element: HTMLElement) {
  const stop = (event: KeyboardEvent) => {
    if (event.target === element && (event.key === ' ' || event.key === 'Enter')) event.stopPropagation();
  };
  element.addEventListener('keydown', stop);
  element.addEventListener('keyup', stop);
  return () => {
    element.removeEventListener('keydown', stop);
    element.removeEventListener('keyup', stop);
  };
}

function pressable(target: ControlTarget, id: string) {
  const { element, family } = target;
  const check = (next: boolean | string, details: { event?: Event }) => {
    if (details.event?.isTrusted) target.actions[0]?.run?.(next);
  };
  const checked = () => target.actions[0]?.read?.() === true;
  const options = () => ({ id, checked: checked(), onCheckedChange: check });
  const chip = () => ({ id, pressed: target.actions[0]?.selected === true });
  const create = family === 'switch' ? switchPrimitive : checkbox;
  const instance: PrimitiveInstance = family === 'button' ? button({ id }) : family === 'choice' ? toggle(chip()) : create(options());
  const remove = mountPart(element, instance.part('root'));
  const stop = keyboard(element);
  return {
    sync() {
      if (family !== 'button') instance.setOptions(family === 'choice' ? chip() : options());
    },
    destroy() {
      stop();
      remove();
      instance.destroy();
    },
  };
}

function range(target: ControlTarget, id: string) {
  const { element } = target;
  const field = element.ownerDocument.createElement('input');
  field.type = 'range';
  field.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;pointer-events:none';
  const options = () => {
    const action = target.actions[0];
    return {
      id,
      value: Number(action?.read?.()),
      min: action?.value?.minimum,
      max: action?.value?.maximum,
      step: action?.step,
      onValueChange: (next: number | number[], details: { event?: Event }) => {
        if (details.event?.isTrusted) action?.run?.(next);
      },
    };
  };
  const instance = slider(options());
  const role = element.getAttribute('role');
  const tab = element.getAttribute('tabindex');
  element.removeAttribute('role');
  element.removeAttribute('tabindex');
  element.append(field);
  const syncLabel = () => {
    field.setAttribute('aria-label', element.getAttribute('aria-label') ?? 'Slider');
  };
  syncLabel();
  const remove = mountPart(field, instance.part('thumb-input'));
  return {
    sync() {
      syncLabel();
      instance.setOptions(options());
    },
    destroy() {
      remove();
      instance.destroy();
      field.remove();
      if (role) element.setAttribute('role', role);
      if (tab) element.setAttribute('tabindex', tab);
    },
  };
}

function undoable(target: ControlTarget) {
  const value = target.actions[0]?.read?.();
  if (!target.actions[0]?.reversible || value === undefined || typeof value === 'string') return;
  const history = createUndoStack<boolean | number>(value);
  let current = value;
  const keydown = (event: KeyboardEvent) => {
    if (!event.isTrusted || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z' || event.defaultPrevented) return;
    const next = event.shiftKey ? history.redo() : history.undo();
    if (next === undefined) return;
    event.preventDefault();
    current = next;
    target.actions[0]?.run?.(next);
  };
  target.element.addEventListener('keydown', keydown);
  return {
    sync() {
      const next = target.actions[0]?.read?.();
      if (next === undefined || typeof next === 'string' || next === current) return;
      current = next;
      history.record(next, { group: target.family === 'slider' ? 'drag' : undefined });
    },
    destroy() {
      target.element.removeEventListener('keydown', keydown);
    },
  };
}

function bindControl(target: ControlTarget, id: string) {
  if (target.family === 'input' || target.family === 'textarea') return textControl(target.element, id, () => target.actions);
  if (target.family === 'slider') return range(target, id);
  if (target.family === 'choice' && target.element.getAttribute('role') !== 'button') return;
  if (['checkbox', 'switch', 'button', 'choice'].includes(target.family) && !target.element.matches('a[href]'))
    return pressable(target, id);
  return;
}

export function behavior(target: ControlTarget, id: string) {
  const control = bindControl(target, id);
  const history = undoable(target);
  return {
    sync() {
      control?.sync();
      history?.sync();
    },
    destroy() {
      history?.destroy();
      control?.destroy();
    },
  };
}
