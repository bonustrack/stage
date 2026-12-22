import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, pillButtonStyle, useUiColors } from './ui-styles';

export interface PopoverProps extends A2uiCommonProps {
  triggerLabel: string;
  title?: string;
  description?: string;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  dark?: boolean;
  style?: ViewStyle;
}

export function Popover(props: PopoverProps): React.ReactElement {
  const [internal, setInternal] = useState(props.defaultOpen === true);
  const sdkEventAt = useRef(0);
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
        if (details.event?.isTrusted) {
          sdkEventAt.current = Date.now();
          setOpen(next);
        }
      },
    }),
    [isOpen],
  );
  const sdk = useSdk('popover', sdkOptions);
  const triggerAction = useActions<View>('popover', [
    {
      name: 'setOpen',
      read: () => isOpen,
      value: { type: 'boolean' },
      run: (next) => {
        if (typeof next === 'boolean' && next !== isOpen) setOpen(next);
      },
    },
  ]);

  return (
    <View
      {...accessibilityProps(props.accessibility)}
      style={[{ gap: 8, alignSelf: 'flex-start' }, weightStyle(props.weight), props.style]}
    >
      <Pressable
        ref={sdk.slot<View>('trigger', undefined, triggerAction)}
        onPress={() => {
          if (Date.now() - sdkEventAt.current < 100) return;
          setOpen(!isOpen);
        }}
        accessibilityRole="button"
        accessibilityLabel={props.triggerLabel}
        accessibilityState={{ expanded: isOpen }}
        style={pillButtonStyle(colors, false)}
      >
        <RNText style={bodyTextStyle(colors)}>{props.triggerLabel}</RNText>
      </Pressable>
      {isOpen ? (
        <View ref={sdk.slot<View>('content', { inline: true })} style={[cardBoxStyle(colors), { padding: 14, gap: 8, minWidth: 220 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            {props.title ? (
              <RNText ref={sdk.slot<RNText>('title')} style={headingTextStyle(colors)}>
                {props.title}
              </RNText>
            ) : (
              <View />
            )}
            <Pressable
              ref={sdk.slot<View>('close')}
              onPress={() => {
                setOpen(false);
              }}
              accessibilityRole="button"
              accessibilityLabel="Close popover"
              style={{ padding: 2, ...NO_OUTLINE }}
            >
              <Icon name="close" size={14} color={colors.sub} />
            </Pressable>
          </View>
          {props.description ? (
            <RNText ref={sdk.slot<RNText>('description')} style={bodyTextStyle(colors, true)}>
              {props.description}
            </RNText>
          ) : null}
          {props.children}
        </View>
      ) : null}
    </View>
  );
}
