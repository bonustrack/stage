import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface HoverCardProps extends A2uiCommonProps {
  trigger: ReactNode;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  dark?: boolean;
  style?: ViewStyle;
}

export function HoverCard(props: HoverCardProps): React.ReactElement {
  const [internal, setInternal] = useState(props.defaultOpen === true);
  const isOpen = props.open ?? internal;
  const colors = useUiColors(props.dark);

  const setOpen = (next: boolean): void => {
    if (props.open === undefined) setInternal(next);
    props.onOpenChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      open: isOpen,
      onOpenChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) setOpen(next);
      },
    }),
    [isOpen],
  );
  const sdk = useSdk('hover-card', sdkOptions);

  return (
    <View
      {...accessibilityProps(props.accessibility)}
      style={[{ gap: 8, alignSelf: 'flex-start' }, weightStyle(props.weight), props.style]}
    >
      <Pressable
        ref={sdk.slot<View>('trigger')}
        onHoverIn={() => {
          setOpen(true);
        }}
        onHoverOut={() => {
          setOpen(false);
        }}
        onPress={() => {
          setOpen(!isOpen);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={{ alignSelf: 'flex-start', ...NO_OUTLINE }}
      >
        {typeof props.trigger === 'string' ? (
          <RNText style={{ ...bodyTextStyle(colors), textDecorationLine: 'underline' }}>{props.trigger}</RNText>
        ) : (
          props.trigger
        )}
      </Pressable>
      {isOpen ? (
        <View ref={sdk.slot<View>('content', { inline: true })} style={[cardBoxStyle(colors), { padding: 12, maxWidth: 280, gap: 6 }]}>
          {typeof props.children === 'string' ? <RNText style={bodyTextStyle(colors)}>{props.children}</RNText> : props.children}
        </View>
      ) : null}
    </View>
  );
}
