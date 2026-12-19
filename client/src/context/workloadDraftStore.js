import { createContext } from "react";

/** The context object is created here so that the provider and the hook can live in separate files. */
export const WorkloadDraftContext = createContext(null);
