import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

/**
 * Social preview image (1200 x 630 PNG) built from the stored report totals.
 * The font is bundled (Inter, SIL Open Font License; see assets/fonts/Inter-LICENSE.txt),
 * and system fonts are not loaded, so the image looks the same on every host.
 */
const FONT_FILE = fileURLToPath(new URL("../../assets/fonts/Inter-Bold.otf", import.meta.url));
readFileSync(FONT_FILE); // Fail at startup if the font is missing, not on the first request.

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const escapeXml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

/** SVG source for the card. Every value is escaped and comes from the stored snapshot, never from visitor text. */
export function renderOgSvg(report) {
  const { totals, pricingCheckedOn } = report;
  const percent = Math.round(totals.savingsPct);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f8fafc"/>
  <rect x="60" y="60" width="1080" height="510" rx="28" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  <text x="110" y="150" font-family="Inter" font-weight="700" font-size="34" fill="#475569">Meterline: LLM cost estimate</text>
  <text x="110" y="290" font-family="Inter" font-weight="700" font-size="104" fill="#0f172a">${escapeXml(usd.format(totals.monthlySavingsUsd))}<tspan font-size="40" font-weight="700" fill="#475569"> a month</tspan></text>
  <text x="110" y="354" font-family="Inter" font-weight="700" font-size="36" fill="#334155">Down from ${escapeXml(usd.format(totals.currentMonthlyUsd))} to ${escapeXml(usd.format(totals.optimizedMonthlyUsd))} a month (${escapeXml(percent)}% lower)</text>
  <text x="110" y="500" font-family="Inter" font-weight="700" font-size="26" fill="#64748b">Estimates from list prices checked ${escapeXml(pricingCheckedOn)}. Not a guarantee.</text>
</svg>`;
}

export function renderOgPng(report) {
  const resvg = new Resvg(renderOgSvg(report), {
    fitTo: { mode: "width", value: 1200 },
    font: { fontFiles: [FONT_FILE], loadSystemFonts: false, defaultFontFamily: "Inter" },
  });
  return resvg.render().asPng();
}
