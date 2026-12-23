import { useMemo, type ReactNode } from 'react';
import { Text as RNText, type TextStyle } from 'react-native';
import { accessibilityProps, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { headingTextStyle, useUiColors } from './ui-styles';

export interface LabelProps extends A2uiCommonProps {
  children: ReactNode;
  htmlFor?: string;
  required?: boolean;
  disabled?: boolean;
  dark?: boolean;
  style?: TextStyle;
}

export function Label(props: LabelProps): React.ReactElement {
  const { children, htmlFor, required = false, disabled = false, dark, style, accessibility } = props;
  const colors = useUiColors(dark);
  const sdkOptions = useMemo(() => ({ htmlFor }), [htmlFor]);
  const sdk = useSdk('label', sdkOptions);

  return (
    <RNText
      ref={sdk.slot<RNText>('root')}
      nativeID={htmlFor ? `label-${htmlFor}` : undefined}
      {...accessibilityProps(accessibility)}
      style={[headingTextStyle(colors), { opacity: disabled ? 0.5 : 1 }, style]}
    >
      {children}
      {required ? <RNText style={{ color: colors.danger }}> *</RNText> : null}
    </RNText>
  );
}
