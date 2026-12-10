"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { resolvePostAuthRedirect } from "@/lib/roles";
import { GoogleIcon } from "@/components/ui/BrandIcons";

const ERROR_MESSAGES: Record<string, string> = {
  oauth: "Google sign-in didn't go through. Please try again.",
  deactivated: "Your account isn't active yet. If you just signed up, an admin needs to approve it first — otherwise contact your administrator.",
  "no-profile": "We couldn't find an account for that sign-in. Contact your administrator.",
};

export function LoginForm({ explicitRedirect }: { explicitRedirect?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");

  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setGoogleError(null);

    try {
      const supabase = createClient();
      const callbackUrl = new URL(`${window.location.origin}/auth/callback`);
      if (explicitRedirect) callbackUrl.searchParams.set("next", explicitRedirect);

      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl.toString() },
      });

      if (oauthErr) {
        setGoogleError(oauthErr.message);
        setGoogleLoading(false);
      }
      // On success the browser navigates to Google; no need to reset state here.
    } catch {
      setGoogleError("Couldn't start Google sign-in. Please try again.");
      setGoogleLoading(false);
    }
  };

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordLoading(true);
    setPasswordError(null);

    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError || !data.user) {
      setPasswordError(signInError?.message || "Couldn't sign in. Check your email and password.");
      setPasswordLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", data.user.id)
      .single();

    const decision = resolvePostAuthRedirect(profile, explicitRedirect ?? null);

    if (!decision.ok) {
      await supabase.auth.signOut();
      setPasswordError(ERROR_MESSAGES[decision.reason]);
      setPasswordLoading(false);
      return;
    }

    router.push(decision.destination);
    router.refresh();
  };

  return (
    <div className="rounded-[26px] bg-white p-6 text-center shadow-[0_18px_40px_rgba(71,60,51,0.14)] md:p-8">
      <h2 className="font-heading text-lg font-extrabold text-cocoa">Sign in</h2>
      <p className="mt-1 text-sm text-cocoa-muted">
        Use your email and password, or continue with Google.
      </p>

      <form onSubmit={handlePasswordSignIn} className="mt-5 space-y-3 text-left">
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            required
            placeholder="Password"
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
        <button
          type="submit"
          disabled={passwordLoading}
          className="min-h-11 w-full rounded-full bg-forest text-sm font-bold text-cream transition-colors hover:bg-deep disabled:pointer-events-none disabled:opacity-50"
        >
          {passwordLoading ? "Signing in..." : "Sign in"}
        </button>
        <div className="text-center">
          <Link href="/auth/forgot-password" className="text-xs font-semibold text-forest hover:underline">
            Forgot password?
          </Link>
        </div>
        {passwordError && (
          <div role="alert" className="flex items-center justify-center gap-2 text-sm text-stamp">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {passwordError}
          </div>
        )}
      </form>

      <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-cocoa-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googleLoading}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-butter text-sm font-bold text-cocoa transition-colors hover:bg-peach disabled:pointer-events-none disabled:opacity-50"
      >
        <GoogleIcon className="h-4 w-4" />
        {googleLoading ? "Redirecting..." : "Continue with Google"}
      </button>

      {(googleError || urlError) && (
        <div role="alert" className="mt-4 flex items-center justify-center gap-2 text-sm text-stamp">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {googleError || (urlError && ERROR_MESSAGES[urlError]) || "Something went wrong signing you in."}
        </div>
      )}

      <p className="mt-5 text-xs text-cocoa-muted">
        New here?{" "}
        <Link href="/auth/sign-up" className="font-semibold text-forest hover:underline">
          Create an account
        </Link>
        , or message us on WhatsApp if you need help.
      </p>
    </div>
  );
}
