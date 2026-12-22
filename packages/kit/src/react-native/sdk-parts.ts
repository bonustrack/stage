import type { Part } from '@ui-sdk/core';
import { applyAttrs, attrs, bind, releaseAttrs, subscribe } from '@ui-sdk/core/renderer';

export function mountPart(element: HTMLElement, part: Part, owned: string[] = ['click']) {
  const channel = `kit:${part.id}:${part.slot}`;
  const paint = () => {
    const values = attrs(part);
    delete values.style;
    if (element.matches('input,textarea')) {
      delete values.name;
      delete values.autocomplete;
      delete values.form;
      delete values.readonly;
      delete values.required;
    }
    if (element.localName !== 'button') delete values.type;
    applyAttrs(element, values, channel);
  };
  paint();
  const unbind = bind(part, element, { by: 'framework', attaches: owned });
  const stop = subscribe(part, paint);
  paint();
  return () => {
    stop();
    unbind();
    releaseAttrs(element, channel);
  };
}
