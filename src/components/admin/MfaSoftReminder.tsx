"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, X } from "lucide-react";

const DISMISS_KEY = "mfa-reminder-dismissed";

export function MfaSoftReminder() {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    let ignore = false;
    queueMicrotask(() => {
      if (!ignore) setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1");
    });
    return () => {
      ignore = true;
    };
  }, []);

  if (dismissed) return null;

  return (
    <div className="mb-6 flex items-center justify-between gap-3 rounded-[18px] border border-butter bg-butter-tint px-4 py-3 text-sm text-cocoa">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 text-stamp" />
        <span>
          Your admin account doesn&apos;t have two-factor authentication set up yet.{" "}
          <Link href="/admin/settings/security" className="font-semibold text-forest hover:underline">
            Set it up now
          </Link>
          .
        </span>
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          sessionStorage.setItem(DISMISS_KEY, "1");
          setDismissed(true);
        }}
        className="shrink-0 rounded-full p-1 hover:bg-butter"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
