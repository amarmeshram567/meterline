import { describe, expect, it } from "vitest";
import { DRAFT_STORAGE_KEY, clearDraft, loadDraft, saveDraft } from "./draftStorage.js";
import { createEmptyLine } from "./workloadModel.js";

describe("draft storage", () => {
  it("returns a single empty line when nothing has been saved", () => {
    const result = loadDraft();
    expect(result.lines).toHaveLength(1);
    expect(result.restored).toBe(false);
    expect(result.discarded).toBe(false);
  });

  it("restores a saved draft exactly", () => {
    const line = createEmptyLine({ monthlyRequests: "123", modelId: "gpt-6-luna" });
    saveDraft([line]);
    const result = loadDraft();
    expect(result.restored).toBe(true);
    expect(result.lines[0]).toMatchObject({ monthlyRequests: "123", modelId: "gpt-6-luna" });
  });

  it("stores only workload fields, never anything resembling a secret or contact detail", () => {
    saveDraft([createEmptyLine({ modelId: "gpt-6-luna" })]);
    const stored = JSON.parse(window.localStorage.getItem(DRAFT_STORAGE_KEY));
    expect(Object.keys(stored).sort()).toEqual(["lines", "version"]);
    // Allow-list: every stored field must be one of the workload form fields.
    const allowedLineFields = [
      "id", "provider", "modelId", "monthlyRequests", "avgInputTokens", "avgOutputTokens",
      "taskType", "qualityRequirement", "repeatedPrefixPct", "batchEligiblePct", "origin",
    ];
    for (const line of stored.lines) {
      expect(Object.keys(line).every((field) => allowedLineFields.includes(field))).toBe(true);
    }
  });

  it("discards unreadable JSON, clears it, and reports the discard", () => {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, "{not json");
    const result = loadDraft();
    expect(result.discarded).toBe(true);
    expect(result.lines).toHaveLength(1);
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });

  it("discards a draft from an unknown version instead of misreading it", () => {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ version: 99, lines: [] }));
    expect(loadDraft().discarded).toBe(true);
  });

  it("clearDraft removes the stored draft", () => {
    saveDraft([createEmptyLine()]);
    clearDraft();
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
  });
});
