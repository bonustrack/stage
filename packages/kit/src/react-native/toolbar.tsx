import { useMemo } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon, type IconName } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface ToolbarItem {
  id: string;
  label: string;
  icon?: IconName;
  active?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
  onPress?: () => void;
}

export interface ToolbarProps extends A2uiCommonProps {
  items: readonly ToolbarItem[];
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function ToolbarButton({
  item,
  disabled,
  horizontal,
  colors,
  slot,
}: {
  item: ToolbarItem;
  disabled: boolean;
  horizontal: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement {
  const blocked = disabled || item.disabled === true;
  const action = useActions<View>('toolbar', blocked || !item.onPress ? [] : [{ name: 'activate', run: item.onPress }]);
  const fg = item.active ? colors.accentText : colors.text;
  return (
    <>
      {item.separatorBefore ? (
        <View
          ref={slot<View>('separator')}
          style={
            horizontal
              ? { width: 1, alignSelf: 'stretch', backgroundColor: colors.border, marginHorizontal: 2 }
              : { height: 1, alignSelf: 'stretch', backgroundColor: colors.border, marginVertical: 2 }
          }
        />
      ) : null}
      <Pressable
        ref={slot<View>('button', { disabled: blocked }, action)}
        disabled={blocked}
        onPress={item.onPress}
        accessibilityRole="button"
        accessibilityLabel={item.label}
        accessibilityState={{ selected: item.active === true, disabled: blocked }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 6,
          backgroundColor: item.active ? colors.accent : 'transparent',
          opacity: blocked ? 0.45 : 1,
          ...NO_OUTLINE,
        }}
      >
        {item.icon ? <Icon name={item.icon} size={15} color={fg} /> : null}
        <RNText style={{ ...bodyTextStyle(colors), color: fg }}>{item.label}</RNText>
      </Pressable>
    </>
  );
}

export function Toolbar(props: ToolbarProps): React.ReactElement {
  const orientation = props.orientation ?? 'horizontal';
  const horizontal = orientation === 'horizontal';
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);
  const sdkOptions = useMemo(() => ({ orientation, disabled }), [orientation, disabled]);
  const sdk = useSdk('toolbar', sdkOptions);

  return (
    <View
      ref={sdk.slot<View>('root')}
      accessibilityLabel={props.label ?? 'Toolbar'}
      {...accessibilityProps(props.accessibility)}
      style={[
        cardBoxStyle(colors),
        { flexDirection: horizontal ? 'row' : 'column', alignItems: 'center', gap: 4, padding: 4, alignSelf: 'flex-start' },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      {props.items.map((item) => (
        <ToolbarButton key={item.id} item={item} disabled={disabled} horizontal={horizontal} colors={colors} slot={sdk.slot} />
      ))}
    </View>
  );
}
