import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileSearch,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Trash2,
  ArrowRight,
} from "lucide-react";
import toast from "react-hot-toast";
import Alert from "../components/common/Alert.jsx";
import Button from "../components/common/Button.jsx";
import EmptyState from "../components/common/EmptyState.jsx";
import WorkloadLineEditor from "../components/workload/WorkloadLineEditor.jsx";
import { useCatalog } from "../hooks/useCatalog.js";
import { useWorkloadDraft } from "../hooks/useWorkloadDraft.js";
import { extractionToLines, validateDraft } from "../features/workload/workloadModel.js";

function ReviewContent({ extraction, catalogData, models, onConfirm, onCancel }) {
  const [lines, setLines] = useState(() => extractionToLines(extraction));
  const [checked, setChecked] = useState(false);
  const errorsByLine = useMemo(() => validateDraft(lines, models), [lines, models]);
  const invalidLineCount = Object.keys(errorsByLine).length;
  const questions = extraction.questions ?? [];

  function handleCheckLines() {
    setChecked(true);
    if (invalidLineCount === 0) {
      toast.success("All extracted lines are complete and valid.");
    } else {
      toast.error(
        `${invalidLineCount} line${invalidLineCount === 1 ? "" : "s"} still need attention.`
      );
    }
  }

  function handleDeleteLine(lineId) {
    setLines((current) => current.filter((item) => item.id !== lineId));
    toast("Workload line removed", { icon: "✦" });
  }

  function handleConfirm() {
    if (invalidLineCount > 0) {
      setChecked(true);
      toast.error("Fix the highlighted fields before continuing.");
      return;
    }
    onConfirm(lines);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#E5B94C]">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            Review Gate
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Review what we extracted
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Values marked as inferred or estimated are suggestions. Verify them before calculating.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-lg border border-white/10 bg-[#11151B] px-3 py-1.5 tabular-nums text-zinc-300">
            {lines.length} workload line{lines.length === 1 ? "" : "s"}
          </span>
          {checked ? (
            <span
              className={`rounded-lg border px-3 py-1.5 font-medium ${invalidLineCount === 0
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                }`}
            >
              {invalidLineCount === 0 ? "Ready" : `${invalidLineCount} issue(s)`}
            </span>
          ) : null}
        </div>
      </header>

      {/* 2-Column Bento Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Extracted Workload Lines */}
        <div className="space-y-4 lg:col-span-8">
          <Alert tone="warning" title="AI-extracted values are not confirmed">
            Nothing is calculated until you confirm the workload lines below.
          </Alert>

          <div className="space-y-4">
            {lines.map((line, index) => (
              <div
                key={line.id}
                className="rounded-2xl border border-[#E5B94C]/15 bg-[#11151B] p-1"
              >
                <WorkloadLineEditor
                  index={index}
                  line={line}
                  providers={catalogData.providers}
                  models={models}
                  taskTypes={catalogData.taskTypes}
                  qualityRequirements={catalogData.qualityRequirements}
                  errors={checked ? (errorsByLine[line.id] ?? {}) : {}}
                  onChange={(changes) =>
                    setLines((current) =>
                      current.map((item) =>
                        item.id === line.id ? { ...item, ...changes } : item
                      )
                    )
                  }
                  onDelete={() => handleDeleteLine(line.id)}
                  canDelete={lines.length > 1}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Sticky Summary, Questions & Actions */}
        <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-4 lg:self-start">
          {/* Status Card */}
          <div className="space-y-4 rounded-2xl border border-[#E5B94C]/20 bg-[#11151B] p-5">
            <h2 className="text-sm font-semibold text-white">Confirmation Checklist</h2>

            {checked ? (
              invalidLineCount === 0 ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>All extracted lines are complete and ready for calculation.</span>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    {invalidLineCount} line{invalidLineCount === 1 ? "" : "s"} still need attention. Fix the highlighted fields.
                  </span>
                </div>
              )
            ) : (
              <p className="text-xs text-zinc-400">
                Run a quick validation check or continue straight to the Optimizer builder.
              </p>
            )}

            <div className="space-y-2 border-t border-white/10 pt-4">
              <Button
                className="w-full justify-center"
                onClick={handleConfirm}
                disabled={checked && invalidLineCount > 0}
              >
                Use these workloads
                <ArrowRight aria-hidden="true" className="ml-1.5 h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-center"
                onClick={handleCheckLines}
              >
                Check these lines
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-center text-zinc-400 hover:text-rose-300"
                onClick={onCancel}
              >
                <Trash2 aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                Discard and start again
              </Button>
            </div>
          </div>

          {/* Unanswered Questions */}
          {questions.length > 0 ? (
            <section
              aria-labelledby="questions-heading"
              className="space-y-3 rounded-2xl border border-white/10 bg-[#11151B] p-5"
            >
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[#E5B94C]" aria-hidden="true" />
                <h2 id="questions-heading" className="text-sm font-semibold text-white">
                  Questions to confirm
                </h2>
              </div>
              <ul className="space-y-2 text-xs text-zinc-300">
                {questions.map((item) => (
                  <li
                    key={item}
                    className="rounded-xl border border-white/5 bg-[#0B0E13] p-3 leading-relaxed"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

export default function AiReviewPage() {
  const navigate = useNavigate();
  const { extraction, setExtraction, setLines } = useWorkloadDraft();
  const catalog = useCatalog();

  if (catalog.status === "loading") {
    return (
      <div
        role="status"
        className="mx-auto max-w-7xl px-4 py-12 text-sm text-zinc-400 sm:px-6"
      >
        Loading the model list…
      </div>
    );
  }
  if (catalog.status === "error") {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <Alert
          tone="error"
          title="We could not load the model list"
          action={
            <Button variant="secondary" onClick={catalog.retry}>
              Try again
            </Button>
          }
        >
          {catalog.error.message}
        </Alert>
      </div>
    );
  }
  if (!extraction) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <EmptyState
          icon={FileSearch}
          title="Nothing to review yet"
          action={
            <Link to="/optimize/describe" className="inline-flex">
              <Button>Describe your workload</Button>
            </Link>
          }
        >
          Describe your workload in plain English, or enter it manually in the builder.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <ReviewContent
        extraction={extraction}
        catalogData={catalog.data}
        models={catalog.data.models}
        onConfirm={(confirmedLines) => {
          setLines(confirmedLines);
          setExtraction(null);
          toast.success("Workloads confirmed and loaded into Optimizer.");
          navigate("/optimize");
        }}
        onCancel={() => {
          setExtraction(null);
          toast("Extraction discarded.");
          navigate("/optimize");
        }}
      />
    </div>
  );
}