import type { FrameProps, UseActions } from './interaction.types';

export const useActions: UseActions = (_family, _actions, ref) => ref;

export function InteractionFrame({ children }: FrameProps): React.ReactElement {
  return <>{children}</>;
}
