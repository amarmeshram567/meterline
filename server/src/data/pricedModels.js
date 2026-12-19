import { MODELS } from "./modelCatalog.js";
import { getPricing } from "./pricingCatalog.js";

/**
 * A catalog model is priced only when the pricing table has an entry for the same id and provider.
 * Models without a verified price (currently the Groq models, and Gemini 4 Argon and 3.8 Flash)
 * can be shown in the builder but cannot be calculated or suggested.
 */
export function isPriced(model) {
  return getPricing(model.id)?.provider === model.provider;
}

/** The inputs the cost engine accepts, for priced models only. */
export const PRICED_CATALOG = Object.freeze(
  MODELS.filter(isPriced).map(({ id, provider, tier, label }) => Object.freeze({ id, provider, tier, label })),
);
