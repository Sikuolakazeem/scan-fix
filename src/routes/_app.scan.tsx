import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { QRScanner } from "@/components/QRScanner";
import { parseQrPayload } from "@/lib/qr";
import { listAssets, logScan, getAssetByCode } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { CheckCircle2, AlertTriangle, Sparkles, ScanLine } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/scan")({
  head: () => ({ meta: [{ title: "Scan QR — ScanFix" }] }),
  component: ScanPage,
});

function ScanPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: assets = [] } = useQuery({ queryKey: ["assets"], queryFn: listAssets });
  const [last, setLast] = useState<{ ok: boolean; raw: string; code?: string } | null>(null);

  const handle = async (raw: string) => {
    const code = parseQrPayload(raw);
    if (!code) {
      setLast({ ok: false, raw });
      toast.error("Unrecognised QR");
      return;
    }
    const asset = await getAssetByCode(code);
    if (!asset) {
      setLast({ ok: false, raw, code });
      toast.error(`No asset with code ${code}`);
      return;
    }
    if (user) {
      try {
        await logScan(asset.id, user.id);
      } catch {
        /* non-fatal */
      }
    }
    setLast({ ok: true, raw, code });
    setTimeout(() => navigate({ to: "/assets/$id", params: { id: asset.id } }), 500);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <ScanLine className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Scan QR</h1>
          <p className="text-base text-muted-foreground">
            Point your camera at a ScanFix label to open the asset instantly.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <QRScanner onResult={handle} />

        <div className="space-y-4">
          {last && (
            <div
              className={`rounded-2xl border p-5 ${
                last.ok
                  ? "border-success/40 bg-success/5"
                  : "border-destructive/40 bg-destructive/5"
              }`}
            >
              <div className="flex items-start gap-3">
                {last.ok ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                )}
                <div className="flex-1">
                  <div className="font-medium text-sm">
                    {last.ok ? "Asset detected — opening details…" : "Couldn't recognise that QR"}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1 break-all">
                    Payload: <span className="font-mono">{last.raw}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h2 className="font-semibold text-base">No camera? Pick an asset</h2>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Simulate a scan for any registered asset.
            </p>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-auto">
              {assets.length === 0 && (
                <p className="text-xs text-muted-foreground col-span-full">
                  No assets registered yet.
                </p>
              )}
              {assets.slice(0, 12).map((a) => (
                <button
                  key={a.id}
                  onClick={() => handle(`scanfix://asset/${a.asset_code}`)}
                  className="flex items-center gap-3 rounded-xl border border-input bg-background hover:bg-accent px-4 py-3 text-left"
                >
                  <span className="text-2xl">{a.image || "📦"}</span>
                  <div className="min-w-0">
                    <div className="text-base font-semibold truncate">{a.name}</div>
                    <div className="text-sm text-muted-foreground font-mono">{a.asset_code}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <ScanLine className="h-4 w-4 text-primary" />
              <h2 className="font-semibold text-sm">Tips</h2>
            </div>
            <ul className="mt-2 text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Hold steady, ~15cm from the label.</li>
              <li>Make sure the QR is well lit.</li>
              <li>Allow camera access when prompted.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
