import { ApiError } from "@/lib/api";

// Pull a human-readable message out of a FastAPI error body (string detail or 422 list).
export function apiErrorMessage(err: unknown, fallback = "Action failed — please retry"): string {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const first = detail[0] as { msg?: string } | undefined;
      if (first?.msg) return first.msg;
    }
  }
  return fallback;
}
