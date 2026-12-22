import { expect, test } from 'bun:test';
import { resolve } from 'node:path';
import manifest from '../package.json';

const ORIGINAL_EXPORTS = [
  '.',
  './a2ui/catalog',
  './a2ui/client',
  './a2ui/evaluate',
  './a2ui/expression',
  './a2ui/functions',
  './a2ui/json-schema',
  './a2ui/kit-catalog',
  './a2ui/kit-catalog-extend',
  './a2ui/pointer',
  './a2ui/protocol',
  './a2ui/schemas',
  './a2ui/snapshot',
  './a2ui/stream',
  './avatar',
  './badge',
  './chart',
  './icons',
  './icons-a2ui',
  './layout',
  './link',
  './markdown-styles',
  './overlay.styles',
  './sortable',
  './react-native/a2ui-context',
  './react-native/a2ui-props',
  './react-native/a2ui-media',
  './react-native/a2ui-renderers',
  './react-native/a2ui-session',
  './react-native/a2ui-surface',
  './react-native/audio-player',
  './react-native/badge',
  './react-native/button',
  './react-native/card',
  './react-native/chart',
  './react-native/check-box',
  './react-native/choice-picker',
  './react-native/color-picker',
  './react-native/column',
  './react-native/context-menu',
  './react-native/content-color',
  './react-native/date-time-input',
  './react-native/divider',
  './react-native/dropdown-menu',
  './react-native/file-picker',
  './react-native/fonts',
  './react-native/gesture-pressable',
  './react-native/glyph',
  './react-native/icon',
  './react-native/image',
  './react-native/list',
  './react-native/list-view',
  './react-native/menu',
  './react-native/modal',
  './react-native/pressable',
  './react-native/qr-code',
  './react-native/row',
  './react-native/slider',
  './react-native/sortable',
  './react-native/spinner',
  './react-native/tabs',
  './react-native/text',
  './react-native/text-field',
  './react-native/theme-context',
  './react-native/title',
  './react-native/tooltip',
  './react-native/video',
  './react-native/voice-recorder',
  './theme',
  './theme-derive',
  './tokens',
] as const;

const UI_SDK_EXPORTS = [
  './react-native/accordion',
  './react-native/alert-dialog',
  './react-native/autocomplete',
  './react-native/avatar',
  './react-native/button',
  './react-native/calendar',
  './react-native/carousel',
  './react-native/checkbox',
  './react-native/collapsible',
  './react-native/color-picker',
  './react-native/combobox',
  './react-native/command',
  './react-native/date-input',
  './react-native/date-picker',
  './react-native/dialog',
  './react-native/drawer',
  './react-native/field',
  './react-native/file-input',
  './react-native/hover-card',
  './react-native/image-cropper',
  './react-native/input',
  './react-native/label',
  './react-native/listbox',
  './react-native/menu',
  './react-native/menubar',
  './react-native/meter',
  './react-native/navigation-menu',
  './react-native/number-input',
  './react-native/otp-input',
  './react-native/pagination',
  './react-native/password-input',
  './react-native/popover',
  './react-native/preferences',
  './react-native/progress',
  './react-native/radio',
  './react-native/rating',
  './react-native/resizable',
  './react-native/scroll-area',
  './react-native/segmented-control',
  './react-native/select',
  './react-native/separator',
  './react-native/slider',
  './react-native/stepper',
  './react-native/switch',
  './react-native/tabs',
  './react-native/textarea',
  './react-native/time-input',
  './react-native/timeline',
  './react-native/toast',
  './react-native/toggle',
  './react-native/token-input',
  './react-native/toolbar',
  './react-native/tooltip',
  './react-native/tree',
  './react-native/trigger-menu',
  './react-native/waterfall',
] as const;

test('native Kit entrypoints preserve all 71 original exports, cover all 56 UI SDK families, and never load UI SDK or browser code', async () => {
  const keys = Object.keys(manifest.exports);
  expect(ORIGINAL_EXPORTS).toHaveLength(71);
  expect(UI_SDK_EXPORTS).toHaveLength(56);
  for (const key of ORIGINAL_EXPORTS) expect(keys).toContain(key);
  for (const key of UI_SDK_EXPORTS) expect(keys).toContain(key);

  const entrypoints = Object.values(manifest.exports).map((path) => resolve(import.meta.dir, '..', path));
  const build = await Bun.build({ entrypoints, packages: 'external', write: false, metafile: true });
  if (!build.metafile) throw new Error('Missing import graph');
  const { inputs } = build.metafile;
  const paths = Object.keys(inputs);
  for (const seam of ['interaction.tsx', 'press-target.tsx', 'parts.ts', 'sdk-bridge.ts']) {
    expect(paths.some((path) => path.endsWith(`/${seam}`))).toBe(true);
    const metroWebOverride = seam.replace('.', '.web.');
    expect(await Bun.file(resolve(import.meta.dir, '../src/react-native', metroWebOverride)).exists()).toBe(true);
  }
  expect(
    paths.filter((path) =>
      /\/(?:[^/]+\.web|part-bindings|webmcp|ui-sdk|action-policy|form-tool|agent-registry|sdk-parts|field-behavior|control-behavior)\.tsx?$/.test(
        path,
      ),
    ),
  ).toEqual([]);
  const imports = Object.values(inputs).flatMap((file) => file.imports.map(({ path }) => path));
  expect(imports.filter((path) => path.startsWith('@ui-sdk/'))).toEqual([]);
});
