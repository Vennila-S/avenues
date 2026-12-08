import { createContext, useContext, useMemo, useState } from "react";

// The header search box in the app shell; pages filter their own lists with it.
const WorkspaceSearchContext = createContext({ query: "", setQuery: () => {} });

export function WorkspaceSearchProvider({ children }) {
  const [query, setQuery] = useState("");
  const value = useMemo(() => ({ query, setQuery }), [query]);
  return <WorkspaceSearchContext.Provider value={value}>{children}</WorkspaceSearchContext.Provider>;
}

export function useWorkspaceSearch() {
  return useContext(WorkspaceSearchContext);
}