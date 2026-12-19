/**
 * Model catalog for the workload builder.
 *
 * This file contains model identifiers and tiers ONLY. It deliberately has no prices,
 * cache rates, or batch discounts: those are added in Phase 6 with a source URL and
 * checked date for each figure (see PRICING_SOURCES.md).
 *
 * Verification status:
 * - "documented": the identifier appeared on an official provider documentation page
 *   during the check on CHECKED_ON.
 * - "pending_api_check": the identifier was inferred from a documentation URL slug,
 *   not from a model list. It must be confirmed against the provider's API before use.
 *
 * Tier placement is a judgment about the model family, not a benchmark result.
 * MODEL_TIERS.md records the basis for each placement.
 */

export const CHECKED_ON = "2026-12-16";

export const PROVIDERS = Object.freeze([
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google", label: "Google Gemini" },
  { id: "mistral", label: "Mistral" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "groq", label: "Groq (hosted open-weight models)" },
]);

export const TASK_TYPES = Object.freeze([
  { id: "chat", label: "Chat" },
  { id: "classification_extraction", label: "Classification / extraction" },
  { id: "summarization", label: "Summarization" },
  { id: "code_generation", label: "Code generation" },
  { id: "rag_qa", label: "RAG / Q&A" },
  { id: "agentic_multistep", label: "Agentic / multi-step" },
]);

export const QUALITY_REQUIREMENTS = Object.freeze([
  { id: "must_stay_frontier", label: "Must stay frontier" },
  { id: "good_enough", label: "Good enough is fine" },
  { id: "cheapest_that_works", label: "Cheapest that works" },
]);

const OPENAI_SOURCE = "https://developers.openai.com/api/docs/models";
const ANTHROPIC_SOURCE = "https://platform.claude.com/docs/en/about-claude/models/overview";
const GOOGLE_SOURCE = "https://ai.google.dev/gemini-api/docs/models";
const MISTRAL_SOURCE = "https://docs.mistral.ai/models/overview";
const DEEPSEEK_SOURCE = "https://api-docs.deepseek.com/quick_start/pricing";
const GROQ_SOURCE = "https://console.groq.com/docs/models";

export const MODELS = Object.freeze([
  // OpenAI
  { id: "gpt-6.3-astra", provider: "openai", label: "GPT-6.3 Astra", tier: "flagship", verification: "documented", sourceUrl: OPENAI_SOURCE },
  { id: "gpt-6.2-sol", provider: "openai", label: "GPT-6.2 Sol", tier: "mid", verification: "documented", sourceUrl: OPENAI_SOURCE },
  { id: "gpt-6-luna", provider: "openai", label: "GPT-6 Luna", tier: "small", verification: "documented", sourceUrl: OPENAI_SOURCE },

  // Anthropic
  { id: "claude-fable-5-2", provider: "anthropic", label: "Claude Fable 5.2", tier: "flagship", verification: "documented", sourceUrl: ANTHROPIC_SOURCE },
  { id: "claude-opus-5-5", provider: "anthropic", label: "Claude Opus 5.5", tier: "flagship", verification: "documented", sourceUrl: ANTHROPIC_SOURCE },
  { id: "claude-sonnet-5-5", provider: "anthropic", label: "Claude Sonnet 5.5", tier: "mid", verification: "documented", sourceUrl: ANTHROPIC_SOURCE },
  { id: "claude-haiku-5-5", provider: "anthropic", label: "Claude Haiku 5.5", tier: "small", verification: "documented", sourceUrl: ANTHROPIC_SOURCE },

  // Google Gemini (the documentation copy used was stored on 2026-11-02; re-check before launch)
  { id: "gemini-4-argon", provider: "google", label: "Gemini 4 Argon", tier: "flagship", verification: "documented", sourceUrl: GOOGLE_SOURCE },
  { id: "gemini-3.1-pro-preview", provider: "google", label: "Gemini 3.1 Pro (preview)", tier: "flagship", verification: "documented", sourceUrl: GOOGLE_SOURCE },
  { id: "gemini-3.8-flash", provider: "google", label: "Gemini 3.8 Flash", tier: "mid", verification: "documented", sourceUrl: GOOGLE_SOURCE },
  { id: "gemini-3.5-flash", provider: "google", label: "Gemini 3.5 Flash", tier: "mid", verification: "documented", sourceUrl: GOOGLE_SOURCE },
  { id: "gemini-3.1-flash-lite", provider: "google", label: "Gemini 3.1 Flash-Lite", tier: "small", verification: "documented", sourceUrl: GOOGLE_SOURCE },

  // Mistral (identifiers taken from documentation URL slugs; the page did not list API IDs)
  { id: "mistral-large-4-0", provider: "mistral", label: "Mistral Large 4", tier: "flagship", verification: "pending_api_check", sourceUrl: MISTRAL_SOURCE },
  { id: "mistral-small-4-0-26-03", provider: "mistral", label: "Mistral Small 4", tier: "mid", verification: "pending_api_check", sourceUrl: MISTRAL_SOURCE },
  { id: "ministral-3-3b-25-12", provider: "mistral", label: "Ministral 3 3B", tier: "small", verification: "pending_api_check", sourceUrl: MISTRAL_SOURCE },

  // DeepSeek (no mid-tier model was documented on the checked page)
  { id: "deepseek-v4-pro", provider: "deepseek", label: "DeepSeek V4 Pro", tier: "flagship", verification: "documented", sourceUrl: DEEPSEEK_SOURCE },
  { id: "deepseek-flash", provider: "deepseek", label: "DeepSeek Flash", tier: "small", verification: "documented", sourceUrl: DEEPSEEK_SOURCE },

  // Groq hosted open-weight models
  { id: "openai/gpt-oss-120b", provider: "groq", label: "GPT-OSS 120B (open-weight)", tier: "flagship", verification: "documented", sourceUrl: GROQ_SOURCE },
  { id: "llama-3.3-70b-versatile", provider: "groq", label: "Llama 3.3 70B Versatile", tier: "mid", verification: "documented", sourceUrl: GROQ_SOURCE },
  { id: "llama-3.1-8b-instant", provider: "groq", label: "Llama 3.1 8B Instant", tier: "small", verification: "documented", sourceUrl: GROQ_SOURCE },
]);

const modelsByKey = new Map(MODELS.map((model) => [`${model.provider}:${model.id}`, model]));

export function findModel(provider, modelId) {
  return modelsByKey.get(`${provider}:${modelId}`) ?? null;
}

export const PROVIDER_IDS = PROVIDERS.map((provider) => provider.id);
export const TASK_TYPE_IDS = TASK_TYPES.map((taskType) => taskType.id);
export const QUALITY_REQUIREMENT_IDS = QUALITY_REQUIREMENTS.map((requirement) => requirement.id);
