import { useMemo, useRef, useState } from 'react';
import { Pressable, Text as RNText, TextInput, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { headingTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';
import { CONTROL_RADIUS_DEFAULT } from '../tokens';

export interface OTPInputProps extends A2uiCommonProps {
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  separatorAfter?: number;
  mask?: boolean;
  disabled?: boolean;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function sanitizeOtp(raw: string, length: number): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '').slice(0, length);
}

function OtpCell({
  index,
  char,
  active,
  mask,
  showSeparator,
  colors,
  slot,
}: {
  index: number;
  char: string;
  active: boolean;
  mask: boolean;
  showSeparator: boolean;
  colors: ReturnType<typeof useUiColors>;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View
        ref={slot<View>('slot', { index })}
        style={{
          width: 38,
          height: 44,
          borderRadius: CONTROL_RADIUS_DEFAULT,
          borderWidth: 1,
          borderColor: active ? colors.accent : colors.border,
          backgroundColor: colors.raised,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <RNText style={headingTextStyle(colors)}>{char ? (mask ? '*' : char) : ''}</RNText>
      </View>
      {showSeparator ? (
        <RNText ref={slot<RNText>('separator')} style={headingTextStyle(colors)}>
          -
        </RNText>
      ) : null}
    </View>
  );
}

export function OTPInput(props: OTPInputProps): React.ReactElement {
  const length = props.length ?? 6;
  const disabled = props.disabled === true;
  const [internal, setInternal] = useState(sanitizeOtp(props.defaultValue ?? '', length));
  const current = props.value !== undefined ? sanitizeOtp(props.value, length) : internal;
  const inputRef = useRef<TextInput>(null);
  const colors = useUiColors(props.dark);

  const commit = (raw: string): void => {
    if (disabled) return;
    const next = sanitizeOtp(raw, length);
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
    if (next.length === length) props.onComplete?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      length,
      value: current,
      disabled,
      onValueChange(next: string, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [length, current, disabled],
  );
  const sdk = useSdk('otp-input', sdkOptions);
  const indices = useMemo(() => Array.from({ length }, (_, idx) => idx), [length]);

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(props.accessibility)}
      style={[{ position: 'relative' }, weightStyle(props.weight), props.style]}
    >
      <TextInput
        ref={(node) => {
          inputRef.current = node;
          const fn = sdk.slot<TextInput>('control');
          if (typeof fn === 'function') fn(node);
        }}
        value={current}
        onChangeText={commit}
        maxLength={length}
        editable={!disabled}
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        keyboardType="number-pad"
        accessibilityLabel={props.label ?? 'One-time code'}
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
      />
      <Pressable
        ref={sdk.slot<View>('group')}
        disabled={disabled}
        onPress={() => {
          inputRef.current?.focus();
        }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: disabled ? 0.5 : 1, ...NO_OUTLINE }}
      >
        {indices.map((index) => (
          <OtpCell
            key={index}
            index={index}
            char={current[index] ?? ''}
            active={index === Math.min(current.length, length - 1)}
            mask={props.mask === true}
            showSeparator={props.separatorAfter !== undefined && index + 1 === props.separatorAfter}
            colors={colors}
            slot={sdk.slot}
          />
        ))}
      </Pressable>
    </View>
  );
}
