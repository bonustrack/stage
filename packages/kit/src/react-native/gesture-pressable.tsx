import { useMemo, type ReactNode } from 'react';
import { View, type TextStyle, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import { useActions } from './interaction';

export type SwipeDir = 'left' | 'right' | 'up' | 'down';

export interface GesturePoint {
  x: number;
  y: number;
}

export interface GesturePressableProps {
  children: ReactNode;
  onPress?: (point: GesturePoint) => void;
  onLongPress?: () => void;
  onSwipe?: (direction: SwipeDir) => void;
  hitSlop?: number;
}

const SWIPE_THRESHOLD = 40;

const TAPPABLE: ViewStyle & Pick<TextStyle, 'userSelect'> = { cursor: 'pointer', userSelect: 'none' };

function pickDirection(dx: number, dy: number): SwipeDir | undefined {
  if (Math.abs(dx) < SWIPE_THRESHOLD && Math.abs(dy) < SWIPE_THRESHOLD) return undefined;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

export function GesturePressable(props: GesturePressableProps): React.ReactElement {
  const { children, onPress, onLongPress, onSwipe, hitSlop } = props;

  const actions = [];
  if (onPress) actions.push({ name: 'activate' });
  if (onLongPress) actions.push({ name: 'hold', run: onLongPress });
  if (onSwipe) {
    for (const direction of ['left', 'right', 'up', 'down'] as const) {
      actions.push({
        name: `swipe_${direction}`,
        run: () => {
          onSwipe(direction);
        },
      });
    }
  }
  const target = useActions<View>('gesture', actions);
  const gesture = useMemo(() => {
    const touchAction = onSwipe ? 'none' : 'manipulation';
    const tap = Gesture.Tap().onEnd((e, success) => {
      if (success && onPress) runOnJS(onPress)({ x: e.absoluteX, y: e.absoluteY });
    });
    if (hitSlop !== undefined) tap.hitSlop(hitSlop);
    const long = Gesture.LongPress()
      .minDuration(350)
      .onStart(() => {
        if (onLongPress) runOnJS(onLongPress)();
      });
    const pan = Gesture.Pan().onEnd((e) => {
      if (!onSwipe) return;
      const dir = pickDirection(e.translationX, e.translationY);
      if (dir) runOnJS(onSwipe)(dir);
    });
    for (const g of [tap, long, pan]) g.config.touchAction = touchAction;
    return Gesture.Exclusive(long, pan, tap);
  }, [onPress, onLongPress, onSwipe, hitSlop]);

  return (
    <GestureDetector gesture={gesture}>
      <View ref={target} hitSlop={hitSlop} style={onPress !== undefined || onLongPress !== undefined ? TAPPABLE : undefined}>
        {children}
      </View>
    </GestureDetector>
  );
}
