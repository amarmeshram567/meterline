import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/**
 * Invented numbers that show the chart format only. They are not a customer result and
 * are never presented as a prediction. The caption on the landing page says so.
 */
const ILLUSTRATIVE_STEPS = Object.freeze([
  { label: "Current", monthlyUsd: 10000, color: "#64748B" },
  { label: "Model change", monthlyUsd: 6500, color: "#E5B94C" },
  { label: "Prompt caching", monthlyUsd: 5600, color: "#F2CC6B" },
  { label: "Batch pricing", monthlyUsd: 5100, color: "#34D399" },
]);

const currency = (value) => `$${Number(value).toLocaleString("en-US")}`;

export default function SavingsExampleChart() {
  return (
    <figure className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <figcaption className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
          <span className="font-semibold text-white">Illustrative example.</span>{" "}
          Invented monthly figures to show the chart layout. Your results come from your own workload.
        </figcaption>
        <span className="rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[#E5B94C]">
          $10,000 → $5,100 / mo
        </span>
      </div>

      <div
        className="h-64 w-full rounded-xl border border-white/5 bg-[#0B0E13] p-3 sm:p-4"
        role="img"
        aria-label="Example bar chart: monthly cost falls from $10,000 to $5,100 across three illustrative steps."
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={ILLUSTRATIVE_STEPS} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#1E2430" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#9CA3AF", fontSize: 11 }}
              axisLine={{ stroke: "#1E2430" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#9CA3AF", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={currency}
              width={64}
            />
            <Tooltip
              cursor={{ fill: "rgba(229,185,76,0.06)" }}
              contentStyle={{
                background: "#11151B",
                border: "1px solid rgba(229,185,76,0.35)",
                borderRadius: 10,
                color: "#F4F4F5",
                fontSize: 12,
                boxShadow: "0 12px 28px rgba(0,0,0,0.5)",
              }}
              labelStyle={{ color: "#E5B94C", fontWeight: 600, marginBottom: 4 }}
              formatter={(value) => [currency(value), "Monthly cost (illustrative)"]}
            />
            <Bar dataKey="monthlyUsd" radius={[6, 6, 0, 0]} maxBarSize={56} isAnimationActive={false}>
              {ILLUSTRATIVE_STEPS.map((step) => (
                <Cell key={step.label} fill={step.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}