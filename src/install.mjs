import { spawnSync } from "node:child_process"
import { randomUUID } from "node:crypto"
import { unlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { buildModels, buildProvider, fetchCatalog } from "./catalog.mjs"
import { loadConfig, mergeProvider, removeProvider, resolveConfigPath, writeConfig } from "./config.mjs"

const KEY_PATTERN = /^sk-hyper-[A-Za-z0-9_-]{8,}$/

/**
 * Store an API key in OpenCode's credential store so it never lands in the
 * config file. Uses `opencode auth import`, the non-interactive equivalent of
 * `/connect`.
 *
 * @param {string} key
 * @param {{ opencodeBin?: string }} [options]
 * @returns {void}
 */
export function storeKey(key, { opencodeBin = "opencode" } = {}) {
  if (!KEY_PATTERN.test(key)) {
    throw new Error("That does not look like a HyperAPI key (expected sk-hyper-...).")
  }

  const file = path.join(tmpdir(), `hyperapi-credential-${randomUUID()}.json`)
  const payload = [
    {
      id: `cred_hyperapi_${randomUUID().replace(/-/g, "").slice(0, 20)}`,
      integrationID: "hyperapi",
      label: "HyperAPI",
      active: true,
      value: { type: "key", key },
    },
  ]

  writeFileSync(file, JSON.stringify(payload, null, 2), { encoding: "utf8", mode: 0o600 })
  try {
    // On Windows the CLI is a .cmd shim, so it needs cmd.exe. Pass one quoted
    // command string rather than args plus a shell, which Node deprecates.
    const result =
      process.platform === "win32"
        ? spawnSync(`"${opencodeBin}" auth import "${file}"`, { stdio: "inherit", shell: true })
        : spawnSync(opencodeBin, ["auth", "import", file], { stdio: "inherit" })
    if (result.error) {
      throw new Error(`Could not run "${opencodeBin}": ${result.error.message}`)
    }
    if (result.status !== 0) {
      throw new Error(`"${opencodeBin} auth import" exited with code ${result.status}`)
    }
  } finally {
    try {
      unlinkSync(file)
    } catch {
      // best effort; the file only ever holds a short-lived credential
    }
  }
}

/**
 * Write the HyperAPI provider into an OpenCode config.
 *
 * @param {{
 *   configPath?: string,
 *   project?: boolean,
 *   cwd?: string,
 *   env?: NodeJS.ProcessEnv,
 *   home?: string,
 *   models?: Record<string, Record<string, any>>,
 *   catalog?: Array<Record<string, any>>,
 *   key?: string,
 *   defaultModel?: string,
 *   uninstall?: boolean,
 *   dryRun?: boolean,
 *   fetchImpl?: typeof fetch,
 * }} [options]
 * @returns {Promise<{
 *   file: string,
 *   config: Record<string, any>,
 *   written: boolean,
 *   backup: string | null,
 *   models: number,
 *   keyStored: boolean,
 *   keyError?: Error,
 * }>}
 */
export async function install({
  configPath,
  project = false,
  cwd,
  env,
  home,
  models,
  catalog,
  key,
  defaultModel,
  uninstall = false,
  dryRun = false,
  fetchImpl,
} = {}) {
  const file = configPath ?? resolveConfigPath({ project, cwd, env, home })
  const current = loadConfig(file)

  if (uninstall) {
    const next = removeProvider(current)
    if (dryRun) {
      return { file, config: next, written: false, backup: null, models: 0, keyStored: false }
    }
    const { backup } = writeConfig(file, next)
    return { file, config: next, written: true, backup, models: 0, keyStored: false }
  }

  const built = models ?? buildModels(catalog ?? (await fetchCatalog({ fetchImpl })))
  const count = Object.keys(built).length
  if (count === 0) throw new Error("Refusing to install a provider with no models.")

  let next = mergeProvider(current, buildProvider(built))
  if (defaultModel) {
    const id = defaultModel.includes("/") ? defaultModel : `hyperapi/${defaultModel}`
    if (!built[id.slice("hyperapi/".length)]) {
      throw new Error(`Unknown model for --default: ${id}`)
    }
    next.model = id
  }

  if (dryRun) {
    return { file, config: next, written: false, backup: null, models: count, keyStored: false }
  }

  const { backup } = writeConfig(file, next)

  let keyStored = false
  let keyError
  if (key) {
    try {
      storeKey(key)
      keyStored = true
    } catch (error) {
      keyError = error instanceof Error ? error : new Error(String(error))
    }
  }

  return { file, config: next, written: true, backup, models: count, keyStored, keyError }
}
