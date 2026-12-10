"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { resolvePostAuthRedirect } from "@/lib/roles";

type Status = "checking" | "ready" | "no-session" | "saving";

export function SetPasswordForm() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let ignore = false;

    const establishSession = async () => {
      // Invite/recovery links land here with the session tokens in the URL
      // hash (#access_token=...&refresh_token=...&type=invite). The auth
      // client's automatic detection of this can race with Next.js's own
      // router hydration on first load and silently miss it, leaving a
      // perfectly valid link looking "expired" — so we parse the hash and
      // establish the session ourselves instead of relying on that.
      if (typeof window !== "undefined" && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.slice(1));
        const accessToken = hashParams.get("access_token");
        const refreshToken = hashParams.get("refresh_token");
        if (accessToken && refreshToken) {
          await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
          window.history.replaceState(null, "", window.location.pathname);
        }
      }

      const { data } = await supabase.auth.getSession();
      if (!ignore) setStatus(data.session ? "ready" : "no-session");
    };

    establishSession();

    // Covers the case where detection does succeed on its own, or where a
    // password-recovery session changes after the initial check above.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && !ignore) {
        setStatus("ready");
      }
    });

    return () => {
      ignore = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setStatus("saving");
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError(updateError.message);
      setStatus("ready");
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      router.push("/login");
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", userData.user.id)
      .single();

    const decision = resolvePostAuthRedirect(profile, null);
    if (!decision.ok) {
      await supabase.auth.signOut();
      router.push(`/login?error=${decision.reason}`);
      return;
    }

    router.push(decision.destination);
    router.refresh();
  };

  if (status === "checking") {
    return (
      <div className="rounded-[26px] bg-white p-6 text-center text-sm text-cocoa-muted shadow-[0_18px_40px_rgba(71,60,51,0.14)] md:p-8">
        Checking your link...
      </div>
    );
  }

  if (status === "no-session") {
    return (
      <div className="rounded-[26px] bg-white p-6 text-center shadow-[0_18px_40px_rgba(71,60,51,0.14)] md:p-8">
        <AlertCircle className="mx-auto h-8 w-8 text-stamp" />
        <h2 className="mt-3 font-heading text-lg font-extrabold text-cocoa">Link expired or invalid</h2>
        <p className="mt-1 text-sm text-cocoa-muted">
          Please ask your administrator to resend your invitation, or{" "}
          <a href="/auth/forgot-password" className="font-semibold text-forest hover:underline">
            reset your password
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[26px] bg-white p-6 text-center shadow-[0_18px_40px_rgba(71,60,51,0.14)] md:p-8">
      <h2 className="font-heading text-lg font-extrabold text-cocoa">Set your password</h2>
      <p className="mt-1 text-sm text-cocoa-muted">Choose a password to finish setting up your account.</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3 text-left">
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            required
            placeholder="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 pr-11 text-sm focus:border-forest focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-cocoa-muted hover:text-cocoa"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <input
          type={showPassword ? "text" : "password"}
          required
          placeholder="Confirm password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === "saving"}
          className="min-h-11 w-full rounded-full bg-forest text-sm font-bold text-cream transition-colors hover:bg-deep disabled:pointer-events-none disabled:opacity-50"
        >
          {status === "saving" ? "Saving..." : "Set password & continue"}
        </button>
        {error && (
          <div role="alert" className="flex items-center justify-center gap-2 text-sm text-stamp">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </form>
    </div>
  );
}
