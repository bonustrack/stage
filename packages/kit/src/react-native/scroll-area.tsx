import { useMemo, type ReactNode } from 'react';
import { ScrollView, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { cardBoxStyle, useUiColors } from './ui-styles';

export interface ScrollAreaProps extends A2uiCommonProps {
  children: ReactNode;
  horizontal?: boolean;
  maxHeight?: number;
  maxWidth?: number;
  bordered?: boolean;
  dark?: boolean;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
}

export function ScrollArea(props: ScrollAreaProps): React.ReactElement {
  const { children, horizontal = false, maxHeight, maxWidth, bordered = true, dark, style, contentStyle, weight, accessibility } = props;
  const colors = useUiColors(dark);
  const sdkOptions = useMemo(() => ({ type: 'auto' }), []);
  const sdk = useSdk('scroll-area', sdkOptions);

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(accessibility)}
      style={[bordered ? cardBoxStyle(colors) : undefined, { maxHeight, maxWidth }, weightStyle(weight), style]}
    >
      <ScrollView
        ref={sdk.slot<ScrollView>('viewport')}
        horizontal={horizontal}
        showsHorizontalScrollIndicator={horizontal}
        showsVerticalScrollIndicator={!horizontal}
        contentContainerStyle={contentStyle}
      >
        <View ref={sdk.slot<View>('content')}>{children}</View>
      </ScrollView>
    </View>
  );
}
