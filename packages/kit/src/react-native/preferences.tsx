import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, pillButtonStyle, useUiColors } from './ui-styles';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

export interface PreferencesProps extends A2uiCommonProps {
  value?: ColorSchemePreference;
  defaultValue?: ColorSchemePreference;
  onValueChange?: (value: ColorSchemePreference) => void;
  documentElement?: boolean;
  label?: string;
  children?: ReactNode;
  dark?: boolean;
  style?: ViewStyle;
}

const SCHEMES: readonly ColorSchemePreference[] = ['system', 'light', 'dark'];

export function Preferences(props: PreferencesProps): React.ReactElement {
  const {
    value,
    defaultValue = 'system',
    onValueChange,
    documentElement = false,
    label = 'Appearance',
    children,
    dark,
    style,
    weight,
    accessibility,
  } = props;
  const [internal, setInternal] = useState<ColorSchemePreference>(defaultValue);
  const current = value ?? internal;
  const colors = useUiColors(dark);

  const select = (next: ColorSchemePreference): void => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const sdkOptions = useMemo(() => ({ value: current, documentElement, onValueChange: select }), [current, documentElement]);
  const sdk = useSdk('preferences', sdkOptions);
  const groupAction = useActions<View>('preferences', [
    {
      name: 'setColorScheme',
      read: () => current,
      value: { type: 'string' },
      accepts: (next) => next === 'system' || next === 'light' || next === 'dark',
      run: (next) => {
        if (next === 'system' || next === 'light' || next === 'dark') select(next);
      },
    },
  ]);

  return (
    <View
      ref={sdk.slot<View>('root', undefined, groupAction)}
      accessibilityLabel={label}
      {...accessibilityProps(accessibility)}
      style={[cardBoxStyle(colors), { padding: 12, gap: 10 }, weightStyle(weight), style]}
    >
      <RNText style={headingTextStyle(colors)}>{label}</RNText>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {SCHEMES.map((option) => {
          const active = option === current;
          return (
            <Pressable
              key={option}
              onPress={() => {
                select(option);
              }}
              accessibilityRole="radio"
              accessibilityLabel={option}
              accessibilityState={{ checked: active }}
              aria-checked={active}
              style={pillButtonStyle(colors, active)}
            >
              <RNText style={{ ...bodyTextStyle(colors), color: active ? colors.accentText : colors.text, textTransform: 'capitalize' }}>
                {option}
              </RNText>
            </Pressable>
          );
        })}
      </View>
      {children}
    </View>
  );
}
