import { useMemo } from 'react';
import { Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface ProgressProps extends A2uiCommonProps {
  value?: number | null;
  min?: number;
  max?: number;
  label?: string;
  valueLabel?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function progressMetrics(value: number | null, min: number, max: number, valueLabel?: string) {
  const clamped = value === null ? undefined : Math.min(max, Math.max(min, value));
  const pct = clamped === undefined ? 35 : max > min ? Math.round(((clamped - min) / (max - min)) * 100) : 0;
  const text = valueLabel ?? (clamped === undefined ? 'Loading' : `${pct}%`);
  const a11yValue = clamped === undefined ? { text } : { min, max, now: clamped, text };
  return { clamped, pct, text, a11yValue };
}

function ProgressHeader({
  label,
  text,
  colors,
  slot,
}: {
  label?: string;
  text: string;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      {label ? (
        <RNText ref={slot<RNText>('label')} style={bodyTextStyle(colors)}>
          {label}
        </RNText>
      ) : (
        <View />
      )}
      <RNText ref={slot<RNText>('value')} style={bodyTextStyle(colors, true)}>
        {text}
      </RNText>
    </View>
  );
}

export function Progress(props: ProgressProps): React.ReactElement {
  const { value = null, min = 0, max = 100, label, valueLabel, dark, style, weight, accessibility } = props;
  const colors = useUiColors(dark);
  const metrics = progressMetrics(value, min, max, valueLabel);
  const sdkOptions = useMemo(() => ({ value: metrics.clamped ?? null, min, max }), [metrics.clamped, min, max]);
  const sdk = useSdk('progress', sdkOptions);

  return (
    <View
      ref={sdk.slot<View>('root')}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={metrics.a11yValue}
      {...accessibilityProps(accessibility)}
      style={[{ gap: 6 }, weightStyle(weight), style]}
    >
      {label || valueLabel ? <ProgressHeader label={label} text={metrics.text} colors={colors} slot={sdk.slot} /> : null}
      <View ref={sdk.slot<View>('track')} style={{ height: 6, borderRadius: 999, backgroundColor: colors.raised, overflow: 'hidden' }}>
        <View
          ref={sdk.slot<View>('indicator')}
          style={{ width: `${metrics.pct}%`, height: '100%', borderRadius: 999, backgroundColor: colors.accent }}
        />
      </View>
    </View>
  );
}
