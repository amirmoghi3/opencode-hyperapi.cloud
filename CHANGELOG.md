# Changelog

All notable changes to `opencode-hyperapi` are documented here.

## Unreleased

## 0.1.0

Initial release.

- Registers HyperAPI (`https://api.hyperapi.cloud/v1`) as an
  `@opencode/ai/providers/openai-compatible` provider in OpenCode v2 config.
- Builds model entries from the gateway's live `GET /v1/models` catalog: context
  and output limits, per-million-token pricing, tool support, vision/PDF input,
  and reasoning-effort variants (`#low`, `#medium`, `#high`).
- `reasoning_content` is declared as the reasoning field for reasoning models.
- Image models (`gpt-image-*`) are typed as `image` and kept out of chat.
- Merges into an existing config without touching other keys; writes a
  timestamped backup first; `--uninstall` removes the provider.
- `--key` stores the API key through `opencode auth import` so it never lands in
  the config file.
- Flags: `--key`, `--default`, `--config`, `--project`, `--offline`, `--print`,
  `--dry-run`, `--uninstall`, `--json`.
- Ships `presets/provider.json` so installs work offline and the block can be
  copied by hand.
