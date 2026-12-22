import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface CalendarProps extends A2uiCommonProps {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (isoDate: string) => void;
  month?: { year: number; month: number };
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function parseDateIso(iso: string | null | undefined): { year: number; month: number; day: number } {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  if (m) return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

function isoOf(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function monthWeeks(year: number, month: number): (number | null)[][] {
  const firstDow = new Date(year, month - 1, 1).getDay();
  const total = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = Array.from({ length: firstDow }, () => null);
  for (let d = 1; d <= total; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

function shiftMonth(view: { year: number; month: number }, delta: number): { year: number; month: number } {
  const total = view.year * 12 + (view.month - 1) + delta;
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

function CalendarGrid({
  activeView,
  selected,
  disabled,
  colors,
  slot,
  pick,
}: {
  activeView: { year: number; month: number };
  selected: string | null;
  disabled: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  pick: (iso: string) => void;
}): React.ReactElement {
  const weeks = monthWeeks(activeView.year, activeView.month);
  return (
    <View ref={slot<View>('grid')} style={{ gap: 4 }}>
      <View ref={slot<View>('weekdays')} style={{ flexDirection: 'row' }}>
        {WEEKDAYS.map((wd) => (
          <View key={wd} ref={slot<View>('weekday')} style={{ flex: 1, alignItems: 'center', paddingVertical: 4 }}>
            <RNText style={bodyTextStyle(colors, true)}>{wd}</RNText>
          </View>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} ref={slot<View>('week')} style={{ flexDirection: 'row', gap: 2 }}>
          {week.map((day, di) => {
            if (day === null) return <View key={`e-${di}`} style={{ flex: 1, height: 32 }} />;
            const iso = isoOf(activeView.year, activeView.month, day);
            const isSelected = selected === iso;
            return (
              <Pressable
                key={iso}
                ref={slot<View>('day', { date: { year: activeView.year, month: activeView.month, day } })}
                disabled={disabled}
                onPress={() => {
                  pick(iso);
                }}
                accessibilityRole="button"
                accessibilityLabel={iso}
                accessibilityState={{ selected: isSelected, disabled }}
                style={{
                  flex: 1,
                  height: 32,
                  borderRadius: 6,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isSelected ? colors.accent : 'transparent',
                  ...NO_OUTLINE,
                }}
              >
                <RNText style={{ ...bodyTextStyle(colors), color: isSelected ? colors.accentText : colors.text }}>{day}</RNText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function Calendar(props: CalendarProps): React.ReactElement {
  const { value, defaultValue = null, onValueChange, month, disabled = false, dark, style, weight, accessibility } = props;
  const [internal, setInternal] = useState<string | null>(defaultValue);
  const selected = value !== undefined ? value : internal;
  const seed = parseDateIso(selected);
  const [view, setView] = useState(month ?? { year: seed.year, month: seed.month });
  const activeView = month ?? view;
  const colors = useUiColors(dark);

  const pick = (iso: string): void => {
    if (disabled) return;
    if (value === undefined) setInternal(iso);
    onValueChange?.(iso);
  };

  const sdkOptions = useMemo(
    () => ({ value: selected ? parseDateIso(selected) : null, month: activeView, disabled }),
    [selected, activeView, disabled],
  );
  const sdk = useSdk('calendar', sdkOptions);
  const calAction = useActions<View>(
    'calendar',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            read: () => selected ?? '',
            value: { type: 'string', maxLength: 10 },
            accepts: (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v),
            run: (v) => {
              if (typeof v === 'string') pick(v);
            },
          },
        ],
  );

  return (
    <View
      ref={sdk.slot<View>('root', undefined, calAction)}
      {...accessibilityProps(accessibility)}
      style={[cardBoxStyle(colors), { padding: 12, gap: 10 }, weightStyle(weight), style]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable
          ref={sdk.slot<View>('previous')}
          disabled={disabled}
          onPress={() => {
            setView((prev) => shiftMonth(prev, -1));
          }}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          style={{ padding: 6, ...NO_OUTLINE }}
        >
          <Icon name="chevronLeft" size={16} color={colors.text} />
        </Pressable>
        <RNText ref={sdk.slot<RNText>('heading')} style={headingTextStyle(colors)}>
          {`${MONTHS[activeView.month - 1] ?? ''} ${activeView.year}`}
        </RNText>
        <Pressable
          ref={sdk.slot<View>('next')}
          disabled={disabled}
          onPress={() => {
            setView((prev) => shiftMonth(prev, 1));
          }}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          style={{ padding: 6, ...NO_OUTLINE }}
        >
          <Icon name="chevronRight" size={16} color={colors.text} />
        </Pressable>
      </View>
      <CalendarGrid activeView={activeView} selected={selected} disabled={disabled} colors={colors} slot={sdk.slot} pick={pick} />
    </View>
  );
}
