export const LEVER_LABELS = Object.freeze({
  downgrade: "Model downgrade",
  routing: "Routing simple requests",
  caching: "Prompt caching",
  batch: "Batch pricing",
  committed_capacity: "Committed capacity (assumed 20%)",
});

export const TIER_LABELS = Object.freeze({ flagship: "Flagship", mid: "Mid-tier", small: "Small" });

export const ACTION_LABELS = Object.freeze({
  keep: "Keep this model",
  downgrade: "Move to a cheaper model",
  route: "Route simple requests",
});
