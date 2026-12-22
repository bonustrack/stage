import { useMemo, useState, type ReactNode } from 'react';
import { Modal as RNModal, Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, pillButtonStyle, useUiColors } from './ui-styles';

export interface AlertDialogProps extends A2uiCommonProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  triggerLabel?: string;
  title: string;
  description?: string;
  cancelLabel?: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  children?: ReactNode;
  dark?: boolean;
  style?: ViewStyle;
}

export function AlertDialog(props: AlertDialogProps): React.ReactElement {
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
  const sdk = useSdk('alert-dialog', sdkOptions);
  const confirmBg = props.destructive ? colors.danger : colors.accent;
  const confirmFg = props.destructive ? '#ffffff' : colors.accentText;

  return (
    <View {...accessibilityProps(props.accessibility)} style={[weightStyle(props.weight), props.style]}>
      {props.triggerLabel ? (
        <Pressable
          ref={sdk.slot<View>('trigger')}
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
      <RNModal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          props.onCancel?.();
          setOpen(false);
        }}
      >
        <View
          ref={sdk.slot<View>('backdrop')}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 20 }}
        >
          <View
            ref={sdk.slot<View>('content', { inline: true })}
            accessibilityViewIsModal
            style={[cardBoxStyle(colors), { width: '100%', maxWidth: 400, padding: 18, gap: 12 }]}
          >
            <RNText ref={sdk.slot<RNText>('title')} style={headingTextStyle(colors)}>
              {props.title}
            </RNText>
            {props.description ? (
              <RNText ref={sdk.slot<RNText>('description')} style={bodyTextStyle(colors, true)}>
                {props.description}
              </RNText>
            ) : null}
            {props.children}
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <Pressable
                ref={sdk.slot<View>('close')}
                onPress={() => {
                  props.onCancel?.();
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={props.cancelLabel ?? 'Cancel'}
                style={pillButtonStyle(colors, false)}
              >
                <RNText style={bodyTextStyle(colors)}>{props.cancelLabel ?? 'Cancel'}</RNText>
              </Pressable>
              <Pressable
                onPress={() => {
                  props.onConfirm?.();
                  setOpen(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={props.confirmLabel ?? 'Continue'}
                style={{ ...pillButtonStyle(colors, true), backgroundColor: confirmBg, ...NO_OUTLINE }}
              >
                <RNText style={{ ...bodyTextStyle(colors), color: confirmFg }}>{props.confirmLabel ?? 'Continue'}</RNText>
              </Pressable>
            </View>
          </View>
        </View>
      </RNModal>
    </View>
  );
}
