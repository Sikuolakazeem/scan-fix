import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { listAssets, listIssues, listMaintenance, listProfiles, listScans } from "@/lib/queries";
import {
  Boxes,
  AlertTriangle,
  ScanLine,
  CheckCircle2,
  Activity,
  ClipboardList,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LabelList,
  Legend,
} from "recharts";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — ScanFix" }] }),
  component: Dashboard,
});

function StatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number | string;
  icon: any;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="text-2xl font-semibold mt-1">{value}</div>
        </div>
        <div className={`h-10 w-10 rounded-xl grid place-items-center ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { profile, isAdmin } = useAuth();
  const { data: assets = [] } = useQuery({ queryKey: ["assets"], queryFn: listAssets });
  const { data: issues = [] } = useQuery({ queryKey: ["issues"], queryFn: () => listIssues() });
  const { data: scans = [] } = useQuery({ queryKey: ["scans"], queryFn: () => listScans() });
  const { data: maintenance = [] } = useQuery({
    queryKey: ["maintenance"],
    queryFn: () => listMaintenance(),
  });
  const { data: profiles = [] } = useQuery({
    queryKey: ["profiles"],
    queryFn: () => listProfiles(),
  });

  const openIssues = issues.filter((issue) => issue.status === "open");
  const active = assets.filter((a) => a.status === "Active").length;
  const fault = assets.filter((a) => a.status === "Fault Reported").length;
  const maint = assets.filter((a) => a.status === "Under Maintenance").length;

  const assetStatusData = useMemo(
    () => [
      { name: "Active", value: active, color: "#22c55e" },
      { name: "Fault Reported", value: fault, color: "#ef4444" },
      { name: "Under Maintenance", value: maint, color: "#f59e0b" },
    ],
    [active, fault, maint],
  );

  const issueStatusData = useMemo(() => {
    const counts = issues.reduce<Record<string, number>>((acc, issue) => {
      const key = issue.status || "unknown";
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(counts).map(([status, value]) => ({ status, value }));
  }, [issues]);

  const categoryData = useMemo(() => {
    const counts = assets.reduce<Record<string, number>>((acc, asset) => {
      const category = asset.category || "Uncategorized";
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(counts)
      .map(([category, value]) => ({ category, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [assets]);

  const activities = useMemo(() => {
    const byDate = (date: string | null) => new Date(date ?? "").getTime() || 0;
    const profileMap = Object.fromEntries(profiles.map((profile) => [profile.id, profile]));
    const getName = (id?: string | null) => {
      if (!id) return "Unknown user";
      return profileMap[id]?.full_name || profileMap[id]?.email || "Unknown user";
    };

    const assetEvents = assets
      .filter((asset) => asset.created_by === profile?.id)
      .map((asset) => ({
        id: `asset-${asset.id}`,
        date: asset.created_at,
        title: `Asset added: ${asset.name}`,
        description: `${asset.asset_code} • ${asset.category}`,
        action: asset.created_by ? `Added by ${getName(asset.created_by)}` : "Asset created",
        icon: Sparkles,
        accent: "bg-primary/10 text-primary",
      }));

    const issueEvents = issues
      .filter((issue) => issue.reported_by === profile?.id || issue.resolved_by === profile?.id)
      .map((issue) => {
        const asset = assets.find((a) => a.id === issue.asset_id);
        const isResolved = issue.status === "resolved";
        const actorId = isResolved ? issue.resolved_by : issue.reported_by;
        return {
          id: `issue-${issue.id}`,
          date: isResolved ? (issue.resolved_at ?? issue.created_at) : issue.created_at,
          title: isResolved ? "Ticket approved" : "Ticket opened",
          description: `${issue.type} · ${asset?.name ?? "Asset"}`,
          action: actorId
            ? `${isResolved ? "Resolved" : "Reported"} by ${getName(actorId)}`
            : "Issue activity",
          icon: ClipboardList,
          accent: "bg-warning/10 text-warning",
        };
      });

    const maintenanceEvents = maintenance
      .filter((entry) => entry.created_by === profile?.id)
      .map((entry) => ({
        id: `maint-${entry.id}`,
        date: entry.updated_at || entry.created_at,
        title: `Maintenance ${entry.status.replace("_", " ")}`,
        description: `${entry.description} · ${assets.find((a) => a.id === entry.asset_id)?.name ?? "Asset"}`,
        action: entry.created_by
          ? `Updated by ${getName(entry.created_by)}`
          : "Maintenance log updated",
        icon: Wrench,
        accent: "bg-success/10 text-success",
      }));

    const scanEvents = scans
      .filter((scan) => scan.scanned_by === profile?.id)
      .map((scan) => ({
        id: `scan-${scan.id}`,
        date: scan.created_at,
        title: "QR scanned",
        description: `${assets.find((a) => a.id === scan.asset_id)?.name ?? "Asset"}`,
        action: scan.scanned_by ? `Scanned by ${getName(scan.scanned_by)}` : "Scan event",
        icon: ScanLine,
        accent: "bg-secondary/10 text-secondary",
      }));

    return [...assetEvents, ...issueEvents, ...maintenanceEvents, ...scanEvents]
      .sort((a, b) => byDate(b.date) - byDate(a.date))
      .slice(0, 8);
  }, [assets, issues, maintenance, scans, profiles, profile?.id]);

  const totalAssetCount = active + fault + maint;
  const [showMoreIssues, setShowMoreIssues] = useState(false);
  const [showMoreScans, setShowMoreScans] = useState(false);
  const [showMoreActivity, setShowMoreActivity] = useState(false);
  const issueDisplayCount = showMoreIssues ? openIssues.length : 4;
  const scanDisplayCount = showMoreScans ? scans.length : 4;
  const activityDisplayCount = showMoreActivity ? activities.length : 5;
  const welcomeName = profile?.full_name || profile?.email || "there";

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight">
          Welcome back{welcomeName ? ", " : ""}
          {welcomeName ? (
            <span className="ml-1 inline-block bg-linear-to-r from-slate-500 via-sky-500 to-cyan-400 bg-clip-text text-transparent">
              {welcomeName}
            </span>
          ) : null}
        </h1>
        <p className="text-sm text-muted-foreground">
          Overview of your assets, issues and recent activity.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Total assets"
          value={assets.length}
          icon={Boxes}
          accent="bg-primary/10 text-primary"
        />
        <StatCard
          label="Active"
          value={active}
          icon={CheckCircle2}
          accent="bg-success/10 text-success"
        />
        <StatCard
          label="Open issues"
          value={openIssues.length}
          icon={AlertTriangle}
          accent="bg-destructive/10 text-destructive"
        />
        <StatCard
          label="Under maintenance"
          value={maint + fault}
          icon={Activity}
          accent="bg-warning/10 text-warning"
        />
      </div>

      {isAdmin && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-col gap-2">
              <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
                Admin analytics
              </p>
              <h2 className="text-2xl font-semibold">Asset status overview</h2>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-8">
            <div className="grid gap-8 lg:grid-cols-[1.3fr_0.9fr]">
              <div className="space-y-6">
                <div className="space-y-1">
                  <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
                    Status overview
                  </p>
                  <h3 className="text-2xl font-semibold">Asset health at a glance</h3>
                  <p className="text-sm text-muted-foreground max-w-2xl">
                    A quick view of asset condition and where attention is needed most.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {assetStatusData.map((entry) => (
                    <div
                      key={entry.name}
                      className="rounded-3xl border border-border/50 bg-background/80 p-4"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-foreground">{entry.name}</p>
                          <p className="text-3xl font-semibold">{entry.value}</p>
                        </div>
                        <div
                          className="h-3 w-12 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                      </div>
                      <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted/20">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${totalAssetCount ? Math.round((entry.value / totalAssetCount) * 100) : 0}%`,
                            backgroundColor: entry.color,
                          }}
                        />
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {totalAssetCount ? Math.round((entry.value / totalAssetCount) * 100) : 0}%{" "}
                        of all assets
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-border/50 bg-background/80 p-6">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground">
                      Chart
                    </p>
                    <h3 className="text-lg font-semibold">Status breakdown</h3>
                  </div>
                  <div className="rounded-full bg-muted/10 px-3 py-1 text-xs text-muted-foreground">
                    {totalAssetCount} assets
                  </div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={assetStatusData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={88}
                        paddingAngle={4}
                        labelLine={false}
                      >
                        {assetStatusData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        cursor={false}
                        contentStyle={{
                          borderRadius: 12,
                          borderColor: "var(--border)",
                          backgroundColor: "var(--card)",
                          padding: "8px 12px",
                        }}
                        formatter={(value) => [value, "Assets"]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-6 grid gap-3">
                  {assetStatusData.map((entry) => (
                    <div
                      key={entry.name}
                      className="flex items-center justify-between rounded-2xl border border-border/50 bg-background/80 px-3 py-2"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: entry.color }}
                        />
                        <div>
                          <p className="text-sm font-medium text-foreground">{entry.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {Math.round((entry.value / Math.max(totalAssetCount, 1)) * 100)}%
                          </p>
                        </div>
                      </div>
                      <p className="text-sm font-semibold">{entry.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3 gap-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <div>
                <h2 className="font-semibold">Open issues</h2>
                <p className="text-sm text-muted-foreground">
                  Latest unresolved issues in the system.
                </p>
              </div>
            </div>
            <Link to="/issues" className="text-xs text-primary hover:underline">
              View all
            </Link>
          </div>
          {openIssues.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-success/30 bg-success/5 p-8 text-center">
              <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
              <p className="text-sm text-muted-foreground">No open issues. Great work!</p>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {openIssues.slice(0, issueDisplayCount).map((issue) => {
                  const asset = assets.find((a) => a.id === issue.asset_id);
                  return (
                    <li
                      key={issue.id}
                      className="rounded-2xl border border-border/50 bg-background/80 p-4"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="font-semibold">{issue.type}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {asset?.name ?? "Unknown asset"}
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(issue.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <span className="rounded-full bg-warning/10 px-2 py-1">{issue.status}</span>
                        <span className="rounded-full bg-muted/10 px-2 py-1">
                          {issue.priority ?? "Normal"}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {openIssues.length > 4 ? (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={() => setShowMoreIssues((current) => !current)}
                  >
                    {showMoreIssues ? "Show less" : `Show more (${openIssues.length - 4} more)`}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3 gap-4">
            <div className="flex items-center gap-2">
              <ScanLine className="h-5 w-5 text-primary" />
              <div>
                <h2 className="font-semibold">Recent scans</h2>
                <p className="text-sm text-muted-foreground">Most recent QR scan activity.</p>
              </div>
            </div>
          </div>
          {scans.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-8 text-center">
              <ScanLine className="h-5 w-5 text-primary shrink-0" />
              <p className="text-sm text-muted-foreground">No scans yet.</p>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {scans.slice(0, scanDisplayCount).map((scan) => {
                  const asset = assets.find((a) => a.id === scan.asset_id);
                  return (
                    <li
                      key={scan.id}
                      className="rounded-2xl border border-border/50 bg-background/80 p-4"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="font-semibold truncate">
                            {asset?.name ?? "Scanned asset"}
                          </div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {asset?.asset_code ?? "No code"}
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(scan.created_at).toLocaleString()}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {scans.length > 4 ? (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={() => setShowMoreScans((current) => !current)}
                  >
                    {showMoreScans ? "Show less" : `Show more (${scans.length - 4} more)`}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-3 gap-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-secondary" />
              <div>
                <h2 className="font-semibold">Recent activity</h2>
                <p className="text-sm text-muted-foreground">Recent user activity and updates.</p>
              </div>
            </div>
          </div>
          {activities.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-secondary/30 bg-secondary/5 p-8 text-center">
              <Sparkles className="h-5 w-5 text-secondary shrink-0" />
              <p className="text-sm text-muted-foreground">No recent activity yet.</p>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {activities.slice(0, activityDisplayCount).map((activity) => (
                  <li
                    key={activity.id}
                    className="rounded-2xl border border-border/50 bg-background/80 p-4"
                  >
                    <div className="flex gap-3">
                      <div className={`mt-1 rounded-xl p-2 ${activity.accent}`}>
                        <activity.icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm">{activity.title}</div>
                        <div className="text-xs text-muted-foreground">{activity.description}</div>
                        <div className="mt-2 text-[11px] uppercase tracking-wide text-muted-foreground">
                          {new Date(activity.date).toLocaleString()}
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">{activity.action}</div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {activities.length > 5 ? (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    className="text-xs font-medium text-primary hover:underline"
                    onClick={() => setShowMoreActivity((current) => !current)}
                  >
                    {showMoreActivity
                      ? "Show less"
                      : `Show more (${activities.length - activityDisplayCount} more)`}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
