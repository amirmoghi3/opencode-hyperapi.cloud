import { mkdirSync, writeFileSync } from "node:fs"

import { buildModels, buildProvider, fetchCatalog } from "../src/catalog.mjs"

const catalog = await fetchCatalog()
const provider = buildProvider(buildModels(catalog))

mkdirSync(new URL("../presets/", import.meta.url), { recursive: true })
writeFileSync(new URL("../presets/provider.json", import.meta.url), `${JSON.stringify(provider, null, 2)}\n`)

console.log(`wrote presets/provider.json with ${Object.keys(provider.models).length} models`)
