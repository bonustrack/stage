import { useMemo, type ReactNode } from 'react';
import { Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, useUiColors } from './ui-styles';

export interface FieldProps extends A2uiCommonProps {
  label?: string;
  description?: string;
  error?: string;
  required?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  children: ReactNode;
  dark?: boolean;
  style?: ViewStyle;
}

export function Field(props: FieldProps): React.ReactElement {
  const { label, description, error, required = false, invalid, disabled = false, children, dark, style, weight, accessibility } = props;
  const colors = useUiColors(dark);
  const isInvalid = invalid ?? Boolean(error);
  const sdkOptions = useMemo(() => ({ invalid: isInvalid, required, disabled }), [isInvalid, required, disabled]);
  const sdk = useSdk('field', sdkOptions);

  return (
    <View ref={sdk.slot<View>('root')} {...accessibilityProps(accessibility)} style={[{ gap: 6 }, weightStyle(weight), style]}>
      {label ? (
        <RNText ref={sdk.slot<RNText>('label')} style={[headingTextStyle(colors), { opacity: disabled ? 0.5 : 1 }]}>
          {label}
          {required ? <RNText style={{ color: colors.danger }}> *</RNText> : null}
        </RNText>
      ) : null}
      <View ref={sdk.slot<View>('control')}>{children}</View>
      {description ? (
        <RNText ref={sdk.slot<RNText>('description')} style={bodyTextStyle(colors, true)}>
          {description}
        </RNText>
      ) : null}
      {error ? (
        <RNText ref={sdk.slot<RNText>('error')} accessibilityRole="alert" style={{ ...bodyTextStyle(colors), color: colors.danger }}>
          {error}
        </RNText>
      ) : null}
    </View>
  );
}

export interface FieldGroupProps extends A2uiCommonProps {
  children: ReactNode;
  style?: ViewStyle;
}

export function FieldGroup({ children, style, weight, accessibility }: FieldGroupProps): React.ReactElement {
  const sdk = useSdk('field-group');
  return (
    <View ref={sdk.slot<View>('group')} {...accessibilityProps(accessibility)} style={[{ gap: 14 }, weightStyle(weight), style]}>
      {children}
    </View>
  );
}

export interface FieldSetProps extends A2uiCommonProps {
  legend?: string;
  description?: string;
  children: ReactNode;
  dark?: boolean;
  style?: ViewStyle;
}

export function FieldSet({ legend, description, children, dark, style, weight, accessibility }: FieldSetProps): React.ReactElement {
  const colors = useUiColors(dark);
  const sdk = useSdk('field-set');
  return (
    <View
      ref={sdk.slot<View>('set')}
      {...accessibilityProps(accessibility)}
      style={[cardBoxStyle(colors), { padding: 14, gap: 12 }, weightStyle(weight), style]}
    >
      {legend ? (
        <View style={{ gap: 2 }}>
          <RNText ref={sdk.slot<RNText>('legend')} style={headingTextStyle(colors)}>
            {legend}
          </RNText>
          {description ? (
            <RNText ref={sdk.slot<RNText>('description')} style={bodyTextStyle(colors, true)}>
              {description}
            </RNText>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}
