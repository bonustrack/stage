import { forwardRef, useContext } from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';
import { useActions } from './interaction';
import type { KitAction } from './interaction.types';
import { TriggerContext } from './trigger-context';

import { pressAction } from './press-action';

export function pressTarget(family: string, method = 'activate') {
  return forwardRef<View, PressableProps>(function PressTarget(props, ref) {
    const trigger = useContext(TriggerContext);
    const actions: KitAction[] = [];
    const { onPress, onLongPress } = props;
    if (onPress && onPress !== trigger) actions.push(pressAction(method, onPress));
    if (onLongPress) actions.push(pressAction('hold', onLongPress));
    const target = useActions(family, props.disabled ? [] : actions, ref);
    return <Pressable {...props} ref={target} />;
  });
}

type LocalProps = Omit<PressableProps, 'onPress'> & { onPress?: () => void };

export function localTarget(family: string, method: string) {
  return forwardRef<View, LocalProps>(function LocalTarget(props, ref) {
    const action = { name: method, local: true, run: props.onPress, selected: props.accessibilityState?.selected };
    const target = useActions(family, props.disabled || !props.onPress ? [] : [action], ref);
    return <Pressable {...props} ref={target} />;
  });
}
