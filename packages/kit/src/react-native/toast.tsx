import { useMemo, useSyncExternalStore } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ToastStore {
  getItems: () => readonly ToastItem[];
  subscribe: (listener: () => void) => () => void;
  push: (item: Omit<ToastItem, 'id'> & { id?: string }) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

let toastSeq = 0;

export function createToastStore(initial: readonly ToastItem[] = []): ToastStore {
  let items: ToastItem[] = [...initial];
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const fn of listeners) fn();
  };
  return {
    getItems: () => items,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    push(entry) {
      const id = entry.id ?? `toast-${++toastSeq}`;
      items = [...items, { ...entry, id }];
      notify();
      return id;
    },
    dismiss(id) {
      items = items.filter((item) => item.id !== id);
      notify();
    },
    clear() {
      items = [];
      notify();
    },
  };
}

export interface ToastRegionProps extends A2uiCommonProps {
  store?: ToastStore;
  items?: readonly ToastItem[];
  onDismiss?: (id: string) => void;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function toneColor(tone: ToastTone | undefined, colors: UiSurfaceColors): string {
  if (tone === 'success') return colors.success;
  if (tone === 'warning') return colors.warning;
  if (tone === 'error') return colors.danger;
  return colors.accent;
}

function ToastCard({
  item,
  colors,
  dismiss,
  slot,
}: {
  item: ToastItem;
  colors: UiSurfaceColors;
  dismiss: () => void;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement {
  const closeAction = useActions<View>('toast', [{ name: 'dismiss', run: dismiss }]);
  return (
    <View
      ref={slot<View>('root', { id: item.id })}
      accessibilityRole="alert"
      style={[
        cardBoxStyle(colors),
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderLeftWidth: 3,
          borderLeftColor: toneColor(item.tone, colors),
        },
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <RNText ref={slot<RNText>('title', { id: item.id })} style={headingTextStyle(colors)}>
          {item.title}
        </RNText>
        {item.description ? (
          <RNText ref={slot<RNText>('description', { id: item.id })} style={bodyTextStyle(colors, true)}>
            {item.description}
          </RNText>
        ) : null}
      </View>
      {item.actionLabel && item.onAction ? (
        <Pressable
          ref={slot<View>('action', { id: item.id })}
          onPress={item.onAction}
          accessibilityRole="button"
          accessibilityLabel={item.actionLabel}
          style={{ paddingHorizontal: 8, paddingVertical: 4, ...NO_OUTLINE }}
        >
          <RNText style={{ ...bodyTextStyle(colors), fontWeight: '600' }}>{item.actionLabel}</RNText>
        </Pressable>
      ) : null}
      <Pressable
        ref={slot<View>('close', { id: item.id }, closeAction)}
        onPress={dismiss}
        accessibilityRole="button"
        accessibilityLabel={`Dismiss ${item.title}`}
        style={{ padding: 4, ...NO_OUTLINE }}
      >
        <Icon name="close" size={14} color={colors.sub} />
      </Pressable>
    </View>
  );
}

const EMPTY_TOASTS: readonly ToastItem[] = [];
const noopSubscribe = () => () => undefined;

export function ToastRegion(props: ToastRegionProps): React.ReactElement {
  const { store, items, onDismiss, label = 'Notifications', dark, style, weight, accessibility } = props;
  const storeItems = useSyncExternalStore(
    store ? store.subscribe : noopSubscribe,
    store ? store.getItems : () => EMPTY_TOASTS,
    store ? store.getItems : () => EMPTY_TOASTS,
  );
  const visible = items ?? storeItems;
  const colors = useUiColors(dark);
  const sdkOptions = useMemo(() => ({ label }), [label]);
  const sdk = useSdk('toast', sdkOptions);

  return (
    <View
      ref={sdk.slot<View>('region')}
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      {...accessibilityProps(accessibility)}
      style={[{ gap: 8 }, weightStyle(weight), style]}
    >
      <View ref={sdk.slot<View>('list')} style={{ gap: 8 }}>
        {visible.map((item) => (
          <ToastCard
            key={item.id}
            item={item}
            colors={colors}
            slot={sdk.slot}
            dismiss={() => {
              store?.dismiss(item.id);
              onDismiss?.(item.id);
            }}
          />
        ))}
      </View>
    </View>
  );
}
