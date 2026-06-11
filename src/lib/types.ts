export type AppRole = "admin" | "staff";
export type AssetStatus =
  | "Active"
  | "Fault Reported"
  | "Under Maintenance"
  | "Resolved"
  | "Retired";
export type IssueStatus = "open" | "resolved";
export type MaintenanceStatus = "pending" | "in_progress" | "completed";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  photo_url?: string | null;
  created_at: string;
}

export interface Asset {
  id: string;
  asset_code: string;
  name: string;
  category: string;
  location: string;
  department: string | null;
  status: AssetStatus;
  notes: string | null;
  assigned_to: string | null;
  image: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Issue {
  id: string;
  asset_id: string;
  type: string;
  note: string | null;
  reported_by: string | null;
  status: IssueStatus;
  resolution_note: string | null;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

export interface ScanLog {
  id: string;
  asset_id: string;
  scanned_by: string | null;
  created_at: string;
}

export interface MaintenanceLog {
  id: string;
  asset_id: string;
  description: string;
  status: MaintenanceStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const ASSET_STATUSES: AssetStatus[] = [
  "Active",
  "Fault Reported",
  "Under Maintenance",
  "Resolved",
  "Retired",
];

export const ISSUE_TYPES = [
  "Won't Power On",
  "Broken Screen",
  "Network Problem",
  "Missing Parts",
  "Overheating",
  "Physical Damage",
  "Other",
];
