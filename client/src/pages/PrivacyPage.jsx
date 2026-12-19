import LegalPage from "./LegalPage.jsx";

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="16 December 2026">
      <h2>What we handle</h2>
      <ul>
        <li>
          <strong>Your workload draft.</strong> The values you enter stay in your browser&apos;s local storage until you clear them or save
          a report. Only workload values are stored there. No API keys or contact details are stored in the browser.
        </li>
        <li>
          <strong>Plain-English descriptions.</strong> When you use plain-English intake, the text is sent to our server, which passes it to
          Google&apos;s Gemini API to extract workload values. Google processes that request under its own terms. The text is not used for
          cost calculations.
        </li>
        <li>
          <strong>Saved reports.</strong> A saved report stores the workload values and a random link. Public report pages show the
          workload and results only.
        </li>
        <li>
          <strong>Contact details.</strong> If you save a report, we store the email address you give, plus the optional company, role and
          spend band if you enter them. These are never shown on the public report page.
        </li>
        <li>
          <strong>Technical logs.</strong> Our server records request timing, status codes and request identifiers. It does not record
          request bodies or email addresses. IP addresses are used in memory for rate limiting and are not written to the database in
          this release.
        </li>
      </ul>

      <h2>What we do not do</h2>
      <ul>
        <li>We do not require an account or password.</li>
        <li>We do not show testimonials, customer logos or customer statistics that have not been verified.</li>
      </ul>

      <h2>Your choices</h2>
      <p>
        You can clear your workload draft at any time from the optimizer page. To ask for a saved report or contact record to be
        deleted, use the contact details below.
      </p>

      <h2>Contact</h2>
      <div className="mt-3 rounded-xl border border-[#E5B94C]/30 bg-[#E5B94C]/10 px-4 py-3 text-xs text-amber-200">
        Data controller legal name, postal address, and privacy contact must be configured before public launch.
      </div>
    </LegalPage>
  );
}