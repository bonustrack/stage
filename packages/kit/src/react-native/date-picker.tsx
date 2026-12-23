import { useMemo, useRef, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Calendar } from './calendar';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, inputBoxStyle, NO_OUTLINE, pillButtonStyle, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface DatePickerPreset {
  label: string;
  value: string;
}

export interface DatePickerProps extends A2uiCommonProps {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (isoDate: string | null) => void;
  placeholder?: string;
  label?: string;
  presets?: readonly DatePickerPreset[];
  clearable?: boolean;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function DatePickerPopup({
  presets,
  selected,
  disabled,
  dark,
  colors,
  slot,
  commit,
}: {
  presets?: readonly DatePickerPreset[];
  selected: string | null;
  disabled: boolean;
  dark?: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  commit: (next: string | null) => void;
}): React.ReactElement {
  return (
    <View ref={slot<View>('content')} style={{ gap: 8 }}>
      {presets?.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {presets.map((preset) => (
            <Pressable
              key={preset.label}
              ref={slot<View>('preset')}
              onPress={() => {
                commit(preset.value);
              }}
              accessibilityRole="button"
              accessibilityLabel={preset.label}
              style={pillButtonStyle(colors, selected === preset.value)}
            >
              <RNText style={{ ...bodyTextStyle(colors), color: selected === preset.value ? colors.accentText : colors.text }}>
                {preset.label}
              </RNText>
            </Pressable>
          ))}
        </View>
      ) : null}
      <Calendar value={selected} onValueChange={commit} disabled={disabled} dark={dark} />
    </View>
  );
}

function DatePickerHeader({
  selected,
  placeholder,
  label,
  open,
  disabled,
  clearable,
  colors,
  slot,
  action,
  onToggle,
  onClear,
}: {
  selected: string | null;
  placeholder: string;
  label: string;
  open: boolean;
  disabled: boolean;
  clearable: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  action: ReturnType<typeof useActions<View>>;
  onToggle: () => void;
  onClear: () => void;
}): React.ReactElement {
  return (
    <View style={[inputBoxStyle(colors, disabled), { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
      <Pressable
        ref={slot<View>('trigger', undefined, action)}
        disabled={disabled}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open, disabled }}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...NO_OUTLINE }}
      >
        <RNText style={bodyTextStyle(colors, !selected)}>{selected ?? placeholder}</RNText>
        <Icon name="calendar" size={16} color={colors.sub} />
      </Pressable>
      {clearable && selected && !disabled ? (
        <Pressable
          ref={slot<View>('clear')}
          onPress={onClear}
          accessibilityRole="button"
          accessibilityLabel="Clear date"
          style={{ padding: 2, ...NO_OUTLINE }}
        >
          <Icon name="close" size={14} color={colors.sub} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function DatePicker(props: DatePickerProps): React.ReactElement {
  const [internal, setInternal] = useState<string | null>(props.defaultValue ?? null);
  const [open, setOpen] = useState(false);
  const sdkEventAt = useRef(0);
  const selected = props.value !== undefined ? props.value : internal;
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);

  const commit = (next: string | null): void => {
    if (disabled) return;
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
    if (next !== null) setOpen(false);
  };

  const sdkOptions = useMemo(
    () => ({
      open,
      disabled,
      onOpenChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) {
          sdkEventAt.current = Date.now();
          setOpen(next);
        }
      },
    }),
    [open, disabled],
  );
  const sdk = useSdk('date-picker', sdkOptions);
  const pickerAction = useActions<View>(
    'date-picker',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            read: () => selected ?? '',
            value: { type: 'string', maxLength: 10 },
            accepts: (v) => v === '' || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)),
            run: (v) => {
              if (typeof v === 'string') commit(v === '' ? null : v);
            },
          },
        ],
  );

  return (
    <View {...accessibilityProps(props.accessibility)} style={[{ gap: 8 }, weightStyle(props.weight), props.style]}>
      <DatePickerHeader
        selected={selected}
        placeholder={props.placeholder ?? 'Select date'}
        label={props.label ?? 'Date picker'}
        open={open}
        disabled={disabled}
        clearable={props.clearable !== false}
        colors={colors}
        slot={sdk.slot}
        action={pickerAction}
        onToggle={() => {
          if (Date.now() - sdkEventAt.current < 100) return;
          setOpen((prev) => !prev);
        }}
        onClear={() => {
          commit(null);
        }}
      />
      {open ? (
        <DatePickerPopup
          presets={props.presets}
          selected={selected}
          disabled={disabled}
          dark={props.dark}
          colors={colors}
          slot={sdk.slot}
          commit={commit}
        />
      ) : null}
    </View>
  );
}
