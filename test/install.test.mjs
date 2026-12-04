import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { install } from "../src/install.mjs"

const MODELS = {
  "gpt-6.1-sol": { capabilities: { tools: true, input: ["text"], output: ["text"] } },
  "claude-sonnet-5.5": { capabilities: { tools: true, input: ["text"], output: ["text"] } },
}

function setup() {
  const root = mkdtempSync(path.join(tmpdir(), "opencode-hyperapi-install-"))
  const file = path.join(root, "opencode.json")
  writeFileSync(
    file,
    JSON.stringify({ $schema: "https://opencode.ai/config.json", plugins: ["superpowers"] }, null, 2),
  )
  return { root, file }
}

test("install merges the provider and keeps other settings", async () => {
  const { file } = setup()
  const result = await install({ configPath: file, models: MODELS })

  assert.equal(result.written, true)
  assert.equal(result.models, 2)
  assert.ok(result.backup && existsSync(result.backup))

  const written = JSON.parse(readFileSync(file, "utf8"))
  assert.deepEqual(written.plugins, ["superpowers"])
  assert.equal(written.providers.hyperapi.settings.baseURL, "https://api.hyperapi.cloud/v1")
  assert.deepEqual(Object.keys(written.providers.hyperapi.models).sort(), [
    "claude-sonnet-5.5",
    "gpt-6.1-sol",
  ])
})

test("install accepts a bare --default and prefixes the provider", async () => {
  const { file } = setup()
  await install({ configPath: file, models: MODELS, defaultModel: "gpt-6.1-sol" })
  assert.equal(JSON.parse(readFileSync(file, "utf8")).model, "hyperapi/gpt-6.1-sol")
})

test("install accepts a fully qualified --default", async () => {
  const { file } = setup()
  await install({ configPath: file, models: MODELS, defaultModel: "hyperapi/claude-sonnet-5.5" })
  assert.equal(JSON.parse(readFileSync(file, "utf8")).model, "hyperapi/claude-sonnet-5.5")
})

test("install rejects an unknown --default", async () => {
  const { file } = setup()
  await assert.rejects(
    () => install({ configPath: file, models: MODELS, defaultModel: "nope" }),
    /Unknown model for --default/,
  )
})

test("install refuses an empty model set", async () => {
  const { file } = setup()
  await assert.rejects(() => install({ configPath: file, models: {} }), /no models/)
})

test("dry run writes nothing", async () => {
  const { file } = setup()
  const before = readFileSync(file, "utf8")
  const result = await install({ configPath: file, models: MODELS, dryRun: true })

  assert.equal(result.written, false)
  assert.equal(readFileSync(file, "utf8"), before)
})

test("uninstall removes only the hyperapi provider", async () => {
  const { file } = setup()
  await install({ configPath: file, models: MODELS })
  await install({ configPath: file, uninstall: true })

  const written = JSON.parse(readFileSync(file, "utf8"))
  assert.equal(written.providers, undefined)
  assert.deepEqual(written.plugins, ["superpowers"])
})
