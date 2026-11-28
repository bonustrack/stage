# @stage-labs/config

Shared lint, TypeScript and knip presets and the `stage` CLI. Generic and repo-agnostic, so any repo can use the same rules and `tsconfig` bases.

It ships the **generic building blocks only**. Repo-specific topology (monorepo scoping, knip workspaces, per-app/per-package rules) stays in the consuming repo, in its `stage.config.js` and `.oxlintrc.json`.

## Install

```sh
bun add -D @stage-labs/config oxlint oxlint-tsgolint eslint typescript
```

`eslint` is needed only for the `core` oxlint plugin. Version 0.1.0-beta.3 removed the ESLint presets (`eslint/base`, `eslint/single`, `eslint/vue`), the ESLint mode of `stage lint` and the Vue presets: stay on 0.1.0-beta.2 to keep them. Version 0.1.0-beta.8 added the `tests` plugin (`tests/no-tautology`). Version 0.1.0-beta.7 renamed `stage typecheck` to `stage check` (`bun check`, no `tsc` fallback), added `stage fmt` and removed the madge preset, `stage madge` and `stage-madge`: turn on oxlint's `import/no-cycle` instead.

## `stage lint`

`stage lint` runs `oxlint --type-aware` with the root `.oxlintrc.json` on the whole repo, on the given paths, or on the `--changed` files, and passes the other flags (`--fix`, `-f`, ...) to oxlint. It stops with an error when there is no `.oxlintrc.json`. Four JS plugins bring the rules oxlint does not have natively:

- `@stage-labs/config/oxlint/comments`: `comments/no-comments`
- `@stage-labs/config/oxlint/text`: `text/no-em-dash`
- `@stage-labs/config/oxlint/tests`: `tests/no-tautology`, for test files (see below)
- `@stage-labs/config/oxlint/core`: ESLint's own `no-restricted-syntax` and `quotes`, as `core/no-restricted-syntax` and `core/quotes`

```json
{
  "jsPlugins": [
    "@stage-labs/config/oxlint/comments",
    "@stage-labs/config/oxlint/text",
    "@stage-labs/config/oxlint/tests",
    "@stage-labs/config/oxlint/core"
  ]
}
```

`tests/no-tautology` reports an `expect(...)` assertion whose outcome is fixed when the test is written, because neither the value under test nor the expected value runs any code: `expect(true).toBe(true)`, `expect(LIMIT).toBe(5)`, `expect(OPTIONS.map((o) => o.label)).toEqual(['A', 'B'])`, `const a = 1; expect(a).toBe(1)`. Such a test only restates the source and can never catch a bug. A side counts as constant when it is built from literals, imported bindings named in `CONSTANT_CASE`, `const` bindings with constant values (an object or array only when nothing but the assertion reads it), member reads with literal keys and pure built-ins over constants (`Object.keys`, `Array.isArray`, `map`, `filter`, `join`, ...). Spy and throw matchers (`toHaveBeenCalled*`, `toThrow*`, `resolves`, `rejects`) are skipped. Turn it on for test files only:

```json
{ "overrides": [{ "files": ["**/test/**", "**/*.{test,spec}.{ts,tsx}"], "rules": { "tests/no-tautology": "error" } }] }
```

- `stage lint` / `stage lint --fix`: the whole repo.
- `stage lint --changed`: only files changed since the upstream branch (or since HEAD when there is none), plus untracked ones. A type change can create findings in unchanged files, so keep the full lint in CI.
- `stage lint <paths>`: only those paths.

## `stage check`

Runs `bun check` (Bun 1.4.4 or later, the built-in TypeScript 7 checker) on every workspace of `stage.config.js` that has a `tsconfig.json`, one after the other, and lists the ones that failed. Other flags go to `bun check`.

## `stage fmt`

Runs Bun's built-in `bun fmt` with the other flags (`--check`, `--changed`, paths). It stops with an error when the root `bunfig.toml` has no `[fmt]` section, since `bun fmt` would otherwise fall back to 80 columns and double quotes. A `bunfig.toml` can't extend a package, so copy the section. Stage uses:

```toml
[fmt]
printWidth = 140
singleQuote = true
objectWrap = "collapse"
```

`stage fmt --check` fails when a file needs formatting (use it in CI). With root scripts `"fmt": "stage fmt"` and `"check": "stage check"`, plain `bun fmt` and `bun check` run them. Skip vendored or generated files with `ignorePatterns` in the same section.

## `stage knip`

Runs knip with a config built from the `stage.config.js` workspaces (`@stage-labs/config/knip`), or with the repo's own knip config when it has one.

## TypeScript

Extend the matching `tsconfig` base:

```jsonc
{ "extends": "@stage-labs/config/tsconfig/base.json" }
```

- `tsconfig/base.json`: strict base for pure-TS packages, with `types: []` (list the global types a project needs)
- `tsconfig/react-native.json`: layer on top of `expo/tsconfig.base`

`base.json` and `react-native.json` take `lib` from `tsconfig/lib.json`: ES2024, the ESNext parts that TypeScript 5.9 and 7 declare the same way (array, decorators, disposable, error, float16, iterator, promise, shared memory) and the DOM. Plain `ESNext` means more in TypeScript 7 (Temporal, `RegExp.escape`, `Uint8Array` hex and base64, `Map.getOrInsert`, Set methods), so the explicit list keeps `tsc` and `bun check` on the same APIs. These lib names need TypeScript 5.9 or later.
