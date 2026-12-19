import { useContext } from "react";
import { WorkloadDraftContext } from "../context/workloadDraftStore.js";

export function useWorkloadDraft() {
  const context = useContext(WorkloadDraftContext);
  if (!context) {
    throw new Error("useWorkloadDraft must be used inside WorkloadDraftProvider.");
  }
  return context;
}
