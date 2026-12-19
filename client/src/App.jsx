import { lazy, Suspense } from "react";
import { Toaster } from "react-hot-toast";
import { Route, Routes } from "react-router-dom";
import SiteLayout from "./layouts/SiteLayout.jsx";
import { WorkloadDraftProvider } from "./context/WorkloadDraftContext.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Every route except the landing page is split into its own chunk.
const WorkloadBuilderPage = lazy(() => import("./pages/WorkloadBuilderPage.jsx"));
const AiIntakePage = lazy(() => import("./pages/AiIntakePage.jsx"));
const AiReviewPage = lazy(() => import("./pages/AiReviewPage.jsx"));
const ResultsPage = lazy(() => import("./pages/ResultsPage.jsx"));
const ReportPage = lazy(() => import("./pages/ReportPage.jsx"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage.jsx"));
const TermsPage = lazy(() => import("./pages/TermsPage.jsx"));

function RouteFallback() {
  return <div role="status" className="mx-auto max-w-4xl px-4 py-12 text-sm text-ink-muted sm:px-6">Loading…</div>;
}

export default function App() {
  return (
    <>
      <Toaster />
      <WorkloadDraftProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<LandingPage />} />
              <Route path="optimize" element={<WorkloadBuilderPage />} />
              <Route path="optimize/describe" element={<AiIntakePage />} />
              <Route path="optimize/review" element={<AiReviewPage />} />
              <Route path="optimize/results" element={<ResultsPage />} />
              <Route path="report/:slug" element={<ReportPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="terms" element={<TermsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </WorkloadDraftProvider>
    </>
  );
}
