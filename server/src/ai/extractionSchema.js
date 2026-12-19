import { z } from "zod";
import { PROVIDER_IDS, QUALITY_REQUIREMENT_IDS, TASK_TYPE_IDS } from "../data/modelCatalog.js";
import { PRICED_CATALOG } from "../data/pricedModels.js";

/**
 * The only shape the server accepts from Gemini. Anything else is rejected, including extra keys.
 * Models are limited to the priced catalog, so the calculator can always price what Gemini returns.
 */

// Catalog entries that have a verified price and whose provider matches the pricing entry.
export const PRICED_MODEL_ENTRIES = PRICED_CATALOG;
const PRICED_IDS = PRICED_MODEL_ENTRIES.map((model) => model.id);

// Fields the model may say it estimated. The server records them as "estimated", never as "user" values.
export const EXTRACTABLE_FIELDS = Object.freeze([
  "modelId",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "batchEligiblePct",
]);

const percent = z.number().min(0).max(100);

export const extractedLineSchema = z
  .object({
    provider: z.enum(PROVIDER_IDS),
    modelId: z.enum(PRICED_IDS),
    monthlyRequests: z.number().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().int().min(1).max(1_000_000),
    avgOutputTokens: z.number().int().min(1).max(1_000_000),
    taskType: z.enum(TASK_TYPE_IDS),
    qualityRequirement: z.enum(QUALITY_REQUIREMENT_IDS),
    repeatedPrefixPct: percent,
    batchEligiblePct: percent,
    estimatedFields: z.array(z.enum(EXTRACTABLE_FIELDS)).max(EXTRACTABLE_FIELDS.length),
  })
  .strict()
  .superRefine((line, context) => {
    const entry = PRICED_MODEL_ENTRIES.find((model) => model.id === line.modelId);
    if (entry && entry.provider !== line.provider) {
      context.addIssue({
        code: "custom",
        path: ["provider"],
        message: "Provider does not match the model.",
      });
    }
  });

export const extractionOutputSchema = z
  .object({
    lines: z.array(extractedLineSchema).min(1).max(5),
    questions: z.array(z.string().trim().min(1).max(200)).max(5),
  })
  .strict();

// Keep Gemini's responseJsonSchema lean so grammar compilation does not hit 400 state limits.
// Strict Zod validation + catalog checks still run after JSON.parse.
const GEMINI_MODEL_ENUM = PRICED_IDS.length <= 40 ? PRICED_IDS : undefined;

export const EXTRACTION_JSON_SCHEMA = Object.freeze({
  type: "object",
  required: ["lines", "questions"],
  properties: {
    lines: {
      type: "array",
      items: {
        type: "object",
        required: [
          "provider",
          "modelId",
          "monthlyRequests",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixPct",
          "batchEligiblePct",
          "estimatedFields",
        ],
        properties: {
          provider: { type: "string", enum: [...PROVIDER_IDS] },
          modelId: GEMINI_MODEL_ENUM
            ? { type: "string", enum: GEMINI_MODEL_ENUM }
            : { type: "string" },
          monthlyRequests: { type: "integer" },
          avgInputTokens: { type: "integer" },
          avgOutputTokens: { type: "integer" },
          taskType: { type: "string", enum: [...TASK_TYPE_IDS] },
          qualityRequirement: { type: "string", enum: [...QUALITY_REQUIREMENT_IDS] },
          repeatedPrefixPct: { type: "number" },
          batchEligiblePct: { type: "number" },
          estimatedFields: {
            type: "array",
            items: { type: "string", enum: [...EXTRACTABLE_FIELDS] },
          },
        },
      },
    },
    questions: {
      type: "array",
      items: { type: "string" },
    },
  },
});