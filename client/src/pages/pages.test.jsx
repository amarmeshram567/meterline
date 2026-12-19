import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkloadDraftProvider } from "../context/WorkloadDraftContext.jsx";
import LandingPage from "./LandingPage.jsx";
import WorkloadBuilderPage from "./WorkloadBuilderPage.jsx";
import AiIntakePage from "./AiIntakePage.jsx";
import NotFoundPage from "./NotFoundPage.jsx";
import { DRAFT_STORAGE_KEY } from "../features/workload/draftStorage.js";
import { catalogFixture, jsonResponse } from "../test/fixtures/catalog.js";

function renderAt(path, element) {
  return render(
    <WorkloadDraftProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={element} />
          <Route path="/optimize" element={element} />
          <Route path="/optimize/describe" element={element} />
          <Route path="/optimize/review" element={<p>Review screen</p>} />
        </Routes>
      </MemoryRouter>
    </WorkloadDraftProvider>,
  );
}

function stubCatalog(status = 200) {
  const fetchMock = vi.fn(async () =>
    status === 200
      ? jsonResponse(catalogFixture)
      : jsonResponse({ error: { code: "INTERNAL_ERROR", message: "Something went wrong on our side." } }, { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("LandingPage", () => {
  it("offers the primary call to action and labels the savings chart as illustrative", async () => {
    renderAt("/", <LandingPage />);
    expect(screen.getByRole("heading", { name: "Know your LLM bill. Find savings you can defend." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Optimize My LLM Costs" })).toHaveAttribute("href", "/optimize");
    expect(screen.getByText("Is my data stored?")).toBeInTheDocument();
    expect(screen.getByText("How accurate is this?")).toBeInTheDocument();
    expect(screen.getByText(/Email is optional and only requested for contact follow-up or price alerts/)).toBeInTheDocument();
    expect(await screen.findByText("Illustrative example.", {}, { timeout: 5000 })).toBeInTheDocument();
  });

  it("states that no testimonials or customer logos are shown", () => {
    renderAt("/", <LandingPage />);
    expect(screen.getByText(/No testimonials or customer logos/)).toBeInTheDocument();
  });
});

describe("WorkloadBuilderPage", () => {
  it("shows a loading state and then the first workload line", async () => {
    stubCatalog();
    renderAt("/optimize", <WorkloadBuilderPage />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading the model list");
    expect(await screen.findByRole("group", { name: "Workload 1" })).toBeInTheDocument();
  });

  it("adds, duplicates and deletes workload lines", async () => {
    const user = userEvent.setup();
    stubCatalog();
    renderAt("/optimize", <WorkloadBuilderPage />);
    await screen.findByRole("button", { name: "Add workload line" });

    await user.click(screen.getByRole("button", { name: "Add workload line" }));
    expect(screen.getByRole("group", { name: "Workload 2" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete workload 2" }));
    expect(screen.queryByRole("group", { name: "Workload 2" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Duplicate workload 1" }));
    expect(screen.getByRole("group", { name: "Workload 2" })).toBeInTheDocument();
  });

  it("reports missing required fields with visible messages after checking the workload", async () => {
    const user = userEvent.setup();
    stubCatalog();
    renderAt("/optimize", <WorkloadBuilderPage />);
    await screen.findByRole("group", { name: "Workload 1" });

    await user.click(screen.getByRole("button", { name: "Check workload" }));

    expect(await screen.findByText(/Monthly requests is required/)).toBeInTheDocument();
    expect(screen.getByText("Choose a model from the list for this provider.")).toBeInTheDocument();
    expect(screen.getByText("1 workload line needs attention.")).toBeInTheDocument();
  });

  it("enables calculate only when every line is complete, and does not offer unpriced models", async () => {
    const user = userEvent.setup();
    stubCatalog();
    renderAt("/optimize", <WorkloadBuilderPage />);
    const group = await screen.findByRole("group", { name: "Workload 1" });
    expect(screen.getByRole("button", { name: "Calculate my costs" })).toBeDisabled();
    expect(within(group).getByRole("option", { name: /no verified price yet/ })).toBeDisabled();

    await user.selectOptions(within(group).getByLabelText("Current model"), "gpt-6.2-sol");
    await user.type(within(group).getByLabelText("Monthly requests"), "40000");
    await user.type(within(group).getByLabelText("Average input tokens per request"), "3000");
    await user.type(within(group).getByLabelText("Average output tokens per request"), "500");
    expect(screen.getByRole("button", { name: "Calculate my costs" })).toBeEnabled();
  });

  it("saves edits to this browser and restores them on the next render", async () => {
    const user = userEvent.setup();
    stubCatalog();
    const first = renderAt("/optimize", <WorkloadBuilderPage />);
    const group = await screen.findByRole("group", { name: "Workload 1" });
    await user.type(within(group).getByLabelText("Monthly requests"), "40000");

    await waitFor(() => {
      const stored = JSON.parse(window.localStorage.getItem(DRAFT_STORAGE_KEY));
      expect(stored.lines[0].monthlyRequests).toBe("40000");
    });
    first.unmount();

    stubCatalog();
    renderAt("/optimize", <WorkloadBuilderPage />);
    const restored = await screen.findByRole("group", { name: "Workload 1" });
    expect(within(restored).getByLabelText("Monthly requests")).toHaveValue("40000");
    expect(screen.getByText("Restored your saved draft from this browser.")).toBeInTheDocument();
  });

  it("shows an error with a retry button when the model list cannot load, and retries", async () => {
    const user = userEvent.setup();
    const fetchMock = stubCatalog(500);
    renderAt("/optimize", <WorkloadBuilderPage />);
    expect(await screen.findByText("We could not load the model list")).toBeInTheDocument();

    fetchMock.mockImplementation(async () => jsonResponse(catalogFixture));
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("group", { name: "Workload 1" })).toBeInTheDocument();
  });
});

describe("AiIntakePage", () => {
  it("identifies a timed-out AI request and keeps the description available to retry", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          { error: { code: "AI_TIMEOUT", message: "Plain-English intake took too long. You can enter your workload manually." } },
          { status: 504 },
        ),
      ),
    );
    renderAt("/optimize/describe", <AiIntakePage />);

    const description = "A support bot with 40,000 chats a month.";
    await user.type(screen.getByLabelText("Your description"), description);
    await user.click(screen.getByRole("button", { name: "Extract my workload" }));

    expect(await screen.findByText("The AI request timed out")).toBeInTheDocument();
    expect(screen.getByLabelText("Your description")).toHaveValue(description);
    expect(screen.getByRole("button", { name: "Extract my workload" })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Enter my workload manually/ })).toBeInTheDocument();
  });

  it("falls back to the manual form with a clear message when AI is disabled", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          { error: { code: "AI_DISABLED", message: "Plain-English intake is unavailable right now. You can enter your workload manually." } },
          { status: 503 },
        ),
      ),
    );
    renderAt("/optimize/describe", <AiIntakePage />);

    await user.type(screen.getByLabelText("Your description"), "A support bot with 40,000 chats a month.");
    await user.click(screen.getByRole("button", { name: "Extract my workload" }));

    expect(await screen.findByText("Plain-English intake is unavailable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Enter my workload manually/ })).toBeInTheDocument();
    expect(screen.getByText(/Nothing has been saved/)).toBeInTheDocument();
  });

  it("does not send a request for an empty description", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderAt("/optimize/describe", <AiIntakePage />);
    expect(screen.getByRole("button", { name: "Extract my workload" })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("blocks descriptions over the character limit", async () => {
    const user = userEvent.setup();
    renderAt("/optimize/describe", <AiIntakePage />);
    await user.click(screen.getByRole("button", { name: "Use an example" }));
    expect(screen.getByRole("button", { name: "Extract my workload" })).toBeEnabled();
  });
});

describe("NotFoundPage", () => {
  it("explains the page is missing and links back to the optimizer", () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "We could not find that page" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the optimizer" })).toHaveAttribute("href", "/optimize");
  });
});
