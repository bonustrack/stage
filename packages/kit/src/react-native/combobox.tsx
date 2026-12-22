import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, TextInput, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, inputBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ComboboxProps extends A2uiCommonProps {
  options: readonly ComboboxOption[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  placeholder?: string;
  emptyText?: string;
  label?: string;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function ComboboxList({
  filtered,
  selected,
  emptyText,
  colors,
  slot,
  onPick,
}: {
  filtered: readonly ComboboxOption[];
  selected: string | null;
  emptyText: string;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  onPick: (opt: ComboboxOption) => void;
}): React.ReactElement {
  return (
    <View ref={slot<View>('content')} style={[cardBoxStyle(colors), { paddingVertical: 4 }]}>
      <View ref={slot<View>('list')}>
        {filtered.length === 0 ? (
          <View style={{ padding: 12 }}>
            <RNText style={bodyTextStyle(colors, true)}>{emptyText}</RNText>
          </View>
        ) : (
          filtered.map((opt) => {
            const active = opt.value === selected;
            const blocked = opt.disabled === true;
            return (
              <Pressable
                key={opt.value}
                ref={slot<View>('item', { value: opt.value, disabled: blocked })}
                disabled={blocked}
                onPress={() => {
                  onPick(opt);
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
          })
        )}
      </View>
    </View>
  );
}

function ComboboxField({
  query,
  open,
  disabled,
  placeholder,
  label,
  colors,
  slot,
  action,
  onFocus,
  onChange,
  onToggle,
}: {
  query: string;
  open: boolean;
  disabled: boolean;
  placeholder: string;
  label: string;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  action: ReturnType<typeof useActions<TextInput>>;
  onFocus: () => void;
  onChange: (text: string) => void;
  onToggle: () => void;
}): React.ReactElement {
  return (
    <View style={[inputBoxStyle(colors, disabled), { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
      <TextInput
        ref={slot<TextInput>('input', undefined, action)}
        value={query}
        onFocus={onFocus}
        onChangeText={onChange}
        editable={!disabled}
        placeholder={placeholder}
        placeholderTextColor={colors.sub}
        accessibilityLabel={label}
        style={[{ flex: 1, padding: 0, margin: 0, ...NO_OUTLINE }, bodyTextStyle(colors)]}
      />
      <Pressable
        disabled={disabled}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel="Toggle options"
        style={{ padding: 2, ...NO_OUTLINE }}
      >
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={15} color={colors.sub} />
      </Pressable>
    </View>
  );
}

function findOptionLabel(options: readonly ComboboxOption[], value: string | null): string {
  return options.find((opt) => opt.value === value)?.label ?? '';
}

export function Combobox(props: ComboboxProps): React.ReactElement {
  const [internal, setInternal] = useState<string | null>(props.defaultValue ?? null);
  const selected = props.value === undefined ? internal : props.value;
  const [query, setQuery] = useState(() => findOptionLabel(props.options, selected));
  const [open, setOpen] = useState(false);
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);

  const commit = (next: string | null, nextLabel: string): void => {
    if (disabled) return;
    if (props.value === undefined) setInternal(next);
    setQuery(nextLabel);
    setOpen(false);
    props.onValueChange?.(next);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? props.options.filter((opt) => opt.label.toLowerCase().includes(q)) : props.options;
  }, [props.options, query]);

  const sdkOptions = useMemo(
    () => ({
      value: selected,
      query,
      open,
      disabled,
      onOpenChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) setOpen(next);
      },
    }),
    [selected, query, open, disabled],
  );
  const sdk = useSdk('combobox', sdkOptions);
  const comboAction = useActions<TextInput>(
    'combobox',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            read: () => selected ?? '',
            value: { type: 'string' },
            accepts: (v) => typeof v === 'string' && props.options.some((opt) => opt.value === v && !opt.disabled),
            run: (v) => {
              const found = props.options.find((opt) => opt.value === v);
              if (found) commit(found.value, found.label);
            },
          },
        ],
  );
  const placeholder = props.placeholder ?? 'Search options...';

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(props.accessibility)}
      style={[{ gap: 6 }, weightStyle(props.weight), props.style]}
    >
      <ComboboxField
        query={query}
        open={open}
        disabled={disabled}
        placeholder={placeholder}
        label={props.label ?? placeholder}
        colors={colors}
        slot={sdk.slot}
        action={comboAction}
        onFocus={() => {
          setOpen(true);
        }}
        onChange={(text) => {
          setQuery(text);
          setOpen(true);
        }}
        onToggle={() => {
          setOpen((prev) => !prev);
        }}
      />
      {open ? (
        <ComboboxList
          filtered={filtered}
          selected={selected}
          emptyText={props.emptyText ?? 'No matching options'}
          colors={colors}
          slot={sdk.slot}
          onPick={(opt) => {
            commit(opt.value, opt.label);
          }}
        />
      ) : null}
    </View>
  );
}
