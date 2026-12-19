import { useState } from "react";
import { Bell, Check, Copy, ExternalLink, Mail, Share2, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import Alert from "../common/Alert.jsx";
import Button from "../common/Button.jsx";
import Field from "../common/Field.jsx";
import { FIELD_CONTROL_CLASSES } from "../common/formStyles.js";
import { saveAlert, saveLead } from "../../services/meterlineApi.js";

const shareUrl = (slug) => `${window.location.origin}/report/${slug}`;
const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const SPEND_OPTIONS = [
  { id: "under_500", label: "Under $500 a month" },
  { id: "500_to_2k", label: "$500 to $2,000 a month" },
  { id: "2k_to_10k", label: "$2,000 to $10,000 a month" },
  { id: "over_10k", label: "Over $10,000 a month" },
];

/** Saves the calculation as a public report. Stores the numbers as they are now. */
export function SaveReportPanel({ save, onSave }) {
  const [copied, setCopied] = useState(false);

  if (save.status === "saved") {
    const url = shareUrl(save.slug);

    async function handleCopy() {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        toast.success("Report link copied to clipboard.");
        setTimeout(() => setCopied(false), 2000);
      } catch {
        toast.error("Could not copy the link. Please copy it manually.");
      }
    }

    return (
      <section
        aria-labelledby="save-heading"
        className="space-y-4 rounded-2xl border border-emerald-500/35 bg-[#11151B] p-5 sm:p-6"
      >
        <div className="flex items-center gap-2 text-emerald-300">
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <h2 id="save-heading" className="text-sm font-semibold text-white">
            Saved. Anyone with this link can view the estimate.
          </h2>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-zinc-300" htmlFor="share-link">
            Shareable link
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="share-link"
              readOnly
              value={url}
              onFocus={(event) => event.target.select()}
              className={`${FIELD_CONTROL_CLASSES} flex-1 border-white/15 bg-[#0B0E13] text-xs`}
            />
            <Button variant="secondary" onClick={handleCopy} className="shrink-0">
              {copied ? (
                <>
                  <Check aria-hidden="true" className="h-4 w-4 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" className="h-4 w-4" />
                  Copy link
                </>
              )}
            </Button>
          </div>
          <a
            href={url}
            className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-[#E5B94C] underline-offset-4 hover:underline"
          >
            Open the saved report
            <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="save-heading"
      className="space-y-3 rounded-2xl border border-white/10 bg-[#11151B] p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Share2 className="h-4 w-4 text-[#E5B94C]" aria-hidden="true" />
        <h2 id="save-heading" className="text-sm font-semibold text-white">
          Save and share this estimate
        </h2>
      </div>
      <p className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
        A saved report keeps these numbers, even if prices change later. It does not store your email, and nothing is shared until you send the link.
      </p>
      {save.status === "error" ? (
        <Alert tone="error" title="We could not save this report.">
          {save.error}
        </Alert>
      ) : null}
      <div className="pt-1">
        <Button onClick={onSave} disabled={save.status === "saving"} aria-busy={save.status === "saving" || undefined}>
          {save.status === "saving" ? "Saving…" : "Save and get a shareable link"}
        </Button>
      </div>
    </section>
  );
}

/** Lead capture. It needs a saved report, so it only appears after saving. Its errors are its own. */
export function MeterlineCtaPanel({ save, onSave }) {
  return (
    <section
      aria-labelledby="cta-heading"
      className="space-y-4 rounded-2xl border border-[#E5B94C]/35 bg-[#15181E] p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[#E5B94C]" aria-hidden="true" />
        <h2 id="cta-heading" className="text-sm font-semibold text-white">
          Talk to Meterline about these savings
        </h2>
      </div>
      <p className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
        At this level, the savings are large enough to be worth a conversation. Leave your details with a saved report, and we will use them to follow up about this estimate.
      </p>
      {save.status === "saved" ? <LeadForm slug={save.slug} /> : <SaveFirst save={save} onSave={onSave} />}
    </section>
  );
}

function SaveFirst({ save, onSave }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-zinc-400">
        Save the report first, so your details are attached to these exact numbers.
      </p>
      {save.status === "error" ? (
        <Alert tone="error" title="We could not save this report.">
          {save.error}
        </Alert>
      ) : null}
      <Button onClick={onSave} disabled={save.status === "saving"}>
        {save.status === "saving" ? "Saving…" : "Save this report to continue"}
      </Button>
    </div>
  );
}

function LeadForm({ slug }) {
  const [form, setForm] = useState({ email: "", companyName: "", role: "", spendBand: "" });
  const [state, setState] = useState({ status: "idle", error: null, emailStatus: null });
  const [fieldError, setFieldError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const email = form.email.trim();
    if (!isValidEmail(email)) {
      setFieldError("Enter a valid email address.");
      return;
    }
    setFieldError(null);
    setState({ status: "sending", error: null, emailStatus: null });

    const body = { email };
    if (form.companyName.trim()) body.companyName = form.companyName.trim();
    if (form.role.trim()) body.role = form.role.trim();
    if (form.spendBand) body.spendBand = form.spendBand;

    try {
      const result = await saveLead(slug, body);
      setState({ status: "saved", error: null, emailStatus: result?.emailStatus ?? null });
      toast.success("Details saved! We have attached them to your report.");
    } catch (error) {
      setState({ status: "error", error: error.message, emailStatus: null });
      toast.error(error?.message || "Could not save your details.");
    }
  }

  if (state.status === "saved") {
    return <LeadSavedMessage emailStatus={state.emailStatus} />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {state.status === "error" ? (
        <Alert tone="error" title="We could not save your details.">
          {state.error}
        </Alert>
      ) : null}
      <Field
        label="Work email"
        error={fieldError}
        render={(controlProps) => (
          <input
            {...controlProps}
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
          />
        )}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Company (optional)"
          render={(controlProps) => (
            <input
              {...controlProps}
              autoComplete="organization"
              value={form.companyName}
              onChange={(event) => setForm((current) => ({ ...current, companyName: event.target.value }))}
            />
          )}
        />
        <Field
          label="Role (optional)"
          render={(controlProps) => (
            <input
              {...controlProps}
              autoComplete="organization-title"
              value={form.role}
              onChange={(event) => setForm((current) => ({ ...current, role: event.target.value }))}
            />
          )}
        />
      </div>
      <Field
        label="Current LLM spend (optional)"
        render={(controlProps) => (
          <select
            {...controlProps}
            value={form.spendBand}
            onChange={(event) => setForm((current) => ({ ...current, spendBand: event.target.value }))}
          >
            <option value="">Choose a range</option>
            {SPEND_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        )}
      />
      <Button type="submit" disabled={state.status === "sending"} aria-busy={state.status === "sending" || undefined}>
        <Mail aria-hidden="true" className="h-4 w-4" />
        {state.status === "sending" ? "Sending…" : "Send my details"}
      </Button>
    </form>
  );
}

/** Price-drop alert sign-up, shown when savings are small or the workload is already efficient. */
export function PriceAlertPanel({ slug, reason }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ status: "idle", error: null });
  const [fieldError, setFieldError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!isValidEmail(trimmed)) {
      setFieldError("Enter a valid email address.");
      return;
    }
    setFieldError(null);
    setState({ status: "sending", error: null });
    try {
      await saveAlert(slug ? { email: trimmed, reportSlug: slug } : { email: trimmed });
      setState({ status: "saved", error: null });
      toast.success("Subscribed to price-drop alerts.");
    } catch (error) {
      setState({ status: "error", error: error.message });
      toast.error(error?.message || "Could not save your address.");
    }
  }

  return (
    <section
      aria-labelledby="alert-heading"
      className="space-y-4 rounded-2xl border border-white/10 bg-[#11151B] p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-sky-400" aria-hidden="true" />
        <h2 id="alert-heading" className="text-sm font-semibold text-white">
          Get price-drop alerts for these models
        </h2>
      </div>
      <p className="text-xs leading-relaxed text-zinc-400 sm:text-sm">
        {reason} Leave your email and we will use it only for price-drop alerts about the models in this estimate.
      </p>
      {state.status === "saved" ? (
        <Alert tone="success" title="Saved. We have your address for price-drop alerts." />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {state.status === "error" ? (
            <Alert tone="error" title="We could not save your address.">
              {state.error}
            </Alert>
          ) : null}
          <Field
            label="Email"
            error={fieldError}
            render={(controlProps) => (
              <input
                {...controlProps}
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            )}
          />
          <Button type="submit" variant="secondary" disabled={state.status === "sending"}>
            {state.status === "sending" ? "Saving…" : "Sign up for alerts"}
          </Button>
        </form>
      )}
    </section>
  );
}

/** Says what actually happened to the email. It never claims an email was sent unless the server said so. */
function LeadSavedMessage({ emailStatus }) {
  if (emailStatus === "sent") {
    return <Alert tone="success" title="Saved. We emailed the report link to the address you gave." />;
  }
  if (emailStatus === "failed") {
    return (
      <Alert tone="info" title="Saved, but the email did not go out just now.">
        Your details are saved. Use the report link on this page to reach the estimate.
      </Alert>
    );
  }
  return (
    <Alert tone="info" title="Saved. No email was sent.">
      Email delivery is not switched on for this service, so use the report link on this page.
    </Alert>
  );
}