import { useQuery } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import type { User } from "@/lib/types";

const fetchMe = () => apiGet<User>("/auth/me");

export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: fetchMe, retry: false, staleTime: 60_000 });
}

// Call after a successful login/register — the httpOnly cookie is now set, so refresh
// every cache (notably ["me"]) before navigating into the app shell.
export async function beginSession() {
  await queryClient.invalidateQueries();
}

// Every sign-out control routes through here: clears the server cookie AND the cache,
// so the next login on this browser never renders the previous account's data.
export async function endSession() {
  try {
    await apiPost("/auth/logout");
  } finally {
    queryClient.clear();
  }
}
