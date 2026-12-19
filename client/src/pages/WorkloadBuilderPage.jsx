import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Layers,
} from "lucide-react";
import toast from "react-hot-toast";
import Alert from "../components/common/Alert.jsx";
import Button from "../components/common/Button.jsx";
import WorkloadLineEditor from "../components/workload/WorkloadLineEditor.jsx";
import { useCatalog } from "../hooks/useCatalog.js";
import { useWorkloadDraft } from "../hooks/useWorkloadDraft.js";
import { validateDraft } from "../features/workload/workloadModel.js";
import { ApiError } from "../services/apiClient.js";

function PageShell({ children }) {
  return <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">{children}</div>;
}

function CatalogLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <div className="h-20 animate-pulse rounded-2xl border border-white/10 bg-[#11151B]" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#11151B] lg:col-span-8" />
        <div className="h-64 animate-pulse rounded-2xl border border-white/10 bg-[#11151B] lg:col-span-4" />
      </div>
      <p className="text-xs text-zinc-400">Loading the model list…</p>
    </div>
  );
}

function CatalogError({ error, onRetry }) {
  const message =
    error instanceof ApiError ? error.message : "The model list could not be loaded. Please try again.";
  return (
    <div className="mx-auto max-w-3xl">
      <Alert
        tone="error"
        title="We could not load the model list"
        action={
          <Button variant="secondary" onClick={onRetry}>
            <RefreshCw aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
            Try again
          </Button>
        }
      >
        {message}
      </Alert>
    </div>
  );
}

export default function WorkloadBuilderPage() {
  const catalog = useCatalog();
  const draft = useWorkloadDraft();
  const navigate = useNavigate();
  const [checked, setChecked] = useState(false);

  const models = useMemo(() => catalog.data?.models ?? [], [catalog.data]);
  const errorsByLine = useMemo(() => validateDraft(draft.lines, models), [draft.lines, models]);
  const invalidLineCount = Object.keys(errorsByLine).length;

  if (catalog.status === "loading") {
    return (
      <PageShell>
        <CatalogLoading />
      </PageShell>
    );
  }
  if (catalog.status === "error") {
    return (
      <PageShell>
        <CatalogError error={catalog.error} onRetry={catalog.retry} />
      </PageShell>
    );
  }

  const { providers, taskTypes, qualityRequirements } = catalog.data;
  const showErrors = checked;

  function handleCheckWorkload() {
    setChecked(true);
    if (invalidLineCount === 0) {
      toast.success(
        `All ${draft.lines.length} workload ${draft.lines.length === 1 ? "line is" : "lines are"} complete.`
      );
    } else {
      toast.error(
        `${invalidLineCount} workload ${invalidLineCount === 1 ? "line needs" : "lines need"} attention.`
      );
    }
  }

  function handleAddLine() {
    draft.addLine();
    toast("Added a new workload line.", { icon: "✦" });
  }

  function handleDuplicateLine(id) {
    draft.duplicate(id);
    toast("Workload line duplicated.", { icon: "✦" });
  }

  function handleDeleteLine(id) {
    draft.removeLine(id);
    toast("Workload line removed.");
  }

  function handleResetDraft() {
    draft.resetDraft();
    setChecked(false);
    toast("All workloads cleared.");
  }

  function handleCalculate() {
    if (invalidLineCount > 0) {
      setChecked(true);
      toast.error("Fix the highlighted fields before calculating.");
      return;
    }
    navigate("/optimize/results");
  }

  return (
    <PageShell>
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#E5B94C]">
            <Layers className="h-3 w-3" aria-hidden="true" />
            Workload Builder
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Build your workload
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            Enter each LLM workload you run. Your entries are saved in this browser as you type.
          </p>
        </div>

        <Link
          to="/optimize/describe"
          className="inline-flex items-center gap-2 self-start rounded-xl border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-4 py-2 text-xs font-medium text-[#E5B94C] transition-colors hover:bg-[#E5B94C]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B94C] sm:self-auto"
        >
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
          Describe it in plain English
        </Link>
      </header>

      {/* Draft Notice */}
      {draft.restoreNotice ? (
        <div className="mt-5">
          <Alert
            tone={draft.restoreNotice.includes("could not") ? "warning" : "info"}
            title={draft.restoreNotice}
          >
            <button
              type="button"
              className="text-xs font-medium text-[#E5B94C] underline-offset-4 hover:underline"
              onClick={draft.dismissRestoreNotice}
            >
              Dismiss
            </button>
          </Alert>
        </div>
      ) : null}

      {/* 2-Column Bento Layout */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Workload Cards */}
        <div className="space-y-4 lg:col-span-8">
          {catalog.data.checkedOn ? (
            <p className="text-xs text-zinc-400">
              Model list checked on <span className="text-zinc-200">{catalog.data.checkedOn}</span>.
            </p>
          ) : null}

          <div className="space-y-4">
            {draft.lines.map((line, index) => (
              <div
                key={line.id}
                className="rounded-2xl border border-[#E5B94C]/15 bg-[#11151B] p-1"
              >
                <WorkloadLineEditor
                  index={index}
                  line={line}
                  providers={providers}
                  models={models}
                  taskTypes={taskTypes}
                  qualityRequirements={qualityRequirements}
                  errors={showErrors ? (errorsByLine[line.id] ?? {}) : {}}
                  onChange={(changes) => draft.updateLine(line.id, changes)}
                  onDuplicate={() => handleDuplicateLine(line.id)}
                  onDelete={() => handleDeleteLine(line.id)}
                  canDelete
                  canDuplicate={draft.canAddLine}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button variant="secondary" onClick={handleAddLine} disabled={!draft.canAddLine}>
              <Plus aria-hidden="true" className="mr-1.5 h-4 w-4" />
              Add workload line
            </Button>
            {draft.canAddLine ? null : (
              <p className="text-xs text-zinc-400">
                You can compare up to 25 workload lines in one report.
              </p>
            )}
          </div>
        </div>

        {/* Right: Sticky Check & Calculate Panel */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-4 lg:self-start">
          <section
            aria-labelledby="check-heading"
            className="space-y-4 rounded-2xl border border-[#E5B94C]/20 bg-[#11151B] p-5"
          >
            <div className="flex items-center justify-between">
              <h2 id="check-heading" className="text-sm font-semibold text-white">
                Check your workload
              </h2>
              <span className="rounded-full border border-white/10 bg-[#0B0E13] px-2.5 py-0.5 text-[11px] tabular-nums text-zinc-300">
                {draft.lines.length} / 25 lines
              </span>
            </div>

            {checked ? (
              invalidLineCount === 0 ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    All {draft.lines.length} workload {draft.lines.length === 1 ? "line is" : "lines are"} complete.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    {invalidLineCount} workload {invalidLineCount === 1 ? "line needs" : "lines need"} attention. Fix the highlighted fields.
                  </span>
                </div>
              )
            ) : (
              <p id="results-note" className="text-xs leading-relaxed text-zinc-400">
                {invalidLineCount > 0
                  ? "Fix the highlighted fields to calculate. Your entries are kept in this browser."
                  : "Your entries look complete. The results page calculates from them, and nothing is saved until you choose to save."}
              </p>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4">
              <Button
                variant="primary"
                className="w-full justify-center"
                disabled={invalidLineCount > 0}
                onClick={handleCalculate}
                aria-describedby="results-note"
              >
                Calculate my costs
                <ArrowRight aria-hidden="true" className="ml-1.5 h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-center"
                onClick={handleCheckWorkload}
              >
                Check workload
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-center text-zinc-400 hover:text-rose-300"
                onClick={handleResetDraft}
              >
                <RotateCcw aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                Clear all workloads
              </Button>
            </div>
          </section>
        </aside>
      </div>
    </PageShell>
  );
}