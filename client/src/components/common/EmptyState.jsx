

export default function EmptyState({ icon: Icon, title, children, action, className = "" }) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#E5B94C]/25 bg-[#11151B] px-6 py-12 text-center shadow-[0_1px_0_rgba(255,255,255,0.03)_inset] ${className}`}
    >
      {Icon ? (
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5B94C]/30 bg-[#E5B94C]/10 text-[#E5B94C]">
          <Icon aria-hidden="true" className="h-6 w-6" />
        </div>
      ) : null}
      <h2 className="text-lg font-semibold tracking-tight text-white">{title}</h2>
      {children ? <div className="max-w-md text-sm leading-relaxed text-zinc-400">{children}</div> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}