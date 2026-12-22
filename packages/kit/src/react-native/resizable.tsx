import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { accessibilityProps, weightStyle, type A2uiCommonProps } from './a2ui-props';
import { useActions } from './interaction';
import { useSdk } from './sdk-bridge';
import { cardBoxStyle, NO_OUTLINE, useUiColors } from './ui-styles';

export interface ResizablePanelItem {
  id: string;
  content: ReactNode;
  minSize?: number;
  maxSize?: number;
}

export interface ResizableProps extends A2uiCommonProps {
  panels: readonly ResizablePanelItem[];
  layout?: readonly number[];
  defaultLayout?: readonly number[];
  onLayoutChange?: (layout: number[]) => void;
  orientation?: 'horizontal' | 'vertical';
  step?: number;
  disabled?: boolean;
  dark?: boolean;
  style?: ViewStyle;
}

function initialLayout(count: number, provided?: readonly number[]): number[] {
  if (provided && provided.length === count) return [...provided];
  if (count === 0) return [];
  const even = Math.round((100 / count) * 10) / 10;
  return Array.from({ length: count }, () => even);
}

function nudgeLayout(layout: readonly number[], index: number, delta: number, panels: readonly ResizablePanelItem[]): number[] {
  const left = layout[index];
  const right = layout[index + 1];
  if (left === undefined || right === undefined) return [...layout];
  const leftMin = panels[index]?.minSize ?? 15;
  const rightMin = panels[index + 1]?.minSize ?? 15;
  const nextLeft = Math.min(left + right - rightMin, Math.max(leftMin, left + delta));
  const nextRight = left + right - nextLeft;
  const out = [...layout];
  out[index] = Math.round(nextLeft * 10) / 10;
  out[index + 1] = Math.round(nextRight * 10) / 10;
  return out;
}

export function Resizable(props: ResizableProps): React.ReactElement {
  const orientation = props.orientation ?? 'horizontal';
  const horizontal = orientation === 'horizontal';
  const step = props.step ?? 10;
  const disabled = props.disabled === true;
  const [internal, setInternal] = useState<number[]>(() => initialLayout(props.panels.length, props.defaultLayout));
  const sizes = props.layout ? [...props.layout] : internal;
  const colors = useUiColors(props.dark);

  const commit = (next: number[]): void => {
    if (disabled) return;
    if (props.layout === undefined) setInternal(next);
    props.onLayoutChange?.(next);
  };

  const sdkOptions = useMemo(
    () => ({
      layout: sizes,
      orientation,
      disabled,
      onLayoutChange(next: number[], details: { event?: Event }) {
        if (details.event?.isTrusted) commit(next);
      },
    }),
    [sizes, orientation, disabled],
  );
  const sdk = useSdk('resizable', sdkOptions);
  const resizeAction = useActions<View>(
    'resizable',
    disabled || props.panels.length < 2
      ? []
      : [
          {
            name: 'setPrimarySize',
            read: () => sizes[0] ?? 50,
            value: { type: 'number', minimum: 15, maximum: 85 },
            run: (v) => {
              if (typeof v === 'number' && sizes[0] !== undefined) commit(nudgeLayout(sizes, 0, v - sizes[0], props.panels));
            },
          },
        ],
  );

  return (
    <View
      ref={sdk.slot<View>('root', undefined, resizeAction)}
      {...accessibilityProps(props.accessibility)}
      style={[
        cardBoxStyle(colors),
        { flexDirection: horizontal ? 'row' : 'column', minHeight: 140 },
        weightStyle(props.weight),
        props.style,
      ]}
    >
      {props.panels.map((panel, index) => (
        <View key={panel.id} style={{ flex: sizes[index] ?? 50, flexDirection: horizontal ? 'row' : 'column' }}>
          <View ref={sdk.slot<View>('panel', { id: panel.id })} style={{ flex: 1, padding: 12 }}>
            {panel.content}
          </View>
          {index < props.panels.length - 1 ? (
            <Pressable
              ref={sdk.slot<View>('handle', { index })}
              disabled={disabled}
              onPress={() => {
                const current = sizes[index] ?? 50;
                const dir = current >= 70 ? -step : step;
                commit(nudgeLayout(sizes, index, dir, props.panels));
              }}
              accessibilityRole="adjustable"
              accessibilityLabel={`Resize panels ${index + 1} and ${index + 2}`}
              style={{
                width: horizontal ? 8 : undefined,
                height: horizontal ? undefined : 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.raised,
                ...NO_OUTLINE,
              }}
            >
              <View style={{ width: horizontal ? 2 : 24, height: horizontal ? 24 : 2, borderRadius: 1, backgroundColor: colors.border }} />
            </Pressable>
          ) : null}
        </View>
      ))}
    </View>
  );
}
