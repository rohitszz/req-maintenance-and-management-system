import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiPost } from "@/lib/api";
import { apiErrorMessage } from "@/lib/errors";
import { invalidateRequestCaches } from "@/lib/queryClient";
import type { MaintenanceRequest } from "@/lib/types";
import { EMPTY_REQUEST_FORM, RequestFields, isRequestFormValid, type RequestFormValue } from "@/components/RequestFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewRequest() {
  const navigate = useNavigate();
  const [form, setForm] = useState<RequestFormValue>(EMPTY_REQUEST_FORM);

  const create = useMutation({
    mutationFn: (body: RequestFormValue) => apiPost<MaintenanceRequest>("/requests", body),
    onSuccess: async (created) => {
      invalidateRequestCaches();
      toast.success(`Request ${created.request_code} created`);
      navigate(`/requests/${created.id}`, { replace: true });
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Could not create the request")),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight" data-testid="new-request-heading">Raise a Maintenance Request</h1>
        <p className="text-sm text-muted-foreground">It lands with the supervisor as <span className="font-medium">Pending</span> for assignment.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base">Request details</CardTitle>
          <CardDescription>Be specific — the assigned crew works from this description.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-5"
            data-testid="new-request-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (isRequestFormValid(form)) create.mutate(form);
            }}
          >
            <RequestFields value={form} onChange={setForm} idPrefix="new" />
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={!isRequestFormValid(form) || create.isPending}
                data-testid="request-submit-button"
              >
                {create.isPending ? "Submitting…" : "Submit request"}
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate(-1)} data-testid="request-cancel-button">
                Cancel
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
