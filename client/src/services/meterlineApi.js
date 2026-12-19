import { requestJson } from "./apiClient.js";

export function fetchCatalog(options) {
  return requestJson("/catalog", options);
}

export function extractWorkload(text, options) {
  return requestJson("/ai/extract", { method: "POST", body: { text }, ...options });
}

export function calculateWorkloads(lines, options) {
  return requestJson("/calculate", { method: "POST", body: { lines }, ...options });
}

export function createReport(payload, options) {
  return requestJson("/reports", { method: "POST", body: payload, ...options });
}

export function fetchReport(slug, options) {
  return requestJson(`/reports/${encodeURIComponent(slug)}`, options);
}

export function saveLead(slug, body, options) {
  return requestJson(`/reports/${encodeURIComponent(slug)}/lead`, { method: "POST", body, ...options });
}

export function saveAlert(body, options) {
  return requestJson("/alerts", { method: "POST", body, ...options });
}
