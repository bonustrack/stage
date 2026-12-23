import { useMemo } from 'react';
import { View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { useUiColors } from './ui-styles';

export interface SeparatorProps extends A2uiCommonProps {
  orientation?: 'horizontal' | 'vertical';
  decorative?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

export function Separator(props: SeparatorProps): React.ReactElement {
  const { orientation = 'horizontal', decorative = false, dark, style, weight, accessibility } = props;
  const colors = useUiColors(dark);
  const sdkOptions = useMemo(() => ({ orientation, decorative }), [orientation, decorative]);
  const sdk = useSdk('separator', sdkOptions);
  const dim: ViewStyle =
    orientation === 'vertical'
      ? { width: 1, alignSelf: 'stretch', backgroundColor: colors.border }
      : { height: 1, alignSelf: 'stretch', backgroundColor: colors.border };

  return (
    <View
      ref={sdk.slot<View>('root')}
      accessible={!decorative}
      {...accessibilityProps(accessibility)}
      style={[dim, weightStyle(weight), style]}
    />
  );
}
