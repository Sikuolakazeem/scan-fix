import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { updateProfile } from "@/lib/queries";
import { Pencil, UserCircle2, UploadCloud, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — ScanFix" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { profile, uploadProfilePhoto, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || "");
    setPhotoPreview(profile.photo_url ?? null);
  }, [profile]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    setSelectedFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile) return;

    setIsSaving(true);
    setStatusMessage(null);

    try {
      if (fullName !== profile.full_name) {
        await updateProfile(profile.id, { full_name: fullName });
      }

      if (selectedFile) {
        await uploadProfilePhoto(selectedFile);
      }

      await refreshProfile();
      setSelectedFile(null);
      setStatusMessage("Profile updated successfully.");
    } catch (error) {
      console.error(error);
      setStatusMessage("Unable to save profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-primary/10 p-3 text-primary">
            <UserCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
            <p className="text-sm text-muted-foreground">Manage your account and preferences.</p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-card p-5 space-y-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Profile</h2>
            <p className="text-sm text-muted-foreground">
              Update your profile details and account preferences.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary/10 px-3 py-1 text-xs font-medium text-secondary">
            <Pencil className="h-4 w-4" /> Editable profile
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Name</div>
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </label>

          <label className="space-y-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Email</div>
            <input
              value={profile?.email ?? ""}
              readOnly
              className="w-full rounded-lg border border-border bg-muted/10 px-3 py-2 text-sm text-muted-foreground outline-none"
            />
          </label>

          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">Role</div>
            <div className="inline-flex items-center rounded-lg border border-border bg-muted/10 px-3 py-2 text-sm text-muted-foreground">
              {profile?.role || "—"}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">
              Profile photo
            </div>
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 overflow-hidden rounded-2xl border border-border bg-background">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                    No photo
                  </div>
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-muted/10 px-3 py-2 text-sm transition hover:bg-muted">
                <UploadCloud className="h-4 w-4" />
                <span>Upload photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="rounded-lg border border-border bg-background/80 px-4 py-3 text-sm text-muted-foreground">
            {statusMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? "Saving..." : "Save changes"}
          </button>
          <span className="inline-flex items-center gap-2 rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">
            <CheckCircle2 className="h-3.5 w-3.5" /> Quick profile updates
          </span>
        </div>
      </form>
    </div>
  );
}
