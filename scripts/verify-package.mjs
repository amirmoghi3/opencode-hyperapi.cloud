#!/usr/bin/env node
// Release-quality gate used by CI and the release workflow. Needs no network.
import { existsSync, readFileSync, readdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { install } from "../src/install.mjs"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const pkg = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"))
const provider = JSON.parse(readFileSync(path.join(ROOT, "presets", "provider.json"), "utf8"))

let failures = 0
const pass = (label) => console.log(`  ok   ${label}`)
const fail = (label, detail) => {
  failures += 1
  console.log(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`)
}
const check = (label, condition, detail) => (condition ? pass(label) : fail(label, detail))

console.log("verify-package: checking opencode-hyperapi\n")

console.log("[package metadata]")
check("name is opencode-hyperapi", pkg.name === "opencode-hyperapi", pkg.name)
check("version is set", typeof pkg.version === "string" && /^\d+\.\d+\.\d+/.test(pkg.version), pkg.version)
check("license is MIT", pkg.license === "MIT", pkg.license)
check("type is module", pkg.type === "module", pkg.type)
check("engines allow node 18+", pkg.engines?.node === ">=18", JSON.stringify(pkg.engines))
check("zero runtime dependencies", Object.keys(pkg.dependencies ?? {}).length === 0, JSON.stringify(pkg.dependencies))
check("repository points at GitHub", /github\.com/.test(pkg.repository?.url ?? ""), pkg.repository?.url)

console.log("\n[shipped files]")
for (const entry of pkg.files ?? []) {
  check(`files entry exists: ${entry}`, existsSync(path.join(ROOT, entry)), entry)
}
for (const [name, target] of Object.entries(pkg.bin ?? {})) {
  check(`bin exists: ${name}`, existsSync(path.join(ROOT, target)), target)
}
check("bin has a shebang", readFileSync(path.join(ROOT, pkg.bin["opencode-hyperapi"]), "utf8").startsWith("#!"))
for (const [key, value] of Object.entries(pkg.exports ?? {})) {
  const file = typeof value === "string" ? value : value.import
  check(`export resolves: ${key}`, existsSync(path.join(ROOT, file)), file)
}

console.log("\n[shipped catalog]")
const modelIds = Object.keys(provider.models ?? {})
check("provider name", provider.name === "HyperAPI", provider.name)
check("uses the openai-compatible runtime", provider.package === "@opencode/ai/providers/openai-compatible", provider.package)
check(
  "baseURL is the HyperAPI v1 endpoint",
  provider.settings?.baseURL === "https://api.hyperapi.cloud/v1",
  JSON.stringify(provider.settings),
)
check(
  "credential env names",
  JSON.stringify(provider.env) === JSON.stringify(["HYPERAPI_API_KEY", "HYPER_API_KEY"]),
  JSON.stringify(provider.env),
)
check("40+ models in the snapshot", modelIds.length >= 40, String(modelIds.length))

let shapeErrors = 0
let reasoningErrors = 0
let limitErrors = 0
for (const [id, model] of Object.entries(provider.models)) {
  const caps = model.capabilities
  if (!caps || typeof caps.tools !== "boolean" || !Array.isArray(caps.input) || !Array.isArray(caps.output)) {
    shapeErrors += 1
    continue
  }
  if (model.type === "image") {
    if (model.limit || model.compatibility || caps.tools) shapeErrors += 1
    continue
  }
  if (model.compatibility?.reasoningField !== undefined && model.compatibility.reasoningField !== "reasoning_content") {
    reasoningErrors += 1
  }
  if (model.limit) {
    const { context, output } = model.limit
    if (!Number.isInteger(context) || !Number.isInteger(output) || output > context) limitErrors += 1
  }
  if (model.cost && Object.values(model.cost).some((v) => typeof v === "number" && v <= 0)) limitErrors += 1
}
check("every model declares capabilities", shapeErrors === 0, `${shapeErrors} malformed`)
check("reasoning field is consistent", reasoningErrors === 0, `${reasoningErrors} unexpected`)
check("limits and costs are sane", limitErrors === 0, `${limitErrors} suspicious`)

const chatModels = modelIds.filter((id) => provider.models[id].type !== "image")
check("chat models advertise tool support", chatModels.every((id) => provider.models[id].capabilities.tools === true))
check("image models are excluded from chat", chatModels.length < modelIds.length)

console.log("\n[readme]")
const readme = readFileSync(path.join(ROOT, "README.md"), "utf8")
check("model markers present", readme.includes("<!-- BEGIN MODELS -->") && readme.includes("<!-- END MODELS -->"))
const section = readme.split("<!-- BEGIN MODELS -->")[1]?.split("<!-- END MODELS -->")[0] ?? ""
const rowCount = section.split("\n").filter((line) => line.startsWith("| `")).length
check("model table matches the snapshot", rowCount === modelIds.length, `${rowCount} rows vs ${modelIds.length} models`)
check("install command documented", readme.includes("npx opencode-hyperapi --key"))

console.log("\n[secret hygiene]")
const KEY_LIKE = /sk-hyper-[A-Za-z0-9_-]{8,}/g
const PLACEHOLDER = /^sk-hyper-[xX.*-]+$/
const SKIP_DIRS = new Set(["node_modules", ".git"])
const scan = (dir, hits) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name) || entry.name.includes(".bak-")) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      scan(full, hits)
    } else if (/\.(mjs|cjs|js|json|md|ya?ml|txt|ts)$/i.test(entry.name) || entry.name === "LICENSE") {
      for (const match of readFileSync(full, "utf8").match(KEY_LIKE) ?? []) {
        if (!PLACEHOLDER.test(match)) hits.push(`${path.relative(ROOT, full)}: ${match.slice(0, 14)}...`)
      }
    }
  }
  return hits
}
const leaked = scan(ROOT, [])
check("no real API keys anywhere in the tree", leaked.length === 0, leaked.join(", "))

console.log("\n[offline install round-trip]")
const sandbox = mkdtempSync(path.join(tmpdir(), "opencode-hyperapi-verify-"))
const configPath = path.join(sandbox, "opencode.json")
const original = {
  $schema: "https://opencode.ai/config.json",
  model: "openai/gpt-6.1-sol",
  plugins: ["./kimi-v2", "superpowers"],
  mcp: { servers: { browse: { type: "local", command: ["browse", "mcp"] } } },
  providers: { other: { name: "Other" } },
}
writeFileSync(configPath, JSON.stringify(original, null, 2))

const installed = await install({ configPath, models: provider.models })
const after = JSON.parse(readFileSync(configPath, "utf8"))
check("model count matches the snapshot", Object.keys(after.providers.hyperapi.models).length === modelIds.length)
check("existing providers untouched", JSON.stringify(after.providers.other) === JSON.stringify(original.providers.other))
check("plugins untouched", JSON.stringify(after.plugins) === JSON.stringify(original.plugins))
check("mcp untouched", JSON.stringify(after.mcp) === JSON.stringify(original.mcp))
check("schema and default model untouched", after.$schema === original.$schema && after.model === original.model)
check("a backup of the previous config was written", installed.backup && existsSync(installed.backup), installed.backup)

await install({ configPath, uninstall: true })
const restored = JSON.parse(readFileSync(configPath, "utf8"))
check("uninstall restores the original config", JSON.stringify(restored) === JSON.stringify(original), JSON.stringify(restored).slice(0, 160))

rmSync(sandbox, { recursive: true, force: true })

console.log("")
if (failures > 0) {
  console.error(`verify-package: ${failures} check(s) failed`)
  process.exit(1)
}
console.log("verify-package: all checks passed")
