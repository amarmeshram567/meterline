import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import Logo from "../components/common/Logo.jsx";

const navLinkClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${isActive
    ? "bg-[#E5B94C] text-[#090B0E]"
    : "text-zinc-300 hover:bg-white/5 hover:text-white"
  }`;

export default function SiteLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-[#090B0E] text-zinc-100 antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#E5B94C] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#090B0E]"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-[#E5B94C]/15 bg-[#090B0E]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5B94C]"
          >
            <Logo />
          </Link>

          <nav
            aria-label="Primary"
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#11151B] p-1"
          >
            <NavLink to="/optimize" end className={navLinkClass}>
              Optimizer
            </NavLink>
            <NavLink to="/optimize/describe" className={navLinkClass}>
              Describe in English
            </NavLink>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-white/10 bg-[#090B0E]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Meterline. Estimates are not guarantees of savings.</p>
          <nav aria-label="Legal" className="flex gap-5">
            <Link to="/privacy" className="transition-colors hover:text-[#E5B94C]">
              Privacy Policy
            </Link>
            <Link to="/terms" className="transition-colors hover:text-[#E5B94C]">
              Terms of Service
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}