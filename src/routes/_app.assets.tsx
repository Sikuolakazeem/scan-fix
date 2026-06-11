import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { listAssets, createAsset, deleteAsset } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { ASSET_STATUSES, type Asset, type AssetStatus } from "@/lib/types";
import { Plus, Search, Trash2, X, Boxes } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/assets")({
  head: () => ({ meta: [{ title: "Assets — ScanFix" }] }),
  component: AssetsPage,
});

function StatusPill({ status }: { status: AssetStatus }) {
  const map: Record<AssetStatus, string> = {
    Active: "bg-success/10 text-success",
    "Fault Reported": "bg-destructive/10 text-destructive",
    "Under Maintenance": "bg-warning/10 text-warning",
    Resolved: "bg-primary/10 text-primary",
    Retired: "bg-muted text-muted-foreground",
  };
  return (
    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${map[status]}`}>
      {status}
    </span>
  );
}

function AssetsPage() {
  const { isAdmin, user } = useAuth();
  const qc = useQueryClient();
  const path = useRouterState({ select: (r) => r.location.pathname });
  if (path.startsWith("/assets/") && path !== "/assets") {
    return <Outlet />;
  }
  const { data: assets = [], isLoading } = useQuery({
    queryKey: ["assets"],
    queryFn: listAssets,
  });
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<AssetStatus | "All">("All");
  const [openNew, setOpenNew] = useState(false);

  const filtered = useMemo(() => {
    const needle = q.toLowerCase();
    return assets.filter((a) => {
      const text = `${a.name} ${a.asset_code} ${a.category} ${a.location}`.toLowerCase();
      const matchQ = !needle || text.includes(needle);
      const matchS = statusFilter === "All" || a.status === statusFilter;
      return matchQ && matchS;
    });
  }, [assets, q, statusFilter]);

  const onDelete = async (a: Asset) => {
    if (!confirm(`Delete ${a.name}?`)) return;
    try {
      await deleteAsset(a.id);
      toast.success("Asset deleted");
      qc.invalidateQueries({ queryKey: ["assets"] });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    }
  };

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Boxes className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Assets</h1>
            <p className="text-sm text-muted-foreground">
              {isAdmin ? "Register, edit and manage every asset." : "Browse the asset directory."}
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => setOpenNew(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-3 py-2 text-sm font-medium hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> New asset
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-50">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, code, location…"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-input bg-card text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="rounded-lg border border-input bg-card px-3 py-2 text-sm"
        >
          <option value="All">All statuses</option>
          {ASSET_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-sm text-muted-foreground">
            {assets.length === 0
              ? "No assets yet. Register your first asset to generate a QR code."
              : "No assets match your filters."}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((a) => (
            <div key={a.id} className="rounded-2xl border border-border bg-card p-4 flex flex-col">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/10 grid place-items-center text-xl">
                  {a.image || "📦"}
                </div>
                <div className="flex-1 min-w-0">
                  <Link
                    to="/assets/$id"
                    params={{ id: a.id }}
                    className="font-medium hover:underline truncate block"
                  >
                    {a.name}
                  </Link>
                  <div className="text-xs text-muted-foreground font-mono">{a.asset_code}</div>
                </div>
                <StatusPill status={a.status} />
              </div>
              <div className="mt-3 text-xs text-muted-foreground space-y-1">
                <div>
                  {a.category} · {a.location}
                </div>
                {a.department && <div>{a.department}</div>}
              </div>
              {isAdmin && (
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={() => onDelete(a)}
                    className="text-xs text-destructive inline-flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {openNew && isAdmin && user && (
        <NewAssetDialog
          onClose={() => setOpenNew(false)}
          onCreated={() => {
            qc.invalidateQueries({ queryKey: ["assets"] });
            setOpenNew(false);
          }}
          userId={user.id}
        />
      )}

      <Outlet />
    </div>
  );
}

function NewAssetDialog({
  onClose,
  onCreated,
  userId,
}: {
  onClose: () => void;
  onCreated: () => void;
  userId: string;
}) {
  const [form, setForm] = useState({
    asset_code: "",
    name: "",
    category: "Computer",
    location: "",
    department: "",
    notes: "",
    assigned_to: "",
    image: "💻",
  });
  const [busy, setBusy] = useState(false);

  const update = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await createAsset({
        asset_code: form.asset_code.trim().toUpperCase(),
        name: form.name.trim(),
        category: form.category.trim(),
        location: form.location.trim(),
        department: form.department || null,
        notes: form.notes || null,
        assigned_to: form.assigned_to || null,
        image: form.image || null,
        status: "Active",
        created_by: userId,
      });
      toast.success("Asset registered — QR ready");
      onCreated();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-lg rounded-2xl border border-border bg-card p-5 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Register new asset</h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-accent">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field
            label="Asset code (e.g. CMP-2041)"
            required
            value={form.asset_code}
            onChange={(v) => update("asset_code", v)}
          />
          <Field label="Name" required value={form.name} onChange={(v) => update("name", v)} />
          <Field
            label="Category"
            required
            value={form.category}
            onChange={(v) => update("category", v)}
          />
          <Field
            label="Location"
            required
            value={form.location}
            onChange={(v) => update("location", v)}
          />
          <Field
            label="Department"
            value={form.department}
            onChange={(v) => update("department", v)}
          />
          <Field
            label="Assigned to"
            value={form.assigned_to}
            onChange={(v) => update("assigned_to", v)}
          />
          <Field label="Icon (emoji)" value={form.image} onChange={(v) => update("image", v)} />
        </div>
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Notes</span>
          <textarea
            value={form.notes}
            onChange={(e) => update("notes", e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className="flex-1 rounded-lg bg-primary text-primary-foreground px-3 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Register asset"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <input
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
      />
    </label>
  );
}
