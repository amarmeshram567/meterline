import { Gauge } from "lucide-react";

export default function Logo({ subtitle = "" }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-left">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5B94C]/40 bg-[#E5B94C]/12 text-[#E5B94C] shadow-[0_0_0_1px_rgba(229,185,76,0.12)_inset]">
        <Gauge aria-hidden="true" className="h-4 w-4" />
      </span>
      <span className="leading-tight">
        <span className="block text-base font-semibold tracking-tight text-white">
          Meterline
        </span>
        {subtitle ? (
          <span className="block text-[10px] font-medium tracking-wide text-zinc-400">
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}