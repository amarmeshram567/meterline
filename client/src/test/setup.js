import "@testing-library/jest-dom/vitest";
import axios from "axios";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// Page tests stub fetch, so use Axios' fetch adapter in the test environment.
axios.defaults.adapter = "fetch";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});
