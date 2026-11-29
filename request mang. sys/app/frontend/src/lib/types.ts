// Hand-written mirrors of the Pydantic models in backend/models/ — keep both sides in
// sync in the same edit; nothing infers across the HTTP boundary.
export type Role = "employee" | "maintenance_staff" | "admin";
export type Priority = "low" | "medium" | "high";
export type Status = "pending" | "assigned" | "in_progress" | "completed" | "cancelled";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  created_at: string;
}

export interface MaintenanceRequest {
  id: string;
  request_code: string;
  title: string;
  description: string;
  location: string;
  equipment: string;
  priority: Priority;
  status: Status;
  created_by: string;
  created_by_name: string;
  assigned_to: string | null;
  assigned_to_name: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface RequestUpdate {
  id: string;
  request_id: string;
  updated_by: string;
  updated_by_name: string;
  old_status: Status | null;
  new_status: Status;
  remarks: string;
  created_at: string;
}

export interface DashboardStats {
  total: number;
  pending: number;
  assigned: number;
  in_progress: number;
  completed: number;
  cancelled: number;
  high_priority: number;
  priority_open: Record<string, number>;
  recent_requests: MaintenanceRequest[];
  generated_at: string;
}

export interface HistoryEntry {
  id: string;
  request_id: string;
  request_code: string;
  request_title: string;
  updated_by: string;
  updated_by_name: string;
  old_status: Status | null;
  new_status: Status;
  remarks: string;
  created_at: string;
}
