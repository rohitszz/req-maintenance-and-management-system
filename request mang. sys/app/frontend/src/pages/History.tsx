import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { STATUS_LABELS, fmtDateTime } from "@/lib/format";
import type { HistoryEntry } from "@/lib/types";
import { StatusBadge } from "@/components/badges";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { History as HistoryIcon } from "lucide-react";

export default function History() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["history"],
    queryFn: () => apiGet<HistoryEntry[]>("/history"),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight" data-testid="history-heading">Maintenance History</h1>
        <p className="text-sm text-muted-foreground">Chronological audit trail of every status change and remark on the network.</p>
      </div>

      {isError && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900" data-testid="history-error-strip">
          Live history data unavailable — check the backend connection.
        </div>
      )}

      <div className="rounded-lg border bg-white" data-testid="history-table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-44">When (IST)</TableHead>
              <TableHead>Request</TableHead>
              <TableHead className="w-40">Updated by</TableHead>
              <TableHead className="w-52">Change</TableHead>
              <TableHead>Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending && (
              <TableRow>
                <TableCell colSpan={5}><div className="my-2 h-8 animate-pulse rounded bg-slate-100" /></TableCell>
              </TableRow>
            )}
            {!isPending && (data?.length ?? 0) === 0 && (
              <TableRow>
                <TableCell colSpan={5}>
                  <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground" data-testid="history-empty">
                    <HistoryIcon className="h-6 w-6" />
                    <p className="text-sm">No maintenance activity recorded yet.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
            {data?.map((h) => (
              <TableRow key={h.id} data-testid={`history-row-${h.id}`}>
                <TableCell className="font-mono text-xs text-muted-foreground">{fmtDateTime(h.created_at)}</TableCell>
                <TableCell>
                  <Link to={`/requests/${h.request_id}`} className="text-sm font-medium hover:text-orange-600 hover:underline" data-testid="history-request-link">
                    {h.request_title || h.request_code}
                  </Link>
                  {h.request_code && <p className="font-mono text-[11px] text-muted-foreground">{h.request_code}</p>}
                </TableCell>
                <TableCell className="text-sm">{h.updated_by_name}</TableCell>
                <TableCell>
                  {h.old_status === h.new_status ? (
                    <span className="text-xs text-muted-foreground">Remark only</span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      {h.old_status && <StatusBadge status={h.old_status} small />}
                      {h.old_status && <span className="text-xs text-muted-foreground">→</span>}
                      <StatusBadge status={h.new_status} small />
                    </span>
                  )}
                </TableCell>
                <TableCell className="max-w-72 text-sm text-slate-600">{h.remarks}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {!isPending && data && data.length > 0 && (
        <p className="text-right font-mono text-xs text-muted-foreground" data-testid="history-count">
          Showing latest {data.length} event(s) · workflow: {STATUS_LABELS.pending} → {STATUS_LABELS.assigned} → {STATUS_LABELS.in_progress} → {STATUS_LABELS.completed}
        </p>
      )}
    </div>
  );
}
