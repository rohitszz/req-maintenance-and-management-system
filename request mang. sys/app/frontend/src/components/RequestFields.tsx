import { EQUIPMENT_TYPES, PRIORITY_LABELS, SUBSTATIONS } from "@/lib/format";
import type { Priority } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface RequestFormValue {
  title: string;
  description: string;
  location: string;
  equipment: string;
  priority: Priority;
}

export const EMPTY_REQUEST_FORM: RequestFormValue = {
  title: "",
  description: "",
  location: SUBSTATIONS[0],
  equipment: EQUIPMENT_TYPES[0],
  priority: "medium",
};

export function isRequestFormValid(v: RequestFormValue): boolean {
  return v.title.trim().length >= 5 && v.description.trim().length >= 10 && v.location.trim().length >= 2;
}

// Shared field set for the create page and the edit dialog.
export function RequestFields({
  value,
  onChange,
  idPrefix,
}: {
  value: RequestFormValue;
  onChange: (v: RequestFormValue) => void;
  idPrefix: string;
}) {
  const set = (patch: Partial<RequestFormValue>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-title`}>Issue title</Label>
        <Input
          id={`${idPrefix}-title`}
          data-testid="request-title-input"
          placeholder="e.g. SF6 gas pressure low — Bay-2 breaker"
          value={value.title}
          onChange={(e) => set({ title: e.target.value })}
        />
        <p className="text-xs text-muted-foreground">Minimum 5 characters.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Substation / location</Label>
          <Select value={value.location} onValueChange={(v: string) => set({ location: v })}>
            <SelectTrigger data-testid="request-location-select" className="w-full">
              <SelectValue>{value.location || "Select substation"}</SelectValue>
            </SelectTrigger>
            <SelectContent data-testid="request-location-options">
              {SUBSTATIONS.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Equipment category</Label>
          <Select value={value.equipment} onValueChange={(v: string) => set({ equipment: v })}>
            <SelectTrigger data-testid="request-equipment-select" className="w-full">
              <SelectValue>{value.equipment}</SelectValue>
            </SelectTrigger>
            <SelectContent data-testid="request-equipment-options">
              {EQUIPMENT_TYPES.map((e) => (
                <SelectItem key={e} value={e}>{e}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Priority</Label>
        <div className="flex gap-2">
          {(["low", "medium", "high"] as Priority[]).map((p) => (
            <Button
              key={p}
              type="button"
              variant={value.priority === p ? "default" : "outline"}
              size="sm"
              data-testid={`request-priority-${p}`}
              onClick={() => set({ priority: p })}
              className={cn(p === "high" && value.priority === p && "bg-red-600 hover:bg-red-700")}
            >
              {PRIORITY_LABELS[p]}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-description`}>Description</Label>
        <Textarea
          id={`${idPrefix}-description`}
          data-testid="request-description-textarea"
          rows={5}
          placeholder="Describe the fault, the bay/feeder affected, and anything the crew should know."
          value={value.description}
          onChange={(e) => set({ description: e.target.value })}
        />
        <p className="text-xs text-muted-foreground">Minimum 10 characters.</p>
      </div>
    </div>
  );
}
