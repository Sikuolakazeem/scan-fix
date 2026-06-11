import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { QrCode, ScanLine, ShieldCheck, Sparkles, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import type { AppRole } from "@/lib/types";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — ScanFix" }] }),
  component: AuthPage,
});

function AuthPage() {
  const { session, signIn, signUp, uploadProfilePhoto } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<AppRole>("staff");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) navigate({ to: "/dashboard" });
  }, [session, navigate]);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(null);
      return;
    }

    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        await signUp(email, password, fullName, role);
        toast.success("Account created. Signing you in…");
        await signIn(email, password);
        if (photoFile) {
          await uploadProfilePhoto(photoFile);
        }
      }
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err?.message ?? "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="relative hidden lg:flex flex-col justify-between p-10 overflow-hidden text-primary-foreground bg-ocean">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:24px_24px]" />
        <div className="relative flex items-center gap-2 font-semibold">
          <div className="h-9 w-9 rounded-xl bg-white/20 grid place-items-center backdrop-blur">
            <QrCode className="h-5 w-5" />
          </div>
          <span className="text-lg">ScanFix</span>
        </div>
        <div className="relative space-y-6 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> QR Asset Tracking
          </div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Every device. One scan away.
          </h1>
          <p className="text-base/relaxed text-white/85">
            Register, label and track every projector, PC and lab device. Report issues in seconds
            with a single QR scan.
          </p>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-3">
              <ScanLine className="h-4 w-4" /> Instant QR scan to asset details
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4" /> Role-based admin & staff access
            </li>
          </ul>
        </div>
        <div className="relative text-xs text-white/70">© {new Date().getFullYear()} ScanFix</div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm space-y-6">
          <div className="lg:hidden flex items-center gap-2 font-semibold">
            <div className="h-9 w-9 rounded-xl bg-primary grid place-items-center text-primary-foreground">
              <QrCode className="h-5 w-5" />
            </div>
            <span className="text-lg">ScanFix</span>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {mode === "signin" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {mode === "signin"
                ? "Sign in to your ScanFix workspace."
                : "Register to start managing your assets."}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-3">
            {mode === "signup" && (
              <label className="block">
                <span className="text-xs font-medium text-muted-foreground">Full name</span>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </label>
            )}
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">Email</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">Password</span>
              <div className="relative mt-1">
                <input
                  required
                  minLength={6}
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-2 inline-flex items-center rounded px-2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {mode === "signup" && (
              <>
                <label className="block">
                  <span className="text-xs font-medium text-muted-foreground">Role</span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as AppRole)}
                    className="mt-1 w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="staff">Staff — scan & report</option>
                    <option value="admin">Admin — manage assets</option>
                  </select>
                </label>
                {role === "admin" && (
                  <label className="block">
                    <span className="text-xs font-medium text-muted-foreground">
                      Upload admin photo
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                      className="mt-1 w-full text-sm text-muted-foreground"
                    />
                    {photoPreview && (
                      <img
                        src={photoPreview}
                        alt="Photo preview"
                        className="mt-3 h-20 w-20 rounded-full object-cover"
                      />
                    )}
                  </label>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium hover:bg-primary/90 transition disabled:opacity-60"
            >
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="w-full text-sm text-muted-foreground  hover:text-blue-500 underline"
          >
            {mode === "signin"
              ? "Don't have an account? Sign up"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
