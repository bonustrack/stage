import { useMemo, useState } from 'react';
import { Pressable, TextInput, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, inputBoxStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface PasswordInputProps extends A2uiCommonProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  readOnly?: boolean;
  autoComplete?: 'current-password' | 'new-password';
  dark?: boolean;
  style?: ViewStyle;
}

export function PasswordInput(props: PasswordInputProps): React.ReactElement {
  const [internal, setInternal] = useState(props.defaultValue ?? '');
  const [visible, setVisible] = useState(false);
  const current = props.value ?? internal;
  const disabled = props.disabled === true;
  const locked = disabled || props.readOnly === true;
  const placeholder = props.placeholder ?? 'Password';
  const colors = useUiColors(props.dark);

  const commit = (next: string): void => {
    if (locked) return;
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      visible,
      disabled,
      readOnly: props.readOnly === true,
      onVisibleChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) setVisible(next);
      },
    }),
    [current, visible, disabled, props.readOnly],
  );
  const sdk = useSdk('password-input', sdkOptions);

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(props.accessibility)}
      style={[
        inputBoxStyle(colors, disabled),
        { flexDirection: 'row', alignItems: 'center', gap: 8 },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      <TextInput
        ref={sdk.slot<TextInput>('control')}
        value={current}
        onChangeText={commit}
        placeholder={placeholder}
        placeholderTextColor={colors.sub}
        secureTextEntry={!visible}
        autoComplete={props.autoComplete ?? 'current-password'}
        textContentType="password"
        editable={!locked}
        accessibilityLabel={props.label ?? placeholder}
        style={[{ flex: 1, padding: 0, margin: 0, ...NO_OUTLINE }, bodyTextStyle(colors)]}
      />
      <Pressable
        ref={sdk.slot<View>('toggle')}
        disabled={disabled}
        onPress={() => {
          setVisible((prev) => !prev);
        }}
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Hide password' : 'Show password'}
        style={{ padding: 2, ...NO_OUTLINE }}
      >
        <Icon name={visible ? 'eyeSlash' : 'eye'} size={16} color={colors.sub} />
      </Pressable>
    </View>
  );
}
