import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";

const STYLES = {
  info: {
    classes: "border-sky-500/35 bg-sky-500/10",
    icon: Info,
    iconClass: "text-sky-400",
    label: "Information",
  },
  success: {
    classes: "border-emerald-500/35 bg-emerald-500/10",
    icon: CheckCircle2,
    iconClass: "text-emerald-400",
    label: "Success",
  },
  warning: {
    classes: "border-[#E5B94C]/40 bg-[#E5B94C]/10",
    icon: AlertTriangle,
    iconClass: "text-[#E5B94C]",
    label: "Warning",
  },
  error: {
    classes: "border-rose-500/40 bg-rose-500/10",
    icon: XCircle,
    iconClass: "text-rose-400",
    label: "Error",
  },
};

/** Status message. Always pairs colour with an icon and a text label, never colour alone. */
export default function Alert({ tone = "info", title, children, action, onDismiss }) {
  const style = STYLES[tone] ?? STYLES.info;
  const Icon = style.icon;

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex gap-3 rounded-xl border p-4 backdrop-blur-sm ${style.classes}`}
    >
      <Icon aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconClass}`} />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-semibold text-white">
          <span className="sr-only">{style.label}: </span>
          {title}
        </p>
        {children ? <div className="text-xs leading-relaxed text-zinc-300 sm:text-sm">{children}</div> : null}
        {action ? <div className="pt-2">{action}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`Dismiss ${style.label.toLowerCase()}`}
          className="h-fit rounded-lg p-1 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#E5B94C]"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}