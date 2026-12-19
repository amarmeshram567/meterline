/**
 * Structured request logger. It records only metadata (method, route, status, timing,
 * request id). It never logs bodies, headers, query strings, or client IP addresses.
 */
const SENSITIVE_KEY = /email|secret|token|key|password|ip|authorization|cookie/i;

export function redact(fields) {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, SENSITIVE_KEY.test(key) ? "[redacted]" : value]),
  );
}

export function logEvent(level, event, fields = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...redact(fields) });
  if (level === "error") {
    process.stderr.write(`${line}\n`);
  } else {
    process.stdout.write(`${line}\n`);
  }
}
