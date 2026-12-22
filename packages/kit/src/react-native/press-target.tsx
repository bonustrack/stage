import { Pressable } from 'react-native';

export const pressTarget: (family: string, method?: string) => typeof Pressable = () => Pressable;

export const localTarget = (family: string, method: string): typeof Pressable => pressTarget(family, method);
