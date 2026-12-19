import { lazy, Suspense } from "react";
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  Layers,
  Lock,
  Share2,
  Sparkles,
  Timer,
  TrendingDown,
} from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../components/common/Button.jsx";

// Recharts is loaded only when the landing page reaches the example chart.
const SavingsExampleChart = lazy(() => import("../components/landing/SavingsExampleChart.jsx"));

const STEPS = [
  {
    title: "Describe or enter your usage",
    body: "Type a sentence like “a support bot on a GPT-4-class model, 40,000 conversations a month”, or enter each workload line yourself.",
  },
  {
    title: "Check what we extracted",
    body: "Every value that came from AI is labelled. You edit anything that is wrong before any cost is calculated.",
  },
  {
    title: "See where the savings come from",
    body: "Model downgrades, prompt caching, batch pricing, routing and committed capacity are shown separately, so no saving is counted twice.",
  },
];

const PROVIDERS = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Groq (hosted open-weight models)",
];

const FEATURES = [
  {
    icon: BarChart3,
    title: "Deterministic maths",
    body: "Costs come from a fixed calculation with published prices. AI never calculates a cost.",
  },
  {
    icon: Layers,
    title: "Every lever explained",
    body: "Each recommendation states its reason and the assumption it depends on.",
  },
  {
    icon: Share2,
    title: "Shareable reports",
    body: "Save a report to get a random link. Anyone with the link can view its workload and results.",
  },
  {
    icon: Timer,
    title: "Works without AI",
    body: "The full manual form remains available if AI intake is off or unavailable.",
  },
];

const FAQS = [
  {
    q: "What does Meterline calculate?",
    a: "Your current monthly LLM spend, then how much it could fall if you change models or pricing options. Each saving is shown with the assumption behind it.",
  },
  {
    q: "Do I need an account?",
    a: "No. You can calculate without an account or email. Email is requested only if you choose to save contact details or sign up for price alerts.",
  },
  {
    q: "Is my data stored?",
    a: "Your draft stays in this browser, and calculations are not saved. If you choose to save a report, its workload and results are stored and available at a public link. Contact details are kept private and are not shown on that page.",
  },
  {
    q: "How accurate is this?",
    a: "Results are estimates based on the figures you enter and published list prices. Provider discounts, actual usage, model quality, and price changes can make your bill different. Check the assumptions and test model changes before relying on them.",
  },
  {
    q: "What happens to the text I type into the plain-English box?",
    a: "When AI intake is enabled, the text is sent to Google's Gemini API only to extract workload values. Review Google's terms for the API you are using. Meterline does not use it for calculations.",
  },
  {
    q: "Why do some models say they are not yet confirmed?",
    a: "Some model identifiers were taken from documentation addresses rather than a model list. They are labelled until they are confirmed against the provider's API.",
  },
];

export default function LandingPage() {
  return (
    <div className="bg-[#090B0E] text-zinc-100">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(229,185,76,0.14),transparent_70%)]"
        />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-12 lg:pb-20 lg:pt-20">
          <div className="lg:col-span-7">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-3 py-1 text-xs font-medium text-[#E5B94C]">
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              LLM API cost optimizer
            </p>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Know your LLM bill. Find savings you can defend.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Compare model options and pricing levers with transparent assumptions—then review every number before saving a report.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/optimize"
                className="inline-flex rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B94C]"
              >
                <Button>
                  Optimize My LLM Costs
                  <ArrowRight aria-hidden="true" className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
              <Link
                to="/optimize/describe"
                className="inline-flex rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B94C]"
              >
                <Button variant="secondary">Describe it in plain English</Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-zinc-400">
              No login. Email is optional and only requested for contact follow-up or price alerts.
            </p>
          </div>

          {/* Right: Compact Audit Preview Card */}
          <div className="lg:col-span-5">
            <div className="space-y-4 rounded-2xl border border-[#E5B94C]/25 bg-[#11151B] p-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <p className="text-xs font-medium text-zinc-400">Example Audit Snapshot</p>
                  <p className="text-sm font-semibold text-white">Support + Nightly Batch</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <TrendingDown className="h-3 w-3" aria-hidden="true" />
                  Transparent levers
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/5 bg-[#0B0E13] p-3">
                  <p className="text-[11px] text-zinc-400">Step 1 · Intake</p>
                  <p className="mt-1 text-sm font-semibold text-white">AI or Manual</p>
                </div>
                <div className="rounded-xl border border-white/5 bg-[#0B0E13] p-3">
                  <p className="text-[11px] text-zinc-400">Step 2 · Gate</p>
                  <p className="mt-1 text-sm font-semibold text-[#E5B94C]">Verify Fields</p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-zinc-300">
                <div className="flex items-center justify-between rounded-lg bg-[#0B0E13] px-3 py-2">
                  <span>Model downgrade</span>
                  <span className="tabular-nums text-emerald-300">Separated</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-[#0B0E13] px-3 py-2">
                  <span>Prompt caching</span>
                  <span className="tabular-nums text-[#E5B94C]">Separated</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-[#0B0E13] px-3 py-2">
                  <span>Batch processing</span>
                  <span className="tabular-nums text-sky-300">Separated</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 id="how-heading" className="text-2xl font-semibold tracking-tight text-white">
          How it works
        </h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl border border-white/10 bg-[#11151B] p-5 transition-colors hover:border-[#E5B94C]/35"
            >
              <span className="inline-flex rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-xs font-semibold text-[#E5B94C]">
                Step {index + 1}
              </span>
              <h3 className="mt-3 text-base font-semibold text-white">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Providers */}
      <section aria-labelledby="providers-heading" className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="rounded-2xl border border-white/10 bg-[#11151B] p-6">
          <h2 id="providers-heading" className="text-xl font-semibold text-white">
            Supported providers
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-400">
            Compare listed models across six providers. The builder shows which models have a verified price and can be used in a calculation.
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {PROVIDERS.map((provider) => (
              <li
                key={provider}
                className="rounded-full border border-[#E5B94C]/20 bg-[#0B0E13] px-4 py-1.5 text-xs font-medium text-zinc-200"
              >
                {provider}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Example Chart */}
      <section aria-labelledby="example-heading" className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="rounded-2xl border border-[#E5B94C]/20 bg-[#11151B] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="example-heading" className="text-xl font-semibold text-white">
              What a report looks like
            </h2>
            <span className="text-xs text-zinc-400">Illustrative example</span>
          </div>
          <div className="mt-6 min-h-72">
            <Suspense fallback={<p className="text-sm text-zinc-400">Loading the example chart…</p>}>
              <SavingsExampleChart />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Features */}
      <section aria-labelledby="features-heading" className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <h2 id="features-heading" className="text-2xl font-semibold tracking-tight text-white">
          Built to be checked, not trusted blindly
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-white/10 bg-[#11151B] p-5 transition-colors hover:border-[#E5B94C]/35"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5B94C]/25 bg-[#E5B94C]/10 text-[#E5B94C]">
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-white">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy */}
      <section aria-labelledby="trust-heading" className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-emerald-500/25 bg-[#11151B] p-6 sm:flex-row sm:items-start">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300">
            <Lock aria-hidden="true" className="h-5 w-5" />
          </div>
          <div>
            <h2 id="trust-heading" className="text-lg font-semibold text-white">
              Privacy first
            </h2>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-zinc-300">
              <li>Your workload draft stays in this browser until you save a report.</li>
              <li>Saved reports have a random link. Your email and company are never shown on the public page.</li>
              <li>No testimonials or customer logos appear here, because none have been verified.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section aria-labelledby="faq-heading" className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight text-white">
          Questions
        </h2>
        <div className="mt-6 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#11151B]">
          {FAQS.map((faq) => (
            <details key={faq.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-[#E5B94C]">
                <span>{faq.q}</span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-open:rotate-180 group-open:text-[#E5B94C]"
                />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}