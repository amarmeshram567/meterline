import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Compass, Home, SlidersHorizontal } from "lucide-react";
import Button from "../components/common/Button.jsx";

export default function NotFoundPage() {
  const navigate = useNavigate();

  function handleGoBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 sm:px-6 sm:py-24">
      <div className="flex w-full flex-col items-center gap-5 rounded-2xl border border-[#E5B94C]/25 bg-[#11151B] px-6 py-12 text-center shadow-[0_1px_0_rgba(229,185,76,0.12)_inset,0_16px_40px_rgba(0,0,0,0.5)] sm:px-10">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E5B94C]/35 bg-[#E5B94C]/12 text-[#E5B94C]">
          <Compass aria-hidden="true" className="h-7 w-7" />
        </div>

        <span className="rounded-full border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-3 py-0.5 text-xs font-semibold tracking-wider text-[#E5B94C]">
          404 · Route not found
        </span>

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            We could not find that page
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-zinc-400">
            The address may be mistyped, or the page may have moved. Your saved workload draft is still safe in this browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B94C]"
          >
            <Button>
              <Home aria-hidden="true" className="h-4 w-4" />
              Go to the home page
            </Button>
          </Link>

          <Link
            to="/optimize"
            className="inline-flex rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B94C]"
          >
            <Button variant="secondary">
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
              Open the optimizer
            </Button>
          </Link>

          <Button variant="ghost" onClick={handleGoBack}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Go back
          </Button>
        </div>
      </div>
    </div>
  );
}