import { useMemo, useState } from 'react';
import { TextInput, type TextStyle, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, inputBoxStyle, useUiColors } from './ui-styles';

export interface TextareaProps extends A2uiCommonProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  rows?: number;
  disabled?: boolean;
  readOnly?: boolean;
  maxLength?: number;
  dark?: boolean;
  style?: ViewStyle;
  inputStyle?: TextStyle;
}

export function Textarea(props: TextareaProps): React.ReactElement {
  const [internal, setInternal] = useState(props.defaultValue ?? '');
  const current = props.value ?? internal;
  const disabled = props.disabled === true;
  const locked = disabled || props.readOnly === true;
  const rows = props.rows ?? 4;
  const colors = useUiColors(props.dark);

  const commit = (next: string): void => {
    if (locked) return;
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      disabled,
      readOnly: props.readOnly === true,
      onValueChange(next: string, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [current, disabled, props.readOnly],
  );
  const sdk = useSdk('textarea', sdkOptions);
  const editAction = useActions<TextInput>(
    'textarea',
    locked
      ? []
      : [
          {
            name: 'setValue',
            field: { label: props.label, invalid: false },
            read: () => current,
            reversible: props.value === undefined && !props.onValueChange,
            value: { type: 'string', maxLength: props.maxLength ?? 4096 },
            run: (next) => {
              if (typeof next === 'string') commit(next);
            },
          },
        ],
  );

  return (
    <TextInput
      ref={sdk.slot<TextInput>('root', undefined, editAction)}
      value={current}
      onChangeText={commit}
      placeholder={props.placeholder}
      placeholderTextColor={colors.sub}
      multiline
      numberOfLines={rows}
      editable={!locked}
      maxLength={props.maxLength}
      accessibilityLabel={props.label ?? props.placeholder}
      {...accessibilityProps(props.accessibility)}
      style={[
        inputBoxStyle(colors, disabled),
        bodyTextStyle(colors),
        { minHeight: Math.max(72, rows * 22), textAlignVertical: 'top' },
        weightStyle(props.weight),
        props.style,
        props.inputStyle,
      ]}
    />
  );
}
