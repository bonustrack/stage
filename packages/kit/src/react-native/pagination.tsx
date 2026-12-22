import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface PaginationProps extends A2uiCommonProps {
  count: number;
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  siblingCount?: number;
  disabled?: boolean;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

type PageToken = number | 'ellipsis';

function buildPageRange(count: number, page: number, siblingCount: number): PageToken[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const start = Math.max(2, page - siblingCount);
  const end = Math.min(count - 1, page + siblingCount);
  const out: PageToken[] = [1];
  if (start > 2) out.push('ellipsis');
  for (let p = start; p <= end; p++) out.push(p);
  if (end < count - 1) out.push('ellipsis');
  out.push(count);
  return out;
}

function PageNavButton({
  slotName,
  icon,
  label,
  disabled,
  colors,
  slot,
  onPress,
}: {
  slotName: 'previous' | 'next';
  icon: 'chevronLeft' | 'chevronRight';
  label: string;
  disabled: boolean;
  colors: ReturnType<typeof useUiColors>;
  slot: ReturnType<typeof useSdk>['slot'];
  onPress: () => void;
}): React.ReactElement {
  return (
    <Pressable
      ref={slot<View>(slotName)}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: 32,
        height: 32,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : 1,
        ...NO_OUTLINE,
      }}
    >
      <Icon name={icon} size={15} color={colors.text} />
    </Pressable>
  );
}

function PageButtons({
  tokens,
  current,
  disabled,
  colors,
  slot,
  go,
}: {
  tokens: readonly PageToken[];
  current: number;
  disabled: boolean;
  colors: ReturnType<typeof useUiColors>;
  slot: ReturnType<typeof useSdk>['slot'];
  go: (page: number) => void;
}): React.ReactElement {
  return (
    <>
      {tokens.map((token, idx) =>
        token === 'ellipsis' ? (
          <View key={`el-${idx}`} ref={slot<View>('ellipsis')} style={{ width: 28, alignItems: 'center' }}>
            <RNText style={bodyTextStyle(colors, true)}>...</RNText>
          </View>
        ) : (
          <Pressable
            key={token}
            ref={slot<View>('link', { page: token })}
            disabled={disabled}
            onPress={() => {
              go(token);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Page ${token}`}
            accessibilityState={{ selected: token === current, disabled }}
            style={{
              minWidth: 32,
              height: 32,
              paddingHorizontal: 8,
              borderRadius: 6,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: token === current ? colors.accent : 'transparent',
              ...NO_OUTLINE,
            }}
          >
            <RNText style={{ ...bodyTextStyle(colors), color: token === current ? colors.accentText : colors.text }}>{token}</RNText>
          </Pressable>
        ),
      )}
    </>
  );
}

export function Pagination(props: PaginationProps): React.ReactElement {
  const count = Math.max(1, props.count);
  const [internal, setInternal] = useState(props.defaultPage ?? 1);
  const current = Math.min(count, Math.max(1, props.page ?? internal));
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);

  const go = (next: number): void => {
    if (disabled) return;
    const bounded = Math.min(count, Math.max(1, next));
    if (bounded === current) return;
    if (props.page === undefined) setInternal(bounded);
    props.onPageChange?.(bounded);
  };

  const sdkOptions = useMemo(
    () => ({
      count,
      page: current,
      disabled,
      onPageChange(next: number, details: { event?: Event }) {
        if (details.event?.isTrusted) go(next);
      },
    }),
    [count, current, disabled],
  );
  const sdk = useSdk('pagination', sdkOptions);
  const pageAction = useActions<View>(
    'pagination',
    disabled
      ? []
      : [
          {
            name: 'setPage',
            read: () => current,
            value: { type: 'number', minimum: 1, maximum: count },
            run: (v) => {
              if (typeof v === 'number') go(Math.round(v));
            },
          },
        ],
  );
  const tokens = buildPageRange(count, current, props.siblingCount ?? 1);

  return (
    <View
      ref={sdk.slot<View>('root', undefined, pageAction)}
      accessibilityLabel={props.label ?? 'Pagination'}
      {...accessibilityProps(props.accessibility)}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 4 }, weightStyle(props.weight), props.style]}
    >
      <View ref={sdk.slot<View>('list')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <PageNavButton
          slotName="previous"
          icon="chevronLeft"
          label="Previous page"
          disabled={disabled || current <= 1}
          colors={colors}
          slot={sdk.slot}
          onPress={() => {
            go(current - 1);
          }}
        />
        <PageButtons tokens={tokens} current={current} disabled={disabled} colors={colors} slot={sdk.slot} go={go} />
        <PageNavButton
          slotName="next"
          icon="chevronRight"
          label="Next page"
          disabled={disabled || current >= count}
          colors={colors}
          slot={sdk.slot}
          onPress={() => {
            go(current + 1);
          }}
        />
      </View>
    </View>
  );
}
