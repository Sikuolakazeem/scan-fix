import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CameraOff, Loader2 } from "lucide-react";

interface Props {
  onResult: (raw: string) => void;
  onError?: (msg: string) => void;
}

export function QRScanner({ onResult, onError }: Props) {
  const elId = "qr-reader-region";
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [status, setStatus] = useState<"idle" | "starting" | "scanning" | "denied" | "unsupported">(
    "idle",
  );
  const [errorMsg, setErrorMsg] = useState<string>("");

  const start = async () => {
    setStatus("starting");
    setErrorMsg("");
    try {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setStatus("unsupported");
        setErrorMsg("Camera API unavailable.");
        return;
      }

      let probeStream: MediaStream | null = null;
      try {
        probeStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
      } catch (err) {
        if (err instanceof DOMException) {
          if (
            err.name === "NotAllowedError" ||
            err.name === "PermissionDeniedError" ||
            err.name === "SecurityError"
          ) {
            setStatus("denied");
            setErrorMsg("Camera access blocked. Allow camera permission to scan.");
            onError?.(err.message);
            return;
          }
          if (err.name === "NotFoundError" || err.name === "OverconstrainedError") {
            setStatus("unsupported");
            setErrorMsg("No camera device found.");
            return;
          }
        }
        setStatus("denied");
        setErrorMsg(err instanceof Error ? err.message : "Camera unavailable.");
        onError?.(err instanceof Error ? err.message : "Camera unavailable.");
        return;
      } finally {
        probeStream?.getTracks().forEach((track) => track.stop());
      }

      const html5 = new Html5Qrcode(elId, { verbose: false });
      scannerRef.current = html5;
      await html5.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          onResult(decodedText);
          stop();
        },
        () => {
          /* per-frame errors are noisy — ignore */
        },
      );
      setStatus("scanning");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Camera unavailable";
      setErrorMsg(msg);
      setStatus("denied");
      onError?.(msg);
    }
  };

  const stop = async () => {
    const s = scannerRef.current;
    if (s) {
      try {
        await s.stop();
        await s.clear();
      } catch {
        /* noop */
      }
      scannerRef.current = null;
    }
    setStatus("idle");
  };

  useEffect(
    () => () => {
      void stop();
    },
    [],
  );

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="relative mx-auto w-full max-w-sm aspect-square rounded-xl overflow-hidden bg-black/90">
        <div
          id={elId}
          className="absolute inset-0 [&>video]:!w-full [&>video]:!h-full [&>video]:object-cover"
        />
        {/* corner frame */}
        <div className="scanner-frame absolute inset-6 pointer-events-none">
          <span />
          <span />
        </div>
        {status === "scanning" && (
          <div className="absolute inset-x-6 top-6 h-[3px] bg-primary/80 rounded scan-line shadow-[0_0_18px_var(--primary)]" />
        )}
        {status !== "scanning" && (
          <div className="absolute inset-0 grid place-items-center text-white/85 text-sm">
            {status === "idle" && "Camera idle — tap Start"}
            {status === "starting" && (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Starting camera…
              </span>
            )}
            {status === "denied" && (
              <div className="text-center px-6">
                <CameraOff className="h-8 w-8 mx-auto mb-2" />
                <div className="font-medium">Camera blocked</div>
                <div className="text-xs text-white/70 mt-1">{errorMsg || "Permission denied"}</div>
              </div>
            )}
            {status === "unsupported" && (
              <div className="text-center px-6">
                <CameraOff className="h-8 w-8 mx-auto mb-2" />
                <div>Camera not supported on this device</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-2">
        {status === "scanning" ? (
          <button
            onClick={stop}
            className="flex-1 rounded-lg border border-input bg-card px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            Stop
          </button>
        ) : (
          <button
            onClick={start}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-3 py-2 text-sm font-medium"
          >
            <Camera className="h-4 w-4" /> Start camera
          </button>
        )}
      </div>
    </div>
  );
}
