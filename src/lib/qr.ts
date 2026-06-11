import QRCode from "qrcode";

export const qrPayload = (assetCode: string) => `scanfix://asset/${assetCode}`;

export const parseQrPayload = (raw: string): string | null => {
  if (!raw) return null;
  const trimmed = raw.trim();
  const m = trimmed.match(/scanfix:\/\/asset\/([A-Z0-9-]+)/i);
  if (m) return m[1].toUpperCase();
  if (/^[A-Z]{2,6}-\d{2,8}$/i.test(trimmed)) return trimmed.toUpperCase();
  const m2 = trimmed.match(/\/assets\/([A-Z0-9-]+)/i);
  if (m2) return m2[1].toUpperCase();
  return null;
};

export async function makeQrDataUrl(assetCode: string, size = 320): Promise<string> {
  return QRCode.toDataURL(qrPayload(assetCode), {
    width: size,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0c2340", light: "#ffffff" },
  });
}

export function downloadQr(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function printQr(dataUrl: string, label: string) {
  const w = window.open("", "_blank", "width=480,height=640");
  if (!w) return;
  w.document.write(`<!doctype html><html><head><title>${label}</title>
    <style>body{font-family:'Plus Jakarta Sans',system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#fff;color:#0c2340}
    .card{text-align:center;padding:24px;border:1px solid #e5e7eb;border-radius:16px}
    img{width:300px;height:300px}.label{margin-top:12px;font-weight:600}.id{color:#64748b;font-size:13px}</style></head>
    <body><div class="card"><img src="${dataUrl}"/><div class="label">${label}</div><div class="id">Scan with ScanFix</div></div>
    <script>window.onload=()=>{window.print();setTimeout(()=>window.close(),300)}</script></body></html>`);
  w.document.close();
}
