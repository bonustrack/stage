import { useMemo } from 'react';
import { Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface MeterProps extends A2uiCommonProps {
  value: number;
  min?: number;
  max?: number;
  low?: number;
  high?: number;
  optimum?: number;
  label?: string;
  valueLabel?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function zoneOf(value: number, low: number | undefined, high: number | undefined): -1 | 0 | 1 {
  if (low !== undefined && value < low) return -1;
  if (high !== undefined && value > high) return 1;
  return 0;
}

function meterTone(
  value: number,
  low: number | undefined,
  high: number | undefined,
  optimum: number | undefined,
  c: UiSurfaceColors,
): string {
  if (low === undefined && high === undefined) return c.accent;
  const zone = zoneOf(value, low, high);
  const opt = optimum === undefined ? 0 : zoneOf(optimum, low, high);
  if (zone === opt) return c.success;
  if (zone === -opt && opt !== 0) return c.danger;
  return zone === 1 && optimum === undefined ? c.danger : c.warning;
}

export function Meter(props: MeterProps): React.ReactElement {
  const { value, min = 0, max = 100, low, high, optimum, label, valueLabel, dark, style, weight, accessibility } = props;
  const colors = useUiColors(dark);
  const clamped = Math.min(max, Math.max(min, value));
  const ratio = max > min ? (clamped - min) / (max - min) : 0;
  const pct = Math.round(ratio * 100);
  const displayValue = valueLabel ?? `${pct}%`;
  const sdkOptions = useMemo(() => ({ value: clamped, min, max }), [clamped, min, max]);
  const sdk = useSdk('meter', sdkOptions);
  const fillColor = meterTone(clamped, low, high, optimum, colors);

  return (
    <View
      ref={sdk.slot<View>('root')}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: clamped, text: displayValue }}
      {...accessibilityProps(accessibility)}
      style={[{ gap: 6 }, weightStyle(weight), style]}
    >
      {label || valueLabel !== '' ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          {label ? (
            <RNText ref={sdk.slot<RNText>('label')} style={bodyTextStyle(colors)}>
              {label}
            </RNText>
          ) : (
            <View />
          )}
          <RNText ref={sdk.slot<RNText>('value')} style={bodyTextStyle(colors, true)}>
            {displayValue}
          </RNText>
        </View>
      ) : null}
      <View ref={sdk.slot<View>('track')} style={{ height: 8, borderRadius: 999, backgroundColor: colors.raised, overflow: 'hidden' }}>
        <View
          ref={sdk.slot<View>('indicator')}
          style={{ width: `${pct}%`, height: '100%', borderRadius: 999, backgroundColor: fillColor }}
        />
      </View>
    </View>
  );
}
