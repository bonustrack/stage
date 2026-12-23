import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, TextInput, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, inputBoxStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface TriggerSuggestion {
  value: string;
  label: string;
}

export interface TriggerMenuProps extends A2uiCommonProps {
  trigger?: string;
  suggestions: readonly TriggerSuggestion[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function activeTriggerQuery(text: string, trigger: string): string | null {
  const idx = text.lastIndexOf(trigger);
  if (idx < 0) return null;
  const tail = text.slice(idx + trigger.length);
  if (/\s/.test(tail)) return null;
  return tail;
}

export function TriggerMenu(props: TriggerMenuProps): React.ReactElement {
  const trigger = props.trigger ?? '@';
  const [internal, setInternal] = useState(props.defaultValue ?? '');
  const current = props.value ?? internal;
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);

  const commit = (next: string): void => {
    if (disabled) return;
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
  };

  const tokenQuery = activeTriggerQuery(current, trigger);
  const matches = useMemo(() => {
    if (tokenQuery === null) return [];
    const q = tokenQuery.toLowerCase();
    return props.suggestions.filter((item) => item.label.toLowerCase().includes(q) || item.value.toLowerCase().includes(q));
  }, [props.suggestions, tokenQuery]);

  const insert = (item: TriggerSuggestion): void => {
    const idx = current.lastIndexOf(trigger);
    const prefix = idx >= 0 ? current.slice(0, idx) : current;
    commit(`${prefix}${trigger}${item.value} `);
  };

  const sdkOptions = useMemo(() => ({ open: matches.length > 0 }), [matches.length]);
  const sdk = useSdk('trigger-menu', sdkOptions);
  const inputAction = useActions<TextInput>(
    'trigger-menu',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            field: { label: props.label, invalid: false },
            read: () => current,
            value: { type: 'string', maxLength: 1024 },
            run: (v) => {
              if (typeof v === 'string') commit(v);
            },
          },
        ],
  );

  return (
    <View {...accessibilityProps(props.accessibility)} style={[{ gap: 6 }, weightStyle(props.weight), props.style]}>
      <TextInput
        ref={sdk.slot<TextInput>('input', undefined, inputAction)}
        value={current}
        onChangeText={commit}
        editable={!disabled}
        placeholder={props.placeholder ?? `Type ${trigger} to mention...`}
        placeholderTextColor={colors.sub}
        accessibilityLabel={props.label ?? 'Trigger menu input'}
        style={[inputBoxStyle(colors, disabled), bodyTextStyle(colors)]}
      />
      {matches.length > 0 ? (
        <View ref={sdk.slot<View>('content')} style={[cardBoxStyle(colors), { paddingVertical: 4 }]}>
          <View ref={sdk.slot<View>('list')}>
            {matches.map((item) => (
              <Pressable
                key={item.value}
                ref={sdk.slot<View>('item', { value: item.value })}
                onPress={() => {
                  insert(item);
                }}
                accessibilityRole="menuitem"
                accessibilityLabel={item.label}
                style={{ paddingHorizontal: 12, paddingVertical: 8, ...NO_OUTLINE }}
              >
                <RNText style={bodyTextStyle(colors)}>{`${trigger}${item.label}`}</RNText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
