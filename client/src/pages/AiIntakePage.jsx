import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Pencil, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import Alert from "../components/common/Alert.jsx";
import Button from "../components/common/Button.jsx";
import { useWorkloadDraft } from "../hooks/useWorkloadDraft.js";
import { ApiError } from "../services/apiClient.js";
import { extractWorkload } from "../services/meterlineApi.js";

const MAX_INTAKE_CHARS = 2000;
const EXAMPLE_TEXT =
  "We operate a customer support assistant using a GPT-4-class model. We handle around 40,000 conversations per month. Our system prompt is quite long, and we also run a nightly classification job for 200,000 support tickets.";

const AI_UNAVAILABLE_CODES = new Set([
  "AI_DISABLED",
  "AI_UNAVAILABLE",
  "AI_BUDGET_EXHAUSTED",
  "AI_PROVIDER_ERROR",
]);
const AI_TIMEOUT_CODES = new Set(["AI_TIMEOUT", "REQUEST_TIMEOUT"]);

export default function AiIntakePage() {
  const navigate = useNavigate();
  const { setExtraction } = useWorkloadDraft();
  const textId = useId();
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState(null);

  const trimmed = text.trim();
  const tooLong = text.length > MAX_INTAKE_CHARS;
  const canSubmit = trimmed.length > 0 && !tooLong && !submitting;
  const failureCode = failure instanceof ApiError ? failure.code : null;
  const failureTitle = AI_TIMEOUT_CODES.has(failureCode)
    ? "The AI request timed out"
    : AI_UNAVAILABLE_CODES.has(failureCode)
      ? "Plain-English intake is unavailable"
      : "We could not read that description";

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    setSubmitting(true);
    setFailure(null);
    try {
      const extraction = await extractWorkload(trimmed);
      setExtraction(extraction);
      toast.success("Workload extracted. Review every value before calculating.");
      navigate("/optimize/review");
    } catch (error) {
      setFailure(error);
      const code = error instanceof ApiError ? error.code : null;
      const msg = AI_TIMEOUT_CODES.has(code)
        ? "AI intake timed out. You can switch to manual entry."
        : error?.message || "Could not read that description.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  function applyExample() {
    setText(EXAMPLE_TEXT);
    setFailure(null);
    toast("Sample workload loaded", { icon: "✦" });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#E5B94C]">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            AI Intake Workbench
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Describe your LLM workload
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Write it as you would explain it to a colleague. We extract the numbers, then you verify every field.
          </p>
        </div>

        <Button variant="secondary" onClick={() => navigate("/optimize")}>
          <Pencil aria-hidden="true" className="h-4 w-4" /> Manual builder
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-[#E5B94C]/20 bg-[#11151B] p-5 lg:col-span-8"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={textId} className="text-sm font-medium text-zinc-100">
                Your description
              </label>
              <button
                type="button"
                onClick={applyExample}
                className="text-xs font-medium text-[#E5B94C] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#E5B94C]"
              >
                Use an example
              </button>
            </div>

            <textarea
              id={textId}
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={8}
              aria-invalid={tooLong ? true : undefined}
              aria-describedby={`${textId}-count`}
              placeholder="For example: we run a support chatbot on a GPT-4-class model with about 40,000 conversations a month…"
              className={`w-full rounded-xl border bg-[#0B0E13] px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B94C] ${tooLong ? "border-rose-500/70" : "border-white/10 hover:border-[#E5B94C]/40"
                }`}
            />

            <div id={`${textId}-count`} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-zinc-400">
                Nothing is saved until you confirm the extracted lines.
              </span>
              <span className={tooLong ? "font-medium tabular-nums text-rose-400" : "tabular-nums text-zinc-400"}>
                {text.length.toLocaleString("en-US")} / {MAX_INTAKE_CHARS.toLocaleString("en-US")} characters
              </span>
            </div>

            {tooLong ? (
              <p className="text-xs font-medium text-rose-400">
                Shorten the description to {MAX_INTAKE_CHARS} characters or fewer.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <Button type="submit" disabled={!canSubmit} aria-busy={submitting || undefined}>
              {submitting ? "Reading your description…" : "Extract my workload"}
              <ArrowRight aria-hidden="true" className="ml-1.5 h-4 w-4" />
            </Button>
          </div>

          {failure ? (
            <div className="pt-2">
              <Alert
                tone="error"
                title={failureTitle}
                action={
                  <Button variant="secondary" onClick={() => navigate("/optimize")}>
                    <Pencil aria-hidden="true" className="h-4 w-4" /> Enter my workload manually
                  </Button>
                }
              >
                <p>{failure.message}</p>
                {failure.retryAfterSeconds ? (
                  <p className="mt-1">You can try again in about {failure.retryAfterSeconds} seconds.</p>
                ) : null}
                <p className="mt-1">Nothing has been saved. The manual form works the same way.</p>
              </Alert>
            </div>
          ) : null}
        </form>

        <aside className="space-y-4 rounded-2xl border border-white/10 bg-[#11151B] p-5 lg:col-span-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-[#E5B94C]" aria-hidden="true" />
            What gets extracted
          </div>
          <ul className="space-y-2.5 text-xs text-zinc-300">
            <li className="rounded-xl border border-white/5 bg-[#0B0E13] p-3">
              <span className="font-medium text-white">Volume & tokens:</span> Monthly requests, input/output averages.
            </li>
            <li className="rounded-xl border border-white/5 bg-[#0B0E13] p-3">
              <span className="font-medium text-white">Optimization signals:</span> Repeated system prompts (caching) &amp; async jobs (batch).
            </li>
            <li className="rounded-xl border border-white/5 bg-[#0B0E13] p-3">
              <span className="font-medium text-white">Review gate:</span> Estimated fields are flagged so you can edit before pricing.
            </li>
          </ul>
        </aside>
      </div>
    </div>
  );
}