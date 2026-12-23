import type { Ref } from 'react';
import type { View, ScrollView, Image } from 'react-native';
import type { DateTimeSheetProps } from './date-time-input.sheet';

export type PartKind = 'separator' | 'vertical' | 'progress' | 'tabs' | 'segmented' | 'radio' | 'dialog' | 'tooltip' | 'menu';
export type UsePart = (kind: PartKind | undefined, selected?: number, choose?: (index: number) => void) => Ref<View> | undefined;

export const usePart: UsePart = () => undefined;

export type UseCalendar = (
  props: Pick<DateTimeSheetProps, 'view' | 'selDate' | 'onShift' | 'onPick' | 'inRange' | 'mode' | 'min' | 'max'>,
) => Ref<View> | undefined;
export const useCalendar: UseCalendar = () => undefined;
export type UseSwatches = (value: string, swatches: string[], choose?: (value: string) => void) => Ref<View> | undefined;
export const useSwatches: UseSwatches = () => undefined;
export const useAvatar: (active: boolean) => Ref<Image> | undefined = () => undefined;
export type UseViewport = (ref: Ref<ScrollView>) => Ref<ScrollView>;
export const useViewport: UseViewport = (ref) => ref;
