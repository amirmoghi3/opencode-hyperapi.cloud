import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import {
  candidateConfigPaths,
  loadConfig,
  mergeProvider,
  removeProvider,
  resolveConfigPath,
  writeConfig,
} from "../src/config.mjs"

function tempDir() {
  return mkdtempSync(path.join(tmpdir(), "opencode-hyperapi-"))
}

test("candidate paths prefer XDG_CONFIG_HOME", () => {
  const paths = candidateConfigPaths({ env: { XDG_CONFIG_HOME: "C:/xdg" }, home: "C:/home" })
  assert.deepEqual(paths, [
    path.join("C:/xdg", "opencode", "opencode.json"),
    path.join("C:/home", ".config", "opencode", "opencode.json"),
  ])
})

test("resolves the existing global config", () => {
  const root = tempDir()
  const file = path.join(root, "opencode", "opencode.json")
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, "{}")

  assert.equal(resolveConfigPath({ env: { XDG_CONFIG_HOME: root }, home: path.join(root, "nope") }), file)
})

test("falls back to ~/.config/opencode/opencode.json when nothing exists", () => {
  const root = tempDir()
  const home = path.join(root, "home")
  assert.equal(resolveConfigPath({ env: {}, home }), path.join(home, ".config", "opencode", "opencode.json"))
})

test("project mode targets the working directory", () => {
  const root = tempDir()
  assert.equal(resolveConfigPath({ project: true, cwd: root }), path.join(root, "opencode.json"))
})

test("a JSONC-only setup fails with a clear message", () => {
  const root = tempDir()
  const home = path.join(root, "home")
  const jsonc = path.join(home, ".config", "opencode", "opencode.jsonc")
  mkdirSync(path.dirname(jsonc), { recursive: true })
  writeFileSync(jsonc, "{\n  // comment\n}\n")

  assert.throws(() => resolveConfigPath({ env: {}, home }), /Pass --config <path>/)
})

test("loadConfig returns an empty object for a missing file", () => {
  assert.deepEqual(loadConfig(path.join(tempDir(), "missing.json")), {})
})

test("loadConfig reports unparseable JSON", () => {
  const file = path.join(tempDir(), "opencode.json")
  writeFileSync(file, "{ nope")
  assert.throws(() => loadConfig(file), /Could not parse/)
})

test("mergeProvider keeps unrelated config intact", () => {
  const before = {
    $schema: "https://opencode.ai/config.json",
    model: "openai/gpt-6.1-sol",
    providers: { other: { name: "Other" } },
  }
  const after = mergeProvider(before, { name: "HyperAPI" })

  assert.equal(after.$schema, before.$schema)
  assert.equal(after.model, "openai/gpt-6.1-sol")
  assert.deepEqual(after.providers.other, { name: "Other" })
  assert.deepEqual(after.providers.hyperapi, { name: "HyperAPI" })
  assert.deepEqual(before.providers, { other: { name: "Other" } })
})

test("removeProvider cleans up after itself", () => {
  const only = removeProvider({ providers: { hyperapi: {} } })
  assert.equal(only.providers, undefined)

  const mixed = removeProvider({ providers: { hyperapi: {}, other: {} } })
  assert.deepEqual(mixed.providers, { other: {} })
})

test("writeConfig backs up and writes stable JSON", () => {
  const root = tempDir()
  const file = path.join(root, "nested", "opencode.json")

  const first = writeConfig(file, { a: 1 })
  assert.equal(first.backup, null)

  const second = writeConfig(file, { a: 2 })
  assert.ok(second.backup && existsSync(second.backup))
  assert.equal(readFileSync(second.backup, "utf8"), "{\n  \"a\": 1\n}\n")
  assert.equal(readFileSync(file, "utf8"), "{\n  \"a\": 2\n}\n")
})
