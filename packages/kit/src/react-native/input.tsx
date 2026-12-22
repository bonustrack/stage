import { useMemo, useState } from 'react';
import { Pressable, TextInput, View, type TextStyle, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, inputBoxStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface InputProps extends A2uiCommonProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  clearable?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  maxLength?: number;
  dark?: boolean;
  style?: ViewStyle;
  inputStyle?: TextStyle;
}

function ClearButton({ show, color, onClear }: { show: boolean; color: string; onClear: () => void }): React.ReactElement | null {
  if (!show) return null;
  return (
    <Pressable onPress={onClear} accessibilityRole="button" accessibilityLabel="Clear input" style={{ padding: 2, ...NO_OUTLINE }}>
      <Icon name="close" size={14} color={color} />
    </Pressable>
  );
}

export function Input(props: InputProps): React.ReactElement {
  const [internal, setInternal] = useState(props.defaultValue ?? '');
  const current = props.value ?? internal;
  const disabled = props.disabled === true;
  const locked = disabled || props.readOnly === true;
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
  const sdk = useSdk('input', sdkOptions);
  const editAction = useActions<TextInput>(
    'input',
    locked
      ? []
      : [
          {
            name: 'setValue',
            field: { label: props.label, invalid: false },
            read: () => current,
            reversible: props.value === undefined && !props.onValueChange,
            value: { type: 'string', maxLength: props.maxLength ?? 1024 },
            run: (next) => {
              if (typeof next === 'string') commit(next);
            },
          },
        ],
  );

  return (
    <View
      {...accessibilityProps(props.accessibility)}
      style={[
        inputBoxStyle(colors, disabled),
        { flexDirection: 'row', alignItems: 'center', gap: 8 },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      <TextInput
        ref={sdk.slot<TextInput>('root', undefined, editAction)}
        value={current}
        onChangeText={commit}
        placeholder={props.placeholder}
        placeholderTextColor={colors.sub}
        editable={!locked}
        maxLength={props.maxLength}
        accessibilityLabel={props.label ?? props.placeholder}
        style={[{ flex: 1, padding: 0, margin: 0, ...NO_OUTLINE }, bodyTextStyle(colors), props.inputStyle]}
      />
      <ClearButton
        show={props.clearable === true && current.length > 0 && !locked}
        color={colors.sub}
        onClear={() => {
          commit('');
        }}
      />
    </View>
  );
}
