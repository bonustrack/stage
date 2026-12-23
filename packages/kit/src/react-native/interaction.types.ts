import type { ReactNode, Ref } from 'react';

export interface KitAction {
  name: string;
  value?: { type: 'boolean' | 'number' | 'string'; minimum?: number; maximum?: number; maxLength?: number };
  accepts?: (value: unknown) => boolean;
  run?: (value: unknown) => unknown;
  local?: boolean;
  read?: () => boolean | number | string;
  reversible?: boolean;
  selected?: boolean;
  field?: { label?: string; labelId?: string; invalid: boolean };
  step?: number;
}

export type UseActions = <T>(family: string, actions: KitAction[], ref?: Ref<T>) => Ref<T> | undefined;

export interface FrameProps {
  children: ReactNode;
  owner: object;
  sharesModel: boolean;
  revision: number;
  current: () => boolean;
  disabled?: boolean;
}
