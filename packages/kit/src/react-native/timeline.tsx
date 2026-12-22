import { useMemo, type ReactNode } from 'react';
import { Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, headingTextStyle, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface TimelineItemData {
  id: string;
  title: string;
  time?: string;
  description?: ReactNode;
  status?: 'completed' | 'current' | 'upcoming';
}

export interface TimelineProps extends A2uiCommonProps {
  items: readonly TimelineItemData[];
  orientation?: 'vertical' | 'horizontal';
  dark?: boolean;
  style?: ViewStyle;
}

function markerColor(status: TimelineItemData['status'], colors: UiSurfaceColors): string {
  if (status === 'completed') return colors.success;
  if (status === 'current') return colors.accent;
  return colors.border;
}

function TimelineBody({
  item,
  padBottom,
  colors,
  slot,
}: {
  item: TimelineItemData;
  padBottom: number;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement {
  return (
    <View style={{ flex: 1, paddingBottom: padBottom, gap: 2 }}>
      {item.time ? (
        <RNText ref={slot<RNText>('time', { value: item.id })} style={bodyTextStyle(colors, true)}>
          {item.time}
        </RNText>
      ) : null}
      <RNText ref={slot<RNText>('title', { value: item.id })} style={headingTextStyle(colors)}>
        {item.title}
      </RNText>
      {item.description ? (
        <View ref={slot<View>('description', { value: item.id })}>
          {typeof item.description === 'string' ? (
            <RNText style={bodyTextStyle(colors, true)}>{item.description}</RNText>
          ) : (
            item.description
          )}
        </View>
      ) : null}
    </View>
  );
}

function TimelineRow({
  item,
  last,
  horizontal,
  colors,
  slot,
}: {
  item: TimelineItemData;
  last: boolean;
  horizontal: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement {
  const lineStyle: ViewStyle = horizontal
    ? { flex: 1, height: 2, backgroundColor: colors.border, marginLeft: 8 }
    : { width: 2, flex: 1, minHeight: 24, backgroundColor: colors.border, marginVertical: 4 };

  return (
    <View
      ref={slot<View>('item', { value: item.id })}
      style={{ flexDirection: horizontal ? 'column' : 'row', gap: 12, flex: horizontal ? 1 : undefined }}
    >
      <View style={{ alignItems: 'center', flexDirection: horizontal ? 'row' : 'column' }}>
        <View
          ref={slot<View>('marker', { value: item.id })}
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: markerColor(item.status, colors),
            marginTop: horizontal ? 0 : 4,
          }}
        />
        {last ? null : <View ref={slot<View>('connector', { value: item.id })} style={lineStyle} />}
      </View>
      <TimelineBody item={item} padBottom={last || horizontal ? 0 : 14} colors={colors} slot={slot} />
    </View>
  );
}

export function Timeline(props: TimelineProps): React.ReactElement {
  const { items, orientation = 'vertical', dark, style, weight, accessibility } = props;
  const colors = useUiColors(dark);
  const sdkOptions = useMemo(() => ({ orientation }), [orientation]);
  const sdk = useSdk('timeline', sdkOptions);
  const horizontal = orientation === 'horizontal';

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(accessibility)}
      style={[{ flexDirection: horizontal ? 'row' : 'column', gap: horizontal ? 16 : 0 }, weightStyle(weight), style]}
    >
      {items.map((item, index) => (
        <TimelineRow key={item.id} item={item} last={index === items.length - 1} horizontal={horizontal} colors={colors} slot={sdk.slot} />
      ))}
    </View>
  );
}
