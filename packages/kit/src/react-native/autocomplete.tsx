import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, TextInput, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, inputBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface AutocompleteProps extends A2uiCommonProps {
  suggestions: readonly string[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function SuggestionList({
  matches,
  colors,
  slot,
  onPick,
}: {
  matches: readonly string[];
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  onPick: (value: string) => void;
}): React.ReactElement {
  return (
    <View ref={slot<View>('content')} style={[cardBoxStyle(colors), { paddingVertical: 4 }]}>
      <View ref={slot<View>('list')}>
        {matches.map((suggestion) => (
          <Pressable
            key={suggestion}
            ref={slot<View>('item', { value: suggestion })}
            onPress={() => {
              onPick(suggestion);
            }}
            accessibilityRole="menuitem"
            accessibilityLabel={suggestion}
            style={{ paddingHorizontal: 12, paddingVertical: 9, ...NO_OUTLINE }}
          >
            <RNText ref={slot<RNText>('item-text', { value: suggestion })} style={bodyTextStyle(colors)}>
              {suggestion}
            </RNText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function AutocompleteClear({
  show,
  color,
  slot,
  onClear,
}: {
  show: boolean;
  color: string;
  slot: ReturnType<typeof useSdk>['slot'];
  onClear: () => void;
}): React.ReactElement | null {
  if (!show) return null;
  return (
    <Pressable
      ref={slot<View>('clear')}
      onPress={onClear}
      accessibilityRole="button"
      accessibilityLabel="Clear"
      style={{ padding: 2, ...NO_OUTLINE }}
    >
      <Icon name="close" size={14} color={color} />
    </Pressable>
  );
}

export function Autocomplete(props: AutocompleteProps): React.ReactElement {
  const [internal, setInternal] = useState(props.defaultValue ?? '');
  const [open, setOpen] = useState(false);
  const current = props.value ?? internal;
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);

  const commit = (next: string, closePopup = false): void => {
    if (disabled) return;
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
    if (closePopup) setOpen(false);
  };

  const matches = useMemo(() => {
    const q = current.trim().toLowerCase();
    return q ? props.suggestions.filter((item) => item.toLowerCase().includes(q)) : props.suggestions;
  }, [props.suggestions, current]);

  const sdkOptions = useMemo(
    () => ({
      value: current,
      open,
      disabled,
      onOpenChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) setOpen(next);
      },
    }),
    [current, open, disabled],
  );
  const sdk = useSdk('autocomplete', sdkOptions);
  const autoAction = useActions<TextInput>(
    'autocomplete',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            field: { label: props.label, invalid: false },
            read: () => current,
            value: { type: 'string', maxLength: 512 },
            run: (v) => {
              if (typeof v === 'string') commit(v, true);
            },
          },
        ],
  );

  return (
    <View {...accessibilityProps(props.accessibility)} style={[{ gap: 6 }, weightStyle(props.weight), props.style]}>
      <View style={[inputBoxStyle(colors, disabled), { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
        <TextInput
          ref={sdk.slot<TextInput>('input', undefined, autoAction)}
          value={current}
          onFocus={() => {
            setOpen(true);
          }}
          onChangeText={(text) => {
            commit(text, false);
            setOpen(true);
          }}
          editable={!disabled}
          placeholder={props.placeholder ?? 'Type to search...'}
          placeholderTextColor={colors.sub}
          accessibilityLabel={props.label ?? props.placeholder ?? 'Autocomplete'}
          style={[{ flex: 1, padding: 0, margin: 0, ...NO_OUTLINE }, bodyTextStyle(colors)]}
        />
        <AutocompleteClear
          show={current.length > 0 && !disabled}
          color={colors.sub}
          slot={sdk.slot}
          onClear={() => {
            commit('', false);
          }}
        />
      </View>
      {open && matches.length > 0 ? (
        <SuggestionList
          matches={matches}
          colors={colors}
          slot={sdk.slot}
          onPick={(suggestion) => {
            commit(suggestion, true);
          }}
        />
      ) : null}
    </View>
  );
}
