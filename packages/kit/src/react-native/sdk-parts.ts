import type { Part } from '@ui-sdk/core';
import { applyAttrs, attrs, bind, releaseAttrs, subscribe } from '@ui-sdk/core/renderer';

const LAYER_SLOTS = new Set(['content', 'region', 'backdrop']);

function clearTopLayer(element: HTMLElement): void {
  if (element.hasAttribute('popover')) {
    try {
      if (element.matches(':popover-open')) element.hidePopover();
    } catch {
      element.removeAttribute('popover');
    }
    element.removeAttribute('popover');
  }
  if (element.style.position === 'fixed') {
    element.style.removeProperty('position');
    element.style.removeProperty('inset');
    element.style.removeProperty('left');
    element.style.removeProperty('top');
    element.style.removeProperty('right');
    element.style.removeProperty('bottom');
  }
}

export function mountPart(element: HTMLElement, part: Part, owned: string[] = ['click']) {
  const channel = `kit:${part.id}:${part.slot}`;
  const isLayer = LAYER_SLOTS.has(part.slot);
  const paint = () => {
    const values = attrs(part);
    delete values.style;
    delete values.popover;
    if (element.matches('input,textarea')) {
      delete values.name;
      delete values.autocomplete;
      delete values.form;
      delete values.readonly;
      delete values.required;
    }
    if (element.localName !== 'button') delete values.type;
    applyAttrs(element, values, channel);
    if (isLayer) clearTopLayer(element);
  };
  paint();
  let observer: MutationObserver | undefined;
  if (isLayer && typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(() => {
      clearTopLayer(element);
    });
    observer.observe(element, { attributes: true, attributeFilter: ['popover', 'style'] });
  }
  const unbind = bind(part, element, { by: 'framework', attaches: owned });
  const stop = subscribe(part, paint);
  paint();
  return () => {
    observer?.disconnect();
    stop();
    unbind();
    releaseAttrs(element, channel);
  };
}
