import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  getAssetById,
  listIssues,
  listScans,
  listMaintenance,
  reportIssue,
  resolveIssue,
  updateAsset,
  createMaintenance,
  updateMaintenanceStatus,
} from "@/lib/queries";
import { ASSET_STATUSES, type AssetStatus } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { QRPreview } from "@/components/QRPreview";
import { ReportIssueDialog } from "@/components/ReportIssueDialog";
import { ArrowLeft, AlertTriangle, CheckCircle2, ScanLine, Wrench, Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/assets/$id")({
  head: () => ({ meta: [{ title: "Asset — ScanFix" }] }),
  component: AssetDetail,
});

function AssetDetail() {
  const { id } = useParams({ from: "/_app/assets/$id" });
  const { isAdmin, profile } = useAuth();
  const qc = useQueryClient();
  const userId = profile?.id;

  const { data: asset, isLoading } = useQuery({
    queryKey: ["asset", id],
    queryFn: () => getAssetById(id),
  });
  const { data: issues = [] } = useQuery({
    queryKey: ["issues", "asset", id],
    queryFn: () => listIssues({ asset_id: id }),
  });
  const { data: scans = [] } = useQuery({
    queryKey: ["scans", "asset", id],
    queryFn: () => listScans(id),
  });
  const { data: maint = [] } = useQuery({
    queryKey: ["maint", "asset", id],
    queryFn: () => listMaintenance(id),
  });

  const [reportOpen, setReportOpen] = useState(false);
  const [reqOpen, setReqOpen] = useState(false);
  const [reqDesc, setReqDesc] = useState("");
  const [busy, setBusy] = useState(false);

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!asset) {
    return (
      <div className="space-y-3">
        <Link to="/assets" className="text-sm text-primary inline-flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <p>Asset not found.</p>
      </div>
    );
  }

  const handleReport = async (type: string, note: string) => {
    if (!userId) {
      toast.error("Unable to report issue: not signed in.");
      return;
    }
    setBusy(true);
    try {
      await reportIssue({ asset_id: asset.id, type, note: note || null, reported_by: userId });
      toast.success("Issue reported");
      setReportOpen(false);
      qc.invalidateQueries({ queryKey: ["issues"] });
      qc.invalidateQueries({ queryKey: ["asset", id] });
      qc.invalidateQueries({ queryKey: ["assets"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (s: AssetStatus) => {
    try {
      await updateAsset(asset.id, { status: s });
      toast.success(`Marked as ${s}`);
      qc.invalidateQueries({ queryKey: ["asset", id] });
      qc.invalidateQueries({ queryKey: ["assets"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    }
  };

  const onResolve = async (issueId: string) => {
    if (!userId) {
      toast.error("Unable to resolve issue: not signed in.");
      return;
    }
    const note = prompt("Resolution note (optional)") ?? undefined;
    try {
      await resolveIssue(issueId, userId, note || undefined);
      toast.success("Issue resolved");
      qc.invalidateQueries({ queryKey: ["issues"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    }
  };

  const submitMaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !reqDesc.trim()) {
      if (!userId) {
        toast.error("Unable to request maintenance: not signed in.");
      }
      return;
    }
    try {
      await createMaintenance({
        asset_id: asset.id,
        description: reqDesc.trim(),
        created_by: userId,
      });
      toast.success("Maintenance requested");
      setReqDesc("");
      setReqOpen(false);
      qc.invalidateQueries({ queryKey: ["maint", "asset", id] });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    }
  };

  const openIssues = issues.filter((i) => i.status === "open");

  return (
    <div className="space-y-6 max-w-6xl">
      <Link
        to="/assets"
        className="text-sm text-primary inline-flex items-center gap-1 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to assets
      </Link>

      <div className="grid lg:grid-cols-[1fr_300px] gap-6">
        <div className="space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 grid place-items-center text-3xl">
                {asset.image || "📦"}
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{asset.name}</h1>
                <div className="text-sm text-muted-foreground font-mono">{asset.asset_code}</div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="px-2 py-0.5 rounded-full bg-muted">{asset.category}</span>
                  <span className="px-2 py-0.5 rounded-full bg-muted">{asset.location}</span>
                  {asset.department && (
                    <span className="px-2 py-0.5 rounded-full bg-muted">{asset.department}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-muted-foreground">Assigned to</div>
                <div>{asset.assigned_to || "—"}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Status</div>
                {isAdmin ? (
                  <select
                    value={asset.status}
                    onChange={(e) => changeStatus(e.target.value as AssetStatus)}
                    className="mt-1 rounded-lg border border-input bg-background px-2 py-1 text-sm"
                  >
                    {ASSET_STATUSES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                ) : (
                  <div>{asset.status}</div>
                )}
              </div>
              {asset.notes && (
                <div className="sm:col-span-2">
                  <div className="text-xs text-muted-foreground">Notes</div>
                  <div>{asset.notes}</div>
                </div>
              )}
            </div>

            {!isAdmin && (
              <>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => setReportOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-destructive text-destructive-foreground px-3 py-2 text-sm font-medium hover:bg-destructive/90"
                  >
                    <AlertTriangle className="h-4 w-4" /> Report issue
                  </button>
                  <button
                    onClick={() => setReqOpen((p) => !p)}
                    className="inline-flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
                  >
                    <Wrench className="h-4 w-4" /> Request maintenance
                  </button>
                </div>

                {reqOpen && (
                  <form onSubmit={submitMaint} className="mt-3 flex gap-2">
                    <input
                      value={reqDesc}
                      onChange={(e) => setReqDesc(e.target.value)}
                      placeholder="Describe the maintenance need…"
                      className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    />
                    <button className="rounded-lg bg-primary text-primary-foreground px-3 py-2 text-sm font-medium">
                      Submit
                    </button>
                  </form>
                )}
              </>
            )}
          </div>

          <Section title={`Unresolved issues (${openIssues.length})`} icon={AlertTriangle}>
            {openIssues.length === 0 ? (
              <p className="text-sm text-muted-foreground">All clear.</p>
            ) : (
              <ul className="space-y-2">
                {openIssues.map((i) => (
                  <li key={i.id} className="rounded-lg border border-border p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-sm">{i.type}</div>
                        {i.note && (
                          <div className="text-xs text-muted-foreground mt-1">{i.note}</div>
                        )}
                        <div className="text-[11px] text-muted-foreground mt-1">
                          {new Date(i.created_at).toLocaleString()}
                        </div>
                      </div>
                      {isAdmin && (
                        <button
                          onClick={() => onResolve(i.id)}
                          className="text-xs inline-flex items-center gap-1 text-success hover:underline"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Resolve
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Issue history" icon={AlertTriangle}>
            {issues.length === 0 ? (
              <p className="text-sm text-muted-foreground">No issues yet.</p>
            ) : (
              <ul className="space-y-2">
                {issues.map((i) => (
                  <li key={i.id} className="text-sm border-b border-border pb-2 last:border-0">
                    <div className="flex justify-between">
                      <span className="font-medium">{i.type}</span>
                      <span
                        className={`text-xs ${i.status === "open" ? "text-destructive" : "text-success"}`}
                      >
                        {i.status}
                      </span>
                    </div>
                    {i.note && <div className="text-xs text-muted-foreground">{i.note}</div>}
                    <div className="text-[11px] text-muted-foreground">
                      {new Date(i.created_at).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Maintenance timeline" icon={Wrench}>
            {maint.length === 0 ? (
              <p className="text-sm text-muted-foreground">No maintenance records.</p>
            ) : (
              <ul className="space-y-2">
                {maint.map((m) => (
                  <li key={m.id} className="text-sm border-b border-border pb-2 last:border-0">
                    <div className="flex justify-between gap-2">
                      <span className="font-medium">{m.description}</span>
                      {isAdmin ? (
                        <select
                          value={m.status}
                          onChange={async (e) => {
                            await updateMaintenanceStatus(m.id, e.target.value as any);
                            qc.invalidateQueries({ queryKey: ["maint", "asset", id] });
                          }}
                          className="text-xs rounded border border-input bg-background px-1"
                        >
                          <option value="pending">pending</option>
                          <option value="in_progress">in progress</option>
                          <option value="completed">completed</option>
                        </select>
                      ) : (
                        <span className="text-xs">{m.status}</span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {new Date(m.created_at).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title={`Scan history (${scans.length})`} icon={ScanLine}>
            {scans.length === 0 ? (
              <p className="text-sm text-muted-foreground">No scans recorded.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {scans.slice(0, 25).map((s) => (
                  <li
                    key={s.id}
                    className="flex justify-between text-xs border-b border-border py-1.5 last:border-0"
                  >
                    <span className="font-mono text-muted-foreground">
                      {s.scanned_by?.slice(0, 8) ?? "—"}
                    </span>
                    <span className="text-muted-foreground">
                      {new Date(s.created_at).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        <div>
          <QRPreview assetCode={asset.asset_code} label={asset.name} />
        </div>
      </div>

      <ReportIssueDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        onSubmit={handleReport}
        busy={busy}
      />
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: any;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-semibold text-sm">{title}</h2>
      </div>
      {children}
    </div>
  );
}
