import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listMaintenance, listAssets, updateMaintenanceStatus } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { Wrench, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/maintenance")({
  head: () => ({ meta: [{ title: "Maintenance — ScanFix" }] }),
  component: MaintenancePage,
});

function MaintenancePage() {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery({
    queryKey: ["maint", "all"],
    queryFn: () => listMaintenance(),
  });
  const { data: assets = [] } = useQuery({ queryKey: ["assets"], queryFn: listAssets });

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <Wrench className="h-8 w-8 text-warning" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Maintenance</h1>
          <p className="text-sm text-muted-foreground">
            Track all maintenance requests across the fleet.
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-warning/30 bg-warning/5 p-10 text-center">
          <AlertCircle className="h-5 w-5 text-warning shrink-0" />
          <p className="text-sm text-muted-foreground">No maintenance requests.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {rows.map((m) => {
            const asset = assets.find((a) => a.id === m.asset_id);
            return (
              <li key={m.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{m.description}</span>
                    </div>
                    {asset && (
                      <Link
                        to="/assets/$id"
                        params={{ id: asset.id }}
                        className="text-xs text-primary hover:underline mt-1 inline-block"
                      >
                        {asset.name} · {asset.asset_code}
                      </Link>
                    )}
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {new Date(m.created_at).toLocaleString()}
                    </div>
                  </div>
                  {isAdmin ? (
                    <select
                      value={m.status}
                      onChange={async (e) => {
                        try {
                          await updateMaintenanceStatus(m.id, e.target.value as any);
                          toast.success("Updated");
                          qc.invalidateQueries({ queryKey: ["maint", "all"] });
                        } catch (err: any) {
                          toast.error(err?.message ?? "Failed");
                        }
                      }}
                      className="text-xs rounded border border-input bg-background px-2 py-1"
                    >
                      <option value="pending">pending</option>
                      <option value="in_progress">in progress</option>
                      <option value="completed">completed</option>
                    </select>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-muted">{m.status}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
