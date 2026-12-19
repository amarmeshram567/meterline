import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { WorkloadDraftProvider } from "../context/WorkloadDraftContext.jsx";
import ResultsPage from "./ResultsPage.jsx";
import ReportPage from "./ReportPage.jsx";
import { DRAFT_STORAGE_KEY } from "../features/workload/draftStorage.js";
import { catalogFixture, jsonResponse, resultViewFixture } from "../test/fixtures/catalog.js";

const SLUG = "AAAAAAAAAAAAAAAAAAAAAA";

const storedDraft = {
  version: 1,
  lines: [
    {
      id: "line-1",
      provider: "openai",
      modelId: "gpt-6.2-sol",
      monthlyRequests: "40000",
      avgInputTokens: "3000",
      avgOutputTokens: "500",
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPct: "60",
      batchEligiblePct: "0",
      origin: {},
    },
  ],
};

/** Routes fetch calls by method and path. Any request without a handler fails the test. */
function requestUrl(input) {
  return input instanceof Request ? input.url : input;
}

function mockApi(routes) {
  const fetchMock = vi.fn(async (input, init = {}) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const method = request.method.toUpperCase();
    const url = request.url;
    for (const [matchMethod, pathEnd, respond] of routes) {
      if (method === matchMethod && url.endsWith(pathEnd)) {
        return respond({
          ...init,
          method,
          body: await request.clone().text(),
          headers: request.headers,
        });
      }
    }
    throw new Error(`Unexpected request: ${method} ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const catalogRoute = ["GET", "/catalog", () => jsonResponse(catalogFixture)];
const calculateRoute = (view = resultViewFixture) => ["POST", "/calculate", () => jsonResponse(view)];

function renderResults({ draft = storedDraft } = {}) {
  if (draft) {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  }
  return render(
    <WorkloadDraftProvider>
      <MemoryRouter initialEntries={["/optimize/results"]}>
        <Routes>
          <Route path="/optimize/results" element={<ResultsPage />} />
          <Route path="/optimize" element={<p>Builder screen</p>} />
        </Routes>
      </MemoryRouter>
    </WorkloadDraftProvider>,
  );
}

describe("ResultsPage", () => {
  it("sends the saved workload to the calculator as numbers and shows the server's totals", async () => {
    const fetchMock = mockApi([catalogRoute, calculateRoute()]);
    renderResults();

    expect(await screen.findByRole("heading", { name: "Your estimated savings" })).toBeInTheDocument();
    const calculateCall = fetchMock.mock.calls.find(([input]) => requestUrl(input).endsWith("/calculate"));
    const body = await calculateCall[0].clone().json();
    expect(body.lines[0]).toMatchObject({ modelId: "gpt-6.2-sol", monthlyRequests: 40000, avgInputTokens: 3000 });

    expect(screen.getAllByText("$440").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$416").length).toBeGreaterThan(0);
    expect(screen.getByText(/94.5% lower/)).toBeInTheDocument();
  });

  it("does not save anything until the visitor asks, and then shows the shareable link", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi([
      catalogRoute,
      calculateRoute(),
      ["POST", "/reports", () => jsonResponse({ slug: SLUG, url: `/report/${SLUG}` }, { status: 201 })],
    ]);
    renderResults();
    await screen.findByRole("heading", { name: "Your estimated savings" });

    expect(fetchMock.mock.calls.some(([input]) => requestUrl(input).endsWith("/reports"))).toBe(false);
    await user.click(screen.getByRole("button", { name: "Save and get a shareable link" }));

    const link = await screen.findByLabelText("Shareable link");
    expect(link.value).toContain(`/report/${SLUG}`);
  });

  it("keeps the results visible when saving fails, and shows that error on its own", async () => {
    const user = userEvent.setup();
    mockApi([
      catalogRoute,
      calculateRoute(),
      [
        "POST",
        "/reports",
        () => jsonResponse({ error: { code: "INTERNAL_ERROR", message: "Something went wrong on our side. Please try again." } }, { status: 500 }),
      ],
    ]);
    renderResults();
    await screen.findByRole("heading", { name: "Your estimated savings" });

    await user.click(screen.getByRole("button", { name: "Save and get a shareable link" }));

    expect(await screen.findByText("We could not save this report.")).toBeInTheDocument();
    expect(screen.getAllByText("$440").length).toBeGreaterThan(0);
  });

  it("offers price-drop alerts only when the server says savings are small", async () => {
    mockApi([
      catalogRoute,
      calculateRoute({
        ...resultViewFixture,
        thresholdFlags: { showMeterlineCta: false, showPriceAlertSignup: true, alreadyEfficient: false },
      }),
    ]);
    renderResults();
    expect(await screen.findByRole("heading", { name: "Get price-drop alerts for these models" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Talk to Meterline about these savings" })).not.toBeInTheDocument();
  });

  it("shows the call to action above $1,000, with the lead form only after the report is saved", async () => {
    const user = userEvent.setup();
    mockApi([
      catalogRoute,
      calculateRoute({
        ...resultViewFixture,
        thresholdFlags: { showMeterlineCta: true, showPriceAlertSignup: false, alreadyEfficient: false },
      }),
      ["POST", "/reports", () => jsonResponse({ slug: SLUG, url: `/report/${SLUG}` }, { status: 201 })],
    ]);
    renderResults();
    expect(await screen.findByRole("heading", { name: "Talk to Meterline about these savings" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send my details" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save this report to continue" }));
    expect(await screen.findByRole("button", { name: "Send my details" })).toBeInTheDocument();
  });

  it("shows a duplicate lead as its own message and keeps the saved link", async () => {
    const user = userEvent.setup();
    mockApi([
      catalogRoute,
      calculateRoute({
        ...resultViewFixture,
        thresholdFlags: { showMeterlineCta: true, showPriceAlertSignup: false, alreadyEfficient: false },
      }),
      ["POST", "/reports", () => jsonResponse({ slug: SLUG, url: `/report/${SLUG}` }, { status: 201 })],
      [
        "POST",
        `/reports/${SLUG}/lead`,
        () => jsonResponse({ error: { code: "LEAD_ALREADY_EXISTS", message: "Contact details are already saved for this report." } }, { status: 409 }),
      ],
    ]);
    renderResults();
    await user.click(await screen.findByRole("button", { name: "Save this report to continue" }));
    await user.type(await screen.findByLabelText("Work email"), "buyer@example.com");
    await user.click(screen.getByRole("button", { name: "Send my details" }));

    expect(await screen.findByText("Contact details are already saved for this report.")).toBeInTheDocument();
    expect(screen.getByLabelText("Shareable link").value).toContain(SLUG);
  });

  it.each([
    ["sent", "We emailed the report link to the address you gave."],
    ["failed", "the email did not go out just now"],
    ["pending", "No email was sent."],
  ])("tells the visitor the true email outcome when the status is %s", async (emailStatus, expectedText) => {
    const user = userEvent.setup();
    mockApi([
      catalogRoute,
      calculateRoute({
        ...resultViewFixture,
        thresholdFlags: { showMeterlineCta: true, showPriceAlertSignup: false, alreadyEfficient: false },
      }),
      ["POST", "/reports", () => jsonResponse({ slug: SLUG, url: `/report/${SLUG}` }, { status: 201 })],
      ["POST", `/reports/${SLUG}/lead`, () => jsonResponse({ saved: true, emailStatus, reportUrl: `/report/${SLUG}` }, { status: 201 })],
    ]);
    renderResults();
    await user.click(await screen.findByRole("button", { name: "Save this report to continue" }));
    await user.type(await screen.findByLabelText("Work email"), "buyer@example.com");
    await user.click(screen.getByRole("button", { name: "Send my details" }));

    expect(await screen.findByText(new RegExp(expectedText))).toBeInTheDocument();
    if (emailStatus !== "sent") {
      expect(screen.queryByText("We emailed the report link to the address you gave.")).not.toBeInTheDocument();
    }
  });

  it("refuses to calculate while a line is incomplete, and does not call the server", async () => {
    const fetchMock = mockApi([catalogRoute]);
    const incomplete = { version: 1, lines: [{ ...storedDraft.lines[0], monthlyRequests: "" }] };
    renderResults({ draft: incomplete });

    expect(await screen.findByText(/attention before we can calculate/)).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([input]) => requestUrl(input).endsWith("/calculate"))).toBe(false);
  });

  it("explains an unpriced-model refusal from the server with a way forward", async () => {
    mockApi([
      catalogRoute,
      [
        "POST",
        "/calculate",
        () =>
          jsonResponse(
            { error: { code: "UNPRICED_MODEL", message: "Some models have no verified price yet, so their cost cannot be calculated. Choose another model for those lines." } },
            { status: 422 },
          ),
      ],
    ]);
    renderResults();
    expect(await screen.findByText("A model in this workload has no verified price")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Choose another model" })).toBeInTheDocument();
  });
});

describe("ReportPage", () => {
  function renderReport() {
    return render(
      <MemoryRouter initialEntries={[`/report/${SLUG}`]}>
        <Routes>
          <Route path="/report/:slug" element={<ReportPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("shows a saved report read-only, with no forms", async () => {
    mockApi([
      [
        "GET",
        `/reports/${SLUG}`,
        () =>
          jsonResponse({
            ...resultViewFixture,
            slug: SLUG,
            createdAt: "2026-12-17T09:00:00.000Z",
            lines: [{ ...resultViewFixture.lines[0], provider: "openai", monthlyRequests: 40000, avgInputTokens: 3000, avgOutputTokens: 500 }],
          }),
      ],
    ]);
    renderReport();

    expect(await screen.findByRole("heading", { name: "Estimated savings report" })).toBeInTheDocument();
    expect(screen.getAllByText("$440").length).toBeGreaterThan(0);
    expect(screen.getByText(/40,000 requests a month/)).toBeInTheDocument();
    const main = screen.getByRole("heading", { name: "Estimated savings report" }).closest("div");
    expect(within(main.parentElement).queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send my details" })).not.toBeInTheDocument();
  });

  it("says plainly when a link is not valid", async () => {
    mockApi([
      [
        "GET",
        `/reports/${SLUG}`,
        () => jsonResponse({ error: { code: "NOT_FOUND", message: "This report link is not valid." } }, { status: 404 }),
      ],
    ]);
    renderReport();
    expect(await screen.findByText("This report link is not valid")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Estimated savings report" })).not.toBeInTheDocument());
  });
});
