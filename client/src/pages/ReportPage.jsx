import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Calendar, Copy, Download, FileBarChart2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import Alert from "../components/common/Alert.jsx";
import Button from "../components/common/Button.jsx";
import ResultsView from "../components/results/ResultsView.jsx";
import { ApiError } from "../services/apiClient.js";
import { fetchReport } from "../services/meterlineApi.js";

const LOADING = Object.freeze({ status: "loading", report: null, error: null });

/**
 * Public report at /report/:slug. Read-only: it shows the saved snapshot and offers no forms.
 * Everything on the page comes from the server's allow-listed report view.
 */
export default function ReportPage() {
  const { slug } = useParams();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(LOADING);

  useEffect(() => {
    const controller = new AbortController();
    fetchReport(slug, { signal: controller.signal })
      .then((report) => {
        if (!controller.signal.aborted) {
          setState({ status: "ready", report, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState({ status: "error", report: null, error });
        }
      });
    return () => controller.abort();
  }, [slug, attempt]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Report link copied to clipboard.");
    } catch {
      toast.error("Could not copy the link. Please copy it from the address bar.");
    }
  }

  function handleExportJson() {
    if (!state.report) return;
    const blob = new Blob([JSON.stringify(state.report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `meterline-report-${slug}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Report exported as JSON.");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      {state.status === "loading" ? (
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
          <p className="text-xs text-zinc-400">Loading the report…</p>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div className="mx-auto max-w-3xl">
          <Alert
            tone="error"
            title={
              state.error instanceof ApiError && state.error.status === 404
                ? "This report link is not valid"
                : "We could not load this report"
            }
            action={
              state.error instanceof ApiError && state.error.status === 404 ? null : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setState(LOADING);
                    setAttempt((count) => count + 1);
                  }}
                >
                  <RefreshCw aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                  Try again
                </Button>
              )
            }
          >
            {state.error.message}
          </Alert>
        </div>
      ) : null}

      {state.status === "ready" && !state.report.totals ? (
        <div className="mx-auto max-w-3xl">
          <Alert tone="warning" title="This report has no calculation.">
            It was saved before costs could be calculated.
          </Alert>
        </div>
      ) : null}

      {state.status === "ready" && state.report.totals ? (
        <div className="space-y-6">
          <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[#E5B94C]/20 bg-[#11151B] p-5 sm:p-6">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#E5B94C]">
                <FileBarChart2 className="h-3 w-3" aria-hidden="true" />
                Saved Snapshot · Read-Only
              </span>
              <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Estimated savings report
              </h1>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                <Calendar className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
                <span>
                  Saved on{" "}
                  {new Date(state.report.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                  , using list prices checked {state.report.pricingCheckedOn}. This saved estimate keeps these numbers even if prices change later.
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" onClick={handleCopyLink}>
                <Copy aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                Copy link
              </Button>
              <Button variant="secondary" onClick={handleExportJson}>
                <Download aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                Export JSON
              </Button>
            </div>
          </header>

          <ResultsView view={state.report} />

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <p className="text-xs text-zinc-400">
              Want to model a different workload or compare other models?
            </p>
            <Link
              to="/optimize"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E5B94C] underline-offset-4 hover:underline"
            >
              Build your own estimate
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}