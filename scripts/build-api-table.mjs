#!/usr/bin/env node
// Regenerates the model table in README.md from presets/provider.json.
// Run by `npm run docs` and by the catalog-refresh workflow so the table and the
// shipped snapshot never drift apart.
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const README = path.join(ROOT, "README.md")
const provider = JSON.parse(readFileSync(path.join(ROOT, "presets", "provider.json"), "utf8"))

const VENDORS = [
  ["gpt-", "OpenAI"],
  ["claude-", "Anthropic"],
  ["gemini-", "Google"],
  ["deepseek-", "DeepSeek"],
  ["kimi-", "Moonshot"],
  ["glm-", "Z.ai"],
  ["qwen-", "Alibaba"],
  ["minimax-", "MiniMax"],
  ["mimo-", "Xiaomi"],
  ["hy", "Tencent"],
]

const vendor = (id) => VENDORS.find(([prefix]) => id.startsWith(prefix))?.[1] ?? "Other"

const fmtTokens = (value) => {
  if (!Number.isInteger(value)) return "—"
  if (value >= 1000000) return `${(value / 1000000).toFixed(value % 1000000 === 0 ? 0 : 2)}M`
  if (value >= 1000) return `${Math.round(value / 1000)}K`
  return String(value)
}

const fmtPrice = (value) => (typeof value === "number" && value > 0 ? `$${value.toFixed(2)}` : "—")

const rows = Object.entries(provider.models)
  .map(([id, model]) => ({ id, vendor: vendor(id), model }))
  .sort((a, b) => a.vendor.localeCompare(b.vendor) || a.id.localeCompare(b.id))
  .map(({ id, vendor: name, model }) => {
    const caps = model.capabilities ?? {}
    const isImage = model.type === "image"
    return (
      "| " +
      [
        `\`${id}\``,
        name,
        isImage ? "image" : "chat",
        caps.tools ? "✓" : "—",
        caps.input?.includes("image") ? "✓" : "—",
        caps.reasoning ? "✓" : "—",
        fmtTokens(model.limit?.context),
        fmtTokens(model.limit?.output),
        fmtPrice(model.cost?.input),
        fmtPrice(model.cost?.output),
      ].join(" | ") +
      " |"
    )
  })

const table = [
  "| Model | Vendor | Kind | Tools | Vision | Reasoning | Context | Max out | $/1M in | $/1M out |",
  "| --- | --- | --- | :-: | :-: | :-: | --: | --: | --: | --: |",
  ...rows,
  "",
  `_Generated from \`GET /v1/models\` — ${rows.length} models. Prices are USD per million tokens at snapshot time; HyperAPI runs periodic discounts, so check [the pricing page](https://hyperapi.cloud/pricing) for the live rate._`,
].join("\n")

const source = readFileSync(README, "utf8")
const begin = "<!-- BEGIN MODELS -->"
const end = "<!-- END MODELS -->"
if (!source.includes(begin) || !source.includes(end)) {
  console.error(`build-api-table: ${README} is missing the model markers`)
  process.exit(1)
}

const next = source.replace(new RegExp(`${begin}[\\s\\S]*?${end}`), `${begin}\n\n${table}\n\n${end}`)
writeFileSync(README, next)
console.log(`build-api-table: wrote ${rows.length} model rows`)
