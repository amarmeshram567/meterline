import { useId } from "react";
import { FIELD_CONTROL_CLASSES } from "./formStyles.js";

/**
 * Wraps one form control with a visible label, optional helper text, and an error message.
 * The control receives the ids needed for aria-describedby and aria-invalid through `render`.
 */
export default function Field({ label, helper, error, badge, className = "", render }) {
  const id = useId();
  const helperId = `${id}-helper`;
  const errorId = `${id}-error`;
  const describedBy =
    [helper ? helperId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  const stateBorderClass = error
    ? "border-rose-500/80 focus-visible:border-rose-400 focus-visible:outline-rose-400"
    : "border-white/15 hover:border-[#E5B94C]/45 focus-visible:border-[#E5B94C] focus-visible:outline-[#E5B94C]";

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="text-xs font-medium tracking-wide text-zinc-200 sm:text-sm">
          {label}
        </label>
        {badge}
      </div>

      {typeof render === "function"
        ? render({
          id,
          className: `${FIELD_CONTROL_CLASSES} bg-[#0B0E13] text-zinc-100 placeholder:text-zinc-500 ${stateBorderClass}`,
          "aria-invalid": error ? true : undefined,
          "aria-describedby": describedBy,
        })
        : null}

      {helper ? (
        <p id={helperId} className="text-[11px] leading-relaxed text-zinc-400">
          {helper}
        </p>
      ) : null}

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
