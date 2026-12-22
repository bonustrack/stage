import type { GestureResponderEvent } from 'react-native';
import type { KitAction } from './interaction.types';

type Press = (event: GestureResponderEvent) => unknown;

function withoutEvent(press: Press): press is () => unknown {
  return press.length === 0;
}

export function pressAction(name: string, press: Press): KitAction {
  return { name, run: withoutEvent(press) ? () => press() : undefined };
}
