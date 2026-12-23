import { useMemo, useState } from 'react';
import { Pressable, TextInput, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, inputBoxStyle, NO_OUTLINE, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface NumberInputProps extends A2uiCommonProps {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function clampNumber(next: number, min: number | undefined, max: number | undefined): number {
  let out = next;
  if (min !== undefined) out = Math.max(min, out);
  if (max !== undefined) out = Math.min(max, out);
  return Math.round(out * 1e6) / 1e6;
}

function StepButton({
  slotName,
  icon,
  disabled,
  label,
  colors,
  slot,
  onPress,
}: {
  slotName: 'decrement' | 'increment';
  icon: 'minus' | 'plus';
  disabled: boolean;
  label: string;
  colors: UiSurfaceColors;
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
      style={{ padding: 4, opacity: disabled ? 0.35 : 1, ...NO_OUTLINE }}
    >
      <Icon name={icon} size={14} color={colors.text} />
    </Pressable>
  );
}

function displayNumber(controlled: boolean, current: number | null, draft: string): string {
  if (!controlled) return draft;
  return current === null ? '' : String(current);
}

function isAtBound(locked: boolean, current: number | null, bound: number | undefined, cmp: 'min' | 'max'): boolean {
  if (locked || bound === undefined || current === null) return locked;
  return cmp === 'min' ? current <= bound : current >= bound;
}

function parseDraftText(text: string, setDraft: (v: string) => void, commit: (next: number | null) => void): void {
  setDraft(text);
  if (text.trim() === '') {
    commit(null);
    return;
  }
  const parsed = Number(text);
  if (Number.isFinite(parsed)) commit(parsed);
}

export function NumberInput(props: NumberInputProps): React.ReactElement {
  const step = props.step ?? 1;
  const disabled = props.disabled === true;
  const locked = disabled || props.readOnly === true;
  const [internal, setInternal] = useState<number | null>(props.defaultValue === undefined ? 0 : props.defaultValue);
  const current = props.value !== undefined ? props.value : internal;
  const [draft, setDraft] = useState(current === null ? '' : String(current));
  const colors = useUiColors(props.dark);

  const commit = (next: number | null): void => {
    if (locked) return;
    const bounded = next === null ? null : clampNumber(next, props.min, props.max);
    if (props.value === undefined) setInternal(bounded);
    setDraft(bounded === null ? '' : String(bounded));
    props.onValueChange?.(bounded);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      min: props.min,
      max: props.max,
      step,
      disabled,
      readOnly: props.readOnly === true,
      onValueChange(next: number | null, details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [current, props.min, props.max, step, disabled, props.readOnly],
  );
  const sdk = useSdk('number-input', sdkOptions);
  const numAction = useActions<TextInput>(
    'number-input',
    locked
      ? []
      : [
          {
            name: 'setValue',
            read: () => current ?? 0,
            step,
            value: { type: 'number', minimum: props.min, maximum: props.max },
            run: (next) => {
              if (typeof next === 'number') commit(next);
            },
          },
        ],
  );
  const label = props.label ?? props.placeholder ?? 'Number';

  return (
    <View
      ref={sdk.slot<View>('root')}
      {...accessibilityProps(props.accessibility)}
      style={[
        inputBoxStyle(colors, disabled),
        { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      <StepButton
        slotName="decrement"
        icon="minus"
        disabled={isAtBound(locked, current, props.min, 'min')}
        label={`Decrease ${label}`}
        colors={colors}
        slot={sdk.slot}
        onPress={() => {
          commit((current ?? props.min ?? 0) - step);
        }}
      />
      <TextInput
        ref={sdk.slot<TextInput>('control', undefined, numAction)}
        value={displayNumber(props.value !== undefined, current, draft)}
        onChangeText={(text) => {
          parseDraftText(text, setDraft, commit);
        }}
        keyboardType="numeric"
        editable={!locked}
        placeholder={props.placeholder}
        placeholderTextColor={colors.sub}
        accessibilityLabel={label}
        style={[{ flex: 1, textAlign: 'center', padding: 0, margin: 0, ...NO_OUTLINE }, bodyTextStyle(colors)]}
      />
      <StepButton
        slotName="increment"
        icon="plus"
        disabled={isAtBound(locked, current, props.max, 'max')}
        label={`Increase ${label}`}
        colors={colors}
        slot={sdk.slot}
        onPress={() => {
          commit((current ?? props.min ?? 0) + step);
        }}
      />
    </View>
  );
}
