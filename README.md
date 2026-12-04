# opencode-hyperapi

Add [HyperAPI](https://hyperapi.cloud) to **OpenCode v2** with one command.

![CI](https://github.com/amirmoghi3/opencode-hyperapi.cloud/actions/workflows/ci.yml/badge.svg)
[![npm](https://img.shields.io/npm/v/opencode-hyperapi)](https://www.npmjs.com/package/opencode-hyperapi)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

HyperAPI is an OpenAI-compatible gateway (`https://api.hyperapi.cloud/v1`) serving GPT, Claude,
Gemini, DeepSeek, Kimi, GLM, Qwen and MiniMax models behind one key. This package registers it as
a provider in your OpenCode config using the catalog the gateway publishes — so context windows,
output limits and per-token pricing are real values instead of OpenCode's generic 200k fallback.

Zero runtime dependencies. Node 18+.

## Quick start

```bash
npx opencode-hyperapi --key sk-hyper-xxxxxxxx
```

Then in OpenCode:

```text
/models          # pick hyperapi/gpt-6.1-sol, hyperapi/claude-sonnet-5.5, ...
```

Already signed in? Skip the flag and connect once in the TUI instead:

```text
/connect         # choose HyperAPI
```

Not on the npm registry yet (or you'd rather track the repo)? Install straight from GitHub:

```bash
npx github:amirmoghi3/opencode-hyperapi.cloud --key sk-hyper-xxxxxxxx
npm install -g github:amirmoghi3/opencode-hyperapi.cloud
```

## What it does

1. Fetches `https://api.hyperapi.cloud/v1/models` and maps every model to an OpenCode entry
   (tools, vision, PDF input, reasoning effort, context/output limits, cost).
2. Merges `providers.hyperapi` into your config without touching any other key.
3. Backs up the old config next to it as `opencode.json.bak-<timestamp>`.
4. With `--key`, stores the credential through `opencode auth import`, so the secret never
   appears in `opencode.json`.

No restart needed — OpenCode reloads config live.

## Options

| Flag | Meaning |
| --- | --- |
| `--key <sk-hyper-...>` | Store the API key in OpenCode's credential store |
| `--default <model>` | Set the root `model` (a bare name gets the `hyperapi/` prefix) |
| `--config <path>` | Edit a specific config file |
| `--project` | Edit `./opencode.json` instead of the global config |
| `--offline` | Use the bundled catalog snapshot (no network) |
| `--print` | Print the provider JSON and exit |
| `--dry-run` | Show what would change, write nothing |
| `--uninstall` | Remove the provider again |
| `--json` | Machine-readable result |

```bash
# project-local config with a default model
npx opencode-hyperapi --project --default claude-sonnet-5.5 --key sk-hyper-xxxx

# inspect the generated block without writing anything
npx opencode-hyperapi --print --offline

# undo
npx opencode-hyperapi --uninstall
```

## Using a model

```bash
opencode run --model hyperapi/gpt-6.1-sol "explain this repo"
opencode run --model hyperapi/claude-opus-5.5#high "design the migration"
```

Reasoning models expose `#low`, `#medium` and `#high` variants; the gateway maps an effort it does
not implement to the nearest level it accepts.

## Manual setup

Prefer editing by hand? Take the `hyperapi` object from
[`presets/provider.json`](./presets/provider.json) and drop it into `opencode.json`:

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

## Library use

```js
import { buildModels, buildProvider, fetchCatalog, install } from "opencode-hyperapi"

const models = buildModels(await fetchCatalog())
console.log(buildProvider(models)) // the opencode.json provider object

await install({ key: process.env.HYPERAPI_API_KEY }) // merge into the global config
```

## Notes

- Credentials resolve from the OpenCode credential store first, then `HYPERAPI_API_KEY`, then
  `HYPER_API_KEY`.
- `gpt-image-*` models are typed as image models and are not offered for chat sessions.
- Models the gateway lists without a context window fall back to OpenCode's default limits.
- HyperAPI also serves an Anthropic-compatible Messages API at `https://api.hyperapi.cloud`. This
  package stays on the OpenAI-compatible runtime so all models share one code path.

## Development

```bash
npm test              # 24 unit tests, no network
npm run verify        # package + catalog + secret-hygiene gate, no network
npm run build:preset  # regenerate presets/provider.json from the live catalog
npm run check         # both of the above
```

### CI

[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs the test suite on Linux and Windows
against Node 20 and 22, then the verify gate, a CLI smoke test (offline install into a throwaway
config), and an `npm publish --dry-run`. A macOS job exists but only runs when you trigger the
workflow manually with the `macos` input, because macOS runners are not always available to the
owning account and a cancelled job would fail an otherwise green run.

### Model freshness

[`.github/workflows/catalog-refresh.yml`](./.github/workflows/catalog-refresh.yml) runs weekly,
regenerates `presets/provider.json` from the live gateway, and opens a pull request with the diff.

### Releasing

[`.github/workflows/release.yml`](./.github/workflows/release.yml) publishes to npm when a GitHub
Release is published, with provenance attestation. One-time setup, then:

```bash
gh secret set NPM_TOKEN            # an npm automation token, never committed
npm version patch                  # or minor / major
git push --follow-tags
gh release create v0.1.1 --generate-notes
```

The workflow refuses to run if the release tag and `package.json` version disagree, and verifies the
package is visible on the registry afterwards.

## License

MIT
