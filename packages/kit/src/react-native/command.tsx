import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, TextInput, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon, type IconName } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface CommandItemData {
  value: string;
  label: string;
  group?: string;
  shortcut?: string;
  icon?: IconName;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface CommandProps extends A2uiCommonProps {
  items: readonly CommandItemData[];
  query?: string;
  onQueryChange?: (query: string) => void;
  onSelect?: (value: string) => void;
  placeholder?: string;
  emptyText?: string;
  dark?: boolean;
  style?: ViewStyle;
}

function CommandRow({
  item,
  colors,
  slot,
  onRun,
}: {
  item: CommandItemData;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  onRun: () => void;
}): React.ReactElement {
  const blocked = item.disabled === true;
  const itemAction = useActions<View>('command', blocked ? [] : [{ name: 'run', run: onRun }]);
  return (
    <Pressable
      ref={slot<View>('item', { value: item.value, disabled: blocked }, itemAction)}
      disabled={blocked}
      onPress={onRun}
      accessibilityRole="menuitem"
      accessibilityLabel={item.label}
      accessibilityState={{ disabled: blocked }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 9,
        opacity: blocked ? 0.45 : 1,
        ...NO_OUTLINE,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {item.icon ? <Icon name={item.icon} size={15} color={colors.sub} /> : null}
        <RNText ref={slot<RNText>('item-text', { value: item.value })} style={bodyTextStyle(colors)}>
          {item.label}
        </RNText>
      </View>
      {item.shortcut ? (
        <RNText ref={slot<RNText>('shortcut')} style={bodyTextStyle(colors, true)}>
          {item.shortcut}
        </RNText>
      ) : null}
    </Pressable>
  );
}

export function Command(props: CommandProps): React.ReactElement {
  const [internalQuery, setInternalQuery] = useState('');
  const query = props.query ?? internalQuery;
  const colors = useUiColors(props.dark);

  const setQuery = (next: string): void => {
    if (props.query === undefined) setInternalQuery(next);
    props.onQueryChange?.(next);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return props.items;
    return props.items.filter((item) => item.label.toLowerCase().includes(q) || (item.group?.toLowerCase().includes(q) ?? false));
  }, [props.items, query]);

  const sdkOptions = useMemo(() => ({ query }), [query]);
  const sdk = useSdk('command', sdkOptions);

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(props.accessibility)}
      style={[cardBoxStyle(colors), weightStyle(props.weight), props.style]}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        }}
      >
        <Icon name="searchMenu" size={16} color={colors.sub} />
        <TextInput
          ref={sdk.slot<TextInput>('input')}
          value={query}
          onChangeText={setQuery}
          placeholder={props.placeholder ?? 'Type a command...'}
          placeholderTextColor={colors.sub}
          accessibilityLabel="Command search"
          style={[{ flex: 1, padding: 0, margin: 0, ...NO_OUTLINE }, bodyTextStyle(colors)]}
        />
      </View>
      <View ref={sdk.slot<View>('list')} style={{ paddingVertical: 4 }}>
        {filtered.length === 0 ? (
          <View ref={sdk.slot<View>('empty')} style={{ padding: 14 }}>
            <RNText style={bodyTextStyle(colors, true)}>{props.emptyText ?? 'No commands found.'}</RNText>
          </View>
        ) : (
          filtered.map((item) => (
            <CommandRow
              key={item.value}
              item={item}
              colors={colors}
              slot={sdk.slot}
              onRun={() => {
                item.onSelect?.();
                props.onSelect?.(item.value);
              }}
            />
          ))
        )}
      </View>
    </View>
  );
}
