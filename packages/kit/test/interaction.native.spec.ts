import { expect, test } from 'bun:test';
import { resolve } from 'node:path';
import manifest from '../package.json';

test('native Kit entrypoints never load the UI SDK or browser registration code', async () => {
  const entrypoints = Object.values(manifest.exports).map((path) => resolve(import.meta.dir, '..', path));
  expect(entrypoints).toHaveLength(71);
  const build = await Bun.build({ entrypoints, packages: 'external', write: false, metafile: true });
  if (!build.metafile) throw new Error('Missing import graph');
  const { inputs } = build.metafile;
  const paths = Object.keys(inputs);
  for (const seam of ['interaction.tsx', 'press-target.tsx', 'parts.ts']) {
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
