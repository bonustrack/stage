import type { TextStyle, ViewStyle } from 'react-native';
import { surfaceColor } from '../layout';
import { CONTROL_RADIUS_DEFAULT, FONT_SIZE, RADIUS_SCALE, fontName, kitPalette, type KitPalette, type Scheme } from '../tokens';
import { useKitPalette, useKitScheme } from './theme-context';

export interface UiSurfaceColors {
  scheme: Scheme;
  dark: boolean;
  palette: KitPalette;
  bg: string;
  raised: string;
  elevated: string;
  text: string;
  sub: string;
  border: string;
  accent: string;
  accentText: string;
  danger: string;
  success: string;
  warning: string;
}

export const NO_OUTLINE: ViewStyle = { outlineWidth: 0, outlineStyle: 'solid' };

export function useUiColors(dark?: boolean): UiSurfaceColors {
  const contextScheme = useKitScheme();
  const contextPalette = useKitPalette();
  const scheme: Scheme = dark === undefined ? contextScheme : dark ? 'dark' : 'light';
  const palette = scheme === contextScheme ? contextPalette : kitPalette(scheme);
  const isDark = scheme === 'dark';
  return {
    scheme,
    dark: isDark,
    palette,
    bg: surfaceColor('surface', palette) ?? palette.bg,
    raised: surfaceColor('raised', palette) ?? palette.inputBg,
    elevated: surfaceColor('raised', palette) ?? palette.bg,
    text: palette.text,
    sub: palette.sub,
    border: palette.border,
    accent: isDark ? '#ffffff' : '#000000',
    accentText: isDark ? '#000000' : '#ffffff',
    danger: palette.danger,
    success: palette.success,
    warning: '#f5a623',
  };
}

export function cardBoxStyle(c: UiSurfaceColors): ViewStyle {
  return { backgroundColor: c.bg, borderWidth: 1, borderColor: c.border, borderRadius: CONTROL_RADIUS_DEFAULT, overflow: 'hidden' };
}

export function inputBoxStyle(c: UiSurfaceColors, disabled?: boolean): ViewStyle {
  return {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: c.raised,
    borderRadius: CONTROL_RADIUS_DEFAULT,
    borderWidth: 1,
    borderColor: c.border,
    opacity: disabled ? 0.5 : 1,
    ...NO_OUTLINE,
  };
}

export function bodyTextStyle(c: UiSurfaceColors, muted?: boolean): TextStyle {
  return { color: muted ? c.sub : c.text, fontSize: FONT_SIZE.xs, fontFamily: fontName.sans };
}

export function headingTextStyle(c: UiSurfaceColors): TextStyle {
  return { color: c.text, fontSize: FONT_SIZE.sm, fontFamily: fontName.head };
}

export function pillButtonStyle(c: UiSurfaceColors, active?: boolean, disabled?: boolean): ViewStyle {
  return {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS_SCALE.pill,
    backgroundColor: active ? c.accent : c.raised,
    opacity: disabled ? 0.45 : 1,
    alignItems: 'center',
    justifyContent: 'center',
    ...NO_OUTLINE,
  };
}
