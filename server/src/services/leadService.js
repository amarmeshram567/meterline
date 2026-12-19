import { AppError, notFound } from "../utils/errors.js";
import { logEvent } from "../utils/logger.js";
import { UNIQUE_VIOLATION } from "../repositories/leadRepository.js";

/**
 * Saves contact details for an existing report and emails the report link to that address.
 *
 * Email status:
 * - "pending": email is not configured on this server, so nothing was sent. The lead is still saved.
 * - "sent": the provider accepted the message.
 * - "failed": the provider refused, timed out, or was rate limited. The lead is still saved, and the
 *   report link is still returned, so the visitor can reach the report from the page.
 *
 * The email contains the report link and the headline totals only. Company, role and spend band stay
 * in the database and are never written into an email.
 */
export function createLeadService({ reportRepository, leadRepository, reportService, emailService, appBaseUrl }) {
  return {
    async captureLead(slug, input) {
      const reportId = await reportRepository.findIdBySlug(slug);
      if (!reportId) {
        throw notFound("This report link is not valid.");
      }

      try {
        await leadRepository.insertLead({ reportId, ...input });
      } catch (error) {
        if (error?.code === UNIQUE_VIOLATION) {
          throw new AppError(409, "LEAD_ALREADY_EXISTS", "Contact details are already saved for this report.");
        }
        throw error;
      }

      const reportUrl = `/report/${slug}`;
      if (!emailService.isEnabled()) {
        return { saved: true, emailStatus: "pending", reportUrl };
      }

      const report = await reportService.getPublicReport(slug);
      const emailStatus = await sendReportEmail({ emailService, to: input.email, report, reportUrl: `${appBaseUrl}${reportUrl}` });
      await leadRepository.updateEmailStatus(reportId, emailStatus);
      return { saved: true, emailStatus, reportUrl };
    },
  };
}

async function sendReportEmail({ emailService, to, report, reportUrl }) {
  try {
    await emailService.send({
      to,
      subject: "Your Meterline cost estimate",
      text: buildReportEmailText({ report, reportUrl }),
    });
    return "sent";
  } catch (error) {
    logEvent("warn", "report_email_failed", { errorKind: error?.kind ?? "unknown", status: error?.status ?? null });
    return "failed";
  }
}

export function buildReportEmailText({ report, reportUrl }) {
  const lines = ["Here is your Meterline cost estimate.", ""];
  if (report?.totals) {
    lines.push(
      `Current monthly cost: ${formatUsd(report.totals.currentMonthlyUsd)}`,
      `Optimized monthly cost: ${formatUsd(report.totals.optimizedMonthlyUsd)}`,
      `Estimated monthly savings: ${formatUsd(report.totals.monthlySavingsUsd)} (${report.totals.savingsPct}% lower)`,
      `Estimated annual savings: ${formatUsd(report.totals.annualSavingsUsd)}`,
      "",
      `These are estimates from list prices checked on ${report.pricingCheckedOn}, not guarantees of savings.`,
      "",
    );
  }
  lines.push(`Read the full report: ${reportUrl}`);
  return lines.join("\n");
}

function formatUsd(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value));
}
