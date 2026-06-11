import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listIssues, listAssets, resolveIssue } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/issues")({
  head: () => ({ meta: [{ title: "Issues — ScanFix" }] }),
  component: IssuesPage,
});

function IssuesPage() {
  const { isAdmin, user } = useAuth();
  const qc = useQueryClient();
  const { data: issues = [] } = useQuery({ queryKey: ["issues"], queryFn: () => listIssues() });
  const { data: assets = [] } = useQuery({ queryKey: ["assets"], queryFn: listAssets });

  const onResolve = async (id: string) => {
    if (!user) return;
    const note = prompt("Resolution note (optional)") ?? undefined;
    try {
      await resolveIssue(id, user.id, note || undefined);
      toast.success("Resolved");
      qc.invalidateQueries({ queryKey: ["issues"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    }
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-8 w-8 text-destructive" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Issues</h1>
          <p className="text-sm text-muted-foreground">
            {isAdmin
              ? "All reported issues across your assets."
              : "Issues you and others have reported."}
          </p>
        </div>
      </div>

      {issues.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-destructive/30 bg-destructive/5 p-10 text-center">
          <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
          <p className="text-sm text-muted-foreground">No issues reported.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {issues.map((i) => {
            const asset = assets.find((a) => a.id === i.asset_id);
            return (
              <li key={i.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className={`h-4 w-4 ${i.status === "open" ? "text-destructive" : "text-success"}`}
                      />
                      <span className="font-medium">{i.type}</span>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full ${
                          i.status === "open"
                            ? "bg-destructive/10 text-destructive"
                            : "bg-success/10 text-success"
                        }`}
                      >
                        {i.status}
                      </span>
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
                    {i.note && <div className="text-sm text-muted-foreground mt-1">{i.note}</div>}
                    <div className="text-[11px] text-muted-foreground mt-1">
                      {new Date(i.created_at).toLocaleString()}
                    </div>
                  </div>
                  {isAdmin && i.status === "open" && (
                    <button
                      onClick={() => onResolve(i.id)}
                      className="text-xs inline-flex items-center gap-1 rounded-lg bg-success/10 text-success px-3 py-1.5 hover:bg-success/20"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Resolve
                    </button>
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
