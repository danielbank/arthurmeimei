# Can this repo upgrade from typescript@6.0.3 to typescript@7.0.2?

Researched 2026-12-13. The question assumes Next.js 16.5.1 and typescript-eslint 8.75.0, both current `latest` on npm. The branch `bump-dependencies-2026-12` still pins `next@16.4.6` and `@typescript-eslint/*@8.72.2` (`package.json`). Where 16.4.6 behaves differently from 16.5.1 for this question, that is noted.

**Bottom line: wait.** `next build` type-checks fine with TS 7.0.2. Linting does not: `eslint-config-next` loads typescript-eslint, and typescript-eslint 8.75.0 throws on purpose as soon as it sees TS 7. The tsconfig also needs three edits, which can be made now under TS 6.0.3 (see §4 and §5).

How claims are marked:

- **[pkg]**: read from a published npm tarball (unpacked into a scratch dir, never executed).
- **[src]**: read from the `microsoft/typescript-go` git tag `typescript/v7.0.2`, commit `2bd066d87f5bafd315be9f40889d0a60b9e58e0b`. This commit matches the `gitHead` in the published `typescript@7.0.2/package.json`.
- **[doc]**: from official docs, release notes or a maintainer statement.
- **Unverified**: inferred, or not confirmed against a primary source.

---

## 1. Does `typescript@7.x` still ship the JS compiler API?

**No.** The package is still named `typescript`, but `require('typescript')` now returns only version strings. The JS compiler API is no longer in the package.

| Field          | typescript@7.0.2                                                                                                        | Source                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `type`         | `"module"`                                                                                                              | [pkg] `typescript@7.0.2/package.json` |
| `main`         | not set                                                                                                                 | [pkg] same file                       |
| `bin`          | `{ "tsc": "./bin/tsc" }` (no `tsserver`, no `tsgo`)                                                                     | [pkg] same file                       |
| `exports["."]` | `"./lib/version.cjs"`                                                                                                   | [pkg] same file                       |
| other exports  | only `./unstable/sync`, `./unstable/async`, `./unstable/fs`, `./unstable/proto`, `./unstable/ast*` and `./package.json` | [pkg] same file                       |
| native binary  | supplied by `optionalDependencies` such as `@typescript/typescript-darwin-arm64@7.0.2`                                  | [pkg] same file                       |

- `lib/version.cjs` contains only `exports.version = version; exports.versionMajorMinor = "7.0";`. That means `ts.createProgram`, `ts.createSourceFile`, `ts.sys` and so on are `undefined` under TS 7. [pkg] `typescript@7.0.2/lib/version.cjs`
- `bin/tsc` imports `lib/tsc.js`. That file resolves the platform package `@typescript/typescript-<platform>-<arch>` through `lib/getExePath.js` and runs the Go executable with `execve` / `execFileSync`. The CLI is native, and the npm `tsc` entry is a thin Node shim. [pkg] `typescript@7.0.2/bin/tsc`, `lib/tsc.js`, `lib/getExePath.js`
- The package contains no `lib/typescript.js` and no `tsserver`. A search for `createProgram` across `dist/` and `lib/` finds nothing. [pkg]
- The `./unstable/*` exports are a new client API that talks to the Go process over IPC (`dist/api/sync/api.d.ts` exports the classes `API`, `Snapshot`, `Project`, `Program` and `Checker`). This API is not compatible with the old `ts.*` API. [pkg] `typescript@7.0.2/dist/api/sync/api.d.ts`
- The TypeScript team says: "While TypeScript 7.0 is here, it does not ship with an API." and "We expect TypeScript 7.1 to ship with a new (and different) API." [doc] <https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/> (July 8, 2026)
- The typescript-go README lists "API" as **not ready** and "Language service (LSP)" as **in progress**. [src] `README.md` at tag `typescript/v7.0.2`
- The old JS API is published separately as **`@typescript/typescript6`**. Its latest version is `6.0.2`, with `main: ./lib/typescript.js` and `bin: { tsc6 }`. [pkg] `npm view @typescript/typescript6@6.0.2`. The blog recommends aliasing it, for example `"typescript": "npm:@typescript/typescript6@^6.0.2"` together with `"@typescript/native": "npm:typescript@^7.0.2"`, and warns that "doing this will leave you only with a `tsc6` executable." [doc] same blog post, section "Running Side-by-Side with TypeScript 6.0"
  - Note: that alias resolves to 6.0.2, one patch release behind the `typescript@6.0.3` this repo uses. [pkg] `npm view` timestamps: 6.0.3 was published 2026-04-16.
- `@typescript/native-preview` is the pre-RC preview package, with a `tsgo` binary. From 7.0 RC onward the command is `tsc` in the `typescript` package itself. [src] `README.md`: "For TypeScript 7.0 RC and later, the command name is `tsc`."
- Release timing: `typescript@7.0.2` was published to npm on 2026-07-08. `7.1.0-beta` followed on 2026-10-20 and `7.1.1-rc` on 2026-12-04. The `latest` dist-tag is `7.0.2`, `rc` is `7.1.1-rc` and `beta` is `7.1.0-beta`. [pkg] `npm view typescript time` / `dist-tags`

## 2. What typescript-eslint officially supports

- `@typescript-eslint/parser@8.75.0` declares the peer dependency `"typescript": ">=4.8.4 <6.1.0"`. 8.75.0 is the current `latest`; only `8.75.1-alpha.*` canaries are newer, and the canary has the same range. [pkg] `npm view @typescript-eslint/parser@8.75.0 peerDependencies`, `npm view @typescript-eslint/parser@canary peerDependencies`
- `@typescript-eslint/typescript-estree@8.75.0` hard-codes `SUPPORTED_TYPESCRIPT_VERSIONS = '>=4.8.4 <6.1.0'`. [pkg] `dist/parseSettings/warnAboutTSVersion.js`
- **Hard failure on TS 7.** Both `@typescript-eslint/eslint-plugin@8.75.0` and `typescript-eslint@8.75.0` start with this check:
  ```js
  if (versionMajor >= 7) {
    console.error('typescript-eslint does not support TS 7.0. ...')
    throw new Error('typescript-eslint does not support TS 7.0.')
  }
  ```
  This is a thrown error, not a peer-dependency warning. [pkg] `@typescript-eslint/eslint-plugin@8.75.0/dist/index.js`, `typescript-eslint@8.75.0/dist/index.js`. The check was added in PR #12529 ("feat: add warning when TS 7 is detected", merged 2026-07-18): <https://github.com/typescript-eslint/typescript-eslint/pull/12529>
- typescript-estree also calls `require("typescript")` and uses `ts.*` directly in many files, for example `dist/convert-comments.js` and `dist/getModifiers.js`. Even plain, non-type-aware parsing would fail against TS 7's version-only export. [pkg]
- **Experimental TS 7.1 backend.** 8.75.0 includes `projectService.EXPERIMENTAL_backend: 'tsgo'` (or `TYPESCRIPT_ESLINT_EXPERIMENTAL_BACKEND=tsgo`). It has these requirements:
  - classic TypeScript **6.0** still installed as `typescript`. The code says: "The experimental tsgo backend requires classic TypeScript 6.0, but found …".
  - TS **7.1** installed as `@typescript/native`. The peer range is `npm:typescript@>=7.1.0-dev.20261009.1 || >=7.1.0-beta <7.1.0-dev`.
  - Node 20.19 / 22.12 or later.

  7.0.2 does **not** meet that range. [pkg] `typescript-estree@8.75.0/dist/parseSettings/createParseSettings.js`, `dist/native/checkNativeVersion.js`, and its `peerDependencies`. This backend came from PR #12803, merged 2026-11-10: <https://github.com/typescript-eslint/typescript-eslint/pull/12803>

- Maintainer statements:
  - Issue #12518 ("TypeScript 7.0.2 Support") was closed as not planned / duplicate. A maintainer wrote: "typescript-eslint isn't compatible with TS 7 at this time, because there is no TS 7 API at this time… set up typescript-eslint to use TS 6." <https://github.com/typescript-eslint/typescript-eslint/issues/12518>
  - The tracking issue #10940, "Use TS 7 (tsgo / typescript-go) for type information", is **open**. On 2026-09-29 a maintainer reported that work on "TypeScript 7.1 support" was in progress. <https://github.com/typescript-eslint/typescript-eslint/issues/10940>
- No released typescript-eslint version supports TS 7.0.x. No stable version yet supports 7.1 either; only the experimental, side-by-side backend exists.

**Impact on this repo.** `eslint.config.mjs` spreads `eslint-config-next/core-web-vitals`. `eslint-config-next@16.5.1` depends on `typescript-eslint ^8.56.0` and declares the peer `"typescript": ">=4.8.4 <6.1.0"`. [pkg] `npm view eslint-config-next@16.5.1`. With `typescript@7.0.2` installed, loading the ESLint config would throw. That would break `pnpm lint` and the `lint-staged` pre-commit `eslint --fix` (`package.json`). This is inferred from the code above; it was not run in this repo.

## 3. What Next.js 16.5.1 does with TS 7

### Build-time type check (`next build`)

- In Next 16.5.1, `experimental.useTypeScriptCli` **defaults to `true`**. [pkg] `next@16.5.1/dist/server/config-shared.js` (`useTypeScriptCli: true`). The same default is in `next@16.4.6/dist/server/config-shared.js`, the version currently pinned in this repo. This repo's `next.config.js` does not set the option.
- In CLI mode, `next build` runs the project's own `tsc` as a subprocess (`runTypeCheckCli`):
  ```
  tsc --project <tsconfig> --noEmit --declarationMap false --emitDeclarationOnly false [--tsBuildInfoFile <cacheDir>/.tsbuildinfo]
  ```
  The build fails on a non-zero exit code. [pkg] `dist/lib/typescript/runTypeCheckCli.js`
- `getTypeScriptPackageInfo` has TS 7 handling built in:
  - It resolves `typescript/package.json`.
  - It uses `bin.tsc`, or any `/^tsc\d+$/` bin such as `tsc6`.
  - It swaps the extensionless ESM `bin/tsc` for `lib/tsc.js`, with the comment "TypeScript 7's extensionless ESM bin wrapper cannot be used as Node's main entry point on Node.js 20.9".
  - It only treats `lib/typescript.js` as the API when that file exists.

  [pkg] `dist/lib/typescript/runTypeScriptCli.js`

- Next also reads the tsconfig through `tsc --showConfig` in CLI mode, for path aliases and similar settings (`dist/build/load-jsconfig.js`). In tsgo, `--showConfig` fails only on config _parse_ errors. Program-level option errors, such as the removed `baseUrl` or TS5090, show up later, during the actual type check. [src] `internal/execute/tsc.go` lines ~205–230
- If you set `useTypeScriptCli: false` with TS 7, Next throws: "TypeScript 7.0.2 does not provide the compiler API required by Next.js. Set experimental.useTypeScriptCli back to true … or install TypeScript 6 instead." [pkg] `runTypeScriptCli.js#getTypeScriptApiMissingError`, `verify-typescript-setup.js`
- The official docs (lastUpdated 2026-12-01), section "Using TypeScript 7", say to install `typescript@^7`, and that "Next.js uses the project-local `tsc` CLI by default, so no additional configuration is required." The caveats they list:
  - The CLI prints raw `tsc` diagnostics, without Next's code frames or route-specific error rewriting.
  - It checks the whole tsconfig project, test files included.
  - `--debug-build-paths` does not narrow the check.
  - `experimental.useTypeScriptCli` "is experimental and its behavior may change".

  [doc] <https://nextjs.org/docs/app/api-reference/config/typescript#using-typescript-7>

- The CLI backend was added in vercel/next.js PR #95639 and backported to 16.2.x in PR #95831. [doc] <https://github.com/vercel/next.js/pull/95639>, <https://github.com/vercel/next.js/pull/95831> (titles seen in search results only; PR bodies not read)

### Peer and supported ranges

- `next@16.5.1` has **no** peer dependency on `typescript`. Its peers are react, react-dom, sass, @playwright/test, @opentelemetry/api and babel-plugin-react-compiler. [pkg] `npm view next@16.5.1 peerDependencies`
- The only version check is a warning below 5.1.0 (`verify-typescript-setup.js`). There is no upper bound. [pkg]
- `eslint-config-next@16.5.1` **does** peer on `typescript >=4.8.4 <6.1.0` (see §2).

### tsconfig auto-edits on `next dev` / `next build`

- `writeConfigurationDefaults` forces `esModuleInterop: true`, `moduleResolution` in {node16, nodenext, bundler}, `resolveJsonModule: true`, `isolatedModules: true`, `jsx: react-jsx` and `module` in {esnext, es2020, preserve, …}. It also adds `plugins: [{ name: "next" }]` when an `app` directory exists. [pkg] `dist/lib/typescript/writeConfigurationDefaults.js`
- None of these values conflict with TS 7: only `esModuleInterop: false` is an error there. The function also does **not** add or remove `baseUrl`.

### The `next` TS plugin (`"plugins": [{ "name": "next" }]`)

- The Next plugin (`next/dist/server/typescript/index.js`) is a classic tsserver language-service plugin. [pkg]
- TS 7 still _parses_ `compilerOptions.plugins` ("A list of plugins to load in the language service"), so leaving it in place is not a config error. However, the tsgo source at v7.0.2 has no plugin-loading code: outside option declarations and diagnostics, no Go file references plugins. [src] `internal/tsoptions/declscompiler.go`, grep across `internal/`
- The blog says embedded-language and language-server-plugin setups (Vue, MDX, Astro, Svelte) "will need to continue using TypeScript 6.0 for now". [doc] TS 7.0 announcement
- **Conclusion:** with the TS 7 language server the Next IDE plugin silently does nothing. You lose the editor warnings for segment config, `'use client'` and client hooks. The build is not affected. This conclusion comes from source inspection; no Next or TS document says it directly, so treat it as **unverified by docs**.
- The Next docs still tell you to pick "Use Workspace Version" in VS Code to enable the plugin. [doc] Next TS docs, "IDE Plugin"

## 4. TS 7 breaking changes vs 6.0, checked against this tsconfig

General rules:

- TS 7.0 "adopts 6.0's new defaults, and provides hard errors in the face of any flags and constructs deprecated in TypeScript 6.0." [doc] TS 7.0 announcement
- `ignoreDeprecations` no longer suppresses anything. tsgo parses it as a plain string and nothing reads it. [src] `internal/tsoptions/declscompiler.go` (`ignoreDeprecations`, `CommandLineOptionTypeString`); it is used only in `parsinghelpers.go`
- The "removed in TS7" checks live in `internal/compiler/program.go` (~L820–880):
  - `baseUrl` (any value)
  - `outFile`
  - `target: ES5`
  - `module: AMD | System | UMD`
  - `moduleResolution: Classic | node10`
  - `alwaysStrict: false`
  - `esModuleInterop: false`
  - `allowSyntheticDefaultImports: false`
  - any `downlevelIteration`

  Each one emits "Option '…' has been removed. Please remove it from your configuration." [src]

- The 6.0 default changes carry over and are not new relative to 6.0.3: `strict` true, `module` esnext, `types` `[]`, `rootDir` `./`, `noUncheckedSideEffectImports` true, `stableTypeOrdering` always on. [doc] TS 7.0 announcement

| This repo's setting                                                            | TS 7.0.2 result                                                                                                                                                                                                                                                                                              | Action                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `"target": "ES6"`                                                              | **OK.** `es6` maps to `ES2015` ([src] `internal/tsoptions/enummaps.go`). Only `es5` is removed ([src] `commandlineoption.go`, `program.go`).                                                                                                                                                                 | None required. (Next would suggest `ES2017`, but only when `target` is absent.)                                                                                                                                                                                                                            |
| `"baseUrl": "."`                                                               | **Error:** "Option 'baseUrl' has been removed", with the suggestion `Use "paths": {"*": ["./*"]} instead` ([src] `program.go` ~L822–834).                                                                                                                                                                    | Delete `baseUrl`. [doc] blog: "`baseUrl` is no longer supported, and `paths` can be updated to be relative to the project root".                                                                                                                                                                           |
| `paths` with bare entries (`"src/*"`, `"data/*"`, `"node_modules/pliny/*"`, …) | **Error TS5090:** "Non-relative paths are not allowed. Did you forget a leading './'?" In 6.0 this check applied only when `baseUrl` was unset; in tsgo it applies to every `paths` entry ([src] `program.go` ~L979–997; message in `diagnostics_generated.go`).                                             | Prefix every substitution with `./`, for example `"@/*": ["./src/*"]`, `"pliny/*": ["./node_modules/pliny/*"]`. `"./.contentlayer/generated"` is already fine. A repo-wide grep found no bare `src/…` / `data/…` imports that rely on `baseUrl`, so dropping `baseUrl` should not break any other imports. |
| `"ignoreDeprecations": "6.0"`                                                  | No error, but no effect either ([src], see above). Its only job in 6.0.3 was to silence the `baseUrl` deprecation.                                                                                                                                                                                           | Remove it once `baseUrl` is gone.                                                                                                                                                                                                                                                                          |
| `"moduleResolution": "bundler"`                                                | **OK** ([pkg] `dist/enums/moduleResolutionKind.enum.d.ts` still has `Bundler = 100`). Only `node`/`node10`/`classic` are removed.                                                                                                                                                                            | None.                                                                                                                                                                                                                                                                                                      |
| `"module": "esnext"`                                                           | **OK.** Only `amd`/`umd`/`system`/`none` are removed.                                                                                                                                                                                                                                                        | None.                                                                                                                                                                                                                                                                                                      |
| `"allowJs": true`                                                              | **OK** as an option ([pkg] `dist/api/compilerOptions.d.ts`). However, tsgo's JS checking intentionally differs: it drops many JSDoc/Closure/expando features, including constructor functions ([src] `CHANGES.md`). This tsconfig includes `**/*.js` and `**/*.mjs`, so new errors in JS files are possible. | Run `tsc` 7 once to check. Whether it actually reports new errors here is **unverified**.                                                                                                                                                                                                                  |
| `"strict": false` + `"strictNullChecks": true`                                 | **OK.** Setting `strict` explicitly overrides the default. Only `alwaysStrict: false` is removed, and `strict: false` does not set it explicitly ([src] `program.go` checks `AlwaysStrict.IsFalse()`, which reads the explicit tristate).                                                                    | None.                                                                                                                                                                                                                                                                                                      |
| `"esModuleInterop": true`                                                      | **OK.** Only `false` is an error. Next also forces this to `true`.                                                                                                                                                                                                                                           | None.                                                                                                                                                                                                                                                                                                      |
| `"composite": true` + `"incremental": true` (with `noEmit`)                    | **OK.** tsgo checks only that composite projects do not _disable_ `declaration` or `incremental` ([src] `program.go` ~L905–913). Incremental build is marked "done" in the README. Next passes `--tsBuildInfoFile` into its cache dir.                                                                       | None.                                                                                                                                                                                                                                                                                                      |
| `"plugins": [{ "name": "next" }]`                                              | Parsed, not an error. **Not loaded** by the TS 7 language server (see §3).                                                                                                                                                                                                                                   | Keep it. It still works for anyone whose editor stays on TS 6.                                                                                                                                                                                                                                             |

## 5. Recommendation: **wait**

Why not upgrade now:

1. **Lint would break.** This repo's ESLint config goes through `eslint-config-next` → `typescript-eslint@8.x`. That package throws `typescript-eslint does not support TS 7.0.` when `typescript` resolves to 7.x (§2). No released typescript-eslint supports 7.0.x. Its experimental native backend targets **7.1** and still needs TS 6.0 installed as `typescript`.
2. **The side-by-side alias** (`typescript` → `@typescript/typescript6`, `@typescript/native` → `typescript@7`) would keep lint working. But Next resolves `typescript/package.json` and would then pick the alias's `tsc6` bin (it explicitly matches `/^tsc\d+$/`). So `next build` would still type-check with 6.0.2, and TS 7 would only run where you invoke it explicitly. Whether `@typescript/native`'s `tsc` bin is still linked into `.bin` under that alias is **unverified**; the blog says you are left "only with a `tsc6` executable". The result is extra complexity for little gain, plus a patch downgrade from 6.0.3 to 6.0.2.
3. **The editor loses the Next TS plugin** under the TS 7 language server (§3).
4. **TS 7.1 is close.** `7.1.1-rc` was published 2026-12-04, and 7.1 is the release that brings the new API typescript-eslint is building against (§1, §2).

What `next build` alone needs: Next 16.5.1 (and the 16.4.6 currently pinned) already type-checks with TS 7 through the `tsc` CLI by default. The build would work after the tsconfig edits below, as long as the `allowJs` JS-checking differences do not produce new errors (unverified).

**Do now, on TS 6.0.3 (forward-compatible, removes the 7.0 blockers in tsconfig):**

- Remove `"baseUrl": "."`.
- Remove `"ignoreDeprecations": "6.0"`.
- Prefix every `paths` substitution with `./`: `./src/*`, `./src/components/*`, `./data/*`, `./src/layouts/*`, `./src/app/*`, `./src/lib/*`, `./src/types/*`, `./node_modules/pliny/*`.

Relative `paths` without `baseUrl` work in TS 6, and Next resolves them through `pathsBasePath` (`dist/build/load-jsconfig.js`). Inference: these edits should not change behavior under 6.0.3; confirm by running `pnpm build`.

**Upgrade when:** a stable typescript-eslint release widens its `typescript` peer range beyond `<6.1.0`, or officially supports TS 7.1, and `eslint-config-next` follows. Check with `npm view @typescript-eslint/parser peerDependencies` and `npm view eslint-config-next peerDependencies`. At that point, target `typescript@7.1.x` rather than 7.0.2.
