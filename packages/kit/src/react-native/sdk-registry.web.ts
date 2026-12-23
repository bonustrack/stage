import type { SdkFamily, SdkOptions } from './sdk-bridge';
import { DATA_FACTORIES } from './sdk-data.web';
import { DISCLOSURE_FACTORIES, type MountedSdk, type SdkFactory } from './sdk-disclosure.web';
import { FORMS_FACTORIES } from './sdk-forms.web';
import { OVERLAY_FACTORIES } from './sdk-overlay.web';
import { SELECTION_FACTORIES } from './sdk-selection.web';

export type { MountedSdk };

const FACTORIES: Record<string, SdkFactory> = {
  ...DISCLOSURE_FACTORIES,
  ...FORMS_FACTORIES,
  ...SELECTION_FACTORIES,
  ...OVERLAY_FACTORIES,
  ...DATA_FACTORIES,
};

export function createSdkInstance(family: SdkFamily, id: string, options: SdkOptions): MountedSdk | undefined {
  const factory = FACTORIES[family];
  return factory ? factory(id, options) : undefined;
}
