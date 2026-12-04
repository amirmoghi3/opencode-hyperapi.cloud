import test from "node:test"
import assert from "node:assert/strict"

import { buildModels, buildProvider, HYPERAPI_BASE_URL, normalizeModel } from "../src/catalog.mjs"

test("normalizes a reasoning chat model", () => {
  const entry = normalizeModel({
    id: "gpt-6.1-sol",
    supports_vision: true,
    supports_file_input: true,
    supports_reasoning: true,
    context_window: 1050000,
    max_output_tokens: 128000,
    pricing: { input_per_1m: 0.16, output_per_1m: 0.49, cached_input_per_1m: 0.12 },
  })

  assert.equal(entry.type, undefined)
  assert.deepEqual(entry.capabilities.input, ["text", "image", "pdf"])
  assert.equal(entry.capabilities.tools, true)
  assert.deepEqual(entry.capabilities.output, ["text"])
  assert.deepEqual(entry.capabilities.reasoning, { supported: true, effort: ["low", "medium", "high"] })
  assert.deepEqual(entry.limit, { context: 1050000, output: 128000 })
  assert.deepEqual(entry.cost, { input: 0.16, output: 0.49, cache: { read: 0.12 } })
  assert.deepEqual(entry.compatibility, { reasoningField: "reasoning_content" })
})

test("text-only models omit image and pdf input", () => {
  const entry = normalizeModel({
    id: "ergo-1.0",
    supports_vision: false,
    supports_file_input: false,
    supports_reasoning: false,
    context_window: 1048568,
    max_output_tokens: 131072,
    pricing: { input_per_1m: 0.1, output_per_1m: 0.15 },
  })

  assert.deepEqual(entry.capabilities.input, ["text"])
  assert.equal(entry.capabilities.reasoning, undefined)
  assert.equal(entry.compatibility, undefined)
})

test("image models are typed and carry no token limits", () => {
  const entry = normalizeModel({
    id: "gpt-image-2.5",
    supports_vision: true,
    supports_file_input: true,
    supports_reasoning: true,
    pricing: { input_per_1m: 0, output_per_1m: 0 },
  })

  assert.deepEqual(entry, {
    type: "image",
    capabilities: { tools: false, input: ["text", "image"], output: ["image"] },
  })
})

test("zero pricing is omitted instead of advertised as free", () => {
  const entry = normalizeModel({
    id: "pricey-but-unpriced",
    context_window: 1000,
    max_output_tokens: 100,
    pricing: { input_per_1m: 0, output_per_1m: 0 },
  })

  assert.equal(entry.cost, undefined)
})

test("missing limits fall back to OpenCode defaults", () => {
  const entry = normalizeModel({ id: "swe-2.1", supports_vision: true, supports_reasoning: true })
  assert.equal(entry.limit, undefined)
  assert.equal(entry.capabilities.tools, true)
})

test("buildModels skips malformed catalog entries", () => {
  const models = buildModels([{ id: "good" }, { id: "" }, { nope: true }, null])
  assert.deepEqual(Object.keys(models), ["good"])
})

test("buildProvider wires the OpenAI-compatible runtime", () => {
  const provider = buildProvider({ m: {} })
  assert.equal(provider.name, "HyperAPI")
  assert.equal(provider.package, "@opencode/ai/providers/openai-compatible")
  assert.equal(provider.settings.baseURL, HYPERAPI_BASE_URL)
  assert.deepEqual(provider.env, ["HYPERAPI_API_KEY", "HYPER_API_KEY"])
})
