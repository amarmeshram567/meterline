const numberFormatter = new Intl.NumberFormat("en-US");
const wholeUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const centsUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatCount(value) {
  return Number.isFinite(value) ? numberFormatter.format(value) : "";
}

export function formatPercent(value) {
  return Number.isFinite(value) ? `${Number(value).toFixed(value % 1 === 0 ? 0 : 1)}%` : "";
}

/** Whole dollars for amounts of $100 and above, cents below that, so small savings are not shown as $0. */
export function formatUsd(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return Math.abs(value) >= 100 ? wholeUsd.format(value) : centsUsd.format(value);
}
