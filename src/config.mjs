import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import path from "node:path"

/**
 * Global config candidates, most specific first, matching OpenCode's XDG lookup.
 *
 * @param {{ env?: NodeJS.ProcessEnv, home?: string }} [options]
 * @returns {string[]}
 */
export function candidateConfigPaths({ env = process.env, home = homedir() } = {}) {
  const dirs = []
  if (env.XDG_CONFIG_HOME) dirs.push(path.join(env.XDG_CONFIG_HOME, "opencode"))
  dirs.push(path.join(home, ".config", "opencode"))
  return dirs.map((dir) => path.join(dir, "opencode.json"))
}

/**
 * Pick the config file to edit: the first existing global config, a project
 * config when asked, or the default global location.
 *
 * @param {{ env?: NodeJS.ProcessEnv, home?: string, cwd?: string, project?: boolean }} [options]
 * @returns {string}
 */
export function resolveConfigPath({ env = process.env, home = homedir(), cwd = process.cwd(), project = false } = {}) {
  if (project) return path.join(cwd, "opencode.json")

  const candidates = candidateConfigPaths({ env, home })
  const existing = candidates.find((file) => existsSync(file))
  if (existing) return existing

  const jsonc = candidates
    .map((file) => file.replace(/\.json$/, ".jsonc"))
    .find((file) => existsSync(file))
  if (jsonc) {
    throw new Error(
      `Found ${jsonc} but no opencode.json.\n` +
        `This installer only edits plain JSON, because writing JSONC would drop your comments.\n` +
        `Pass --config <path> to choose a file, or convert it to opencode.json first.`,
    )
  }

  return candidates[0]
}

/**
 * @param {string} file
 * @returns {Record<string, any>}
 */
export function loadConfig(file) {
  if (!existsSync(file)) return {}
  const raw = readFileSync(file, "utf8")
  try {
    return JSON.parse(raw)
  } catch (error) {
    throw new Error(`Could not parse ${file}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/**
 * Merge the HyperAPI provider into an existing config without touching any
 * other key.
 *
 * @param {Record<string, any>} config
 * @param {Record<string, any>} provider
 * @returns {Record<string, any>}
 */
export function mergeProvider(config, provider) {
  const next = { ...config }
  next.providers = { ...(config.providers ?? {}), hyperapi: provider }
  return next
}

/**
 * @param {Record<string, any>} config
 * @returns {Record<string, any>}
 */
export function removeProvider(config) {
  const next = { ...config }
  if (next.providers) {
    const providers = { ...next.providers }
    delete providers.hyperapi
    if (Object.keys(providers).length === 0) delete next.providers
    else next.providers = providers
  }
  return next
}

/**
 * Write config as 2-space JSON, keeping a timestamped backup of the old file.
 *
 * @param {string} file
 * @param {Record<string, any>} config
 * @returns {{ backup: string | null }}
 */
export function writeConfig(file, config) {
  mkdirSync(path.dirname(file), { recursive: true })
  let backup = null
  if (existsSync(file)) {
    backup = `${file}.bak-${new Date().toISOString().replace(/[:.]/g, "-")}`
    copyFileSync(file, backup)
  }
  writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`, "utf8")
  return { backup }
}
