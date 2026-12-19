import LegalPage from "./LegalPage.jsx";

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="16 December 2026">
      <h2>Using Meterline</h2>
      <p>
        Meterline is a tool that estimates LLM API costs from the figures you enter and from published list prices. You may use it
        without creating an account.
      </p>

      <h2>Estimates, not guarantees</h2>
      <p>
        Savings figures are estimates. They depend on your inputs, on assumptions shown alongside each result, and on prices that
        providers may change. Meterline does not guarantee any saving, and nothing in a report is financial, legal or procurement
        advice.
      </p>

      <h2>Your inputs</h2>
      <p>
        You are responsible for the accuracy of the workload figures you enter or confirm. AI-extracted values are suggestions until you
        confirm them.
      </p>

      <h2>Acceptable use</h2>
      <ul>
        <li>Do not attempt to overload the service, bypass its limits, or use it to generate large volumes of AI requests.</li>
        <li>Do not submit content that you do not have the right to share.</li>
      </ul>

      <h2>Shared reports</h2>
      <p>
        Anyone with a report link can view that report. Do not save a report unless you are comfortable sharing its contents with
        anyone who has the link.
      </p>

      <h2>Availability</h2>
      <p>The service may change, pause or stop. AI intake may be unavailable at any time, and the manual form remains available.</p>

      <h2>Liability</h2>
      <p>
        To the extent permitted by law, Meterline is provided as is, without warranties, and is not liable for decisions made using its
        estimates.
      </p>

      <h2>Governing law and contact</h2>
      <div className="mt-3 rounded-xl border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-4 py-3 text-xs text-amber-200">
        Governing law, operating entity, and contact address must be configured before public launch.
      </div>
    </LegalPage>
  );
}