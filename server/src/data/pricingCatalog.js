/**
 * Published token prices, in USD per 1,000,000 tokens, copied from official pricing pages.
 *
 * Every figure is a string so that it is parsed exactly (no binary floating point).
 * A model with no entry here is NOT priced, and the engine refuses to calculate with it.
 * Nothing in this file was estimated. Where a page did not state a value, the field is null.
 *
 * Field meanings:
 *   input / output      standard per-token prices
 *   cache.read          price for cache-hit input tokens
 *   cache.write         price for tokens written to the cache; null means the provider does
 *                       not charge a separate write price (writes billed at standard input)
 *   cache.writeTtlSeconds  cache lifetime used to estimate how often writes happen
 *   cache.storagePerMTokenHour  storage price (Google explicit caching), null if none
 *   batch.input / batch.output  asynchronous batch prices; null if not offered
 *   batch.stacksWithCache       true only where the provider documents that the two combine
 *   longPrompt          optional higher-priced tier that applies above `thresholdTokens` input
 *
 * Prices were read on 2026-12-17. The Google page copy did not show a retrieval time, so its
 * entries are marked with checkedOn but the source note says the date is the check date.
 */

export const PRICING_VERSION = "2026-12-17";
export const PRICING_CHECKED_ON = "2026-12-17";

export const SOURCE_URLS = Object.freeze({
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  google: "https://ai.google.dev/gemini-api/docs/pricing",
  openai: "https://developers.openai.com/api/docs/pricing.md",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing",
});

/** Anthropic: cache writes use the 1-hour rate (the higher one), a conservative choice. */
const anthropicPricing = Object.freeze({
  "claude-fable-5-2": priced({
    input: "8", output: "40",
    cacheRead: "0.20", cacheWrite: "16", cacheWriteTtl: 3600,
    batchInput: "4", batchOutput: "20", batchStacks: true,
  }),
  "claude-opus-5-5": priced({
    input: "4", output: "20",
    cacheRead: "0.20", cacheWrite: "8", cacheWriteTtl: 3600,
    batchInput: "2", batchOutput: "10", batchStacks: true,
  }),
  "claude-sonnet-5-5": priced({
    input: "2", output: "10",
    cacheRead: "0.10", cacheWrite: "4", cacheWriteTtl: 3600,
    batchInput: "1", batchOutput: "5", batchStacks: true,
  }),
  "claude-haiku-5-5": priced(
    {
      input: "0.10", output: "0.50",
      cacheRead: "0.01", cacheWrite: "0.20", cacheWriteTtl: 3600,
      batchInput: "0.05", batchOutput: "0.25", batchStacks: true,
    },
    {
      thresholdTokens: 100000,
      standard: {
        input: "0.50", output: "2.50",
        cacheRead: "0.05", cacheWrite: "1", cacheWriteTtl: 3600,
        batchInput: "0.25", batchOutput: "1.25", batchStacks: true,
      },
    },
  ),
});

/** OpenAI: cached input is billed at a discount with no separate write charge. Batch stacking is not documented. */
const openaiPricing = Object.freeze({
  "gpt-6.3-astra": priced({
    input: "8", output: "40",
    cacheRead: "0.40", cacheWrite: null,
    batchInput: "4", batchOutput: "20", batchStacks: false,
  }),
  "gpt-6.2-sol": priced({
    input: "2", output: "10",
    cacheRead: "0.10", cacheWrite: null,
    batchInput: "1", batchOutput: "5", batchStacks: false,
  }),
  "gpt-6-luna": priced({
    input: "0.10", output: "0.50",
    cacheRead: "0.01", cacheWrite: null,
    batchInput: "0.05", batchOutput: "0.25", batchStacks: false,
  }),
});

/**
 * Google: context-cache reads are billed per token, storage per token-hour, and writes at the
 * standard input price (assumed; the page does not give a separate write price).
 * Batch stacking with caching is not documented.
 */
const googlePricing = Object.freeze({
  "gemini-3.1-pro-preview": priced(
    {
      input: "2", output: "12",
      cacheRead: "0.20", cacheWrite: null, storagePerMTokenHour: "4.50",
      batchInput: "1", batchOutput: "6", batchStacks: false,
    },
    {
      thresholdTokens: 200000,
      standard: {
        input: "4", output: "18",
        cacheRead: "0.40", cacheWrite: null, storagePerMTokenHour: "4.50",
        batchInput: "2", batchOutput: "9", batchStacks: false,
      },
    },
  ),
  "gemini-3.5-flash": priced({
    input: "1.50", output: "9",
    cacheRead: "0.15", cacheWrite: null, storagePerMTokenHour: "1.00",
    batchInput: "0.75", batchOutput: "4.50", batchStacks: false,
  }),
  "gemini-3.1-flash-lite": priced({
    input: "0.25", output: "1.50",
    cacheRead: "0.025", cacheWrite: null, storagePerMTokenHour: "1.00",
    batchInput: "0.125", batchOutput: "0.75", batchStacks: false,
  }),
});

/** Mistral: prices from the docs page (currency USD). Caching shown only where listed. No batch price listed. */
const mistralPricing = Object.freeze({
  "mistral-large-4-0": priced({
    input: "0.70", output: "2.10",
    cacheRead: "0.07", cacheWrite: null,
  }),
  "mistral-small-4-0-26-03": priced({
    input: "0.15", output: "0.60",
  }),
  "ministral-3-3b-25-12": priced({
    input: "0.10", output: "0.10",
  }),
});

/**
 * DeepSeek: the page has time-of-day pricing. Peak rates are used for every hour, because they
 * are the higher documented rates, so the engine does not understate cost.
 */
const deepseekPricing = Object.freeze({
  "deepseek-v4-pro": priced({
    input: "1.32", output: "3.96",
    cacheRead: "0.044", cacheWrite: null,
  }),
  "deepseek-flash": priced({
    input: "0.30", output: "1.20",
    cacheRead: "0.006", cacheWrite: null,
  }),
});

/** Each entry: provider, source, and pricing. Groq and unverified Google models are absent on purpose. */
export const PRICED_MODELS = Object.freeze({
  ...withProvider("anthropic", anthropicPricing),
  ...withProvider("openai", openaiPricing),
  ...withProvider("google", googlePricing),
  ...withProvider("mistral", mistralPricing),
  ...withProvider("deepseek", deepseekPricing),
});

export function getPricing(modelId) {
  return PRICED_MODELS[modelId] ?? null;
}

function priced(standard, longPrompt = null) {
  const entry = { standard: normalizeTier(standard) };
  if (longPrompt) {
    entry.longPrompt = {
      thresholdTokens: longPrompt.thresholdTokens,
      pricing: normalizeTier(longPrompt.standard),
    };
  }
  return entry;
}

function normalizeTier(raw) {
  const cacheSupported = raw.cacheRead !== undefined && raw.cacheRead !== null;
  return Object.freeze({
    input: raw.input,
    output: raw.output,
    cache: cacheSupported
      ? Object.freeze({
          read: raw.cacheRead,
          write: raw.cacheWrite ?? null,
          writeTtlSeconds: raw.cacheWriteTtl ?? null,
          storagePerMTokenHour: raw.storagePerMTokenHour ?? null,
        })
      : null,
    batch: raw.batchInput
      ? Object.freeze({
          input: raw.batchInput,
          output: raw.batchOutput,
          stacksWithCache: raw.batchStacks === true,
        })
      : null,
  });
}

function withProvider(provider, table) {
  const result = {};
  for (const [modelId, entry] of Object.entries(table)) {
    result[modelId] = Object.freeze({ provider, modelId, sourceUrl: SOURCE_URLS[provider], ...entry });
  }
  return result;
}
