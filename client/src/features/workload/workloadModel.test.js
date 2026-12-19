import { describe, expect, it } from "vitest";
import {
  FIELD_ORIGIN,
  createEmptyLine,
  draftSource,
  duplicateLine,
  extractionToLines,
  parseNumber,
  toCalculationLines,
  validateDraft,
  validateLine,
} from "./workloadModel.js";
import { catalogFixture } from "../../test/fixtures/catalog.js";

const models = catalogFixture.models;

function completeLine(overrides = {}) {
  return createEmptyLine({
    provider: "openai",
    modelId: "gpt-6.2-sol",
    monthlyRequests: "40000",
    avgInputTokens: "3000",
    avgOutputTokens: "500",
    repeatedPrefixPct: "60",
    batchEligiblePct: "10",
    ...overrides,
  });
}

describe("parseNumber", () => {
  it("returns undefined for blank, non-numeric, and scientific-notation input", () => {
    expect(parseNumber("")).toBeUndefined();
    expect(parseNumber("   ")).toBeUndefined();
    expect(parseNumber("12abc")).toBeUndefined();
    expect(parseNumber("1e6")).toBeUndefined();
  });

  it("parses plain integers and decimals", () => {
    expect(parseNumber("40000")).toBe(40000);
    expect(parseNumber("12.5")).toBe(12.5);
  });
});

describe("validateLine", () => {
  it("accepts a complete line for a model in the catalog", () => {
    expect(validateLine(completeLine(), models)).toEqual({});
  });

  it("reports every missing numeric field by name", () => {
    const errors = validateLine(completeLine({ monthlyRequests: "", avgInputTokens: "" }), models);
    expect(errors.monthlyRequests).toMatch(/required/);
    expect(errors.avgInputTokens).toMatch(/required/);
  });

  it("rejects a model that belongs to a different provider", () => {
    const errors = validateLine(completeLine({ provider: "anthropic" }), models);
    expect(errors.modelId).toMatch(/Choose a model/);
  });

  it("rejects a model that has no verified price", () => {
    const errors = validateLine(completeLine({ modelId: "gpt-preview" }), models);
    expect(errors.modelId).toMatch(/no verified price/);
  });

  it("rejects fractional request counts and percentages above 100", () => {
    const errors = validateLine(completeLine({ monthlyRequests: "10.5", repeatedPrefixPct: "101" }), models);
    expect(errors.monthlyRequests).toMatch(/whole number/);
    expect(errors.repeatedPrefixPct).toMatch(/cannot be more than 100/);
  });
});

describe("validateDraft", () => {
  it("returns errors keyed by line id and omits valid lines", () => {
    const good = completeLine();
    const bad = completeLine({ monthlyRequests: "" });
    const result = validateDraft([good, bad], models);
    expect(Object.keys(result)).toEqual([bad.id]);
  });
});

describe("duplicateLine", () => {
  it("copies every value but gives the copy a new id and its own origin object", () => {
    const original = completeLine({ origin: { monthlyRequests: FIELD_ORIGIN.INFERRED } });
    const copy = duplicateLine(original);
    expect(copy.id).not.toBe(original.id);
    expect(copy.monthlyRequests).toBe(original.monthlyRequests);
    expect(copy.origin).toEqual(original.origin);
    expect(copy.origin).not.toBe(original.origin);
  });
});

describe("extractionToLines", () => {
  const extraction = {
    lines: [
      {
        provider: "openai",
        modelId: "gpt-6.2-sol",
        monthlyRequests: 40000,
        avgInputTokens: 3000,
        avgOutputTokens: 500,
        taskType: "chat",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 60,
        batchEligiblePct: 0,
        estimatedFields: ["avgInputTokens", "repeatedPrefixPct"],
      },
    ],
    questions: [],
    promptVersion: "2026-12-17.1",
  };

  it("copies extracted values as form strings and marks estimated versus extracted values", () => {
    const [line] = extractionToLines(extraction);
    expect(line.monthlyRequests).toBe("40000");
    expect(line.avgInputTokens).toBe("3000");
    expect(line.origin.avgInputTokens).toBe(FIELD_ORIGIN.ESTIMATED);
    expect(line.origin.repeatedPrefixPct).toBe(FIELD_ORIGIN.ESTIMATED);
    expect(line.origin.monthlyRequests).toBe(FIELD_ORIGIN.INFERRED);
  });

  it("returns no lines for an empty or missing extraction", () => {
    expect(extractionToLines(null)).toEqual([]);
    expect(extractionToLines({ lines: [] })).toEqual([]);
  });
});

describe("toCalculationLines", () => {
  it("sends only server-accepted keys, with numbers instead of strings", () => {
    const [payload] = toCalculationLines([completeLine({ id: "local-only", origin: { avgInputTokens: FIELD_ORIGIN.ESTIMATED, junk: "x" } })]);
    expect(payload).toEqual({
      provider: "openai",
      modelId: "gpt-6.2-sol",
      monthlyRequests: 40000,
      avgInputTokens: 3000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: 60,
      batchEligiblePct: 10,
      valueOrigin: { avgInputTokens: "estimated" },
    });
  });

  it("labels a draft ai_assisted only when AI-extracted values are present", () => {
    expect(draftSource([completeLine()])).toBe("manual");
    expect(draftSource([completeLine({ origin: { monthlyRequests: FIELD_ORIGIN.INFERRED } })])).toBe("ai_assisted");
  });
});
