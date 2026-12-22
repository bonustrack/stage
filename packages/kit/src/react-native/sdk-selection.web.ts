import { autocomplete } from '@ui-sdk/core/autocomplete';
import { avatar } from '@ui-sdk/core/avatar';
import { combobox } from '@ui-sdk/core/combobox';
import { command } from '@ui-sdk/core/command';
import { listbox } from '@ui-sdk/core/listbox';
import { select } from '@ui-sdk/core/select';
import { tokenInput } from '@ui-sdk/core/token-input';
import { triggerMenu } from '@ui-sdk/core/trigger-menu';
import { fromPrimitive, type SdkFactory } from './sdk-disclosure.web';

export const SELECTION_FACTORIES: Record<string, SdkFactory> = {
  select: fromPrimitive(select),
  listbox: fromPrimitive(listbox),
  combobox: fromPrimitive(combobox),
  autocomplete: fromPrimitive(autocomplete),
  command: fromPrimitive(command),
  'token-input': fromPrimitive(tokenInput),
  'trigger-menu': fromPrimitive(triggerMenu),
  avatar: fromPrimitive(avatar),
};
