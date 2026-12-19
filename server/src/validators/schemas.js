import { z } from "zod";
import {
  PROVIDER_IDS,
  QUALITY_REQUIREMENT_IDS,
  TASK_TYPE_IDS,
  findModel,
} from "../data/modelCatalog.js";

export const SPEND_BANDS = Object.freeze(["under_500", "500_to_2k", "2k_to_10k", "over_10k"]);
export const REPORT_SOURCES = Object.freeze(["manual", "ai_assisted"]);
export const MAX_LINES_PER_REPORT = 25;
export const SLUG_PATTERN = /^[A-Za-z0-9_-]{22}$/;

// Empty strings from HTML form fields mean "not provided".
const optionalText = (maxLength) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().max(maxLength).optional(),
  );

const positiveInteger = (max) => z.number().int().min(1).max(max);

export const workloadLineSchema = z
  .object({
    provider: z.enum(PROVIDER_IDS),
    modelId: z.string().trim().min(1).max(120),
    monthlyRequests: positiveInteger(1_000_000_000),
    avgInputTokens: positiveInteger(1_000_000),
    avgOutputTokens: positiveInteger(1_000_000),
    taskType: z.enum(TASK_TYPE_IDS),
    qualityRequirement: z.enum(QUALITY_REQUIREMENT_IDS),
    repeatedPrefixPct: z.number().min(0).max(100),
    batchEligiblePct: z.number().min(0).max(100),
    // Which values were inferred by AI or estimated by the user. Stored, never shown publicly.
    valueOrigin: z.record(z.string().max(40), z.enum(["user", "inferred", "estimated"])).default({}),
  })
  .strict()
  .superRefine((line, context) => {
    if (!findModel(line.provider, line.modelId)) {
      context.addIssue({
        code: "custom",
        path: ["modelId"],
        message: "Choose a model from the list for this provider.",
      });
    }
  });

export const reportCreateSchema = z
  .object({
    source: z.enum(REPORT_SOURCES).default("manual"),
    lines: z.array(workloadLineSchema).min(1).max(MAX_LINES_PER_REPORT),
  })
  .strict();

export const calculateCreateSchema = z
  .object({
    lines: z.array(workloadLineSchema).min(1).max(MAX_LINES_PER_REPORT),
  })
  .strict();

const emailField = z
  .preprocess((value) => (typeof value === "string" ? value.trim() : value), z.email().max(254))
  .transform((value) => value.toLowerCase());

export const alertCreateSchema = z
  .object({
    email: emailField,
    reportSlug: z.string().regex(SLUG_PATTERN, { message: "Invalid report link." }).optional(),
  })
  .strict();

export const leadCreateSchema = z
  .object({
    email: z
      .preprocess((value) => (typeof value === "string" ? value.trim() : value), z.email().max(254))
      .transform((value) => value.toLowerCase()),
    companyName: optionalText(120),
    role: optionalText(80),
    spendBand: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.enum(SPEND_BANDS).optional(),
    ),
  })
  .strict();

export const slugParamSchema = z.object({
  slug: z.string().regex(SLUG_PATTERN, { message: "Invalid report link." }),
});

export function createExtractSchema(maxInputChars) {
  return z
    .object({
      text: z.string().trim().min(1, { message: "Describe your workload first." }).max(maxInputChars, {
        message: `Keep the description under ${maxInputChars} characters.`,
      }),
    })
    .strict();
}

