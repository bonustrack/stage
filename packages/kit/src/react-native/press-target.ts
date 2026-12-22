import { Pressable } from 'react-native';

export const pressTarget: (family: string, method?: string) => typeof Pressable = () => Pressable;

export const localTarget = pressTarget;
