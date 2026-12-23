import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps extends A2uiCommonProps {
  options: readonly RadioOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  orientation?: 'vertical' | 'horizontal';
  disabled?: boolean;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

export function RadioGroup(props: RadioGroupProps): React.ReactElement {
  const {
    options,
    value,
    defaultValue = null,
    onValueChange,
    orientation = 'vertical',
    disabled = false,
    label,
    dark,
    style,
    weight,
    accessibility,
  } = props;
  const [internal, setInternal] = useState<string | null>(defaultValue);
  const current = value !== undefined ? value : internal;
  const colors = useUiColors(dark);

  const select = (next: string): void => {
    const found = options.find((opt) => opt.value === next);
    if (disabled || !found || found.disabled) return;
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      disabled,
      orientation,
      onValueChange(next: string | null, details: { event?: Event }) {
        if (next !== null && details.event?.isTrusted) select(next);
      },
    }),
    [current, disabled, orientation],
  );
  const sdk = useSdk('radio', sdkOptions);
  const radioAction = useActions<View>(
    'radio',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            read: () => current ?? '',
            value: { type: 'string' },
            accepts: (v) => typeof v === 'string' && options.some((opt) => opt.value === v && !opt.disabled),
            run: (v) => {
              if (typeof v === 'string') select(v);
            },
          },
        ],
  );

  return (
    <View
      ref={sdk.slot<View>('group', undefined, radioAction)}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      {...accessibilityProps(accessibility)}
      style={[{ flexDirection: orientation === 'horizontal' ? 'row' : 'column', gap: 10 }, weightStyle(weight), style]}
    >
      {options.map((option) => {
        const checked = current === option.value;
        const itemDisabled = disabled || option.disabled === true;
        return (
          <Pressable
            key={option.value}
            ref={sdk.slot<View>('root', { value: option.value, disabled: itemDisabled })}
            disabled={itemDisabled}
            onPress={() => {
              select(option.value);
            }}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked, disabled: itemDisabled }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: itemDisabled ? 0.5 : 1, ...NO_OUTLINE }}
          >
            <View
              ref={sdk.slot<View>('indicator', { value: option.value })}
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: 2,
                borderColor: checked ? colors.accent : colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {checked ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }} /> : null}
            </View>
            <View>
              <RNText style={bodyTextStyle(colors)}>{option.label}</RNText>
              {option.description ? <RNText style={bodyTextStyle(colors, true)}>{option.description}</RNText> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
