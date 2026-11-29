import { QueryClient } from "@tanstack/react-query";

// Exported so lib/session can wipe it at session boundaries — cached data outlives logout.
export const queryClient = new QueryClient();

// Every write touches the request timeline, list, dashboard counters and audit log —
// invalidate them together after any successful mutation.
export function invalidateRequestCaches() {
  for (const key of ["request", "request-updates", "requests", "dashboard-stats", "history", "technicians"]) {
    queryClient.invalidateQueries({ queryKey: [key] });
  }
}
