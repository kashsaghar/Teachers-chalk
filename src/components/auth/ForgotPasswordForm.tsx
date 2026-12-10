"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/set-password`,
    });

    setLoading(false);

    // Always show the same success state regardless of whether the email
    // is registered — resetPasswordForEmail is designed not to leak that,
    // and we shouldn't undo it with a different message on our end.
    if (resetError) {
      setError("Something went wrong sending that email. Please try again in a moment.");
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <div className="rounded-[26px] bg-white p-6 text-center shadow-[0_18px_40px_rgba(71,60,51,0.14)] md:p-8">
        <CheckCircle2 className="mx-auto h-8 w-8 text-forest" />
        <h2 className="mt-3 font-heading text-lg font-extrabold text-cocoa">Check your email</h2>
        <p className="mt-1 text-sm text-cocoa-muted">
          If an account exists for <strong>{email}</strong>, we&apos;ve sent a link to reset your password.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-[26px] bg-white p-6 text-center shadow-[0_18px_40px_rgba(71,60,51,0.14)] md:p-8">
      <h2 className="font-heading text-lg font-extrabold text-cocoa">Reset your password</h2>
      <p className="mt-1 text-sm text-cocoa-muted">Enter your email and we&apos;ll send you a reset link.</p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3 text-left">
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 w-full rounded-full bg-forest text-sm font-bold text-cream transition-colors hover:bg-deep disabled:pointer-events-none disabled:opacity-50"
        >
          {loading ? "Sending..." : "Send reset link"}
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
