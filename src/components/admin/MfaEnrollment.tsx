"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, ShieldCheck, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Pending = { factorId: string; qrCode: string; secret: string };

export function MfaEnrollment() {
  // listFactors()'s `totp` array only ever contains already-verified TOTP
  // factors by design (unverified/pending ones only show up in `all`).
  const [verifiedFactors, setVerifiedFactors] = useState<{ id: string }[] | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadFactors = async () => {
    const supabase = createClient();
    const { data } = await supabase.auth.mfa.listFactors();
    setVerifiedFactors(data?.totp ?? []);
  };

  useEffect(() => {
    let ignore = false;

    (async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.mfa.listFactors();
      if (!ignore) setVerifiedFactors(data?.totp ?? []);
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const startEnroll = async () => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    const supabase = createClient();

    // Only one unverified TOTP factor can be pending at a time — clear any
    // abandoned attempt from before so a fresh enroll doesn't collide with it.
    // Unverified factors only show up in `all`, not in the per-type `totp` array.
    const { data: existing } = await supabase.auth.mfa.listFactors();
    for (const factor of existing?.all ?? []) {
      if (factor.factor_type === "totp" && factor.status === "unverified") {
        await supabase.auth.mfa.unenroll({ factorId: factor.id });
      }
    }

    const { data, error: enrollError } = await supabase.auth.mfa.enroll({ factorType: "totp" });
    setBusy(false);

    if (enrollError || !data) {
      setError(enrollError?.message || "Couldn't start enrollment. Please try again.");
      return;
    }

    setPending({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
  };

  const verifyEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending) return;
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
      factorId: pending.factorId,
    });

    if (challengeError || !challenge) {
      setBusy(false);
      setError(challengeError?.message || "Couldn't verify that code. Please try again.");
      return;
    }

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId: pending.factorId,
      challengeId: challenge.id,
      code,
    });

    setBusy(false);

    if (verifyError) {
      setError(verifyError.message);
      return;
    }

    setPending(null);
    setCode("");
    setSuccess("Two-factor authentication is now enabled on your account.");
    loadFactors();
  };

  const removeFactor = async (factorId: string) => {
    if (!confirm("Remove this authenticator? You'll be able to set up a new one afterward.")) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    loadFactors();
  };

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Two-Factor Authentication</h2>
      <p className="mt-1 text-sm text-cocoa-muted">
        Protect your admin account with an authenticator app (Google Authenticator, Authy, 1Password, etc.).
      </p>

      {success && (
        <div className="mt-4 flex items-center gap-2 rounded-[18px] border border-forest/30 bg-sage-tint px-4 py-3 text-sm text-cocoa">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-forest" />
          {success}
        </div>
      )}

      {verifiedFactors === null && <p className="mt-4 text-sm text-cocoa-muted">Loading...</p>}

      {verifiedFactors !== null && verifiedFactors.length > 0 && (
        <div className="mt-4 space-y-2">
          {verifiedFactors.map((factor) => (
            <div key={factor.id} className="flex items-center justify-between rounded-[18px] border border-line p-3">
              <span className="flex items-center gap-2 text-sm text-cocoa">
                <ShieldCheck className="h-4 w-4 text-forest" />
                Authenticator app enabled
              </span>
              <button
                onClick={() => removeFactor(factor.id)}
                disabled={busy}
                aria-label="Remove authenticator"
                className="flex h-9 w-9 items-center justify-center rounded-full text-stamp hover:bg-peach-tint disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {verifiedFactors !== null && verifiedFactors.length === 0 && !pending && (
        <button
          onClick={startEnroll}
          disabled={busy}
          className="mt-4 min-h-11 rounded-full bg-forest px-6 text-sm font-bold text-cream transition-colors hover:bg-deep disabled:opacity-50"
        >
          {busy ? "Starting..." : "Set up authenticator app"}
        </button>
      )}

      {pending && (
        <form onSubmit={verifyEnroll} className="mt-4 space-y-3 rounded-[22px] bg-sage-tint p-4">
          <p className="text-sm text-cocoa">Scan this QR code with your authenticator app:</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- Supabase returns a data: URI SVG, not a static asset */}
          <img src={pending.qrCode} alt="Scan with your authenticator app" className="mx-auto h-40 w-40" />
          <p className="text-center text-xs text-cocoa-muted">
            Or enter this code manually: <code className="font-mono">{pending.secret}</code>
          </p>
          <input
            type="text"
            inputMode="numeric"
            required
            placeholder="6-digit code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-center text-sm focus:border-forest focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 w-full rounded-full bg-forest text-sm font-bold text-cream transition-colors hover:bg-deep disabled:opacity-50"
          >
            {busy ? "Verifying..." : "Verify & enable"}
          </button>
        </form>
      )}

      {error && (
        <div role="alert" className="mt-4 flex items-center gap-2 text-sm text-stamp">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}
    </section>
  );
}
