/**
 * Exact money arithmetic for the cost engine.
 *
 * Units:
 *   micro-USD  = 1e-6 USD. Stage totals and savings are stored in micro-USD.
 *   pico-USD   = 1e-12 USD. A price of P USD per 1M tokens equals exactly P * 1e6 micro-USD per 1M tokens,
 *                which is P * 1 pico-USD per token. So a price in micro-USD per 1M tokens is also a
 *                price in pico-USD per token. Token costs are computed in pico-USD, then converted
 *                to micro-USD once per stage with floor division.
 *   bps        = basis points, integer parts of 10,000. Every fraction in the engine is an integer bps.
 *
 * All arithmetic uses BigInt, so results do not depend on floating-point rounding.
 */

export const BPS = 10_000n;
export const PICO_PER_MICRO = 1_000_000n;

/** Parses a decimal USD-per-1M-tokens string into micro-USD per 1M tokens (integer). "0.025" -> 25000n. */
export function parseMicroPerMillion(value) {
  if (typeof value !== "string" || !/^\d+(\.\d{1,6})?$/.test(value)) {
    throw new TypeError(`Price "${value}" must be a decimal string with at most 6 decimal places.`);
  }
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6, "0"));
}

/** Converts a pico-USD total to micro-USD by floor division. Negative inputs are not expected. */
export function picoToMicro(pico) {
  return pico / PICO_PER_MICRO;
}

export function microToUsd(micro) {
  return Number(micro) / 1_000_000;
}

/** Applies an integer bps fraction with floor division. */
export function applyBps(value, bps) {
  return (value * bps) / BPS;
}
