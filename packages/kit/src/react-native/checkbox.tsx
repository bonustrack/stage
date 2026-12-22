import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface CheckboxProps extends A2uiCommonProps {
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function CheckboxIndicator({
  checked,
  indeterminate,
  colors,
  slot,
}: {
  checked: boolean;
  indeterminate: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement {
  const filled = checked || indeterminate;
  const icon = indeterminate ? 'minus' : checked ? 'check' : undefined;
  return (
    <View
      ref={slot<View>('indicator')}
      style={{
        width: 20,
        height: 20,
        borderRadius: 6,
        borderWidth: filled ? 0 : 1,
        borderColor: colors.border,
        backgroundColor: filled ? colors.accent : colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon ? <Icon name={icon} size={14} color={colors.accentText} /> : null}
    </View>
  );
}

export function Checkbox(props: CheckboxProps): React.ReactElement {
  const [internal, setInternal] = useState(props.defaultChecked === true);
  const current = props.checked ?? internal;
  const disabled = props.disabled === true;
  const indeterminate = props.indeterminate === true;
  const colors = useUiColors(props.dark);

  const commit = (next: boolean): void => {
    if (disabled) return;
    if (props.checked === undefined) setInternal(next);
    props.onCheckedChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      checked: indeterminate ? 'indeterminate' : current,
      disabled,
      onCheckedChange(next: boolean | 'indeterminate', details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next === true);
      },
    }),
    [current, indeterminate, disabled],
  );
  const sdk = useSdk('checkbox', sdkOptions);
  const action = useActions<View>(
    'checkbox',
    disabled
      ? []
      : [
          {
            name: 'setChecked',
            read: () => current,
            reversible: props.checked === undefined && !props.onCheckedChange,
            value: { type: 'boolean' },
            run: (next) => {
              if (typeof next === 'boolean' && next !== current) commit(next);
            },
          },
        ],
  );

  return (
    <Pressable
      ref={sdk.slot<View>('root', undefined, action)}
      disabled={disabled}
      onPress={() => {
        commit(!current);
      }}
      accessibilityRole="checkbox"
      accessibilityLabel={props.label}
      accessibilityState={{ checked: indeterminate ? 'mixed' : current, disabled }}
      {...accessibilityProps(props.accessibility)}
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: 10, opacity: disabled ? 0.5 : 1, ...NO_OUTLINE },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      <CheckboxIndicator checked={current} indeterminate={indeterminate} colors={colors} slot={sdk.slot} />
      {props.label ? <RNText style={bodyTextStyle(colors)}>{props.label}</RNText> : null}
    </Pressable>
  );
}

export interface CheckboxGroupOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface CheckboxGroupProps extends A2uiCommonProps {
  options: readonly CheckboxGroupOption[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

export function CheckboxGroup(props: CheckboxGroupProps): React.ReactElement {
  const { options, value, defaultValue = [], onValueChange, disabled = false, dark, style, weight, accessibility } = props;
  const [internal, setInternal] = useState<string[]>([...defaultValue]);
  const selected = value ?? internal;
  const sdk = useSdk(
    'checkbox-group',
    useMemo(() => ({ value: [...selected], disabled }), [selected, disabled]),
  );

  const toggle = (itemValue: string, nextChecked: boolean): void => {
    const next = nextChecked ? [...selected, itemValue] : selected.filter((v) => v !== itemValue);
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  return (
    <View ref={sdk.slot<View>('group')} {...accessibilityProps(accessibility)} style={[{ gap: 10 }, weightStyle(weight), style]}>
      {options.map((option) => (
        <Checkbox
          key={option.value}
          label={option.label}
          checked={selected.includes(option.value)}
          disabled={disabled || option.disabled}
          dark={dark}
          onCheckedChange={(next) => {
            toggle(option.value, next);
          }}
        />
      ))}
    </View>
  );
}
