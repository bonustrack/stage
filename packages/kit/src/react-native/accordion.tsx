import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface AccordionItemData {
  value: string;
  title: string;
  content: ReactNode;
  disabled?: boolean;
}

export interface AccordionProps extends A2uiCommonProps {
  items: readonly AccordionItemData[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  multiple?: boolean;
  collapsible?: boolean;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function nextAccordionValue(current: readonly string[], target: string, multiple: boolean, collapsible: boolean): string[] {
  const isOpen = current.includes(target);
  if (isOpen) {
    if (!collapsible && current.length <= 1) return [...current];
    return current.filter((v) => v !== target);
  }
  return multiple ? [...current, target] : [target];
}

function AccordionRow({
  item,
  open,
  disabled,
  divider,
  colors,
  onToggle,
  slot,
}: {
  item: AccordionItemData;
  open: boolean;
  disabled: boolean;
  divider: boolean;
  colors: UiSurfaceColors;
  onToggle: () => void;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement {
  const itemDisabled = disabled || item.disabled === true;
  const triggerAction = useActions<View>('accordion', itemDisabled ? [] : [{ name: 'toggle', read: () => open, run: onToggle }]);
  const triggerRef = slot<View>('trigger', { value: item.value, disabled: itemDisabled }, triggerAction);
  return (
    <View
      ref={slot<View>('item', { value: item.value, disabled: itemDisabled })}
      style={divider ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
    >
      <View ref={slot<View>('header', { value: item.value })}>
        <Pressable
          ref={triggerRef}
          disabled={itemDisabled}
          onPress={onToggle}
          accessibilityRole="button"
          accessibilityLabel={item.title}
          accessibilityState={{ expanded: open, disabled: itemDisabled }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 14,
            paddingVertical: 12,
            opacity: itemDisabled ? 0.5 : 1,
            ...NO_OUTLINE,
          }}
        >
          <RNText style={headingTextStyle(colors)}>{item.title}</RNText>
          <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} color={colors.sub} />
        </Pressable>
      </View>
      {open ? (
        <View ref={slot<View>('panel', { value: item.value })} style={{ paddingHorizontal: 14, paddingBottom: 12 }}>
          {typeof item.content === 'string' ? <RNText style={bodyTextStyle(colors, true)}>{item.content}</RNText> : item.content}
        </View>
      ) : null}
    </View>
  );
}

export function Accordion(props: AccordionProps): React.ReactElement {
  const {
    items,
    value,
    defaultValue = [],
    onValueChange,
    multiple = false,
    collapsible = true,
    disabled = false,
    dark,
    style,
    weight,
    accessibility,
  } = props;
  const [internal, setInternal] = useState<string[]>([...defaultValue]);
  const openValues = value ?? internal;
  const colors = useUiColors(dark);

  const commit = (next: string[]): void => {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      value: [...openValues],
      multiple,
      collapsible,
      disabled,
      onValueChange(next: string[], details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [openValues, multiple, collapsible, disabled],
  );
  const sdk = useSdk('accordion', sdkOptions);

  return (
    <View ref={sdk.slot<View>('root')} {...accessibilityProps(accessibility)} style={[cardBoxStyle(colors), weightStyle(weight), style]}>
      {items.map((item, index) => (
        <AccordionRow
          key={item.value}
          item={item}
          open={openValues.includes(item.value)}
          disabled={disabled}
          divider={index > 0}
          colors={colors}
          slot={sdk.slot}
          onToggle={() => {
            commit(nextAccordionValue(openValues, item.value, multiple, collapsible));
          }}
        />
      ))}
    </View>
  );
}
