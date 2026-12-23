import { calendar } from '@ui-sdk/core/calendar';
import { checkbox, checkboxGroup } from '@ui-sdk/core/checkbox';
import { dateInput } from '@ui-sdk/core/date-input';
import { datePicker } from '@ui-sdk/core/date-picker';
import { field, fieldGroup, fieldSet } from '@ui-sdk/core/field';
import { fileInput } from '@ui-sdk/core/file-input';
import { input, textarea } from '@ui-sdk/core/input';
import { label } from '@ui-sdk/core/label';
import { numberInput } from '@ui-sdk/core/number-input';
import { otpInput } from '@ui-sdk/core/otp-input';
import { passwordInput } from '@ui-sdk/core/password-input';
import { radioGroup } from '@ui-sdk/core/radio';
import { rating } from '@ui-sdk/core/rating';
import { segmentedControl } from '@ui-sdk/core/segmented-control';
import { switchPrimitive } from '@ui-sdk/core/switch';
import { timeInput } from '@ui-sdk/core/time-input';
import { toggle, toggleGroup } from '@ui-sdk/core/toggle';
import { fromPrimitive, type SdkFactory } from './sdk-disclosure.web';

export const FORMS_FACTORIES: Record<string, SdkFactory> = {
  label: fromPrimitive(label),
  field: fromPrimitive(field),
  'field-group': fromPrimitive(fieldGroup),
  'field-set': fromPrimitive(fieldSet),
  input: fromPrimitive(input),
  textarea: fromPrimitive(textarea),
  'password-input': fromPrimitive(passwordInput),
  'number-input': fromPrimitive(numberInput),
  'otp-input': fromPrimitive(otpInput),
  'date-input': fromPrimitive(dateInput),
  'time-input': fromPrimitive(timeInput),
  calendar: fromPrimitive(calendar),
  'date-picker': fromPrimitive(datePicker),
  'file-input': fromPrimitive(fileInput),
  rating: fromPrimitive(rating),
  checkbox: fromPrimitive(checkbox),
  'checkbox-group': fromPrimitive(checkboxGroup),
  switch: fromPrimitive(switchPrimitive),
  radio: fromPrimitive(radioGroup),
  'segmented-control': fromPrimitive(segmentedControl),
  toggle: fromPrimitive(toggle),
  'toggle-group': fromPrimitive(toggleGroup),
};
