import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, inputBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface TimeParts {
  hour: number;
  minute: number;
  second?: number;
}

export interface TimeInputProps extends A2uiCommonProps {
  value?: TimeParts | null;
  defaultValue?: TimeParts | null;
  onValueChange?: (value: TimeParts | null) => void;
  showSeconds?: boolean;
  label?: string;
  disabled?: boolean;
  readOnly?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

const DEFAULT_TIME: TimeParts = { hour: 9, minute: 0, second: 0 };

function clampTime(parts: TimeParts): TimeParts {
  return {
    hour: ((parts.hour % 24) + 24) % 24,
    minute: ((parts.minute % 60) + 60) % 60,
    second: parts.second === undefined ? undefined : ((parts.second % 60) + 60) % 60,
  };
}

function formatTime(parts: TimeParts | null, showSeconds: boolean): string {
  if (!parts) return '';
  const hh = String(parts.hour).padStart(2, '0');
  const mm = String(parts.minute).padStart(2, '0');
  return showSeconds ? `${hh}:${mm}:${String(parts.second ?? 0).padStart(2, '0')}` : `${hh}:${mm}`;
}

function parseTime(raw: string): TimeParts | null {
  const m = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(raw.trim());
  if (!m) return null;
  return clampTime({ hour: Number(m[1]), minute: Number(m[2]), second: m[3] ? Number(m[3]) : undefined });
}

function nextTimePart(base: TimeParts, kind: 'hour' | 'minute' | 'second'): TimeParts {
  if (kind === 'hour') return { ...base, hour: (base.hour + 1) % 24 };
  if (kind === 'minute') return { ...base, minute: (base.minute + 5) % 60 };
  return { ...base, second: ((base.second ?? 0) + 5) % 60 };
}

function TimeSegment({
  kind,
  text,
  disabled,
  colors,
  slot,
  onStep,
}: {
  kind: 'hour' | 'minute' | 'second';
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

export function TimeInput(props: TimeInputProps): React.ReactElement {
  const [internal, setInternal] = useState<TimeParts | null>(props.defaultValue === undefined ? DEFAULT_TIME : props.defaultValue);
  const current = props.value !== undefined ? props.value : internal;
  const disabled = props.disabled === true;
  const locked = disabled || props.readOnly === true;
  const showSeconds = props.showSeconds === true;
  const colors = useUiColors(props.dark);

  const commit = (next: TimeParts | null): void => {
    if (locked) return;
    const clean = next ? clampTime(next) : null;
    if (props.value === undefined) setInternal(clean);
    props.onValueChange?.(clean);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      granularity: showSeconds ? 'second' : 'minute',
      disabled,
      readOnly: props.readOnly === true,
      onValueChange(next: TimeParts | null, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [current, showSeconds, disabled, props.readOnly],
  );
  const sdk = useSdk('time-input', sdkOptions);
  const timeAction = useActions<View>(
    'time-input',
    locked
      ? []
      : [
          {
            name: 'setValue',
            read: () => formatTime(current, showSeconds),
            value: { type: 'string', maxLength: 8 },
            accepts: (v) => typeof v === 'string' && parseTime(v) !== null,
            run: (v) => {
              if (typeof v === 'string') commit(parseTime(v));
            },
          },
        ],
  );
  const [hourText, minuteText, secondText]: [string, string, string] = current
    ? [String(current.hour).padStart(2, '0'), String(current.minute).padStart(2, '0'), String(current.second ?? 0).padStart(2, '0')]
    : ['HH', 'MM', 'SS'];

  return (
    <View
      ref={sdk.slot<View>('root', undefined, timeAction)}
      accessibilityLabel={props.label ?? 'Time'}
      {...accessibilityProps(props.accessibility)}
      style={[
        inputBoxStyle(colors, disabled),
        { flexDirection: 'row', alignItems: 'center', gap: 2 },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      <TimeSegment
        kind="hour"
        text={hourText}
        disabled={locked}
        colors={colors}
        slot={sdk.slot}
        onStep={() => {
          commit(nextTimePart(current ?? DEFAULT_TIME, 'hour'));
        }}
      />
      <RNText style={bodyTextStyle(colors, true)}>:</RNText>
      <TimeSegment
        kind="minute"
        text={minuteText}
        disabled={locked}
        colors={colors}
        slot={sdk.slot}
        onStep={() => {
          commit(nextTimePart(current ?? DEFAULT_TIME, 'minute'));
        }}
      />
      {showSeconds ? (
        <>
          <RNText style={bodyTextStyle(colors, true)}>:</RNText>
          <TimeSegment
            kind="second"
            text={secondText}
            disabled={locked}
            colors={colors}
            slot={sdk.slot}
            onStep={() => {
              commit(nextTimePart(current ?? DEFAULT_TIME, 'second'));
            }}
          />
        </>
      ) : null}
    </View>
  );
}
