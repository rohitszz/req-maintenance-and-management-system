import { useDeferredValue, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, SearchX } from "lucide-react";
import { apiGet } from "@/lib/api";
import { PRIORITY_LABELS, STATUS_LABELS, fmtDateTime } from "@/lib/format";
import type { MaintenanceRequest } from "@/lib/types";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const STATUS_TABS = ["all", "pending", "assigned", "in_progress", "completed", "cancelled"] as const;

export default function Requests() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [status, setStatus] = useState<string>("all");
  const [priority, setPriority] = useState<string>("all");
  const [scope, setScope] = useState<string>("all");

  const params = new URLSearchParams();
  if (dq.trim()) params.set("q", dq.trim());
  if (status !== "all") params.set("status", status);
  if (priority !== "all") params.set("priority", priority);
  if (scope !== "all") params.set("scope", scope);
  const qs = params.toString();

  const { data, isPending, isError } = useQuery({
    queryKey: ["requests", dq, status, priority, scope],
    queryFn: () => apiGet<MaintenanceRequest[]>(`/requests${qs ? `?${qs}` : ""}`),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight" data-testid="requests-heading">Maintenance Requests</h1>
          <p className="text-sm text-muted-foreground">Search, filter and open any request on the network.</p>
        </div>
        <p className="font-mono text-xs text-muted-foreground" data-testid="requests-count">
          {isPending ? "…" : `${data?.length ?? 0} result(s)`}
        </p>
      </div>

      {isError && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900" data-testid="requests-error-strip">
          Live request data unavailable — check the backend connection.
        </div>
      )}

      {/* Filters */}
      <div className="space-y-3 rounded-lg border bg-white p-4">
        <Tabs value={status} onValueChange={(v: string) => setStatus(v)}>
          <TabsList data-testid="requests-status-tabs" className="flex-wrap">
            {STATUS_TABS.map((t) => (
              <TabsTrigger key={t} value={t} data-testid={`status-tab-${t}`}>
                {t === "all" ? "All" : STATUS_LABELS[t]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="requests-search">Search</Label>
            <Input
              id="requests-search"
              data-testid="requests-search-input"
              placeholder="Title, code, location…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={(v: string) => setPriority(v)}>
              <SelectTrigger data-testid="requests-priority-filter" className="w-full">
                <SelectValue>{priority === "all" ? "All priorities" : PRIORITY_LABELS[priority as keyof typeof PRIORITY_LABELS]}</SelectValue>
              </SelectTrigger>
              <SelectContent data-testid="requests-priority-options">
                <SelectItem value="all">All priorities</SelectItem>
                {(["high", "medium", "low"] as const).map((p) => (
                  <SelectItem key={p} value={p}>{PRIORITY_LABELS[p]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Scope</Label>
            <Select value={scope} onValueChange={(v: string) => setScope(v)}>
              <SelectTrigger data-testid="requests-scope-filter" className="w-full">
                <SelectValue>{scope === "all" ? "All requests" : scope === "mine" ? "Created by me" : "Assigned to me"}</SelectValue>
              </SelectTrigger>
              <SelectContent data-testid="requests-scope-options">
                <SelectItem value="all">All requests</SelectItem>
                <SelectItem value="mine">Created by me</SelectItem>
                <SelectItem value="assigned">Assigned to me</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-white" data-testid="requests-table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-36">Code</TableHead>
              <TableHead>Title / Location</TableHead>
              <TableHead className="w-24">Priority</TableHead>
              <TableHead className="w-32">Status</TableHead>
              <TableHead className="w-40">Assigned To</TableHead>
              <TableHead className="w-44">Created</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending && (
              <TableRow>
                <TableCell colSpan={7}>
                  <div className="my-2 h-8 animate-pulse rounded bg-slate-100" />
                </TableCell>
              </TableRow>
            )}
            {!isPending && (data?.length ?? 0) === 0 && (
              <TableRow>
                <TableCell colSpan={7}>
                  <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground" data-testid="requests-empty">
                    <SearchX className="h-6 w-6" />
                    <p className="text-sm">No requests match the current filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
            {data?.map((r) => (
              <TableRow
                key={r.id}
                data-testid={`request-row-${r.request_code}`}
                className="cursor-pointer"
                onClick={() => navigate(`/requests/${r.id}`)}
              >
                <TableCell className="font-mono text-xs">{r.request_code}</TableCell>
                <TableCell>
                  <p className="font-medium">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{r.location}</p>
                </TableCell>
                <TableCell><PriorityBadge priority={r.priority} small /></TableCell>
                <TableCell><StatusBadge status={r.status} small /></TableCell>
                <TableCell className="text-sm">{r.assigned_to_name ?? <span className="text-muted-foreground">Unassigned</span>}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{fmtDateTime(r.created_at)}</TableCell>
                <TableCell><ChevronRight className="h-4 w-4 text-slate-400" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
