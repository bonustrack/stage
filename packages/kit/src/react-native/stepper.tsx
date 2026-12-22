import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text as RNText, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { Icon } from './icon';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { bodyTextStyle, cardBoxStyle, headingTextStyle, NO_OUTLINE, pillButtonStyle, useUiColors, type UiSurfaceColors } from './ui-styles';

export interface StepperStep {
  value: string;
  title: string;
  description?: string;
  content?: ReactNode;
  disabled?: boolean;
}

export interface StepperProps extends A2uiCommonProps {
  steps: readonly StepperStep[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: 'horizontal' | 'vertical';
  linear?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function StepBadge({ completed, active, index, colors }: { completed: boolean; active: boolean; index: number; colors: UiSurfaceColors }) {
  const bg = active || completed ? colors.accent : colors.raised;
  const fg = active ? colors.accentText : colors.sub;
  return (
    <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
      {completed ? (
        <Icon name="check" size={14} color={colors.accentText} />
      ) : (
        <RNText style={{ color: fg, fontSize: 12 }}>{index + 1}</RNText>
      )}
    </View>
  );
}

function StepItem({
  step,
  index,
  activeIndex,
  horizontal,
  linear,
  showSeparator,
  colors,
  slot,
  onSelect,
}: {
  step: StepperStep;
  index: number;
  activeIndex: number;
  horizontal: boolean;
  linear: boolean;
  showSeparator: boolean;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  onSelect: () => void;
}): React.ReactElement {
  const blocked = step.disabled === true || (linear && index > activeIndex + 1);
  return (
    <View
      ref={slot<View>('item', { value: step.value, disabled: blocked })}
      style={{ flex: horizontal ? 1 : undefined, flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <Pressable
        ref={slot<View>('trigger', { value: step.value, disabled: blocked })}
        disabled={blocked}
        onPress={onSelect}
        accessibilityRole="button"
        accessibilityLabel={step.title}
        accessibilityState={{ selected: index === activeIndex, disabled: blocked }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, opacity: blocked ? 0.45 : 1, ...NO_OUTLINE }}
      >
        <View ref={slot<View>('indicator', { value: step.value })}>
          <StepBadge completed={index < activeIndex} active={index === activeIndex} index={index} colors={colors} />
        </View>
        <View>
          <RNText ref={slot<RNText>('title', { value: step.value })} style={headingTextStyle(colors)}>
            {step.title}
          </RNText>
          {step.description ? (
            <RNText ref={slot<RNText>('description', { value: step.value })} style={bodyTextStyle(colors, true)}>
              {step.description}
            </RNText>
          ) : null}
        </View>
      </Pressable>
      {showSeparator ? <View ref={slot<View>('separator')} style={{ flex: 1, height: 1, backgroundColor: colors.border }} /> : null}
    </View>
  );
}

function StepControls({
  prevStep,
  nextStep,
  colors,
  slot,
  select,
}: {
  prevStep?: StepperStep;
  nextStep?: StepperStep;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
  select: (next: string) => void;
}): React.ReactElement {
  const prevAction = useActions<View>(
    'stepper',
    prevStep
      ? [
          {
            name: 'previous',
            run: () => {
              select(prevStep.value);
            },
          },
        ]
      : [],
  );
  const nextAction = useActions<View>(
    'stepper',
    nextStep
      ? [
          {
            name: 'next',
            run: () => {
              select(nextStep.value);
            },
          },
        ]
      : [],
  );
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
      <Pressable
        ref={slot<View>('previous', undefined, prevAction)}
        disabled={!prevStep}
        onPress={() => {
          if (prevStep) select(prevStep.value);
        }}
        accessibilityRole="button"
        accessibilityLabel="Previous step"
        style={pillButtonStyle(colors, false, !prevStep)}
      >
        <RNText style={bodyTextStyle(colors)}>Previous</RNText>
      </Pressable>
      <Pressable
        ref={slot<View>('next', undefined, nextAction)}
        disabled={!nextStep}
        onPress={() => {
          if (nextStep) select(nextStep.value);
        }}
        accessibilityRole="button"
        accessibilityLabel="Next step"
        style={pillButtonStyle(colors, true, !nextStep)}
      >
        <RNText style={{ ...bodyTextStyle(colors), color: colors.accentText }}>Next</RNText>
      </Pressable>
    </View>
  );
}

function StepPanel({
  step,
  colors,
  slot,
}: {
  step?: StepperStep;
  colors: UiSurfaceColors;
  slot: ReturnType<typeof useSdk>['slot'];
}): React.ReactElement | null {
  if (!step?.content) return null;
  return (
    <View ref={slot<View>('panel', { value: step.value })} style={[cardBoxStyle(colors), { padding: 14 }]}>
      {typeof step.content === 'string' ? <RNText style={bodyTextStyle(colors)}>{step.content}</RNText> : step.content}
    </View>
  );
}

function canSelectStep(steps: readonly StepperStep[], next: string, linear: boolean, activeIndex: number): boolean {
  const idx = steps.findIndex((s) => s.value === next);
  return idx >= 0 && !steps[idx]?.disabled && (!linear || idx <= activeIndex + 1);
}

export function Stepper(props: StepperProps): React.ReactElement {
  const {
    steps,
    value,
    defaultValue,
    onValueChange,
    orientation = 'horizontal',
    linear = false,
    dark,
    style,
    weight,
    accessibility,
  } = props;
  const [internal, setInternal] = useState(defaultValue ?? steps[0]?.value ?? '');
  const current = value ?? internal;
  const activeIndex = Math.max(
    0,
    steps.findIndex((s) => s.value === current),
  );
  const colors = useUiColors(dark);
  const horizontal = orientation === 'horizontal';

  const select = (next: string): void => {
    if (!canSelectStep(steps, next, linear, activeIndex)) return;
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      value: current,
      orientation,
      linear,
      onValueChange(next: string, details: { event?: Event }) {
        if (details.event?.isTrusted) select(next);
      },
    }),
    [current, orientation, linear],
  );
  const sdk = useSdk('stepper', sdkOptions);

  return (
    <View ref={sdk.slot<View>('root')} {...accessibilityProps(accessibility)} style={[{ gap: 12 }, weightStyle(weight), style]}>
      <View
        ref={sdk.slot<View>('list')}
        style={{ flexDirection: horizontal ? 'row' : 'column', gap: 8, alignItems: horizontal ? 'center' : 'stretch' }}
      >
        {steps.map((step, index) => (
          <StepItem
            key={step.value}
            step={step}
            index={index}
            activeIndex={activeIndex}
            horizontal={horizontal}
            linear={linear}
            showSeparator={horizontal && index < steps.length - 1}
            colors={colors}
            slot={sdk.slot}
            onSelect={() => {
              select(step.value);
            }}
          />
        ))}
      </View>
      <StepPanel step={steps[activeIndex]} colors={colors} slot={sdk.slot} />
      <StepControls prevStep={steps[activeIndex - 1]} nextStep={steps[activeIndex + 1]} colors={colors} slot={sdk.slot} select={select} />
    </View>
  );
}
