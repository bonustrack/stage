import type { Ref } from 'react';

export type SdkFamily =
  | 'accordion'
  | 'alert-dialog'
  | 'autocomplete'
  | 'avatar'
  | 'button'
  | 'calendar'
  | 'carousel'
  | 'checkbox'
  | 'checkbox-group'
  | 'collapsible'
  | 'color-picker'
  | 'combobox'
  | 'command'
  | 'date-input'
  | 'date-picker'
  | 'dialog'
  | 'drawer'
  | 'field'
  | 'field-group'
  | 'field-set'
  | 'file-input'
  | 'hover-card'
  | 'image-cropper'
  | 'input'
  | 'label'
  | 'listbox'
  | 'menu'
  | 'menubar'
  | 'meter'
  | 'navigation-menu'
  | 'number-input'
  | 'otp-input'
  | 'pagination'
  | 'password-input'
  | 'popover'
  | 'preferences'
  | 'progress'
  | 'radio'
  | 'rating'
  | 'resizable'
  | 'scroll-area'
  | 'segmented-control'
  | 'select'
  | 'separator'
  | 'slider'
  | 'stepper'
  | 'switch'
  | 'tabs'
  | 'textarea'
  | 'time-input'
  | 'timeline'
  | 'toast'
  | 'toggle'
  | 'toggle-group'
  | 'token-input'
  | 'toolbar'
  | 'tooltip'
  | 'tree'
  | 'trigger-menu'
  | 'waterfall';

export type SdkOptions = Record<string, unknown>;
export type SdkSlotProps = Record<string, unknown>;

export interface SdkHandle {
  slot: <T = unknown>(name: string, props?: SdkSlotProps, mergeRef?: Ref<T>, owned?: string[]) => Ref<T> | undefined;
}

export type UseSdk = (family: SdkFamily, options?: SdkOptions) => SdkHandle;

const noopSlot: SdkHandle['slot'] = (_name, _props, mergeRef) => mergeRef;
const noopHandle: SdkHandle = { slot: noopSlot };

export const useSdk: UseSdk = () => noopHandle;
