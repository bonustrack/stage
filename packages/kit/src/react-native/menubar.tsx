import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface MenubarCommand {
  id: string;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface MenubarMenu {
  id: string;
  label: string;
  items: readonly MenubarCommand[];
}

export interface MenubarProps extends A2uiCommonProps {
  menus: readonly MenubarMenu[];
  label?: string;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

export function Menubar(props: MenubarProps): React.ReactElement {
  const [openId, setOpenId] = useState<string | null>(null);
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);
  const sdkOptions = useMemo(() => ({ disabled }), [disabled]);
  const sdk = useSdk('menubar', sdkOptions);
  const activeMenu = props.menus.find((m) => m.id === openId);
  const rootAction = useActions<View>(
    'menubar',
    disabled
      ? []
      : [
          {
            name: 'close',
            read: () => openId ?? '',
            run: () => {
              setOpenId(null);
            },
          },
        ],
  );

  return (
    <View
      {...accessibilityProps(props.accessibility)}
      style={[{ gap: 6, alignSelf: 'flex-start' }, weightStyle(props.weight), props.style]}
    >
      <View
        ref={sdk.slot<View>('root', undefined, rootAction)}
        accessibilityLabel={props.label ?? 'Menu bar'}
        style={[cardBoxStyle(colors), { flexDirection: 'row', gap: 2, padding: 4 }]}
      >
        {props.menus.map((menu) => {
          const active = menu.id === openId;
          return (
            <Pressable
              key={menu.id}
              disabled={disabled}
              onPress={() => {
                setOpenId((prev) => (prev === menu.id ? null : menu.id));
              }}
              accessibilityRole="menuitem"
              accessibilityLabel={menu.label}
              accessibilityState={{ expanded: active, disabled }}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 6,
                backgroundColor: active ? colors.raised : 'transparent',
                ...NO_OUTLINE,
              }}
            >
              <RNText style={bodyTextStyle(colors)}>{menu.label}</RNText>
            </Pressable>
          );
        })}
      </View>
      {activeMenu ? (
        <View style={[cardBoxStyle(colors), { minWidth: 180, paddingVertical: 4 }]}>
          {activeMenu.items.map((item) => (
            <Pressable
              key={item.id}
              disabled={disabled || item.disabled === true}
              onPress={() => {
                item.onSelect?.();
                setOpenId(null);
              }}
              accessibilityRole="menuitem"
              accessibilityLabel={item.label}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 12,
                paddingVertical: 8,
                opacity: item.disabled ? 0.45 : 1,
                ...NO_OUTLINE,
              }}
            >
              <RNText style={bodyTextStyle(colors)}>{item.label}</RNText>
              {item.shortcut ? <RNText style={bodyTextStyle(colors, true)}>{item.shortcut}</RNText> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
