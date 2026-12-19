

const VARIANTS = {
  default:
    "border-white/10 bg-[#11151B] p-5 sm:p-6 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_10px_28px_rgba(0,0,0,0.42)] hover:border-[#E5B94C]/30",
  gold:
    "border-[#E5B94C]/35 bg-[#15181E] p-5 sm:p-6 shadow-[0_1px_0_rgba(229,185,76,0.12)_inset,0_12px_32px_rgba(0,0,0,0.48)]",
  compact:
    "border-white/10 bg-[#11151B] p-4 shadow-[0_1px_0_rgba(255,255,255,0.03)_inset,0_6px_18px_rgba(0,0,0,0.35)] hover:border-[#E5B94C]/25",
};

export default function Card({
  as: Tag = "div",
  variant = "default",
  className = "",
  children,
  ...props
}) {
  const variantClass = VARIANTS[variant] ?? VARIANTS.default;

  return (
    <Tag
      className={`rounded-2xl border transition-colors duration-150 ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}