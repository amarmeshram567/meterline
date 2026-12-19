import { z } from "zod";

/**
 * Workload line model used by the builder, the AI review, and the saved draft.
 *
 * Form fields are kept as strings so that a half-typed number is not silently changed
 * while the user is typing. They are converted to numbers only for validation and
 * submission. The server re-validates every value, so this file is for user feedback,
 * not for trust.
 */

export const MAX_LINES = 25;
export const FIELD_ORIGIN = Object.freeze({ USER: "user", INFERRED: "inferred", ESTIMATED: "estimated" });

export const TASK_TYPE_IDS = [
  "chat",
  "classification_extraction",
  "summarization",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
];
export const QUALITY_REQUIREMENT_IDS = ["must_stay_frontier", "good_enough", "cheapest_that_works"];

/** Fields the AI review can mark as inferred or estimated. */
const EXTRACTED_FIELDS = Object.freeze([
  "modelId",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "batchEligiblePct",
]);

export function createEmptyLine(overrides = {}) {
  return {
    id: crypto.randomUUID(),
    provider: "openai",
    modelId: "",
    monthlyRequests: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: "0",
    batchEligiblePct: "0",
    origin: {},
    ...overrides,
  };
}

export function duplicateLine(line) {
  return { ...line, id: crypto.randomUUID(), origin: { ...line.origin } };
}

/** Parses a form string into a finite number, or undefined when the field is blank or not numeric. */
export function parseNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  const trimmed = String(value ?? "").trim();
  if (trimmed === "" || !/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return undefined;
  }
  return Number(trimmed);
}

const integerInRange = (label, max) =>
  z
    .number({ error: `${label} must be a whole number.` })
    .int({ message: `${label} must be a whole number.` })
    .min(1, { message: `${label} must be at least 1.` })
    .max(max, { message: `${label} must be ${max.toLocaleString("en-US")} or less.` });

const percentInRange = (label) =>
  z
    .number({ error: `${label} must be a number.` })
    .min(0, { message: `${label} cannot be negative.` })
    .max(100, { message: `${label} cannot be more than 100.` });

export const lineFieldSchemas = Object.freeze({
  monthlyRequests: integerInRange("Monthly requests", 1_000_000_000),
  avgInputTokens: integerInRange("Average input tokens", 1_000_000),
  avgOutputTokens: integerInRange("Average output tokens", 1_000_000),
  repeatedPrefixPct: percentInRange("Repeated prefix"),
  batchEligiblePct: percentInRange("Batch-eligible share"),
});

/**
 * Validates one line against the catalog. Returns a map of field name to message.
 * An empty map means the line is valid. A model without a verified price is refused here too,
 * so the results page is never reached with a line it cannot calculate.
 */
export function validateLine(line, models) {
  const errors = {};
  const numericFields = Object.keys(lineFieldSchemas);

  for (const field of numericFields) {
    const parsed = parseNumber(line[field]);
    if (parsed === undefined) {
      errors[field] = `${FIELD_LABELS[field]} is required and must be a number.`;
      continue;
    }
    const result = lineFieldSchemas[field].safeParse(parsed);
    if (!result.success) {
      errors[field] = result.error.issues[0].message;
    }
  }

  const model = models.find((candidate) => candidate.provider === line.provider && candidate.id === line.modelId);
  if (!model) {
    errors.modelId = "Choose a model from the list for this provider.";
  } else if (model.priced === false) {
    errors.modelId = "This model has no verified price yet. Choose another model.";
  }
  if (!TASK_TYPE_IDS.includes(line.taskType)) {
    errors.taskType = "Choose a task type.";
  }
  if (!QUALITY_REQUIREMENT_IDS.includes(line.qualityRequirement)) {
    errors.qualityRequirement = "Choose a quality requirement.";
  }
  return errors;
}

export const FIELD_LABELS = Object.freeze({
  monthlyRequests: "Monthly requests",
  avgInputTokens: "Average input tokens",
  avgOutputTokens: "Average output tokens",
  repeatedPrefixPct: "Repeated prefix",
  batchEligiblePct: "Batch-eligible share",
  modelId: "Model",
  taskType: "Task type",
  qualityRequirement: "Quality requirement",
});

/** Returns { [lineId]: { field: message } } for every invalid line. */
export function validateDraft(lines, models) {
  const result = {};
  for (const line of lines) {
    const errors = validateLine(line, models);
    if (Object.keys(errors).length > 0) {
      result[line.id] = errors;
    }
  }
  return result;
}

/**
 * Converts the AI extraction (see the server's extraction schema) into draft lines.
 * Every value the model estimated is marked "estimated". Every other value it extracted is
 * marked "inferred", so the review screen asks the user to confirm it.
 */
export function extractionToLines(extraction) {
  return (extraction?.lines ?? []).map((extracted) => {
    const estimated = new Set(extracted.estimatedFields ?? []);
    const origin = {};
    for (const field of EXTRACTED_FIELDS) {
      origin[field] = estimated.has(field) ? FIELD_ORIGIN.ESTIMATED : FIELD_ORIGIN.INFERRED;
    }
    return createEmptyLine({
      provider: extracted.provider,
      modelId: extracted.modelId,
      monthlyRequests: String(extracted.monthlyRequests),
      avgInputTokens: String(extracted.avgInputTokens),
      avgOutputTokens: String(extracted.avgOutputTokens),
      taskType: extracted.taskType,
      qualityRequirement: extracted.qualityRequirement,
      repeatedPrefixPct: String(extracted.repeatedPrefixPct),
      batchEligiblePct: String(extracted.batchEligiblePct),
      origin,
    });
  });
}

/**
 * The request body for POST /api/calculate and POST /api/reports. Only the fields the server
 * accepts are sent, as numbers. Call this only on lines that already pass validateDraft.
 */
export function toCalculationLines(lines) {
  const knownOrigins = new Set(Object.values(FIELD_ORIGIN));
  return lines.map((line) => ({
    provider: line.provider,
    modelId: line.modelId,
    monthlyRequests: parseNumber(line.monthlyRequests),
    avgInputTokens: parseNumber(line.avgInputTokens),
    avgOutputTokens: parseNumber(line.avgOutputTokens),
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixPct: parseNumber(line.repeatedPrefixPct),
    batchEligiblePct: parseNumber(line.batchEligiblePct),
    valueOrigin: Object.fromEntries(
      Object.entries(line.origin ?? {}).filter(([, value]) => knownOrigins.has(value)),
    ),
  }));
}

/** "ai_assisted" when any value came from the AI intake, otherwise "manual". */
export function draftSource(lines) {
  const fromAi = lines.some((line) =>
    Object.values(line.origin ?? {}).some((value) => value === FIELD_ORIGIN.INFERRED || value === FIELD_ORIGIN.ESTIMATED),
  );
  return fromAi ? "ai_assisted" : "manual";
}
