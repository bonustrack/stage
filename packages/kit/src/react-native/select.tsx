import { useMemo, useRef, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, inputBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

export interface SelectProps extends A2uiCommonProps {
  options: readonly SelectOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  label?: string;
  clearable?: boolean;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function SelectDropdown({
  options,
  selected,
  colors,
  slot,
  onPick,
}: {
  options: readonly SelectOption[];
  selected: string | null;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  onPick: (val: string) => void;
}): React.ReactElement {
  return (
    <View ref={slot<View>('content')} style={[cardBoxStyle(colors), { paddingVertical: 4 }]}>
      <View ref={slot<View>('viewport')}>
        {options.map((opt) => {
          const active = opt.value === selected;
          const blocked = opt.disabled === true;
          return (
            <Pressable
              key={opt.value}
              ref={slot<View>('item', { value: opt.value, disabled: blocked })}
              disabled={blocked}
              onPress={() => {
                onPick(opt.value);
              }}
              accessibilityRole="menuitem"
              accessibilityLabel={opt.label}
              accessibilityState={{ selected: active, disabled: blocked }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 12,
                paddingVertical: 9,
                backgroundColor: active ? colors.raised : 'transparent',
                opacity: blocked ? 0.45 : 1,
                ...NO_OUTLINE,
              }}
            >
              <RNText style={bodyTextStyle(colors)}>{opt.label}</RNText>
              {active ? <Icon name="check" size={14} color={colors.accent} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function SelectTrigger({
  currentLabel,
  placeholder,
  label,
  open,
  disabled,
  showClear,
  colors,
  slot,
  action,
  onToggle,
  onClear,
}: {
  currentLabel?: string;
  placeholder: string;
  label: string;
  open: boolean;
  disabled: boolean;
  showClear: boolean;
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
        <RNText ref={slot<RNText>('value')} style={bodyTextStyle(colors, !currentLabel)}>
          {currentLabel ?? placeholder}
        </RNText>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={15} color={colors.sub} />
      </Pressable>
      {showClear ? (
        <Pressable onPress={onClear} accessibilityRole="button" accessibilityLabel="Clear selection" style={{ padding: 2, ...NO_OUTLINE }}>
          <Icon name="close" size={14} color={colors.sub} />
        </Pressable>
      ) : null}
    </View>
  );
}

function canClearSelect(clearable: boolean | undefined, selected: string | null, disabled: boolean): boolean {
  return Boolean(clearable && selected && !disabled);
}

export function Select(props: SelectProps): React.ReactElement {
  const [internal, setInternal] = useState<string | null>(props.defaultValue ?? null);
  const [open, setOpen] = useState(false);
  const sdkEventAt = useRef(0);
  const selected = props.value === undefined ? internal : props.value;
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);
  const currentOption = props.options.find((opt) => opt.value === selected);

  const commit = (next: string | null): void => {
    if (disabled) return;
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
    setOpen(false);
  };

  const sdkOptions = useMemo(
    () => ({
      value: selected,
      open,
      disabled,
      onValueChange(next: string | null, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
      onOpenChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) {
          sdkEventAt.current = Date.now();
          setOpen(next);
        }
      },
    }),
    [selected, open, disabled],
  );
  const sdk = useSdk('select', sdkOptions);
  const selectAction = useActions<View>(
    'select',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            read: () => selected ?? '',
            value: { type: 'string' },
            accepts: (v) => v === '' || (typeof v === 'string' && props.options.some((opt) => opt.value === v && !opt.disabled)),
            run: (v) => {
              if (typeof v === 'string') commit(v === '' ? null : v);
            },
          },
        ],
  );
  const placeholder = props.placeholder ?? 'Select an option';

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(props.accessibility)}
      style={[{ gap: 6 }, weightStyle(props.weight), props.style]}
    >
      <SelectTrigger
        currentLabel={currentOption?.label}
        placeholder={placeholder}
        label={props.label ?? placeholder}
        open={open}
        disabled={disabled}
        showClear={canClearSelect(props.clearable, selected, disabled)}
        colors={colors}
        slot={sdk.slot}
        action={selectAction}
        onToggle={() => {
          if (Date.now() - sdkEventAt.current < 100) return;
          setOpen((prev) => !prev);
        }}
        onClear={() => {
          commit(null);
        }}
      />
      {open ? <SelectDropdown options={props.options} selected={selected} colors={colors} slot={sdk.slot} onPick={commit} /> : null}
    </View>
  );
}
