import { ShieldCheck } from "lucide-react";

/** Shared layout for the legal pages. Text is passed as children so each page reads as plain prose. */
export default function LegalPage({ title, updated, children }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <article className="rounded-2xl border border-[#E5B94C]/15 bg-[#11151B] p-6 sm:p-10 [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:border-t [&_h2]:border-white/10 [&_h2]:pt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-white [&_p]:mt-2 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-zinc-300 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:text-sm [&_ul]:text-zinc-300 [&_strong]:font-semibold [&_strong]:text-white [&_a]:text-[#E5B94C] [&_a]:underline-offset-4 hover:[&_a]:underline">
        <header className="border-b border-white/10 pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#E5B94C]">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Legal &amp; Policy
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 text-xs text-zinc-400">Last updated {updated}</p>
        </header>

        <div className="mt-6 space-y-2">{children}</div>
      </article>
    </div>
  );
}