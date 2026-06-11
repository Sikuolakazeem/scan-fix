import { useState } from "react";
import { ISSUE_TYPES } from "@/lib/types";
import { AlertTriangle, X } from "lucide-react";

export function ReportIssueDialog({
  open,
  onOpenChange,
  onSubmit,
  busy,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  onSubmit: (type: string, note: string) => void;
  busy?: boolean;
}) {
  const [type, setType] = useState(ISSUE_TYPES[0]);
  const [note, setNote] = useState("");
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-destructive/10 text-destructive grid place-items-center">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold">Report an issue</h3>
              <p className="text-xs text-muted-foreground">
                Pick a category and optionally add a note.
              </p>
            </div>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="p-1 rounded hover:bg-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {ISSUE_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`text-left text-sm rounded-lg border px-3 py-2 transition ${
                type === t
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-input bg-background hover:bg-accent"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <label className="block mt-3">
          <span className="text-xs font-medium text-muted-foreground">Notes (optional)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="What happened?"
            className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>

        <div className="mt-4 flex gap-2">
          <button
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            Cancel
          </button>
          <button
            disabled={busy}
            onClick={() => onSubmit(type, note)}
            className="flex-1 rounded-lg bg-primary text-primary-foreground px-3 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-60"
          >
            {busy ? "Submitting…" : "Submit report"}
          </button>
        </div>
      </div>
    </div>
  );
}
