import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface ListboxOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface ListboxProps extends A2uiCommonProps {
  options: readonly ListboxOption[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function toggleSelection(current: readonly string[], target: string, multiple: boolean): string[] {
  if (!multiple) return [target];
  return current.includes(target) ? current.filter((v) => v !== target) : [...current, target];
}

export function Listbox(props: ListboxProps): React.ReactElement {
  const [internal, setInternal] = useState<string[]>([...(props.defaultValue ?? [])]);
  const selected = props.value ?? internal;
  const multiple = props.multiple === true;
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);

  const commit = (next: string[]): void => {
    if (disabled) return;
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      value: multiple ? [...selected] : (selected[0] ?? null),
      multiple,
      disabled,
      onValueChange(next: string | string[] | null, details: { event?: Event }) {
        if (!details.event?.isTrusted) return;
        commit(Array.isArray(next) ? next : next ? [next] : []);
      },
    }),
    [selected, multiple, disabled],
  );
  const sdk = useSdk('listbox', sdkOptions);
  const listAction = useActions<View>(
    'listbox',
    disabled
      ? []
      : [
          {
            name: 'setValue',
            read: () => selected.join(','),
            value: { type: 'string' },
            accepts: (v) => typeof v === 'string' && props.options.some((opt) => opt.value === v && !opt.disabled),
            run: (v) => {
              if (typeof v === 'string') commit(toggleSelection(selected, v, multiple));
            },
          },
        ],
  );

  return (
    <View
      ref={sdk.slot<View>('root', undefined, listAction)}
      accessibilityLabel={props.label ?? 'Options'}
      {...accessibilityProps(props.accessibility)}
      style={[cardBoxStyle(colors), { paddingVertical: 4 }, weightStyle(props.weight), props.style]}
    >
      {props.options.map((option) => {
        const active = selected.includes(option.value);
        const blocked = disabled || option.disabled === true;
        return (
          <Pressable
            key={option.value}
            ref={sdk.slot<View>('item', { value: option.value, disabled: blocked })}
            disabled={blocked}
            onPress={() => {
              commit(toggleSelection(selected, option.value, multiple));
            }}
            accessibilityRole="menuitem"
            accessibilityLabel={option.label}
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
            <View style={{ flex: 1 }}>
              <RNText style={bodyTextStyle(colors)}>{option.label}</RNText>
              {option.description ? <RNText style={bodyTextStyle(colors, true)}>{option.description}</RNText> : null}
            </View>
            <View ref={sdk.slot<View>('item-indicator', { value: option.value })}>
              {active ? <Icon name="check" size={14} color={colors.accent} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
