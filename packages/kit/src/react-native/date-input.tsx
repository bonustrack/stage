import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, inputBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface DateInputProps extends A2uiCommonProps {
  value?: DateParts | null;
  defaultValue?: DateParts | null;
  onValueChange?: (value: DateParts | null) => void;
  label?: string;
  disabled?: boolean;
  readOnly?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

const DEFAULT_DATE: DateParts = { year: 2026, month: 1, day: 1 };

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function clampDate(parts: DateParts): DateParts {
  const year = Math.max(1900, Math.min(2100, parts.year));
  const month = Math.max(1, Math.min(12, parts.month));
  const day = Math.max(1, Math.min(daysInMonth(year, month), parts.day));
  return { year, month, day };
}

function formatIso(parts: DateParts | null): string {
  if (!parts) return '';
  return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

function parseIso(raw: string): DateParts | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  return clampDate({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) });
}

function nextDatePart(base: DateParts, kind: 'year' | 'month' | 'day'): DateParts {
  if (kind === 'year') return { ...base, year: base.year + 1 };
  if (kind === 'month') return { ...base, month: (base.month % 12) + 1 };
  return { ...base, day: (base.day % daysInMonth(base.year, base.month)) + 1 };
}

function SegmentButton({
  kind,
  text,
  disabled,
  colors,
  slot,
  onStep,
}: {
  kind: 'year' | 'month' | 'day';
  text: string;
  disabled: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  onStep: () => void;
}): React.ReactElement {
  return (
    <Pressable
      ref={slot<View>('segment', { kind })}
      disabled={disabled}
      onPress={onStep}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${kind}`}
      style={{ paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4, ...NO_OUTLINE }}
    >
      <RNText style={bodyTextStyle(colors)}>{text}</RNText>
    </Pressable>
  );
}

export function DateInput(props: DateInputProps): React.ReactElement {
  const [internal, setInternal] = useState<DateParts | null>(props.defaultValue === undefined ? DEFAULT_DATE : props.defaultValue);
  const current = props.value !== undefined ? props.value : internal;
  const disabled = props.disabled === true;
  const readOnly = props.readOnly === true;
  const locked = disabled || readOnly;
  const colors = useUiColors(props.dark);

  const commit = (next: DateParts | null): void => {
    if (locked) return;
    const clean = next ? clampDate(next) : null;
    if (props.value === undefined) setInternal(clean);
    props.onValueChange?.(clean);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      disabled,
      readOnly,
      onValueChange(next: DateParts | null, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [current, disabled, readOnly],
  );
  const sdk = useSdk('date-input', sdkOptions);
  const dateAction = useActions<View>(
    'date-input',
    locked
      ? []
      : [
          {
            name: 'setValue',
            read: () => formatIso(current),
            value: { type: 'string', maxLength: 10 },
            accepts: (v) => typeof v === 'string' && parseIso(v) !== null,
            run: (v) => {
              if (typeof v === 'string') commit(parseIso(v));
            },
          },
        ],
  );
  const [yearText, monthText, dayText]: [string, string, string] = current
    ? [String(current.year).padStart(4, '0'), String(current.month).padStart(2, '0'), String(current.day).padStart(2, '0')]
    : ['YYYY', 'MM', 'DD'];

  return (
    <View
      ref={sdk.slot<View>('root', undefined, dateAction)}
      accessibilityLabel={props.label ?? 'Date'}
      {...accessibilityProps(props.accessibility)}
      style={[
        inputBoxStyle(colors, disabled),
        { flexDirection: 'row', alignItems: 'center', gap: 2 },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      <SegmentButton
        kind="year"
        text={yearText}
        disabled={locked}
        colors={colors}
        slot={sdk.slot}
        onStep={() => {
          commit(nextDatePart(current ?? DEFAULT_DATE, 'year'));
        }}
      />
      <RNText style={bodyTextStyle(colors, true)}>-</RNText>
      <SegmentButton
        kind="month"
        text={monthText}
        disabled={locked}
        colors={colors}
        slot={sdk.slot}
        onStep={() => {
          commit(nextDatePart(current ?? DEFAULT_DATE, 'month'));
        }}
      />
      <RNText style={bodyTextStyle(colors, true)}>-</RNText>
      <SegmentButton
        kind="day"
        text={dayText}
        disabled={locked}
        colors={colors}
        slot={sdk.slot}
        onStep={() => {
          commit(nextDatePart(current ?? DEFAULT_DATE, 'day'));
        }}
      />
    </View>
  );
}
