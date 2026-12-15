import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = fileURLToPath(new URL('../oxlint/tests.js', import.meta.url));
const OXLINT = path.join(path.dirname(createRequire(import.meta.url).resolve('oxlint/package.json')), 'bin', 'oxlint');
const HEADER = "import { LIMIT, CONFIG, ITEMS, parse, store } from './source';\n";

const VALID = [
  `expect(parse('a')).toBe(1);`,
  `expect(parse(LIMIT)).toEqual({ limit: 5 });`,
  `expect(store.count).toBe(1);`,
  `expect(ITEMS.map((item) => parse(item))).toEqual([1, 2]);`,
  `expect(LIMIT).toBe(parse('5'));`,
  `expect(['a', 'b']).toContain(parse('a'));`,
  `const seen = [];\nstore.on((value) => seen.push(value));\nexpect(seen).toEqual([]);`,
  `let count = 0;\ncount += 1;\nexpect(count).toBe(1);`,
  `expect(CONFIG.handler).toHaveBeenCalled();`,
  `expect(LIMIT).toThrow();`,
  `expect(parse('a')).toBe(parse('a'));`,
  `for (const item of ITEMS) expect(item).toBe(1);`,
];

const INVALID = [
  `expect(true).toBe(true);`,
  `expect(1 + 1).toBe(2);`,
  `expect(LIMIT).toBe(5);`,
  `expect(LIMIT).not.toBe(6);`,
  `expect(CONFIG.limits).toEqual({ cpu: 50 });`,
  `expect(CONFIG['retry']).toBeDefined();`,
  `expect(ITEMS).toContain('a');`,
  `expect(ITEMS).toMatchSnapshot();`,
  `expect(LIMIT).toBeLessThan(CONFIG.max);`,
  `expect(ITEMS.map((item) => item.label)).toEqual(['A', 'B']);`,
  `expect(Object.keys(CONFIG)).toEqual(['limits']);`,
  `expect(Object.keys(CONFIG).sort()).toEqual(['limits']);`,
  `const expected = 5;\nexpect(LIMIT).toBe(expected);`,
  `const value = { a: 1 };\nexpect(value).toEqual({ a: 1 });`,
  `const a = 'x';\nexpect(a).toBe(a);`,
];

let dir = '';
let counts = new Map();

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'no-tautology-'));
  const config = { jsPlugins: [PLUGIN], categories: { correctness: 'off' }, rules: { 'tests/no-tautology': 'error' } };
  writeFileSync(path.join(dir, 'oxlintrc.json'), JSON.stringify(config));
  const files = [...VALID.map((code, i) => [`valid-${i}.test.ts`, code]), ...INVALID.map((code, i) => [`invalid-${i}.test.ts`, code])];
  for (const [name, code] of files) writeFileSync(path.join(dir, name), HEADER + code);
  const run = Bun.spawnSync([OXLINT, '-c', path.join(dir, 'oxlintrc.json'), '-f', 'json', ...files.map(([name]) => name)], { cwd: dir });
  const { diagnostics } = JSON.parse(run.stdout.toString());
  counts = new Map();
  for (const { filename } of diagnostics) counts.set(path.basename(filename), (counts.get(path.basename(filename)) ?? 0) + 1);
});

afterAll(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('tests/no-tautology', () => {
  test.each(VALID.map((code, i) => [code, i]))('allows %s', (_code, i) => {
    expect(counts.get(`valid-${i}.test.ts`) ?? 0).toBe(0);
  });

  test.each(INVALID.map((code, i) => [code, i]))('reports %s', (_code, i) => {
    expect(counts.get(`invalid-${i}.test.ts`) ?? 0).toBe(1);
  });
});
