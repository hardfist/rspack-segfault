# rspack-segfault

Minimal reproduction for [web-infra-dev/rspack#13925](https://github.com/web-infra-dev/rspack/issues/13925) — `@rspack/binding-win32-arm64-msvc@2.0.1` segfaults (`STATUS_ACCESS_VIOLATION` / `0xC0000005` / exit `139`; PowerShell shows `-1073741819`).

Affects only **`aarch64-pc-windows-msvc`** (Windows 11 ARM, Node 22 arm64). x64 / Linux / macOS exit cleanly.

## Setup

```sh
npm install
```

## Repro 1 — `require()` + clean-exit segfault

```sh
node repro-require.js
```

Prints `about to exit`, then segfaults during native binding teardown. Same crash that fires after a successful rspack build. `NODE_OPTIONS=--report-on-fatalerror` doesn't catch it — the crash is below where Node can intercept.

## Repro 2 — `SwcJsMinimizerRspackPlugin` mid-build crash

```sh
node gen-ts-entries.js   # generates 2500 small TS files into ./gen-ts/
node node_modules/@rspack/cli/bin/rspack build
```

Process dies silently after ~14s. **No stdout, no stderr, no files written to `./dist/`** — the crash fires inside `SwcJsMinimizerRspackPlugin` at `Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE` (`processAssets` stage `400`), before asset emit. Yarn translates it to exit `1`; running `node` directly surfaces the real `0xC0000005`.

`SwcJsMinimizerRspackPlugin` is the only requirement on the rspack side — disabling it (`optimization.minimize: false`) lets the build complete and emit all 2500 files cleanly. The Repro 1 teardown crash still fires after `compiler.afterDone`, but at that point `dist/` is fully populated.

Override entry count: `RSPACK_REPRO_N=N node gen-ts-entries.js`. Reliable threshold ≈ N=2250; default 2500 for headroom.

## Diagnosis

A phase-tracer plugin (writes every rspack lifecycle hook synchronously to a file via `fs.appendFileSync` so the trace survives the native crash) shows the build dies *between* `processAssets` stage `399` and stage `400`. No handler at stage 400 ever fires. `PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE = 400` is exactly where the SWC minifier taps.

## Bisect (binding only, `require + console.log`)

| `@rspack/binding-win32-arm64-msvc` | Result        |
| ---------------------------------- | ------------- |
| `1.0.0` … `2.0.0`                  | exit 0 ✓      |
| `2.0.1`                            | segfault, 139 |

The 2.0.1 release notes mention `chore: upgrade swc_core from 64 to 65` — likely candidate.

## Workaround

Pin to `@rspack/core@2.0.0` + `@rspack/cli@2.0.0` (no caret); `@rspack/binding-win32-arm64-msvc@2.0.0` follows transitively.
