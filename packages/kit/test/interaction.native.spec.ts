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
  expect(paths.some((path) => path.endsWith('/interaction.tsx'))).toBe(true);
  expect(paths.some((path) => path.endsWith('/press-target.ts'))).toBe(true);
  expect(
    paths.filter((path) =>
      /\/(?:interaction\.web|press-target\.web|parts\.web|calendar\.web|webmcp|ui-sdk|action-policy|form-tool|agent-registry|sdk-parts|field-behavior|control-behavior)\.tsx?$/.test(
        path,
      ),
    ),
  ).toEqual([]);
  expect(paths.some((path) => path.endsWith('/parts.ts'))).toBe(true);
  const imports = Object.values(inputs).flatMap((file) => file.imports.map(({ path }) => path));
  expect(imports.filter((path) => path.startsWith('@ui-sdk/'))).toEqual([]);
});
