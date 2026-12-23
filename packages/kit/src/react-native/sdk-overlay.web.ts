import { alertDialog } from '@ui-sdk/core/alert-dialog';
import { dialog } from '@ui-sdk/core/dialog';
import { drawer } from '@ui-sdk/core/drawer';
import { hoverCard } from '@ui-sdk/core/hover-card';
import { menubar } from '@ui-sdk/core/menubar';
import { navigationMenu } from '@ui-sdk/core/navigation-menu';
import { pagination } from '@ui-sdk/core/pagination';
import { popover } from '@ui-sdk/core/popover';
import { toolbar } from '@ui-sdk/core/toolbar';
import { fromPrimitive, type SdkFactory } from './sdk-disclosure.web';

export const OVERLAY_FACTORIES: Record<string, SdkFactory> = {
  'alert-dialog': fromPrimitive(alertDialog),
  dialog: fromPrimitive(dialog),
  drawer: fromPrimitive(drawer),
  'hover-card': fromPrimitive(hoverCard),
  menubar: fromPrimitive(menubar),
  'navigation-menu': fromPrimitive(navigationMenu),
  pagination: fromPrimitive(pagination),
  popover: fromPrimitive(popover),
  toolbar: fromPrimitive(toolbar),
};
