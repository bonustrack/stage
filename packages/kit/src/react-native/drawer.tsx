import { useMemo, useState, type ReactNode } from 'react';
import { Modal as RNModal, Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, pillButtonStyle, useUiColors } from './ui-styles';

export type DrawerSide = 'bottom' | 'left' | 'right' | 'top';

export interface DrawerProps extends A2uiCommonProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: DrawerSide;
  triggerLabel?: string;
  title?: string;
  description?: string;
  children: ReactNode;
  dark?: boolean;
  style?: ViewStyle;
}

function backdropAlign(side: DrawerSide): ViewStyle {
  if (side === 'top') return { justifyContent: 'flex-start', alignItems: 'stretch' };
  if (side === 'left') return { flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'stretch' };
  if (side === 'right') return { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'stretch' };
  return { justifyContent: 'flex-end', alignItems: 'stretch' };
}

function panelSizing(side: DrawerSide): ViewStyle {
  if (side === 'left' || side === 'right') return { width: 320, maxWidth: '85%' };
  return { maxHeight: '80%' };
}

function DrawerHeader({
  title,
  colors,
  slot,
  onClose,
}: {
  title?: string;
  colors: ReturnType<typeof useUiColors>;
  slot: ReturnType<typeof useSdk>['slot'];
  onClose: () => void;
}): React.ReactElement {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      {title ? (
        <RNText ref={slot<RNText>('title')} style={headingTextStyle(colors)}>
          {title}
        </RNText>
      ) : (
        <View />
      )}
      <Pressable
        ref={slot<View>('close')}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close drawer"
        style={{ padding: 4, ...NO_OUTLINE }}
      >
        <Icon name="close" size={16} color={colors.sub} />
      </Pressable>
    </View>
  );
}

export function Drawer(props: DrawerProps): React.ReactElement {
  const side = props.side ?? 'bottom';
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
      side,
      onOpenChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) setOpen(next);
      },
    }),
    [isOpen, side],
  );
  const sdk = useSdk('drawer', sdkOptions);
  const triggerAction = useActions<View>('drawer', [
    {
      name: 'setOpen',
      read: () => isOpen,
      value: { type: 'boolean' },
      run: (next) => {
        if (typeof next === 'boolean' && next !== isOpen) setOpen(next);
      },
    },
  ]);
  const close = () => {
    setOpen(false);
  };

  return (
    <View {...accessibilityProps(props.accessibility)} style={[weightStyle(props.weight), props.style]}>
      {props.triggerLabel ? (
        <Pressable
          ref={sdk.slot<View>('trigger', undefined, triggerAction)}
          onPress={() => {
            setOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={props.triggerLabel}
          style={pillButtonStyle(colors, false)}
        >
          <RNText style={bodyTextStyle(colors)}>{props.triggerLabel}</RNText>
        </Pressable>
      ) : null}
      <RNModal visible={isOpen} transparent animationType="slide" onRequestClose={close}>
        <View ref={sdk.slot<View>('backdrop')} style={[{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }, backdropAlign(side)]}>
          <Pressable accessible={false} onPress={close} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} />
          <View
            ref={sdk.slot<View>('content', { inline: true })}
            style={[cardBoxStyle(colors), panelSizing(side), { padding: 16, gap: 10 }]}
          >
            {side === 'bottom' ? (
              <View
                ref={sdk.slot<View>('handle')}
                style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: 'center' }}
              />
            ) : null}
            <DrawerHeader title={props.title} colors={colors} slot={sdk.slot} onClose={close} />
            {props.description ? (
              <RNText ref={sdk.slot<RNText>('description')} style={bodyTextStyle(colors, true)}>
                {props.description}
              </RNText>
            ) : null}
            {props.children}
          </View>
        </View>
      </RNModal>
    </View>
  );
}
