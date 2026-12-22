import { carousel } from '@ui-sdk/core/carousel';
import { imageCropper } from '@ui-sdk/core/image-cropper';
import { resizable } from '@ui-sdk/core/resizable';
import { tree } from '@ui-sdk/core/tree';
import { waterfall } from '@ui-sdk/core/waterfall';
import { fromPrimitive, wrapPrimitive, type MountedSdk, type SdkFactory } from './sdk-disclosure.web';

function createImageCropperMount(id: string, options: Record<string, unknown>): MountedSdk {
  const base = wrapPrimitive(imageCropper({ ...options, id }));
  return {
    mount(element, slot, props, owned) {
      const target = slot === 'image' && element.tagName !== 'IMG' ? (element.querySelector('img') ?? element) : element;
      return base.mount(target, slot, props, owned);
    },
    setOptions: base.setOptions,
    destroy: base.destroy,
  };
}

export const DATA_FACTORIES: Record<string, SdkFactory> = {
  carousel: fromPrimitive(carousel),
  'image-cropper': createImageCropperMount,
  resizable: fromPrimitive(resizable),
  tree: fromPrimitive(tree),
  waterfall: fromPrimitive(waterfall),
};
