import { lazy, Suspense } from "react";
import {
  ArrowDownRight,
  ChevronDown,
  DollarSign,
  Info,
  Layers,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import Badge from "../common/Badge.jsx";
import { formatCount, formatPercent, formatUsd } from "../../utils/format.js";
import { ACTION_LABELS, LEVER_LABELS, TIER_LABELS } from "./resultLabels.js";

const SavingsByLeverChart = lazy(() => import("./SavingsByLeverChart.jsx"));

/**
 * Renders a calculation in the shared result shape. The results page and the public report both use
 * this component, so they cannot drift apart. It takes no visitor-entered text except the workload
 * numbers already in the view.
 */
export default function ResultsView({ view }) {
  const totalSavings = view.totals?.monthlySavingsUsd ?? 0;

  return (
    <div className="space-y-6">
      {/* Row 1: 4-Card KPI Bento Strip */}
      <SummaryTiles totals={view.totals} />

      {/* Row 2: Chart + Lever Breakdown Bento Split */}
      <section aria-labelledby="levers-heading" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5B94C]/20 bg-[#11151B] p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 id="levers-heading" className="text-base font-semibold text-white">
                Where the savings come from
              </h2>
              <p className="text-xs text-zinc-400">
                Breakdown by optimization lever, counted once each.
              </p>
            </div>
            <span className="rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[#E5B94C]">
              {view.leverBreakdown.length} levers
            </span>
          </div>

          <Suspense
            fallback={
              <div className="h-64 animate-pulse rounded-xl border border-white/5 bg-[#0B0E13]" />
            }
          >
            <SavingsByLeverChart rows={view.leverBreakdown} />
          </Suspense>
        </div>

        <div className="flex flex-col rounded-2xl border border-white/10 bg-[#11151B] p-5 lg:col-span-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">Lever summary</h3>
            <p className="text-xs text-zinc-400">Monthly savings across all workloads combined.</p>
          </div>
          <LeverTable rows={view.leverBreakdown} totalSavings={totalSavings} />
        </div>
      </section>

      {/* Row 3: Workload by Workload */}
      <section aria-labelledby="workloads-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#E5B94C]" aria-hidden="true" />
            <h2 id="workloads-heading" className="text-lg font-semibold text-white">
              Workload by workload
            </h2>
          </div>
          <span className="text-xs tabular-nums text-zinc-400">
            {view.lines.length} workload{view.lines.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="space-y-4">
          {view.lines.map((line, index) => (
            <LineResult key={`${line.modelId}-${index}`} index={index} line={line} />
          ))}
        </div>
      </section>

      {/* Row 4: Assumptions */}
      <section aria-labelledby="assumptions-heading" className="space-y-3">
        <details className="group rounded-2xl border border-white/10 bg-[#11151B] p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-[#E5B94C]">
            <span className="flex items-center gap-2">
              <Info className="h-4 w-4 text-[#E5B94C]" aria-hidden="true" />
              <span id="assumptions-heading">Assumptions &amp; calculation notes</span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 text-zinc-400 transition-transform duration-200 group-open:rotate-180 group-open:text-[#E5B94C]"
            />
          </summary>

          <ul className="mt-4 list-disc space-y-2 border-t border-white/10 pt-4 pl-5 text-xs leading-relaxed text-zinc-300">
            {view.assumptions.map((item) => (
              <li key={item}>{item}</li>
            ))}
            {view.lines.flatMap((line, index) =>
              line.assumptions.map((item) => (
                <li key={`${index}-${item}`}>
                  <span className="font-medium text-white">Workload {index + 1}:</span> {item}
                </li>
              )),
            )}
          </ul>
        </details>

        <p className="text-xs text-zinc-400">
          Prices are list prices checked on{" "}
          <span className="text-zinc-200">{view.pricingCheckedOn}</span> (pricing version{" "}
          <span className="tabular-nums text-zinc-200">{view.pricingVersion}</span>). These are
          estimates, not guarantees of savings.
        </p>
      </section>
    </div>
  );
}

function SummaryTiles({ totals }) {
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Tile
        label="Current monthly cost"
        value={formatUsd(totals.currentMonthlyUsd)}
        icon={DollarSign}
      />
      <Tile
        label="Optimized monthly cost"
        value={formatUsd(totals.optimizedMonthlyUsd)}
        icon={TrendingDown}
      />
      <Tile
        label="Estimated monthly savings"
        value={formatUsd(totals.monthlySavingsUsd)}
        detail={`${formatPercent(totals.savingsPct)} lower`}
        icon={Sparkles}
        emphasis
      />
      <Tile
        label="Estimated annual savings"
        value={formatUsd(totals.annualSavingsUsd)}
        detail="12-month run-rate"
        icon={ArrowDownRight}
      />
    </dl>
  );
}

function Tile({ label, value, detail, icon: Icon, emphasis = false }) {
  return (
    <div
      className={`rounded-2xl border p-5 transition-colors ${emphasis
        ? "border-[#E5B94C]/45 bg-[#15181E] shadow-[0_1px_0_rgba(229,185,76,0.16)_inset,0_10px_28px_rgba(0,0,0,0.45)]"
        : "border-white/10 bg-[#11151B] hover:border-[#E5B94C]/25"
        }`}
    >
      <div className="flex items-center justify-between gap-2">
        <dt className="text-xs font-medium text-zinc-400">{label}</dt>
        {Icon ? (
          <span
            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${emphasis
              ? "bg-[#E5B94C]/15 text-[#E5B94C]"
              : "bg-white/5 text-zinc-400"
              }`}
          >
            <Icon aria-hidden="true" className="h-3.5 w-3.5" />
          </span>
        ) : null}
      </div>
      <dd
        className={`mt-2.5 text-2xl font-semibold tracking-tight tabular-nums ${emphasis ? "text-[#F2CC6B]" : "text-white"
          }`}
      >
        {value}
      </dd>
      {detail ? (
        <dd className="mt-1.5 inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium tabular-nums text-emerald-300">
          {detail}
        </dd>
      ) : null}
    </div>
  );
}

function LeverTable({ rows, totalSavings }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0B0E13]">
      <table className="w-full text-left text-xs sm:text-sm">
        <caption className="sr-only">Monthly savings by lever, all workloads combined</caption>
        <thead className="border-b border-white/10 bg-white/[0.02] text-zinc-400">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-medium">
              Lever
            </th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">
              Share
            </th>
            <th scope="col" className="px-4 py-2.5 text-right font-medium">
              Saving / mo
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {rows.map((row) => {
            const share =
              totalSavings > 0 ? Math.round((row.savingsMonthlyUsd / totalSavings) * 100) : 0;
            return (
              <tr key={row.lever} className="transition-colors hover:bg-white/[0.02]">
                <td className="px-4 py-2.5 font-medium text-zinc-100">
                  {LEVER_LABELS[row.lever] ?? row.lever}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums text-zinc-400">
                  {share}%
                </td>
                <td className="px-4 py-2.5 text-right font-medium tabular-nums text-[#E5B94C]">
                  {formatUsd(row.savingsMonthlyUsd)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function LineResult({ index, line }) {
  const saving = line.currentMonthlyUsd - line.optimizedMonthlyUsd;
  const headingId = `workload-${index}-heading`;

  return (
    <article
      aria-labelledby={headingId}
      className="space-y-5 rounded-2xl border border-white/10 bg-[#11151B] p-5 transition-colors hover:border-[#E5B94C]/25 sm:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
        <div className="min-w-0 space-y-1">
          <h3 id={headingId} className="text-base font-semibold text-white">
            Workload {index + 1}: {line.modelLabel}
          </h3>
          {line.monthlyRequests ? (
            <p className="text-xs text-zinc-400">
              {formatCount(line.monthlyRequests)} requests/mo ·{" "}
              {formatCount(line.avgInputTokens)} input ·{" "}
              {formatCount(line.avgOutputTokens)} output tokens/req
            </p>
          ) : null}
        </div>
        <Badge tone={line.recommendation.action === "keep" ? "neutral" : "accent"}>
          {ACTION_LABELS[line.recommendation.action] ?? line.recommendation.action}
        </Badge>
      </header>

      <p className="text-sm leading-relaxed text-zinc-300">{line.recommendation.reason}</p>

      {/* 3-Metric Inline Strip */}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/5 bg-[#0B0E13] p-3.5">
          <dt className="text-[11px] font-medium text-zinc-400">Today</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-white">
            {formatUsd(line.currentMonthlyUsd)}
          </dd>
        </div>
        <div className="rounded-xl border border-white/5 bg-[#0B0E13] p-3.5">
          <dt className="text-[11px] font-medium text-zinc-400">Optimized</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-zinc-100">
            {formatUsd(line.optimizedMonthlyUsd)}
          </dd>
        </div>
        <div className="rounded-xl border border-[#E5B94C]/30 bg-[#E5B94C]/10 p-3.5">
          <dt className="text-[11px] font-medium text-[#E5B94C]">Monthly saving</dt>
          <dd className="mt-1 text-lg font-semibold tabular-nums text-[#F2CC6B]">
            {formatUsd(saving)}
          </dd>
        </div>
      </dl>

      {/* Stages Table */}
      <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0B0E13]">
        <table className="w-full text-left text-xs sm:text-sm">
          <caption className="sr-only">Steps applied to workload {index + 1}, in order</caption>
          <thead className="border-b border-white/10 bg-white/[0.02] text-zinc-400">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">
                Step
              </th>
              <th scope="col" className="w-24 px-4 py-2.5 font-medium">
                Applied
              </th>
              <th scope="col" className="w-32 px-4 py-2.5 text-right font-medium">
                Saving / mo
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {line.stages.map((stage) => (
              <tr key={stage.key} className="align-top transition-colors hover:bg-white/[0.02]">
                <td className="px-4 py-3 text-zinc-100">
                  <span className="font-medium">{stage.label}</span>
                  {stage.detail && stage.key !== "baseline" ? (
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">{stage.detail}</p>
                  ) : null}
                </td>
                <td className="px-4 py-3">
                  {stage.key === "baseline" ? (
                    <span className="text-zinc-500">—</span>
                  ) : stage.applied ? (
                    <span className="inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                      Yes
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                      No
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-zinc-100">
                  {stage.key === "baseline"
                    ? formatUsd(stage.monthlyUsd)
                    : formatUsd(stage.savingsMonthlyUsd)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {line.alternatives.length > 0 ? (
        <Alternatives alternatives={line.alternatives} index={index} />
      ) : null}
    </article>
  );
}

function Alternatives({ alternatives, index }) {
  return (
    <div className="space-y-3 border-t border-white/10 pt-4">
      <h4 id={`workload-${index}-alternatives`} className="text-sm font-semibold text-white">
        Other models that meet your quality bar
      </h4>
      <ul
        aria-labelledby={`workload-${index}-alternatives`}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {alternatives.map((alternative) => {
          const isCheaper = alternative.differenceFromCurrentUsd < 0;
          return (
            <li
              key={alternative.label}
              className="space-y-2 rounded-xl border border-white/10 bg-[#0B0E13] p-4 transition-colors hover:border-[#E5B94C]/30"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-white">{alternative.label}</span>
                <span className="text-sm font-semibold tabular-nums text-[#E5B94C]">
                  {formatUsd(alternative.monthlyUsd)}/mo
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                {TIER_LABELS[alternative.tier] ?? alternative.tier} tier ·{" "}
                <span className={isCheaper ? "text-emerald-300" : "text-zinc-300"}>
                  {isCheaper
                    ? `${formatUsd(-alternative.differenceFromCurrentUsd)} less than today`
                    : `${formatUsd(alternative.differenceFromCurrentUsd)} more than today`}
                </span>
              </p>
              <p className="text-xs leading-relaxed text-zinc-300">{alternative.tradeoff}</p>
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] text-zinc-500">
        Tier is our judgment of each model family, not a benchmark result.
      </p>
    </div>
  );
}