#!/usr/bin/env node
import { readFileSync } from "node:fs"

import { buildModels, buildProvider, fetchCatalog } from "../src/catalog.mjs"
import { install } from "../src/install.mjs"

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))

const HELP = `
opencode-hyperapi — add HyperAPI to OpenCode v2

USAGE
  npx opencode-hyperapi [add] [options]

OPTIONS
  --key <sk-hyper-...>   Store the API key in OpenCode's credential store
  --default <model>      Make it the default model (e.g. gpt-6.1-sol)
  --config <path>        Edit this config file instead of the global one
  --project              Edit ./opencode.json in the current directory
  --offline              Use the bundled model snapshot instead of the live catalog
  --print                Print the provider JSON and exit
  --dry-run              Show what would change without writing anything
  --uninstall            Remove the HyperAPI provider again
  --json                 Machine-readable output
  -h, --help             Show this help
  -v, --version          Show the version

EXAMPLES
  npx opencode-hyperapi --key sk-hyper-xxxx
  npx opencode-hyperapi --key sk-hyper-xxxx --default gpt-6.1-sol
  npx opencode-hyperapi --project
  npx opencode-hyperapi --print > provider.json

The provider is written to your global config
(~/.config/opencode/opencode.json, or $XDG_CONFIG_HOME/opencode/opencode.json)
with a timestamped backup next to it.
`.trim()

/**
 * @param {string[]} argv
 */
function parseArgs(argv) {
  const options = {
    key: undefined,
    config: undefined,
    project: false,
    defaultModel: undefined,
    offline: false,
    print: false,
    dryRun: false,
    uninstall: false,
    json: false,
    help: false,
    version: false,
  }

  const args = [...argv]
  while (args.length > 0) {
    const raw = args.shift()
    const [flag, inline] = raw.includes("=") ? [raw.slice(0, raw.indexOf("=")), raw.slice(raw.indexOf("=") + 1)] : [raw, undefined]
    const take = (name) => {
      const value = inline ?? args.shift()
      if (value === undefined) throw new Error(`${name} needs a value.`)
      return value
    }

    switch (flag) {
      case "add":
      case "install":
        break
      case "--key":
        options.key = take("--key")
        break
      case "--config":
        options.config = take("--config")
        break
      case "--default":
        options.defaultModel = take("--default")
        break
      case "--project":
        options.project = true
        break
      case "--offline":
        options.offline = true
        break
      case "--print":
        options.print = true
        break
      case "--dry-run":
        options.dryRun = true
        break
      case "--uninstall":
        options.uninstall = true
        break
      case "--json":
        options.json = true
        break
      case "-h":
      case "--help":
        options.help = true
        break
      case "-v":
      case "--version":
        options.version = true
        break
      default:
        throw new Error(`Unknown argument: ${raw}\nRun with --help for usage.`)
    }
  }

  return options
}

/**
 * @param {Awaited<ReturnType<typeof install>>} result
 * @param {ReturnType<typeof parseArgs>} options
 */
function report(result, options) {
  if (options.json) {
    const { config, ...rest } = result
    console.log(
      JSON.stringify(
        { ...rest, keyError: result.keyError ? result.keyError.message : undefined },
        null,
        2,
      ),
    )
    return
  }

  if (options.uninstall) {
    console.log(`HyperAPI removed from ${result.file}`)
    if (result.backup) console.log(`  backup  ${result.backup}`)
    return
  }

  console.log(`${result.written ? "Added" : "Would add"} HyperAPI to OpenCode`)
  console.log(`  config  ${result.file}`)
  console.log(`  models  ${result.models}`)
  if (result.backup) console.log(`  backup  ${result.backup}`)
  if (result.keyStored) console.log("  key     stored in OpenCode credentials")

  if (result.keyError) {
    console.log("")
    console.log(`⚠ Could not store the key: ${result.keyError.message}`)
    console.log("  Finish one of these instead:")
    console.log("    • run opencode, then /connect → HyperAPI")
    console.log("    • set HYPERAPI_API_KEY in the environment OpenCode starts from")
  } else if (!options.key && !options.dryRun) {
    console.log("")
    console.log("Add your key once:")
    console.log("    • run opencode, then /connect → HyperAPI")
    console.log("    • or re-run with --key sk-hyper-...")
  }

  if (options.dryRun) {
    console.log("")
    console.log("Dry run: nothing was written.")
    return
  }

  console.log("")
  console.log("Use it:")
  console.log("  /models                              pick hyperapi/<model>")
  console.log('  opencode run --model hyperapi/gpt-6.1-sol "..."')
  console.log("  hyperapi/gpt-6.1-sol#high            reasoning variant")
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    console.log(HELP)
    return 0
  }
  if (options.version) {
    console.log(pkg.version)
    return 0
  }

  const snapshot = options.offline
    ? JSON.parse(readFileSync(new URL("../presets/provider.json", import.meta.url), "utf8"))
    : undefined

  if (options.print) {
    const provider = snapshot ?? buildProvider(buildModels(await fetchCatalog()))
    console.log(JSON.stringify(provider, null, 2))
    return 0
  }

  const result = await install({
    configPath: options.config,
    project: options.project,
    key: options.key,
    defaultModel: options.defaultModel,
    uninstall: options.uninstall,
    dryRun: options.dryRun,
    models: snapshot?.models,
  })

  report(result, options)
  return result.keyError ? 1 : 0
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(`opencode-hyperapi: ${error instanceof Error ? error.message : String(error)}`)
    process.exit(1)
  })
