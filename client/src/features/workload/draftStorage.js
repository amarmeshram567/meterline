import { z } from "zod";
import { readStorage, removeStorage, writeStorage } from "../../utils/storage.js";
import { MAX_LINES, createEmptyLine } from "./workloadModel.js";

/**
 * The saved draft stores workload values only. It never stores API keys, emails, or
 * anything else a visitor did not type into the workload form. The version number lets
 * a future release discard drafts it cannot read instead of misreading them.
 */
export const DRAFT_STORAGE_KEY = "meterline.workloadDraft";
const DRAFT_VERSION = 1;

const storedLineSchema = z
  .object({
    id: z.string().min(1).max(64),
    provider: z.string().max(40),
    modelId: z.string().max(120),
    monthlyRequests: z.string().max(20),
    avgInputTokens: z.string().max(20),
    avgOutputTokens: z.string().max(20),
    taskType: z.string().max(40),
    qualityRequirement: z.string().max(40),
    repeatedPrefixPct: z.string().max(10),
    batchEligiblePct: z.string().max(10),
    origin: z.record(z.string().max(40), z.string().max(20)).default({}),
  })
  .strict();

const storedDraftSchema = z
  .object({
    version: z.literal(DRAFT_VERSION),
    lines: z.array(storedLineSchema).max(MAX_LINES),
  })
  .strict();

/**
 * Returns { lines, restored, discarded }. A draft that cannot be parsed is discarded
 * and the caller is told, so the visitor is not silently shown an empty form.
 */
export function loadDraft() {
  const raw = readStorage(DRAFT_STORAGE_KEY);
  if (raw === null) {
    return { lines: [createEmptyLine()], restored: false, discarded: false };
  }
  try {
    const parsed = storedDraftSchema.safeParse(JSON.parse(raw));
    if (parsed.success && parsed.data.lines.length > 0) {
      return { lines: parsed.data.lines, restored: true, discarded: false };
    }
  } catch {
    // Fall through: unreadable JSON is treated the same as an invalid shape.
  }
  removeStorage(DRAFT_STORAGE_KEY);
  return { lines: [createEmptyLine()], restored: false, discarded: true };
}

export function saveDraft(lines) {
  const payload = JSON.stringify({ version: DRAFT_VERSION, lines });
  return writeStorage(DRAFT_STORAGE_KEY, payload);
}

export function clearDraft() {
  removeStorage(DRAFT_STORAGE_KEY);
}
