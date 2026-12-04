# opencode-hyperapi

Add [HyperAPI](https://hyperapi.cloud) to [**OpenCode v2**](https://opencode.ai) with one command.

![CI](https://github.com/amirmoghi3/opencode-hyperapi.cloud/actions/workflows/ci.yml/badge.svg)
[![npm](https://img.shields.io/npm/v/opencode-hyperapi)](https://www.npmjs.com/package/opencode-hyperapi)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

HyperAPI is an OpenAI-compatible gateway (`https://api.hyperapi.cloud/v1`) that serves GPT, Claude,
Gemini, DeepSeek, Kimi, GLM, Qwen and MiniMax behind a single key. This package registers it as a
provider in your OpenCode config, built from the catalog the gateway publishes — so context windows,
output limits and per-token pricing are real values instead of OpenCode's generic 200k fallback.

Zero runtime dependencies · Node 18+ · Windows, macOS, Linux

---

## Before you start

You need a HyperAPI key. Three minutes, no international card required:

1. Create an account at [hyperapi.cloud/register](https://hyperapi.cloud/register).
2. Top up the balance (card-to-card or a charge code).
3. Open **API keys** in the console and create a key — it looks like `sk-hyper-…`. Setting a
   per-key spend cap is a good idea.

## Install

```bash
npx opencode-hyperapi --key sk-hyper-xxxxxxxx
```

That's the whole setup. It writes `providers.hyperapi` into your global OpenCode config, keeps every
other setting intact, backs the old file up next to it, and stores the key in OpenCode's credential
store.

If you'd rather not pass a secret on the command line:

```bash
npx opencode-hyperapi            # writes the provider only
opencode                         # then /connect → HyperAPI → paste the key
```

Already have `HYPERAPI_API_KEY` exported? The provider reads it automatically — no `/connect` step.

## Use it

**Pick a model in the TUI:**

```text
/models          →  hyperapi/gpt-6.1-sol
```

**One-off run from a shell:**

```bash
opencode run --model hyperapi/gpt-6.1-sol "explain this repo"
opencode run --model hyperapi/claude-opus-5.5#high "design the migration"
```

**Make it the default for new sessions** (the installer can do this for you with `--default`):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "model": "hyperapi/gpt-6.1-sol"
}
```

**Give a single agent its own model:**

```jsonc
{
  "agents": {
    "reviewer": { "model": "hyperapi/claude-sonnet-5.5" },
    "cheap-swe": { "model": "hyperapi/deepseek-v4.1-flash" }
  }
}
```

**Reasoning variants.** Reasoning models expose `#low`, `#medium` and `#high` in `/models` and on the
command line. HyperAPI maps an effort a model doesn't implement to the nearest level it accepts.

Nothing needs a restart — OpenCode reloads config live (`/reload` forces it).

## Available models

<!-- BEGIN MODELS -->

| Model | Vendor | Kind | Tools | Vision | Reasoning | Context | Max out | $/1M in | $/1M out |
| --- | --- | --- | :-: | :-: | :-: | --: | --: | --: | --: |
| `qwen-4-max` | Alibaba | chat | ✓ | ✓ | ✓ | 1M | 131K | $0.04 | $0.12 |
| `claude-fable-5.2` | Anthropic | chat | ✓ | ✓ | ✓ | 1M | 128K | $1.59 | $1.59 |
| `claude-haiku-5.5` | Anthropic | chat | ✓ | ✓ | ✓ | 1M | 128K | $0.09 | $0.12 |
| `claude-opus-5.5` | Anthropic | chat | ✓ | ✓ | ✓ | 1M | 128K | $0.33 | $0.41 |
| `claude-sonnet-5` | Anthropic | chat | ✓ | ✓ | ✓ | 1M | 128K | $0.32 | $0.41 |
| `claude-sonnet-5.5` | Anthropic | chat | ✓ | ✓ | ✓ | 1M | 128K | $0.32 | $0.41 |
| `deepseek-v4-flash` | DeepSeek | chat | ✓ | — | ✓ | 1.05M | 393K | $0.06 | $0.19 |
| `deepseek-v4-pro` | DeepSeek | chat | ✓ | — | ✓ | 1.05M | 393K | $0.08 | $0.25 |
| `deepseek-v4.1-flash` | DeepSeek | chat | ✓ | ✓ | ✓ | 1M | 384K | $0.08 | $0.23 |
| `deepseek-v4.1-flash-1017` | DeepSeek | chat | ✓ | ✓ | ✓ | 1.05M | 16K | $0.07 | $0.07 |
| `deepseek-v4.1-flash-1017-abliterated` | DeepSeek | chat | ✓ | — | ✓ | 1.05M | 131K | $0.28 | $0.94 |
| `deepseek-v4.1-flash-uncensored` | DeepSeek | chat | ✓ | — | — | — | — | $0.08 | $0.16 |
| `gemini-4-carbon` | Google | chat | ✓ | ✓ | ✓ | — | — | $0.03 | $0.03 |
| `gemini-4-neon` | Google | chat | ✓ | ✓ | ✓ | 1.05M | 66K | $0.05 | $0.05 |
| `minimax-m2.7` | MiniMax | chat | ✓ | ✓ | ✓ | 205K | 131K | $0.05 | $0.15 |
| `minimax-m3` | MiniMax | chat | ✓ | ✓ | ✓ | 1M | 524K | $0.06 | $0.18 |
| `minimax-m3.1-flash` | MiniMax | chat | ✓ | ✓ | ✓ | 1M | 524K | $0.05 | $0.17 |
| `kimi-k2.6` | Moonshot | chat | ✓ | ✓ | ✓ | 262K | 262K | $0.06 | $0.19 |
| `kimi-k2.7-code` | Moonshot | chat | ✓ | ✓ | ✓ | 262K | 262K | $0.08 | $0.23 |
| `kimi-k3` | Moonshot | chat | ✓ | ✓ | ✓ | 1.05M | 1.05M | $0.11 | $0.34 |
| `kimi-k3.1-pro` | Moonshot | chat | ✓ | ✓ | ✓ | 1.05M | 1.05M | $0.09 | $0.28 |
| `gpt-5.6-luna` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.09 | $0.26 |
| `gpt-5.6-sol` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.20 | $0.60 |
| `gpt-5.6-terra` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.15 | $0.44 |
| `gpt-6-astra` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.38 | $1.15 |
| `gpt-6-luna` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.08 | $0.23 |
| `gpt-6-sol` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.16 | $0.48 |
| `gpt-6.1-sol` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.16 | $0.49 |
| `gpt-6.1-terra` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.14 | $0.41 |
| `gpt-6.2-astra` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.31 | $0.92 |
| `gpt-6.2-sol` | OpenAI | chat | ✓ | ✓ | ✓ | 1.05M | 128K | $0.16 | $0.49 |
| `gpt-image-2.5` | OpenAI | image | — | ✓ | — | — | — | — | — |
| `gpt-image-2.6` | OpenAI | image | — | ✓ | — | — | — | — | — |
| `ergo-1.0` | Other | chat | ✓ | — | — | 1.05M | 131K | $0.10 | $0.15 |
| `swe-2.1` | Other | chat | ✓ | ✓ | ✓ | — | — | $0.09 | $0.09 |
| `hy3-preview` | Tencent | chat | ✓ | — | ✓ | 256K | 128K | $0.04 | $0.13 |
| `hy4-flash` | Tencent | chat | ✓ | ✓ | ✓ | 960K | 64K | $0.04 | $0.12 |
| `hy4-preview` | Tencent | chat | ✓ | — | ✓ | 1.05M | 66K | $0.04 | $0.13 |
| `mimo-v2.6-flash` | Xiaomi | chat | ✓ | ✓ | ✓ | 1.05M | 131K | $0.05 | $0.14 |
| `mimo-v2.6-pro` | Xiaomi | chat | ✓ | ✓ | ✓ | 1.05M | 131K | $0.06 | $0.18 |
| `glm-5.2` | Z.ai | chat | ✓ | — | ✓ | 1M | 131K | $0.09 | $0.26 |
| `glm-5.3` | Z.ai | chat | ✓ | — | ✓ | 1M | 131K | $0.11 | $0.32 |
| `glm-5.3-flash` | Z.ai | chat | ✓ | ✓ | ✓ | 1M | 131K | $0.06 | $0.19 |
| `glm-5.3-flash-abliterated` | Z.ai | chat | ✓ | — | ✓ | 1.05M | 131K | $0.26 | $0.79 |
| `glm-5.3-flashx` | Z.ai | chat | ✓ | ✓ | ✓ | 1M | 131K | $0.09 | $0.26 |
| `glm-5.4` | Z.ai | chat | ✓ | ✓ | ✓ | 1M | 131K | $0.04 | $0.04 |

_Generated from `GET /v1/models` — 46 models. Prices are USD per million tokens at snapshot time; HyperAPI runs periodic discounts, so check [the pricing page](https://hyperapi.cloud/pricing) for the live rate._

<!-- END MODELS -->

## CLI reference

```bash
npx opencode-hyperapi [add] [options]
```

| Flag | Meaning |
| --- | --- |
| `--key <sk-hyper-...>` | Store the API key via `opencode auth import` (never written to config) |
| `--default <model>` | Set the root `model`; a bare name gets the `hyperapi/` prefix |
| `--config <path>` | Edit a specific config file |
| `--project` | Edit `./opencode.json` instead of the global config |
| `--offline` | Use the bundled `presets/provider.json` snapshot (no network) |
| `--print` | Print the provider JSON and exit |
| `--dry-run` | Show what would change, write nothing |
| `--uninstall` | Remove the provider again |
| `--json` | Machine-readable result |
| `-h`, `-v` | Help, version |

Examples:

```bash
npx opencode-hyperapi --project --default claude-sonnet-5.5 --key sk-hyper-xxxx
npx opencode-hyperapi --print --offline > provider.json
npx opencode-hyperapi --dry-run --json
npx opencode-hyperapi --uninstall
```

Config resolution order matches OpenCode: `$XDG_CONFIG_HOME/opencode/opencode.json`, then
`~/.config/opencode/opencode.json`. A `.json` file wins; if only `opencode.jsonc` exists the installer
stops rather than strip your comments — point `--config` at the file you want.

## Where the key lives

The key goes into OpenCode's credential store, not your config. Check and remove it with:

```bash
opencode auth list                  # → HyperAPI   HyperAPI   stored
opencode auth logout hyperapi       # remove it
```

`opencode.json` only carries `env: ["HYPERAPI_API_KEY", "HYPER_API_KEY"]`, which is a *lookup order*,
not a secret. Precedence: stored credential → `HYPERAPI_API_KEY` → `HYPER_API_KEY`.

## Manual setup

Take the `hyperapi` object from [`presets/provider.json`](./presets/provider.json), or start from this
shape and add the models you use:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "hyperapi": {
      "name": "HyperAPI",
      "env": ["HYPERAPI_API_KEY", "HYPER_API_KEY"],
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": { "baseURL": "https://api.hyperapi.cloud/v1" },
      "models": {
        "claude-sonnet-5.5": {
          "capabilities": {
            "tools": true,
            "input": ["text", "image", "pdf"],
            "output": ["text"],
            "reasoning": { "supported": true, "effort": ["low", "medium", "high"] }
          },
          "limit": { "context": 1000000, "output": 128000 },
          "cost": { "input": 0.317648, "output": 0.411766, "cache": { "read": 0.238236 } },
          "compatibility": { "reasoningField": "reasoning_content" }
        }
      }
    }
  }
}
```

## Library API

```js
import { buildModels, buildProvider, fetchCatalog, install, storeKey } from "opencode-hyperapi"

const models = buildModels(await fetchCatalog()) // live /v1/models → OpenCode entries
buildProvider(models) // the opencode.json provider object

await install({
  configPath: "/home/me/.config/opencode/opencode.json", // optional, absolute
  models,
  defaultModel: "gpt-6.1-sol",
})

storeKey(process.env.HYPERAPI_API_KEY) // same as --key
await install({ uninstall: true })
```

Also exported: `HYPERAPI_BASE_URL`, `MODELS_URL`, `REASONING_EFFORTS`, `normalizeModel`,
`candidateConfigPaths`, `loadConfig`, `mergeProvider`, `removeProvider`, `resolveConfigPath`,
`writeConfig`, and the snapshot at `opencode-hyperapi/provider.json`.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `Model unavailable: hyperapi/…` | Not connected, or the ID is a map key rather than `modelID`. Run `opencode models` to list what's registered, then `/connect`. |
| `401 invalid_api_key` | Key missing, wrong, or past its spend cap. Re-store with `--key` or `/connect`. |
| `402 insufficient_balance` / `key_spend_limit_reached` | Top up in the console, or raise the key's cap. |
| `404 model_not_found` | That ID isn't on the gateway. Refresh the snapshot: `npm run build:preset` (or `--offline` to keep yours). |
| `429 rate_limit_exceeded` | Per-account RPM limit; the `Retry-After` header carries the wait. |
| Installer refuses to run | It found `opencode.jsonc` but no `opencode.json`. Pass `--config <path>`. |
| Long streaming turns die | Raise timeouts: `providers.hyperapi.settings.headerTimeout` / `chunkTimeout` (ms, or `false` to disable). |
| Claude models don't hit the prompt cache | They arrive through the OpenAI-compatible route, which can't place Anthropic breakpoints. Add `compatibility: { cacheFormat: "anthropic" }` to those models, or use HyperAPI's Messages API at `https://api.hyperapi.cloud` with `@opencode/ai/providers/anthropic-compatible`. |

Log detail comes from `~/.local/share/opencode/log/opencode.log`; re-run with `OPENCODE_LOG_LEVEL=DEBUG`
when the message isn't enough.

## Development

```bash
npm test              # 24 unit tests, no network
npm run verify        # package + catalog + secret-hygiene gate, no network
npm run docs          # regenerate the model table in this README
npm run build:preset  # refresh presets/provider.json from the live gateway
npm run check         # test + verify
```

### CI

[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs the test suite plus the verify gate and a
CLI smoke install on Linux and Windows against Node 20 and 22, then `npm publish --dry-run`. A macOS job
exists but only runs when the workflow is dispatched manually with the `macos` input, because macOS
runners aren't always available to the owning account and a cancelled job would fail a green run.

### Model freshness

[`.github/workflows/catalog-refresh.yml`](./.github/workflows/catalog-refresh.yml) regenerates
`presets/provider.json` and this README's table weekly from the live gateway and opens a PR with the diff.

### Releasing

[`.github/workflows/release.yml`](./.github/workflows/release.yml) publishes to npm when a GitHub Release
is published: it checks the tag against `package.json`, runs the tests and verify gate, publishes, then
confirms the version is visible on the registry.

**Auth: npm trusted publishing (OIDC), no token in CI.** npm refuses plain access-token publishes with
`403 … Two-factor authentication or granular access token with bypass 2fa enabled is required`, and
bypass-2FA tokens lose direct publishing in January 2027. The workflow therefore publishes with the
job's OIDC identity and generates provenance automatically. It falls back to an `NPM_TOKEN` secret only
if one is defined.

**Bootstrap (once, needs a human).** Trusted publishers are configured on an existing package, and
configuring them requires 2FA, so the first version has to go up interactively:

```bash
# 1. Turn on 2FA: npmjs.com → Account → Security Settings → Two-Factor Authentication
#    (or interactively: npm profile enable-2fa auth-and-writes)
# 2. Publish this version from your machine
npm login --auth-type=web
npm publish --access public --otp=123456
```

**Then wire CI to the package** — npmjs.com → package `opencode-hyperapi` → **Settings → Trusted
Publisher → GitHub Actions**:

| Field | Value |
| --- | --- |
| Organization or user | `amirmoghi3` |
| Repository | `opencode-hyperapi.cloud` |
| Workflow filename | `release.yml` |
| Environment name | *(leave empty)* |
| Allowed actions | `npm publish` (plus `npm stage publish`, which is always allowed) |

A new trusted publisher must complete its first CI publish **within 2 days** or it expires. Field values
are case-sensitive and npm does not validate them until you publish. `package.json` already carries the
matching `repository.url`, which npm also checks.

**Every release after that:**

```bash
npm version patch                  # or minor / major
npm run build:preset && npm run docs
git add -A && git commit --amend --no-edit
git push --follow-tags
gh release create v0.1.1 --target main --generate-notes   # → publishes to npm
```

To re-run a failed publish after fixing auth: `gh run rerun <run-id> --failed`.

**Hardening (optional):** once CI publishes, set the package's **Settings → Publishing access** to
*Require two-factor authentication and disallow tokens*, then revoke any npm tokens you created.

## License

MIT
