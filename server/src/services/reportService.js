import { randomBytes } from "node:crypto";
import { findModel } from "../data/modelCatalog.js";
import { calculateReport } from "./calculationService.js";
import { notFound } from "../utils/errors.js";
import { toResultView } from "./resultView.js";

/** 128 random bits, URL-safe and not sequential. Internal ids never leave the server. */
export function generateSlug() {
  return randomBytes(16).toString("base64url");
}

export function createReportService({ reportRepository }) {
  return {
    /** Calculates first, so an unpriced model is refused before anything is stored. */
    async createReport({ source, lines }) {
      const calculation = calculateReport(lines);
      const slug = generateSlug();
      await reportRepository.insertReportWithLines({ slug, source, lines, calculation });
      return { slug, url: `/report/${slug}` };
    },

    /**
     * Builds the public report from an explicit allow-list of fields. Email, company,
     * role, lead data, internal ids, and value-origin metadata are never copied into the
     * result, so adding a column to the database cannot leak it by accident.
     */
    async getPublicReport(slug) {
      const report = await reportRepository.findBySlug(slug);
      if (!report) {
        throw notFound("This report link is not valid.");
      }
      return toPublicReport(report);
    },
  };
}

export function toPublicReport(report) {
  const lines = report.lines.map((line) => {
    const model = findModel(line.provider, line.model_id);
    return {
      provider: line.provider,
      modelId: line.model_id,
      modelLabel: model?.label ?? line.model_id,
      monthlyRequests: Number(line.monthly_requests),
      avgInputTokens: line.avg_input_tokens,
      avgOutputTokens: line.avg_output_tokens,
      taskType: line.task_type,
      qualityRequirement: line.quality_requirement,
      repeatedPrefixPct: Number(line.repeated_prefix_pct),
      batchEligiblePct: Number(line.batch_eligible_pct),
    };
  });

  const base = {
    slug: report.public_slug,
    createdAt: report.created_at.toISOString(),
  };

  const snapshot = report.result_snapshot;
  if (!snapshot) {
    // Reports stored before the engine existed have no calculation.
    return { ...base, pricingVersion: null, pricingCheckedOn: null, totals: null, leverBreakdown: [], thresholdFlags: null, assumptions: [], lines };
  }

  // Input fields come from the stored lines, results from the stored calculation. Each line's
  // result is matched by position, which is the order the lines were saved in.
  const view = toResultView(snapshot);
  return {
    ...base,
    ...view,
    lines: lines.map((line, index) => ({ ...line, ...view.lines[index] })),
  };
}
