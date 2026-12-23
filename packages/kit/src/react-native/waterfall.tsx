import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface WaterfallSpan {
  id: string;
  label: string;
  start: number;
  duration: number;
  depth?: number;
  color?: string;
}

export interface WaterfallProps extends A2uiCommonProps {
  spans: readonly WaterfallSpan[];
  totalDuration?: number;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  unit?: string;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function WaterfallRow({
  span,
  total,
  unit,
  active,
  colors,
  slot,
  onSelect,
}: {
  span: WaterfallSpan;
  total: number;
  unit: string;
  active: boolean;
  colors: ReturnType<typeof useUiColors>;
  slot: ReturnType<typeof useSdk>['slot'];
  onSelect: () => void;
}): React.ReactElement {
  const leftPct = Math.min(100, Math.max(0, (span.start / total) * 100));
  const widthPct = Math.min(100 - leftPct, Math.max(2, (span.duration / total) * 100));
  return (
    <Pressable
      ref={slot<View>('row', { value: span.id })}
      onPress={onSelect}
      accessibilityRole="button"
      accessibilityLabel={`${span.label}, ${span.duration}${unit}`}
      accessibilityState={{ selected: active }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: active ? colors.raised : 'transparent',
        ...NO_OUTLINE,
      }}
    >
      <View ref={slot<View>('row-header', { value: span.id })} style={{ width: 130, paddingLeft: (span.depth ?? 0) * 12 }}>
        <RNText style={bodyTextStyle(colors)} numberOfLines={1}>
          {span.label}
        </RNText>
      </View>
      <View
        ref={slot<View>('cell', { value: span.id })}
        style={{ flex: 1, height: 14, borderRadius: 4, backgroundColor: colors.raised, position: 'relative', overflow: 'hidden' }}
      >
        <View
          ref={slot<View>('bar', { value: span.id })}
          style={{
            position: 'absolute',
            left: `${leftPct}%`,
            width: `${widthPct}%`,
            top: 0,
            bottom: 0,
            borderRadius: 4,
            backgroundColor: span.color ?? colors.accent,
          }}
        />
      </View>
      <RNText style={{ ...bodyTextStyle(colors, true), width: 54, textAlign: 'right' }}>{`${span.duration}${unit}`}</RNText>
    </Pressable>
  );
}

export function Waterfall(props: WaterfallProps): React.ReactElement {
  const [internal, setInternal] = useState<string | null>(props.defaultValue ?? null);
  const selected = props.value !== undefined ? props.value : internal;
  const unit = props.unit ?? 'ms';
  const colors = useUiColors(props.dark);
  const total = useMemo(() => {
    if (props.totalDuration && props.totalDuration > 0) return props.totalDuration;
    return Math.max(
      1,
      props.spans.reduce((acc, span) => Math.max(acc, span.start + span.duration), 1),
    );
  }, [props.spans, props.totalDuration]);

  const select = (id: string): void => {
    if (props.value === undefined) setInternal(id);
    props.onValueChange?.(id);
  };

  const sdkOptions = useMemo(() => ({ value: selected }), [selected]);
  const sdk = useSdk('waterfall', sdkOptions);
  const action = useActions<View>('waterfall', [
    {
      name: 'setValue',
      read: () => selected ?? '',
      value: { type: 'string' },
      accepts: (v) => typeof v === 'string' && props.spans.some((s) => s.id === v),
      run: (v) => {
        if (typeof v === 'string') select(v);
      },
    },
  ]);

  return (
    <View
      ref={sdk.slot<View>('root', undefined, action)}
      accessibilityLabel={props.label ?? 'Trace waterfall'}
      {...accessibilityProps(props.accessibility)}
      style={[cardBoxStyle(colors), weightStyle(props.weight), props.style]}
    >
      <View
        ref={sdk.slot<View>('header-row')}
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.raised,
        }}
      >
        <RNText ref={sdk.slot<RNText>('column-header')} style={headingTextStyle(colors)}>
          Span
        </RNText>
        <RNText ref={sdk.slot<RNText>('axis')} style={bodyTextStyle(colors, true)}>
          {`0${unit} - ${total}${unit}`}
        </RNText>
      </View>
      {props.spans.map((span) => (
        <WaterfallRow
          key={span.id}
          span={span}
          total={total}
          unit={unit}
          active={selected === span.id}
          colors={colors}
          slot={sdk.slot}
          onSelect={() => {
            select(span.id);
          }}
        />
      ))}
    </View>
  );
}
