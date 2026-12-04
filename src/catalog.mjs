export const HYPERAPI_BASE_URL = "https://api.hyperapi.cloud/v1"
export const MODELS_URL = `${HYPERAPI_BASE_URL}/models`
export const REASONING_EFFORTS = ["low", "medium", "high"]

/**
 * Shape a model from GET /v1/models into an OpenCode model entry.
 *
 * HyperAPI publishes context window, output limit, pricing and capability
 * flags for every model, so we map them instead of relying on OpenCode's
 * generic 200k/32k fallback.
 *
 * @param {Record<string, any>} model
 * @returns {Record<string, any>}
 */
export function normalizeModel(model) {
  const id = String(model.id)
  const isImage = id.startsWith("gpt-image")
  /** @type {Record<string, any>} */
  const entry = {}

  if (isImage) {
    entry.type = "image"
    entry.capabilities = {
      tools: false,
      input: ["text", "image"],
      output: ["image"],
    }
    return entry
  }

  const input = ["text"]
  if (model.supports_vision) input.push("image")
  if (model.supports_file_input) input.push("pdf")

  const capabilities = { tools: true, input, output: ["text"] }
  if (model.supports_reasoning) {
    capabilities.reasoning = { supported: true, effort: [...REASONING_EFFORTS] }
  }
  entry.capabilities = capabilities

  if (model.context_window && model.max_output_tokens) {
    entry.limit = { context: model.context_window, output: model.max_output_tokens }
  }

  const pricing = model.pricing
  if (pricing) {
    const cost = {}
    if (Number(pricing.input_per_1m) > 0) cost.input = pricing.input_per_1m
    if (Number(pricing.output_per_1m) > 0) cost.output = pricing.output_per_1m
    if (Number(pricing.cached_input_per_1m) > 0) {
      cost.cache = { read: pricing.cached_input_per_1m }
    }
    if (Object.keys(cost).length > 0) entry.cost = cost
  }

  if (model.supports_reasoning) {
    // HyperAPI streams reasoning in `reasoning_content` and ignores the field
    // when it comes back in, so prior assistant messages can be replayed.
    entry.compatibility = { reasoningField: "reasoning_content" }
  }

  return entry
}

/**
 * @param {Array<Record<string, any>>} catalog
 * @returns {Record<string, Record<string, any>>}
 */
export function buildModels(catalog) {
  /** @type {Record<string, Record<string, any>>} */
  const models = {}
  for (const model of catalog) {
    if (!model || typeof model.id !== "string" || model.id.length === 0) continue
    models[model.id] = normalizeModel(model)
  }
  return models
}

/**
 * The `providers.hyperapi` object for opencode.json.
 *
 * @param {Record<string, Record<string, any>>} models
 * @returns {Record<string, any>}
 */
export function buildProvider(models) {
  return {
    name: "HyperAPI",
    env: ["HYPERAPI_API_KEY", "HYPER_API_KEY"],
    package: "@opencode/ai/providers/openai-compatible",
    settings: { baseURL: HYPERAPI_BASE_URL },
    models,
  }
}

/**
 * Read the live HyperAPI model catalog.
 *
 * @param {{ timeoutMs?: number, fetchImpl?: typeof fetch }} [options]
 * @returns {Promise<Array<Record<string, any>>>}
 */
export async function fetchCatalog({ timeoutMs = 15000, fetchImpl = fetch } = {}) {
  const response = await fetchImpl(MODELS_URL, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!response.ok) {
    throw new Error(`HyperAPI model catalog returned HTTP ${response.status}`)
  }
  const payload = await response.json()
  if (!payload || !Array.isArray(payload.data)) {
    throw new Error("Unexpected HyperAPI model catalog payload")
  }
  return payload.data
}
