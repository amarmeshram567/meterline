const TONES = {
  neutral: "border-white/15 bg-white/5 text-zinc-300",
  inferred: "border-[#E5B94C]/45 bg-[#E5B94C]/12 text-[#E5B94C]",
  estimated: "border-[#E5B94C]/45 bg-[#E5B94C]/12 text-[#E5B94C]",
  verified: "border-emerald-500/45 bg-emerald-500/12 text-emerald-300",
  pending: "border-sky-500/45 bg-sky-500/12 text-sky-300",
  accent: "border-[#E5B94C]/55 bg-[#E5B94C]/18 text-[#F2CC6B]",
};

export default function Badge({ tone = "neutral", className = "", children }) {
  const toneClass = TONES[tone] ?? TONES.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
}