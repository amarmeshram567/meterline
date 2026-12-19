import { useCallback, useEffect, useMemo, useState } from "react";
import { WorkloadDraftContext } from "./workloadDraftStore.js";
import { clearDraft, loadDraft, saveDraft } from "../features/workload/draftStorage.js";
import { MAX_LINES, createEmptyLine, duplicateLine } from "../features/workload/workloadModel.js";

/**
 * Holds the workload lines shared by the builder, the AI intake, and the review screen.
 * The draft is saved to this browser after every change. The AI extraction result is
 * kept in memory only, because it is a suggestion rather than something the user confirmed.
 */
export function WorkloadDraftProvider({ children }) {
  const [initial] = useState(loadDraft);
  const [lines, setLines] = useState(initial.lines);
  const [restoreNotice, setRestoreNotice] = useState(() => {
    if (initial.discarded) {
      return "A saved draft could not be read, so it was cleared. You can start again below.";
    }
    return initial.restored ? "Restored your saved draft from this browser." : null;
  });
  const [extraction, setExtraction] = useState(null);

  useEffect(() => {
    saveDraft(lines);
  }, [lines]);

  const addLine = useCallback(() => {
    setLines((current) => (current.length >= MAX_LINES ? current : [...current, createEmptyLine()]));
  }, []);

  const updateLine = useCallback((lineId, changes) => {
    setLines((current) => current.map((line) => (line.id === lineId ? { ...line, ...changes } : line)));
  }, []);

  const duplicate = useCallback((lineId) => {
    setLines((current) => {
      const index = current.findIndex((line) => line.id === lineId);
      if (index === -1 || current.length >= MAX_LINES) {
        return current;
      }
      const copy = duplicateLine(current[index]);
      return [...current.slice(0, index + 1), copy, ...current.slice(index + 1)];
    });
  }, []);

  const removeLine = useCallback((lineId) => {
    setLines((current) => {
      const remaining = current.filter((line) => line.id !== lineId);
      return remaining.length > 0 ? remaining : [createEmptyLine()];
    });
  }, []);

  const resetDraft = useCallback(() => {
    clearDraft();
    setLines([createEmptyLine()]);
    setRestoreNotice(null);
    setExtraction(null);
  }, []);

  const value = useMemo(
    () => ({
      lines,
      setLines,
      updateLine,
      addLine,
      duplicate,
      removeLine,
      resetDraft,
      restoreNotice,
      dismissRestoreNotice: () => setRestoreNotice(null),
      extraction,
      setExtraction,
      canAddLine: lines.length < MAX_LINES,
    }),
    [lines, updateLine, addLine, duplicate, removeLine, resetDraft, restoreNotice, extraction],
  );

  return <WorkloadDraftContext.Provider value={value}>{children}</WorkloadDraftContext.Provider>;
}
