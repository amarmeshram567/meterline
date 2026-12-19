import { escapeXml } from "./ogImage.js";

/**
 * Server-rendered share page. Crawlers read the Open Graph and Twitter tags here and never run the
 * React app, so this is the only place those tags can live. Visitors are redirected to the report.
 *
 * The page itself has no visitor text in it: the figures come from the stored snapshot.
 */
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function renderShareHtml({ report, reportUrl, imageUrl }) {
  const { totals } = report;
  const title = `Estimated savings: ${usd.format(totals.monthlySavingsUsd)} a month | Meterline`;
  const description = `Current spend ${usd.format(totals.currentMonthlyUsd)} a month, optimized ${usd.format(totals.optimizedMonthlyUsd)} a month. Estimates from list prices checked ${report.pricingCheckedOn}.`;
  const attr = (value) => escapeXml(value);
  // JSON-encoded and "<" escaped, so the URL cannot end the script block early.
  const jsUrl = JSON.stringify(reportUrl).replaceAll("<", "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${attr(title)}</title>
  <meta name="description" content="${attr(description)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Meterline">
  <meta property="og:title" content="${attr(title)}">
  <meta property="og:description" content="${attr(description)}">
  <meta property="og:url" content="${attr(reportUrl)}">
  <meta property="og:image" content="${attr(imageUrl)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${attr(title)}">
  <meta name="twitter:description" content="${attr(description)}">
  <meta name="twitter:image" content="${attr(imageUrl)}">
  <meta http-equiv="refresh" content="0; url=${attr(reportUrl)}">
  <link rel="canonical" href="${attr(reportUrl)}">
  <style>body{font-family:system-ui,sans-serif;margin:0;padding:48px 16px;color:#0f172a;background:#f8fafc}a{color:#0f766e}</style>
</head>
<body>
  <p>Opening your Meterline report&hellip; <a href="${attr(reportUrl)}">Continue to the report</a></p>
  <script>location.replace(${jsUrl});</script>
</body>
</html>
`;
}
