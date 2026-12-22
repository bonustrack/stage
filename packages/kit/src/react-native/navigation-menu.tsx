import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface NavigationLinkItem {
  id: string;
  label: string;
  description?: string;
  href?: string;
  onSelect?: () => void;
}

export interface NavigationSection {
  value: string;
  label: string;
  links: readonly NavigationLinkItem[];
}

export interface NavigationMenuProps extends A2uiCommonProps {
  sections: readonly NavigationSection[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

export function NavigationMenu(props: NavigationMenuProps): React.ReactElement {
  const [internal, setInternal] = useState<string | null>(props.defaultValue ?? null);
  const current = props.value !== undefined ? props.value : internal;
  const colors = useUiColors(props.dark);

  const commit = (next: string | null): void => {
    if (props.value === undefined) setInternal(next);
    props.onValueChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      onValueChange(next: string | null, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [current],
  );
  const sdk = useSdk('navigation-menu', sdkOptions);
  const activeSection = props.sections.find((s) => s.value === current);
  const navAction = useActions<View>('navigation-menu', [
    {
      name: 'setValue',
      read: () => current ?? '',
      value: { type: 'string' },
      accepts: (v) => v === '' || (typeof v === 'string' && props.sections.some((s) => s.value === v)),
      run: (v) => {
        if (typeof v === 'string') commit(v === '' ? null : v);
      },
    },
  ]);

  return (
    <View
      ref={sdk.slot<View>('root', undefined, navAction)}
      accessibilityLabel={props.label ?? 'Navigation'}
      {...accessibilityProps(props.accessibility)}
      style={[{ gap: 8 }, weightStyle(props.weight), props.style]}
    >
      <View
        ref={sdk.slot<View>('list')}
        style={[cardBoxStyle(colors), { flexDirection: 'row', gap: 4, padding: 4, alignSelf: 'flex-start' }]}
      >
        {props.sections.map((section) => {
          const open = section.value === current;
          return (
            <View key={section.value} ref={sdk.slot<View>('item', { value: section.value })}>
              <Pressable
                ref={sdk.slot<View>('trigger', { value: section.value })}
                onPress={() => {
                  commit(open ? null : section.value);
                }}
                accessibilityRole="button"
                accessibilityLabel={section.label}
                accessibilityState={{ expanded: open }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 6,
                  backgroundColor: open ? colors.raised : 'transparent',
                  ...NO_OUTLINE,
                }}
              >
                <RNText style={bodyTextStyle(colors)}>{section.label}</RNText>
                <Icon name={open ? 'chevronUp' : 'chevronDown'} size={13} color={colors.sub} />
              </Pressable>
            </View>
          );
        })}
      </View>
      {activeSection ? (
        <View
          ref={sdk.slot<View>('content', { value: activeSection.value })}
          style={[cardBoxStyle(colors), { padding: 8, gap: 4, maxWidth: 360 }]}
        >
          {activeSection.links.map((link) => (
            <Pressable
              key={link.id}
              ref={sdk.slot<View>('link')}
              onPress={() => {
                link.onSelect?.();
                commit(null);
              }}
              accessibilityRole="link"
              accessibilityLabel={link.label}
              style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 6, ...NO_OUTLINE }}
            >
              <RNText style={headingTextStyle(colors)}>{link.label}</RNText>
              {link.description ? <RNText style={bodyTextStyle(colors, true)}>{link.description}</RNText> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
