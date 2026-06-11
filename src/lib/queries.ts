import { supabase } from "@/integrations/supabase/client";
import type { Asset, AssetStatus, Issue, MaintenanceLog, ScanLog, Profile } from "./types";

export async function listAssets(): Promise<Asset[]> {
  const { data, error } = await supabase
    .from("assets")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Asset[];
}

export async function getAssetByCode(code: string): Promise<Asset | null> {
  const { data, error } = await supabase
    .from("assets")
    .select("*")
    .eq("asset_code", code)
    .maybeSingle();
  if (error) throw error;
  return (data as Asset) ?? null;
}

export async function getAssetById(id: string): Promise<Asset | null> {
  const { data, error } = await supabase.from("assets").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as Asset) ?? null;
}

export async function createAsset(input: {
  asset_code: string;
  name: string;
  category: string;
  location: string;
  department?: string | null;
  status?: AssetStatus;
  notes?: string | null;
  assigned_to?: string | null;
  image?: string | null;
  created_by: string;
}): Promise<Asset> {
  const { data, error } = await supabase.from("assets").insert(input).select("*").single();
  if (error) throw error;
  return data as Asset;
}

export async function updateAsset(id: string, patch: Partial<Asset>): Promise<void> {
  const { error } = await supabase.from("assets").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteAsset(id: string): Promise<void> {
  const { error } = await supabase.from("assets").delete().eq("id", id);
  if (error) throw error;
}

export async function listIssues(filter?: { asset_id?: string; status?: "open" | "resolved" }) {
  let q = supabase.from("issues").select("*").order("created_at", { ascending: false });
  if (filter?.asset_id) q = q.eq("asset_id", filter.asset_id);
  if (filter?.status) q = q.eq("status", filter.status);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Issue[];
}

export async function reportIssue(input: {
  asset_id: string;
  type: string;
  note?: string | null;
  reported_by: string;
}) {
  const { error } = await supabase.from("issues").insert(input);
  if (error) throw error;
  // Also bump asset status to Fault Reported
  await supabase.from("assets").update({ status: "Fault Reported" }).eq("id", input.asset_id);
}

export async function resolveIssue(id: string, resolved_by: string, note?: string) {
  const { error } = await supabase
    .from("issues")
    .update({
      status: "resolved",
      resolution_note: note ?? null,
      resolved_by,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw error;
}

export async function logScan(asset_id: string, scanned_by: string) {
  const { error } = await supabase.from("scan_logs").insert({ asset_id, scanned_by });
  if (error) throw error;
}

export async function listScans(
  asset_id?: string,
): Promise<(ScanLog & { profile?: Profile | null })[]> {
  let q = supabase
    .from("scan_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (asset_id) q = q.eq("asset_id", asset_id);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as any;
}

export async function listMaintenance(asset_id?: string): Promise<MaintenanceLog[]> {
  let q = supabase.from("maintenance_logs").select("*").order("created_at", { ascending: false });
  if (asset_id) q = q.eq("asset_id", asset_id);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as MaintenanceLog[];
}

export async function createMaintenance(input: {
  asset_id: string;
  description: string;
  created_by: string;
}) {
  const { error } = await supabase.from("maintenance_logs").insert(input);
  if (error) throw error;
}

export async function updateMaintenanceStatus(
  id: string,
  status: "pending" | "in_progress" | "completed",
) {
  const { error } = await supabase.from("maintenance_logs").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function listProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase.from("profiles").select("*");
  if (error) throw error;
  return (data ?? []) as Profile[];
}

export async function updateProfile(id: string, patch: Partial<Profile>): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw error;
  return data as Profile;
}
