import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Download,
  RefreshCw,
  Sparkles,
  TrendingDown,
  Bell,
} from "lucide-react";
import toast from "react-hot-toast";
import Alert from "../components/common/Alert.jsx";
import Button from "../components/common/Button.jsx";
import ResultsView from "../components/results/ResultsView.jsx";
import {
  MeterlineCtaPanel,
  PriceAlertPanel,
  SaveReportPanel,
} from "../components/results/ResultActions.jsx";
import { useCatalog } from "../hooks/useCatalog.js";
import { useWorkloadDraft } from "../hooks/useWorkloadDraft.js";
import {
  draftSource,
  toCalculationLines,
  validateDraft,
} from "../features/workload/workloadModel.js";
import { ApiError } from "../services/apiClient.js";
import { calculateWorkloads, createReport } from "../services/meterlineApi.js";

const LOADING = Object.freeze({ status: "loading", view: null, error: null });
const NOT_SAVED = Object.freeze({ status: "idle", slug: null, error: null });

function PageShell({ children }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      {children}
    </div>
  );
}

function LoadingSkeleton({ label }) {
  return (
    <div role="status" className="space-y-4">
      <div className="h-24 animate-pulse rounded-2xl border border-white/10 bg-[#11151B]" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-2xl border border-white/10 bg-[#11151B]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#11151B] lg:col-span-7" />
        <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#11151B] lg:col-span-5" />
      </div>
      <p className="text-xs text-zinc-400">{label}</p>
    </div>
  );
}

/**
 * The results page calculates from the saved draft on this device. Nothing is sent until the
 * visitor asks: calculation is a stateless request, and saving is a separate, explicit action.
 */
export default function ResultsPage() {
  const { lines } = useWorkloadDraft();
  const catalog = useCatalog();

  if (catalog.status === "loading") {
    return (
      <PageShell>
        <LoadingSkeleton label="Loading the model list…" />
      </PageShell>
    );
  }
  if (catalog.status === "error") {
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl">
          <Alert
            tone="error"
            title="We could not load the model list"
            action={
              <Button variant="secondary" onClick={catalog.retry}>
                <RefreshCw aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                Try again
              </Button>
            }
          >
            {catalog.error.message}
          </Alert>
        </div>
      </PageShell>
    );
  }

  const errors = validateDraft(lines, catalog.data.models);
  if (Object.keys(errors).length > 0) {
    const count = Object.keys(errors).length;
    return (
      <PageShell>
        <div className="mx-auto max-w-3xl space-y-5">
          <Alert
            tone="warning"
            title={`${count} workload ${count === 1 ? "line needs" : "lines need"} attention before we can calculate.`}
          >
            Fix the highlighted fields in the builder, then come back here.
          </Alert>
          <div>
            <Link
              to="/optimize"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E5B94C] underline-offset-4 hover:underline"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back to the builder
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <CalculatedResults lines={lines} />
    </PageShell>
  );
}

function CalculatedResults({ lines }) {
  const payload = useMemo(() => toCalculationLines(lines), [lines]);
  const source = useMemo(() => draftSource(lines), [lines]);
  const [attempt, setAttempt] = useState(0);
  const [calc, setCalc] = useState(LOADING);
  const [save, setSave] = useState(NOT_SAVED);

  useEffect(() => {
    const controller = new AbortController();
    calculateWorkloads(payload, { signal: controller.signal })
      .then((view) => {
        if (!controller.signal.aborted) {
          setCalc({ status: "ready", view, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setCalc({ status: "error", view: null, error });
        }
      });
    return () => controller.abort();
  }, [payload, attempt]);

  if (calc.status === "loading") {
    return <LoadingSkeleton label="Calculating your costs…" />;
  }
  if (calc.status === "error") {
    const unpriced = calc.error instanceof ApiError && calc.error.code === "UNPRICED_MODEL";
    return (
      <div className="mx-auto max-w-3xl">
        <Alert
          tone="error"
          title={
            unpriced
              ? "A model in this workload has no verified price"
              : "We could not calculate your costs"
          }
          action={
            unpriced ? (
              <Link
                to="/optimize"
                className="text-sm font-medium text-[#E5B94C] underline-offset-4 hover:underline"
              >
                Choose another model
              </Link>
            ) : (
              <Button
                variant="secondary"
                onClick={() => {
                  setCalc(LOADING);
                  setAttempt((count) => count + 1);
                }}
              >
                <RefreshCw aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                Try again
              </Button>
            )
          }
        >
          {calc.error.message}
        </Alert>
      </div>
    );
  }

  const { view } = calc;
  const { thresholdFlags } = view;

  const handleSave = async () => {
    setSave({ status: "saving", slug: null, error: null });
    try {
      const created = await createReport({ source, lines: payload });
      setSave({ status: "saved", slug: created.slug, error: null });
      toast.success("Report saved! Your shareable link is ready.");
    } catch (error) {
      setSave({ status: "error", slug: null, error: error.message });
      toast.error(error?.message || "Could not save report.");
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(view, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `meterline-estimate-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Estimate exported as JSON.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[#E5B94C]/20 bg-[#11151B] p-5 sm:p-6">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#E5B94C]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Cost Optimization Analysis
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Your estimated savings
          </h1>
          <p className="text-xs text-zinc-400">
            {view.lines.length} workload {view.lines.length === 1 ? "line" : "lines"}, calculated from list prices checked {view.pricingCheckedOn}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/optimize">
            <Button variant="secondary">
              <ArrowLeft aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
              Edit workloads
            </Button>
          </Link>
          <Button variant="secondary" onClick={handleExportJson}>
            <Download aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
            Export JSON
          </Button>
        </div>
      </header>

      {/* Main Bento Dashboard View */}
      <ResultsView view={view} />

      {/* Threshold Alerts */}
      {thresholdFlags.showMeterlineCta ? (
        <div className="flex items-start gap-3 rounded-2xl border border-[#E5B94C]/30 bg-[#E5B94C]/10 p-4 text-xs text-amber-100">
          <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-[#E5B94C]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-white">These savings are above $1,000 a month.</p>
            <p className="mt-0.5 text-amber-100/80">
              That is large enough to be worth a closer look at the workload behind it.
            </p>
          </div>
        </div>
      ) : null}

      {thresholdFlags.showPriceAlertSignup ? (
        <div className="flex items-start gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 text-xs text-sky-100">
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
          <div>
            <p className="font-semibold text-white">
              {thresholdFlags.alreadyEfficient
                ? "This workload is already efficient on the levers we measure."
                : "The estimated savings here are under $50 a month."}
            </p>
            <p className="mt-0.5 text-sky-100/80">
              Prices change often. You can still ask for price-drop alerts for these models below.
            </p>
          </div>
        </div>
      ) : null}

      {/* Action Panels */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SaveReportPanel save={save} onSave={handleSave} />
        {thresholdFlags.showMeterlineCta ? (
          <MeterlineCtaPanel save={save} onSave={handleSave} />
        ) : null}
        {thresholdFlags.showPriceAlertSignup ? (
          <PriceAlertPanel
            slug={save.slug}
            reason={
              thresholdFlags.alreadyEfficient
                ? "There is little to change in this workload today."
                : "The savings here are small today."
            }
          />
        ) : null}
      </div>
    </div>
  );
}