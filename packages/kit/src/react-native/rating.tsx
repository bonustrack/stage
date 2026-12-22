import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface RatingProps extends A2uiCommonProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  count?: number;
  allowClear?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  label?: string;
  dark?: boolean;
  style?: ViewStyle;
}

export function Rating(props: RatingProps): React.ReactElement {
  const count = props.count ?? 5;
  const disabled = props.disabled === true;
  const locked = disabled || props.readOnly === true;
  const [internal, setInternal] = useState(props.defaultValue ?? 0);
  const current = props.value ?? internal;
  const colors = useUiColors(props.dark);

  const commit = (next: number): void => {
    if (locked) return;
    const bounded = Math.max(0, Math.min(count, next));
    if (props.value === undefined) setInternal(bounded);
    props.onValueChange?.(bounded);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      count,
      readOnly: props.readOnly === true,
      disabled,
      onValueChange(next: number, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [current, count, props.readOnly, disabled],
  );
  const sdk = useSdk('rating', sdkOptions);
  const ratingAction = useActions<View>(
    'rating',
    locked
      ? []
      : [
          {
            name: 'setValue',
            read: () => current,
            value: { type: 'number', minimum: 0, maximum: count },
            run: (next) => {
              if (typeof next === 'number') commit(next);
            },
          },
        ],
  );
  const stars = useMemo(() => Array.from({ length: count }, (_, idx) => idx + 1), [count]);

  return (
    <View
      ref={sdk.slot<View>('root', undefined, ratingAction)}
      accessibilityRole="radiogroup"
      accessibilityLabel={props.label ?? 'Rating'}
      {...accessibilityProps(props.accessibility)}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: disabled ? 0.5 : 1 }, weightStyle(props.weight), props.style]}
    >
      {stars.map((star) => (
        <Pressable
          key={star}
          ref={sdk.slot<View>('item', { value: star })}
          disabled={locked}
          onPress={() => {
            commit(props.allowClear && current === star ? 0 : star);
          }}
          accessibilityRole="radio"
          accessibilityLabel={`${star} of ${count}`}
          accessibilityState={{ checked: current === star, disabled: locked }}
          style={{ padding: 2, ...NO_OUTLINE }}
        >
          <Icon name="star" size={20} color={star <= current ? colors.warning : colors.border} />
        </Pressable>
      ))}
      <RNText style={bodyTextStyle(colors, true)}>{`${current}/${count}`}</RNText>
    </View>
  );
}
