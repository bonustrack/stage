import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface CollapsibleProps extends A2uiCommonProps {
  title: string;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

export function Collapsible(props: CollapsibleProps): React.ReactElement {
  const { title, children, open, defaultOpen = false, onOpenChange, disabled = false, dark, style, weight, accessibility } = props;
  const [internal, setInternal] = useState(defaultOpen);
  const isOpen = open ?? internal;
  const colors = useUiColors(dark);

  const setOpen = (next: boolean): void => {
    if (disabled) return;
    if (open === undefined) setInternal(next);
    onOpenChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      open: isOpen,
      disabled,
      onOpenChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) setOpen(next);
      },
    }),
    [isOpen, disabled],
  );
  const sdk = useSdk('collapsible', sdkOptions);
  const triggerAction = useActions<View>(
    'collapsible',
    disabled
      ? []
      : [
          {
            name: 'setOpen',
            read: () => isOpen,
            reversible: open === undefined && !onOpenChange,
            value: { type: 'boolean' },
            run: (next) => {
              if (typeof next === 'boolean' && next !== isOpen) setOpen(next);
            },
          },
        ],
  );

  return (
    <View ref={sdk.slot<View>('root')} {...accessibilityProps(accessibility)} style={[cardBoxStyle(colors), weightStyle(weight), style]}>
      <Pressable
        ref={sdk.slot<View>('trigger', undefined, triggerAction)}
        disabled={disabled}
        onPress={() => {
          setOpen(!isOpen);
        }}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: isOpen, disabled }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
          paddingVertical: 12,
          opacity: disabled ? 0.5 : 1,
          ...NO_OUTLINE,
        }}
      >
        <RNText style={headingTextStyle(colors)}>{title}</RNText>
        <Icon name={isOpen ? 'chevronUp' : 'chevronDown'} size={16} color={colors.sub} />
      </Pressable>
      {isOpen ? (
        <View ref={sdk.slot<View>('panel')} style={{ paddingHorizontal: 14, paddingBottom: 12 }}>
          {typeof children === 'string' ? <RNText style={bodyTextStyle(colors, true)}>{children}</RNText> : children}
        </View>
      ) : null}
    </View>
  );
}
