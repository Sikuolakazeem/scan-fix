import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listAssets } from "@/lib/queries";
import { QRPreview } from "@/components/QRPreview";
import { QrCode } from "lucide-react";

export const Route = createFileRoute("/_app/labels")({
  head: () => ({ meta: [{ title: "QR Labels — ScanFix" }] }),
  component: LabelsPage,
});

function LabelsPage() {
  const { data: assets = [], isLoading } = useQuery({ queryKey: ["assets"], queryFn: listAssets });

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-center gap-3">
        <QrCode className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">QR Labels</h1>
          <p className="text-sm text-muted-foreground">
            Print or download QR codes for any registered asset.
          </p>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : assets.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-10 text-center">
          <QrCode className="h-5 w-5 text-primary shrink-0" />
          <p className="text-sm text-muted-foreground">
            Register an asset first to generate its QR code.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assets.map((a) => (
            <div key={a.id} className="space-y-2">
              <QRPreview assetCode={a.asset_code} label={a.name} size={180} />
              <div className="text-center text-sm">
                <div className="font-medium truncate">{a.name}</div>
                <div className="text-xs text-muted-foreground">{a.location}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
