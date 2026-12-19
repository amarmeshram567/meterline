/**
 * Quality policy: which model tiers are acceptable for each task type and quality requirement.
 *
 * Tier ranks: 3 = flagship, 2 = mid, 1 = small. Placement is a judgment about which tier is
 * needed for a task. See MODEL_TIERS.md for the basis of each rule and what is not verified.
 */

export const TIER_RANK = Object.freeze({ flagship: 3, mid: 2, small: 1 });

export const TIER_LABEL = Object.freeze({ flagship: "flagship", mid: "mid-tier", small: "small" });

export const TASK_LABEL = Object.freeze({
  chat: "chat",
  classification_extraction: "classification and extraction",
  summarization: "summarization",
  code_generation: "code generation",
  rag_qa: "RAG and Q&A",
  agentic_multistep: "agentic, multi-step",
});

export const QUALITY_LABEL = Object.freeze({
  must_stay_frontier: "must stay frontier",
  good_enough: "good enough is fine",
  cheapest_that_works: "cheapest that works",
});

/** Minimum tier rank required, by task type and requirement. "must_stay_frontier" always needs flagship. */
const MINIMUM_RANK = Object.freeze({
  chat: { good_enough: 2, cheapest_that_works: 1 },
  classification_extraction: { good_enough: 1, cheapest_that_works: 1 },
  summarization: { good_enough: 2, cheapest_that_works: 1 },
  code_generation: { good_enough: 2, cheapest_that_works: 2 },
  rag_qa: { good_enough: 2, cheapest_that_works: 2 },
  agentic_multistep: { good_enough: 3, cheapest_that_works: 2 },
});

export function minimumRank(taskType, qualityRequirement) {
  if (qualityRequirement === "must_stay_frontier") {
    return TIER_RANK.flagship;
  }
  return MINIMUM_RANK[taskType][qualityRequirement];
}

/** Lines that may be downgraded or routed to a smaller model. Frontier lines never are. */
export function allowsDowngrade(qualityRequirement) {
  return qualityRequirement !== "must_stay_frontier";
}
