import { useEffect, useState } from "react";
import { makeQrDataUrl, downloadQr, printQr } from "@/lib/qr";
import { Download, Printer } from "lucide-react";

export function QRPreview({
  assetCode,
  label,
  size = 220,
}: {
  assetCode: string;
  label: string;
  size?: number;
}) {
  const [url, setUrl] = useState<string>("");
  useEffect(() => {
    makeQrDataUrl(assetCode, size * 2).then(setUrl);
  }, [assetCode, size]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-col items-center gap-4">
        <div className="rounded-xl bg-white p-3 ring-1 ring-border">
          {url ? (
            <img src={url} alt={`QR for ${label}`} style={{ width: size, height: size }} />
          ) : (
            <div
              className="grid place-items-center bg-muted animate-pulse"
              style={{ width: size, height: size }}
            />
          )}
        </div>
        <div className="text-center">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">
            Asset Code
          </div>
          <div className="font-mono text-sm font-semibold">{assetCode}</div>
        </div>
        <div className="flex gap-2 w-full">
          <button
            onClick={() => url && downloadQr(url, `${assetCode}-qr.png`)}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-input bg-card hover:bg-accent px-3 py-2 text-sm font-medium"
          >
            <Download className="h-4 w-4" /> Download
          </button>
          <button
            onClick={() => url && printQr(url, `${label} · ${assetCode}`)}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-3 py-2 text-sm font-medium hover:bg-primary/90"
          >
            <Printer className="h-4 w-4" /> Print
          </button>
        </div>
      </div>
    </div>
  );
}
