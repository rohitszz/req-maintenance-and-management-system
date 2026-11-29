import { Fragment, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Check, CircleUserRound, MapPin, Pencil, Wrench, Zap } from "lucide-react";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/errors";
import { STATUS_FLOW, STATUS_LABELS, fmtDateTime } from "@/lib/format";
import { invalidateRequestCaches } from "@/lib/queryClient";
import { useMe } from "@/lib/session";
import type { MaintenanceRequest, RequestUpdate, Status, User } from "@/lib/types";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { EMPTY_REQUEST_FORM, RequestFields, isRequestFormValid, type RequestFormValue } from "@/components/RequestFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const DOT_COLOR: Record<Status, string> = {
  pending: "bg-amber-500",
  assigned: "bg-blue-500",
  in_progress: "bg-green-500",
  completed: "bg-slate-400",
  cancelled: "bg-red-500",
};

function WorkflowStepper({ status }: { status: Status }) {
  if (status === "cancelled") {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700" data-testid="workflow-cancelled-note">
        This request was cancelled — no further workflow actions are available.
      </div>
    );
  }
  const idx = STATUS_FLOW.indexOf(status);
  return (
    <div className="flex items-center gap-2" data-testid="workflow-stepper">
      {STATUS_FLOW.map((s, i) => (
        <Fragment key={s}>
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold",
                i < idx
                  ? "border-green-500 bg-green-500 text-white"
                  : i === idx
                    ? "border-orange-500 bg-orange-500 text-white"
                    : "border-slate-300 bg-white text-slate-400",
              )}
            >
              {i < idx ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={cn("hidden text-xs sm:block", i <= idx ? "font-medium" : "text-muted-foreground")}>
              {STATUS_LABELS[s]}
            </span>
          </div>
          {i < STATUS_FLOW.length - 1 && (
            <div className={cn("h-0.5 min-w-4 flex-1", i < idx ? "bg-green-500" : "bg-slate-200")} />
          )}
        </Fragment>
      ))}
    </div>
  );
}

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: user } = useMe();
  const { data: req, isPending, isError } = useQuery({
    queryKey: ["request", id],
    queryFn: () => apiGet<MaintenanceRequest>(`/requests/${id}`),
    enabled: !!id,
  });
  const { data: updates } = useQuery({
    queryKey: ["request-updates", id],
    queryFn: () => apiGet<RequestUpdate[]>(`/requests/${id}/updates`),
    enabled: !!id,
  });

  const isAdmin = user?.role === "admin";
  const isAssignee = !!req && !!user && req.assigned_to === user.id;
  const isCreator = !!req && !!user && req.created_by === user.id;
  const canEdit = !!req && !!user && (isAdmin || (isCreator && req.status === "pending"));
  const canCancel = !!req && !!user && (isAdmin || (isCreator && (req.status === "pending" || req.status === "assigned")));
  const canStatus = !!req && (isAdmin || isAssignee) && req.status !== "pending" && !["completed", "cancelled"].includes(req.status);
  const canRemark = !!req && !!user && (isAdmin || isCreator || isAssignee);

  const [techId, setTechId] = useState("");
  const [remark, setRemark] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<RequestFormValue>(EMPTY_REQUEST_FORM);

  const { data: techs } = useQuery({
    queryKey: ["technicians"],
    queryFn: () => apiGet<User[]>("/users?role=maintenance_staff"),
    enabled: isAdmin,
  });

  const onError = (err: unknown) => toast.error(apiErrorMessage(err));

  const assign = useMutation({
    mutationFn: () => apiPost<MaintenanceRequest>(`/requests/${id}/assign`, { assigned_to: techId }),
    onSuccess: (updated) => {
      invalidateRequestCaches();
      setTechId("");
      toast.success(`Assigned to ${updated.assigned_to_name}`);
    },
    onError,
  });
  const statusMutation = useMutation({
    mutationFn: (next: Status) => apiPost<MaintenanceRequest>(`/requests/${id}/status`, { status: next, remarks: "" }),
    onSuccess: (updated) => {
      invalidateRequestCaches();
      toast.success(`Status updated to ${STATUS_LABELS[updated.status]}`);
    },
    onError,
  });
  const cancel = useMutation({
    mutationFn: () => apiPost<MaintenanceRequest>(`/requests/${id}/cancel`, { remarks: "" }),
    onSuccess: () => {
      invalidateRequestCaches();
      toast.success("Request cancelled");
    },
    onError,
  });
  const edit = useMutation({
    mutationFn: (body: RequestFormValue) => apiPatch<MaintenanceRequest>(`/requests/${id}`, body),
    onSuccess: () => {
      invalidateRequestCaches();
      setEditOpen(false);
      toast.success("Request details updated");
    },
    onError,
  });
  const addRemark = useMutation({
    mutationFn: () => apiPost<RequestUpdate>(`/requests/${id}/remarks`, { remarks: remark.trim() }),
    onSuccess: () => {
      invalidateRequestCaches();
      setRemark("");
      toast.success("Remark added to history");
    },
    onError,
  });

  if (isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center" data-testid="request-detail-loading">
        <Zap className="h-8 w-8 animate-pulse text-orange-600" />
      </div>
    );
  }
  if (isError || !req) {
    return (
      <div className="space-y-4" data-testid="request-detail-missing">
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This request is unavailable — it may not exist or the backend is unreachable.
        </div>
        <Link to="/requests" data-testid="request-detail-back-link" className="text-sm font-medium text-orange-600 hover:underline">
          <ArrowLeft className="mr-1 inline h-4 w-4" /> Back to all requests
        </Link>
      </div>
    );
  }

  const openEdit = () => {
    setEditForm({
      title: req.title,
      description: req.description,
      location: req.location,
      equipment: req.equipment,
      priority: req.priority,
    });
    setEditOpen(true);
  };

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/requests"
          data-testid="request-detail-back-button"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> All requests
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded border bg-slate-100 px-2 py-0.5 font-mono text-xs" data-testid="request-detail-code">{req.request_code}</span>
          <StatusBadge status={req.status} />
          <PriorityBadge priority={req.priority} />
        </div>
        <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight" data-testid="request-detail-title">{req.title}</h1>
      </div>

      <Card>
        <CardContent className="p-5">
          <WorkflowStepper status={req.status} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Details + meta */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="font-heading text-base">Request details</CardTitle>
            {canEdit && (
              <Button variant="outline" size="sm" onClick={openEdit} data-testid="request-edit-button">
                <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed" data-testid="request-detail-description">{req.description}</p>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p data-testid="request-detail-location">{req.location}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Zap className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-muted-foreground">Equipment</p>
                  <p data-testid="request-detail-equipment">{req.equipment}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CircleUserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-muted-foreground">Raised by</p>
                  <p data-testid="request-detail-created-by">{req.created_by_name} · {fmtDateTime(req.created_at)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs text-muted-foreground">Assigned technician</p>
                  <p data-testid="request-detail-assigned-to">{req.assigned_to_name ?? "Unassigned"}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Completed at</p>
                <p className="font-mono text-xs" data-testid="request-detail-completed-at">{fmtDateTime(req.completed_at)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="space-y-4">
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base">{req.assigned_to ? "Reassign" : "Assign technician"}</CardTitle>
                <CardDescription>Supervisor action — pick a crew member.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3" data-testid="assign-card">
                <Select value={techId} onValueChange={(v: string) => setTechId(v)}>
                  <SelectTrigger data-testid="assign-technician-select" className="w-full">
                    <SelectValue>{techId ? techs?.find((t) => t.id === techId)?.name : "Select technician…"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent data-testid="assign-technician-options">
                    {(techs ?? []).map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name} · {t.department}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {req.assigned_to && (
                  <p className="text-xs text-muted-foreground" data-testid="assign-current">
                    Currently: <span className="font-medium text-foreground">{req.assigned_to_name}</span>
                  </p>
                )}
                <Button
                  className="w-full"
                  disabled={!techId || assign.isPending}
                  onClick={() => assign.mutate()}
                  data-testid="assign-technician-button"
                >
                  {assign.isPending ? "Assigning…" : req.assigned_to ? "Reassign technician" : "Assign technician"}
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-base">Workflow actions</CardTitle>
              <CardDescription>
                {req.status === "pending" && "Waiting for supervisor assignment."}
                {req.status === "assigned" && "Crew can start work on site."}
                {req.status === "in_progress" && "Mark completed once the bay is restored."}
                {["completed", "cancelled"].includes(req.status) && "This request is closed."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2" data-testid="workflow-actions">
              {req.status === "assigned" && canStatus && (
                <Button className="w-full" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate("in_progress")} data-testid="status-action-start-work">
                  Start work
                </Button>
              )}
              {req.status === "in_progress" && canStatus && (
                <Button className="w-full" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate("completed")} data-testid="status-action-complete">
                  Mark completed
                </Button>
              )}
              {req.status === "pending" && !isAdmin && (
                <p className="text-sm text-muted-foreground" data-testid="workflow-waiting-note">Only the supervisor can assign this request.</p>
              )}
              {canCancel && (
                <Button variant="outline" className="w-full border-red-200 text-red-700 hover:bg-red-50" disabled={cancel.isPending} onClick={() => cancel.mutate()} data-testid="request-cancel-button">
                  Cancel request
                </Button>
              )}
            </CardContent>
          </Card>

          {canRemark && (
            <Card>
              <CardHeader>
                <CardTitle className="font-heading text-base">Add remark</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  rows={3}
                  data-testid="remark-input"
                  placeholder="e.g. Replaced SF6 gas bottle, pressure nominal."
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                />
                <Button
                  className="w-full"
                  disabled={remark.trim().length < 2 || addRemark.isPending}
                  onClick={() => addRemark.mutate()}
                  data-testid="remark-submit-button"
                >
                  {addRemark.isPending ? "Saving…" : "Save remark"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base">Maintenance history</CardTitle>
          <CardDescription>Every status change and remark, oldest first.</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="relative space-y-6 border-l-2 border-slate-200 pl-6" data-testid="request-timeline">
            {(updates ?? []).map((u) => (
              <li key={u.id} className="relative" data-testid="timeline-item">
                <span className={cn("absolute -left-[31px] top-1 h-3 w-3 rounded-full ring-4 ring-white", DOT_COLOR[u.new_status] ?? "bg-slate-400")} />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium" data-testid="timeline-actor">{u.updated_by_name}</p>
                  {u.old_status !== u.new_status ? (
                    <p className="text-sm text-muted-foreground" data-testid="timeline-transition">
                      {u.old_status ? `${STATUS_LABELS[u.old_status]} → ` : ""}
                      {STATUS_LABELS[u.new_status]}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">remark</p>
                  )}
                  <span className="font-mono text-[11px] text-muted-foreground">{fmtDateTime(u.created_at)}</span>
                </div>
                {u.remarks && <p className="mt-1 text-sm italic text-slate-600" data-testid="timeline-remarks">“{u.remarks}”</p>}
              </li>
            ))}
            {(updates ?? []).length === 0 && <li className="text-sm text-muted-foreground">No history recorded yet.</li>}
          </ol>
        </CardContent>
      </Card>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg" data-testid="request-edit-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading">Edit request {req.request_code}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            data-testid="request-edit-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (isRequestFormValid(editForm)) edit.mutate(editForm);
            }}
          >
            <RequestFields value={editForm} onChange={setEditForm} idPrefix="edit" />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)} data-testid="request-edit-cancel-button">Cancel</Button>
              <Button type="submit" disabled={!isRequestFormValid(editForm) || edit.isPending} data-testid="request-edit-save-button">
                {edit.isPending ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
