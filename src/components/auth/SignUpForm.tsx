"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";

export function SignUpForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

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

    setLoading(true);
    const res = await fetch("/api/auth/sign-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, fullName }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Couldn't create your account. Please try again.");
      return;
    }

    setDone(true);
  };

  if (done) {
    return (
      <div className="rounded-[26px] bg-white p-6 text-center shadow-[0_18px_40px_rgba(71,60,51,0.14)] md:p-8">
        <CheckCircle2 className="mx-auto h-8 w-8 text-forest" />
        <h2 className="mt-3 font-heading text-lg font-extrabold text-cocoa">Account created</h2>
        <p className="mt-1 text-sm text-cocoa-muted">
          An admin needs to approve your account before you can sign in. We&apos;ll let you know once you&apos;re
          set up — or message us on WhatsApp if it&apos;s urgent.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-block min-h-11 w-full rounded-full bg-forest px-4 py-2 text-sm font-bold leading-[2.2] text-cream transition-colors hover:bg-deep"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-[26px] bg-white p-6 text-center shadow-[0_18px_40px_rgba(71,60,51,0.14)] md:p-8">
      <h2 className="font-heading text-lg font-extrabold text-cocoa">Create an account</h2>
      <p className="mt-1 text-sm text-cocoa-muted">
        An admin will review and activate your account after you sign up.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3 text-left">
        <input
          type="text"
          placeholder="Full name (optional)"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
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
          disabled={loading}
          className="min-h-11 w-full rounded-full bg-forest text-sm font-bold text-cream transition-colors hover:bg-deep disabled:pointer-events-none disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Sign up"}
        </button>
        {error && (
          <div role="alert" className="flex items-center justify-center gap-2 text-sm text-stamp">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}
      </form>

      <p className="mt-5 text-xs text-cocoa-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-forest hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
