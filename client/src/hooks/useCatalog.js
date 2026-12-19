import { useCallback, useEffect, useState } from "react";
import { fetchCatalog } from "../services/meterlineApi.js";

const LOADING = Object.freeze({ status: "loading", data: null, error: null });

/**
 * Loads the model catalog. Retry bumps an attempt counter, so every load (including the
 * first) runs from the same effect and all state updates happen in promise callbacks.
 */
export function useCatalog() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(LOADING);

  useEffect(() => {
    const controller = new AbortController();
    fetchCatalog({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setState({ status: "ready", data, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState({ status: "error", data: null, error });
        }
      });
    return () => controller.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState(LOADING);
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, retry };
}
