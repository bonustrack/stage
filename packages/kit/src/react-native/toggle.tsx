import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, pillButtonStyle, useUiColors } from './ui-styles';

export interface ToggleProps extends A2uiCommonProps {
  label: string;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

export function Toggle(props: ToggleProps): React.ReactElement {
  const { label, pressed, defaultPressed = false, onPressedChange, disabled = false, dark, style, weight, accessibility } = props;
  const [internal, setInternal] = useState(defaultPressed);
  const current = pressed ?? internal;
  const colors = useUiColors(dark);

  const commit = (next: boolean): void => {
    if (disabled) return;
    if (pressed === undefined) setInternal(next);
    onPressedChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      pressed: current,
      disabled,
      onPressedChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [current, disabled],
  );
  const sdk = useSdk('toggle', sdkOptions);
  const action = useActions<View>(
    'toggle',
    disabled
      ? []
      : [
          {
            name: 'setPressed',
            read: () => current,
            reversible: pressed === undefined && !onPressedChange,
            value: { type: 'boolean' },
            run: (next) => {
              if (typeof next === 'boolean' && next !== current) commit(next);
            },
          },
        ],
  );

  return (
    <Pressable
      ref={sdk.slot<View>('root', undefined, action)}
      disabled={disabled}
      onPress={() => {
        commit(!current);
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: current, disabled }}
      {...accessibilityProps(accessibility)}
      style={[pillButtonStyle(colors, current, disabled), weightStyle(weight), style]}
    >
      <RNText style={{ ...bodyTextStyle(colors), color: current ? colors.accentText : colors.text }}>{label}</RNText>
    </Pressable>
  );
}

export interface ToggleGroupItem {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ToggleGroupProps extends A2uiCommonProps {
  items: readonly ToggleGroupItem[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

export function ToggleGroup(props: ToggleGroupProps): React.ReactElement {
  const { items, value, defaultValue = [], onValueChange, multiple = false, disabled = false, dark, style, weight, accessibility } = props;
  const [internal, setInternal] = useState<string[]>([...defaultValue]);
  const selected = value ?? internal;
  const sdk = useSdk(
    'toggle-group',
    useMemo(() => ({ value: [...selected], multiple, disabled }), [selected, multiple, disabled]),
  );

  const flip = (itemValue: string): void => {
    const exists = selected.includes(itemValue);
    const next = exists ? selected.filter((v) => v !== itemValue) : multiple ? [...selected, itemValue] : [itemValue];
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  return (
    <View
      ref={sdk.slot<View>('group')}
      {...accessibilityProps(accessibility)}
      style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, weightStyle(weight), style]}
    >
      {items.map((item) => (
        <Toggle
          key={item.value}
          label={item.label}
          pressed={selected.includes(item.value)}
          disabled={disabled || item.disabled}
          dark={dark}
          onPressedChange={() => {
            flip(item.value);
          }}
        />
      ))}
    </View>
  );
}
