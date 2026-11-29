import { useEffect, useState } from "react";
import type { Priority, Role, Status } from "@/lib/types";

const IST = "Asia/Kolkata";

// Presentation-only formatting (IST). Business dates are anchored server-side.
export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: IST,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    timeZone: IST,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function useIstClock(): string {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now.toLocaleTimeString("en-IN", { timeZone: IST, hour12: true });
}

export const STATUS_LABELS: Record<Status, string> = {
  pending: "Pending",
  assigned: "Assigned",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const ROLE_LABELS: Record<Role, string> = {
  employee: "Employee",
  maintenance_staff: "Maintenance Staff",
  admin: "Admin / Supervisor",
};

export const STATUS_FLOW: Status[] = ["pending", "assigned", "in_progress", "completed"];

export const SUBSTATIONS = [
  "400 kV Bawana Substation",
  "400 kV Maharani Bagh Substation",
  "400 kV Bamnauli Substation",
  "400 kV Mundka Substation",
  "220 kV Pragati Power Substation",
  "220 kV Lodhi Road Substation",
  "220 kV Sarita Vihar Substation",
  "220 kV Wazirpur Substation",
  "220 kV Ridge Valley Substation",
  "220 kV Okhla Substation",
  "220 kV Kashmere Gate Substation",
];

export const EQUIPMENT_TYPES = [
  "Power Transformer (PTR)",
  "Gas Insulated Switchgear (GIS)",
  "Circuit Breaker (SF6)",
  "Current Transformer (CT / PT)",
  "Transmission Line Tower (400kV / 220kV)",
  "Bus Reactor / Shunt Reactor",
  "Battery Bank & DC Distribution",
  "SCADA / RTU Telemetry Unit",
];

export const DEPARTMENTS = [
  "O&M Division-I",
  "O&M Division-II",
  "Transmission Line Division",
  "SCADA & Communications",
  "Substation O&M",
  "Maintenance Crew A",
  "Maintenance Crew B",
  "Stores & Materials",
];
