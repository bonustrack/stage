import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { RADIUS_SCALE } from '../tokens';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface SegmentedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SegmentedControlProps extends A2uiCommonProps {
  options: readonly SegmentedOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

export function SegmentedControl(props: SegmentedControlProps): React.ReactElement {
  const { options, value, defaultValue, onValueChange, disabled = false, label = 'Options', dark, style, weight, accessibility } = props;
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value ?? '');
  const current = value ?? internal;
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
      onValueChange(next: string | null, details: { event?: Event }) {
        if (next !== null && details.event?.isTrusted) select(next);
      },
    }),
    [current, disabled],
  );
  const sdk = useSdk('segmented-control', sdkOptions);
  const action = useActions<View>(
    'segmented-control',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            read: () => current,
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
      ref={sdk.slot<View>('root', undefined, action)}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      {...accessibilityProps(accessibility)}
      style={[
        { flexDirection: 'row', gap: 2, padding: 3, borderRadius: RADIUS_SCALE.pill, backgroundColor: colors.raised },
        weightStyle(weight),
        style,
      ]}
    >
      {options.map((option) => {
        const selected = option.value === current;
        const itemDisabled = disabled || option.disabled === true;
        return (
          <Pressable
            key={option.value}
            ref={sdk.slot<View>('item', { value: option.value, disabled: itemDisabled })}
            disabled={itemDisabled}
            onPress={() => {
              select(option.value);
            }}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected, disabled: itemDisabled }}
            style={{
              flex: 1,
              paddingVertical: 6,
              paddingHorizontal: 14,
              borderRadius: RADIUS_SCALE.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? colors.bg : 'transparent',
              opacity: itemDisabled ? 0.45 : 1,
              ...NO_OUTLINE,
            }}
          >
            <RNText style={{ ...bodyTextStyle(colors, !selected), fontWeight: selected ? '600' : '400' }}>{option.label}</RNText>
          </Pressable>
        );
      })}
    </View>
  );
}
