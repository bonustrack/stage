import { failingChecks } from './a2ui-props';
import type { KitAction } from './interaction.types';
import type { TextFieldProps } from './text-field.types';

export const localToggles = new WeakSet<(value: boolean) => void>();

const sensitive =
  /pass(word|phrase|code)?|secret|credential|token|verification|payment|card|cvc|cvv|pin\b|otp|one.time|recovery|seed|private.key|mnemonic|cc-|message|composer|chat|mail.body|pass.key|api.key|auth.code|two.factor|direct.message|wallet|backup.phrase/i;

function privateField(props: TextFieldProps): boolean {
  const { inputProps, name, label, placeholder, accessibility } = props;
  const hints = [
    name,
    label,
    placeholder,
    accessibility?.label,
    inputProps?.autoComplete,
    inputProps?.textContentType,
    inputProps?.accessibilityLabel,
  ];
  return props.variant === 'obscured' || !!inputProps?.secureTextEntry || hints.some((hint) => hint && sensitive.test(hint));
}

function validText(text: string, variant: TextFieldProps['variant']): boolean {
  if (variant === 'number') return text === '' || (/^-?(?:\d+\.?\d*|\.\d+)$/.test(text) && Number.isFinite(Number(text)));
  return variant === 'longText' || !/[\r\n]/.test(text);
}

function editAction(props: TextFieldProps): KitAction {
  const { inputProps, onChangeText, value } = props;
  if (value === undefined || !onChangeText) return { name: 'edit' };
  const maxLength = Math.min(1024, props.maxLength ?? 1024, inputProps?.maxLength ?? 1024);
  return {
    name: 'setValue',
    value: { type: 'string', maxLength },
    local: true,
    read: () => value,
    accepts: (next) => typeof next === 'string' && validText(next, props.variant),
    run: (next) => {
      if (typeof next === 'string' && next !== value) onChangeText(next);
    },
  };
}

export function fieldActions(props: TextFieldProps): KitAction[] {
  if (props.disabled || props.inputProps?.readOnly) return [];
  if (privateField(props)) return [{ name: 'edit' }];
  const actions = [editAction(props)];
  if ((props.onSubmit ?? props.inputProps?.onSubmitEditing) && props.variant !== 'longText' && !failingChecks(props.checks)) {
    actions.push({ name: 'submit' });
  }
  return actions;
}
