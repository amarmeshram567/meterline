import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUsd } from "../../utils/format.js";
import { LEVER_LABELS } from "./resultLabels.js";

const BAR_COLORS = ["#E5B94C", "#F2CC6B", "#C99F3B", "#A6822E", "#8A6C26"];

/**
 * Horizontal bars, one per lever that saves money. Loaded lazily, so Recharts is not in the
 * first page the visitor downloads. The table under/beside the chart carries the same numbers.
 */
export default function SavingsByLeverChart({ rows = [] }) {
  const data = rows
    .filter((row) => row.savingsMonthlyUsd > 0)
    .map((row) => ({
      name: LEVER_LABELS[row.lever] ?? row.lever,
      savings: row.savingsMonthlyUsd,
    }))
    .sort((a, b) => b.savings - a.savings);

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#0B0E13] px-4 text-center">
        <p className="text-xs text-zinc-400 sm:text-sm">
          None of the levers reduce cost for this workload.
        </p>
      </div>
    );
  }

  const chartHeight = Math.max(220, data.length * 48);

  return (
    <div
      className="w-full rounded-xl border border-white/5 bg-[#0B0E13] p-3 sm:p-4"
      style={{ height: chartHeight }}
      role="img"
      aria-label={`Monthly savings by lever: ${data
        .map((row) => `${row.name} ${formatUsd(row.savings)}`)
        .join(", ")}.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 72, left: 4, bottom: 4 }}
        >
          <CartesianGrid stroke="#1E2430" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={156}
            tick={{ fill: "#D4D4D8", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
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
            formatter={(value) => [formatUsd(Number(value)), "Saving per month"]}
          />
          <Bar
            dataKey="savings"
            radius={[0, 6, 6, 0]}
            maxBarSize={28}
            isAnimationActive={false}
          >
            {data.map((row, index) => (
              <Cell key={row.name} fill={BAR_COLORS[index % BAR_COLORS.length]} />
            ))}
            <LabelList
              dataKey="savings"
              position="right"
              formatter={(value) => formatUsd(Number(value))}
              fill="#F4F4F5"
              fontSize={11}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}