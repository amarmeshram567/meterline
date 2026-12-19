

const VARIANTS = {
  primary:
    "bg-[#E5B94C] text-[#090B0E] font-semibold shadow-[0_0_0_1px_rgba(229,185,76,0.45)] hover:bg-[#f0c65c] active:bg-[#d6a93d] disabled:bg-[#E5B94C]/35 disabled:text-[#090B0E]/60 disabled:shadow-none",
  secondary:
    "bg-[#11151B] text-zinc-100 border border-white/15 hover:border-[#E5B94C]/55 hover:bg-[#171C24] disabled:opacity-50",
  ghost:
    "text-zinc-300 hover:text-white hover:bg-white/5 disabled:opacity-50",
  danger:
    "bg-rose-500/10 text-rose-300 border border-rose-500/35 hover:bg-rose-500/20 hover:border-rose-400/50 disabled:opacity-50",
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B94C] disabled:cursor-not-allowed";

/** A native button with visual variants. Wrap it in a Link when it should navigate. */
export default function Button({
  variant = "primary",
  className = "",
  type = "button",
  disabled = false,
  ...props
}) {
  const variantClass = VARIANTS[variant] ?? VARIANTS.primary;
  const isBusy = Boolean(props["aria-busy"]);

  return (
    <button
      type={type}
      disabled={disabled || isBusy}
      className={`${BASE} ${variantClass} ${className}`}
      {...props}
    />
  );
}