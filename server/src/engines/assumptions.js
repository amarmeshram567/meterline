/**
 * Every assumption the engine makes that is not a published price.
 * Each one is also written into the report's assumption list, so a visitor can see it.
 */

export const DAYS_PER_MONTH = 30;
export const HOURS_PER_MONTH = DAYS_PER_MONTH * 24;
export const SECONDS_PER_MONTH = DAYS_PER_MONTH * 24 * 60 * 60;
export const MONTHS_PER_YEAR = 12;

/**
 * Committed capacity. This is the assignment's assumed flat discount on list-price usage.
 * It is NOT a publicly verified provider price, and every report labels it that way.
 */
export const COMMITTED_DISCOUNT_BPS = 2000n;

/**
 * Routing: the share of requests treated as "simple" and sent to a smaller model, by task type.
 * These are judgments for the calculation, not measured values. They are shown in every report
 * where routing is applied. Code generation and agentic work are treated as complex.
 */
export const ROUTING_SIMPLE_SHARE_BPS = Object.freeze({
  classification_extraction: 5000n,
  summarization: 3000n,
  chat: 2000n,
  rag_qa: 1000n,
  code_generation: 0n,
  agentic_multistep: 0n,
});

export const SAVINGS_CTA_THRESHOLD_USD = 1000;
export const SAVINGS_ALERT_THRESHOLD_USD = 50;
