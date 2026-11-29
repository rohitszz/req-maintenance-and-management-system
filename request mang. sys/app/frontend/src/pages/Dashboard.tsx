import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, ChevronRight, ClipboardList, Inbox, Plus, UserCheck, Wrench } from "lucide-react";
import { apiGet } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import type { DashboardStats } from "@/lib/types";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const KPIS: {
  key: "total" | "pending" | "assigned" | "in_progress" | "completed" | "high_priority";
  label: string;
  icon: typeof ClipboardList;
  accent: string;
  testid: string;
  pulse?: boolean;
}[] = [
  { key: "total", label: "Total Requests", icon: ClipboardList, accent: "bg-slate-100 text-slate-600", testid: "stat-card-total" },
  { key: "pending", label: "Pending Review", icon: Inbox, accent: "bg-amber-100 text-amber-700", testid: "stat-card-pending" },
  { key: "assigned", label: "Assigned", icon: UserCheck, accent: "bg-blue-100 text-blue-700", testid: "stat-card-assigned" },
  { key: "in_progress", label: "In Progress", icon: Wrench, accent: "bg-green-100 text-green-700", testid: "stat-card-in-progress" },
  { key: "completed", label: "Completed", icon: CheckCircle2, accent: "bg-slate-200 text-slate-700", testid: "stat-card-completed" },
  { key: "high_priority", label: "High Priority (Open)", icon: AlertTriangle, accent: "bg-red-100 text-red-700", testid: "stat-card-high-priority", pulse: true },
];

const STATUS_COLORS: Record<string, string> = {
  pending: "#F59E0B",
  assigned: "#3B82F6",
  in_progress: "#22C55E",
  completed: "#64748B",
};

export default function Dashboard() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => apiGet<DashboardStats>("/dashboard/stats"),
  });

  const statusData = data
    ? (["pending", "assigned", "in_progress", "completed"] as const).map((s) => ({
        key: s,
        label: s === "in_progress" ? "In Progress" : s.charAt(0).toUpperCase() + s.slice(1),
        value: data[s],
        color: STATUS_COLORS[s],
      }))
    : [];
  const priorityOpen = data
    ? (["high", "medium", "low"] as const).map((p) => ({ p, count: data.priority_open?.[p] ?? 0 }))
    : [];
  const maxPriority = Math.max(1, ...priorityOpen.map((x) => x.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight" data-testid="dashboard-heading">Operations Dashboard</h1>
          <p className="text-sm text-muted-foreground">Maintenance activity across the DTL 400/220 kV network.</p>
        </div>
        <Link to="/requests/new" data-testid="dashboard-new-request-button" className={buttonVariants()}>
          <Plus className="mr-1.5 h-4 w-4" /> New Request
        </Link>
      </div>

      {isError && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900" data-testid="dashboard-error-strip">
          Live dashboard data unavailable — check the backend connection. Static parts of the console still work.
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {KPIS.map((k) => (
          <Card key={k.key} data-testid={k.testid} className="transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md">
            <CardContent className="p-5">
              <div className={cn("flex h-9 w-9 items-center justify-center rounded-md", k.accent, k.pulse && "signal-pulse")}>
                <k.icon className="h-4.5 w-4.5" />
              </div>
              {isPending ? (
                <div className="mt-3 h-8 w-12 animate-pulse rounded bg-slate-200" />
              ) : (
                <p className="mt-3 font-mono text-3xl font-semibold tracking-tight">{data?.[k.key] ?? 0}</p>
              )}
              <p className="mt-1 text-xs text-muted-foreground">{k.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Status mix */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-heading text-base">Status mix</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isPending
              ? <div className="h-40 animate-pulse rounded bg-slate-100" />
              : statusData.map((s) => (
                  <div key={s.key} className="flex items-center gap-3" data-testid={`status-mix-${s.key}`}>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                    <span className="w-24 text-sm text-muted-foreground">{s.label}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${data && data.total ? (s.value / data.total) * 100 : 0}%`, background: s.color }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono text-sm">{s.value}</span>
                  </div>
                ))}
          </CardContent>
        </Card>

        {/* Open priority split */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="font-heading text-base">Open by priority</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isPending
              ? <div className="h-40 animate-pulse rounded bg-slate-100" />
              : priorityOpen.map(({ p, count }) => (
                  <div key={p} data-testid={`priority-open-${p}`}>
                    <div className="mb-1 flex items-center justify-between">
                      <PriorityBadge priority={p} small />
                      <span className="font-mono text-sm">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn("h-full rounded-full transition-all duration-500", p === "high" ? "bg-red-500" : p === "medium" ? "bg-amber-500" : "bg-indigo-400")}
                        style={{ width: `${(count / maxPriority) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
          </CardContent>
        </Card>

        {/* Recent feed */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="font-heading text-base">Recent requests</CardTitle>
            <Link to="/requests" data-testid="dashboard-view-all-link" className="text-xs font-medium text-orange-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {isPending && <div className="h-44 animate-pulse rounded bg-slate-100" />}
            {!isPending && (data?.recent_requests?.length ?? 0) === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground" data-testid="recent-empty">No requests yet — raise the first one.</p>
            )}
            {data?.recent_requests?.map((r) => (
              <Link
                key={r.id}
                to={`/requests/${r.id}`}
                data-testid="recent-request-item"
                className="flex items-center gap-3 rounded-md border border-transparent px-2 py-2 transition-colors hover:border-slate-200 hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.title}</p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">{r.request_code} · {fmtDateTime(r.created_at)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <PriorityBadge priority={r.priority} small />
                  <StatusBadge status={r.status} small />
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
