import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { ClientConfigError, loadClientConfig } from "./config/env.js";
import "./index.css";

function renderConfigError(message) {
  const root = document.getElementById("root");
  root.textContent = message;
  root.setAttribute("role", "alert");
  root.style.padding = "2rem";
  root.style.fontFamily = "system-ui, sans-serif";
}

try {
  loadClientConfig();
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
} catch (error) {
  // Shows the config problem without printing any values.
  renderConfigError(error instanceof ClientConfigError ? error.message : "The app failed to start.");
}
