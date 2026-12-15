import { describe, expect, test } from 'bun:test';
import { resolveBadgeStyle, type BadgeSize } from '../src/badge';
import { CONTROL_SIZES, controlBoxStyle, controlColors, controlTextStyle, textFieldStyle, type ControlSize } from '../src/control.styles';
import { markdownStyles } from '../src/markdown.styles';
import { resolveTextSize } from '../src/text.styles';
import { fontName, fontSize, type FontSizeName } from '../src/tokens';

const TEXT_SIZES: Record<FontSizeName, number> = { '3xs': 13, '2xs': 14, xs: 16, sm: 17, md: 18, lg: 19, xl: 20, '2xl': 24, '3xl': 26 };

describe('text size tokens', () => {
  test('all options resolve to their named numeric sizes', () => {
    for (const name of Object.keys(TEXT_SIZES) as FontSizeName[]) {
      expect(fontSize(name)).toBe(TEXT_SIZES[name]);
      expect(resolveTextSize(name, 'body')).toBe(TEXT_SIZES[name]);
      expect(resolveTextSize(name, 'caption')).toBe(TEXT_SIZES[name]);
    }
  });

  test('badge text follows its size mapping', () => {
    const badgeText: Record<BadgeSize, number> = { '3xs': 13, '2xs': 13, sm: 13, md: 15, lg: 16 };
    for (const scheme of ['light', 'dark'] as const) {
      for (const size of Object.keys(badgeText) as BadgeSize[]) {
        expect(resolveBadgeStyle(undefined, undefined, size, scheme).fontSize).toBe(badgeText[size]);
      }
    }
  });
});

describe('xs typography', () => {
  test('xs text is 16px and body and caption sizes are unchanged', () => {
    expect(resolveTextSize('xs', undefined)).toBe(16);
    expect(resolveTextSize(undefined, 'body')).toBe(18);
    expect(resolveTextSize(undefined, 'caption')).toBe(13);
  });

  test('input text matches each Text size without resizing controls or changing TextField', () => {
    for (const size of Object.keys(CONTROL_SIZES) as ControlSize[]) {
      for (const variant of ['soft', 'outline'] as const) {
        for (const dark of [false, true]) {
          const colors = controlColors(variant, dark);
          expect(controlTextStyle(size, colors)).toEqual({
            color: colors.text,
            fontSize: resolveTextSize(size, undefined),
            fontFamily: fontName.sans,
            padding: 0,
            margin: 0,
          });
          expect(controlBoxStyle(size, variant, colors, 8)).toMatchObject({
            minHeight: CONTROL_SIZES[size].minHeight,
            paddingHorizontal: CONTROL_SIZES[size].paddingHorizontal,
            paddingVertical: CONTROL_SIZES[size].paddingVertical,
          });
          expect(textFieldStyle({ baseColors: colors }).text.fontSize).toBe(16);
        }
      }
    }
  });

  test('Markdown defaults use xs, preserving larger headings and code sizes', () => {
    const styles = markdownStyles({ fg: '#fff', dark: true });
    for (const key of ['body', 'strong', 'em', 'bullet_list_icon', 'ordered_list_icon']) {
      expect(styles[key]).toMatchObject({ fontSize: 16, lineHeight: 23 });
    }
    for (const [index, fontSize] of [24, 20, 17, 16, 16, 16].entries()) {
      expect(styles[`heading${index + 1}`]).toMatchObject({ fontSize });
    }
    expect(styles.code_inline).toMatchObject({ fontSize: 14 });
    expect(styles.code_block).toMatchObject({ fontSize: 13 });
  });

  test('explicit Markdown body size and scaled headings are unchanged', () => {
    const styles = markdownStyles({ fg: '#000', dark: false, fontSize: 18, lineHeight: 27 });
    expect(styles.body).toMatchObject({ fontSize: 18, lineHeight: 27 });
    for (const [index, fontSize] of [29, 24, 21, 18, 18, 18].entries()) {
      expect(styles[`heading${index + 1}`]).toMatchObject({ fontSize });
    }
  });
});
