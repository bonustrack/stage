import { useMemo, useState } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface SwitchProps extends A2uiCommonProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

export function Switch(props: SwitchProps): React.ReactElement {
  const [internal, setInternal] = useState(props.defaultChecked === true);
  const current = props.checked ?? internal;
  const disabled = props.disabled === true;
  const colors = useUiColors(props.dark);

  const commit = (next: boolean): void => {
    if (disabled) return;
    if (props.checked === undefined) setInternal(next);
    props.onCheckedChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      checked: current,
      disabled,
      onCheckedChange(next: boolean, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [current, disabled],
  );
  const sdk = useSdk('switch', sdkOptions);
  const action = useActions<View>(
    'switch',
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
      accessibilityRole="switch"
      accessibilityLabel={props.label}
      accessibilityState={{ checked: current, disabled }}
      {...accessibilityProps(props.accessibility)}
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: 10, opacity: disabled ? 0.5 : 1, ...NO_OUTLINE },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      <View
        style={{
          width: 44,
          height: 26,
          borderRadius: 13,
          backgroundColor: current ? colors.accent : colors.border,
          padding: 3,
          justifyContent: 'center',
        }}
      >
        <View
          ref={sdk.slot<View>('thumb')}
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: current ? colors.accentText : '#ffffff',
            alignSelf: current ? 'flex-end' : 'flex-start',
          }}
        />
      </View>
      {props.label ? <RNText style={bodyTextStyle(colors)}>{props.label}</RNText> : null}
    </Pressable>
  );
}
