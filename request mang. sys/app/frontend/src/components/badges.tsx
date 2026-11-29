import { Badge } from "@/components/ui/badge";
import { PRIORITY_LABELS, ROLE_LABELS, STATUS_LABELS } from "@/lib/format";
import type { Priority, Role, Status } from "@/lib/types";

const STATUS_CLASSES: Record<Status, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  assigned: "border-blue-200 bg-blue-50 text-blue-800",
  in_progress: "border-green-200 bg-green-50 text-green-800",
  completed: "border-slate-200 bg-slate-100 text-slate-700",
  cancelled: "border-red-200 bg-red-50 text-red-700",
};

const STATUS_DOT: Record<Status, string> = {
  pending: "bg-amber-500",
  assigned: "bg-blue-500",
  in_progress: "bg-green-500",
  completed: "bg-slate-400",
  cancelled: "bg-red-500",
};

export function StatusBadge({ status, small = false }: { status: Status; small?: boolean }) {
  return (
    <Badge
      variant="outline"
      className={`${STATUS_CLASSES[status]} gap-1.5 ${small ? "px-1.5 py-0 text-[11px]" : ""}`}
      data-testid={`status-badge-${status}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
      {STATUS_LABELS[status]}
    </Badge>
  );
}

const PRIORITY_CLASSES: Record<Priority, string> = {
  high: "border-red-200 bg-red-100 text-red-800",
  medium: "border-amber-200 bg-amber-100 text-amber-800",
  low: "border-indigo-200 bg-indigo-100 text-indigo-800",
};

export function PriorityBadge({ priority, small = false }: { priority: Priority; small?: boolean }) {
  return (
    <Badge
      variant="outline"
      className={`${PRIORITY_CLASSES[priority]} ${small ? "px-1.5 py-0 text-[11px]" : ""}`}
      data-testid={`priority-badge-${priority}`}
    >
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}

const ROLE_CLASSES: Record<Role, string> = {
  admin: "border-amber-300 bg-amber-100 text-amber-900",
  maintenance_staff: "border-blue-200 bg-blue-100 text-blue-900",
  employee: "border-slate-300 bg-slate-100 text-slate-700",
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <Badge variant="outline" className={ROLE_CLASSES[role]} data-testid={`role-badge-${role}`}>
      {ROLE_LABELS[role]}
    </Badge>
  );
}
