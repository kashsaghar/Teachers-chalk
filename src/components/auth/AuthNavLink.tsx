"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { AuthStatus } from "@/lib/useAuthStatus";
import { destinationForRole } from "@/lib/roles";

export function AuthNavLink({
  status,
  email,
  name,
  className,
  onNavigate,
}: AuthStatus & { className?: string; onNavigate?: () => void }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  if (status === "loading" || status === "guest") {
    return (
      <Link href="/login" className={className} onClick={onNavigate}>
        <User className="h-4 w-4" /> Student Login
      </Link>
    );
  }

  const displayName = name || email?.split("@")[0] || "Account";
  const dashboardHref = status === "admin" || status === "teacher" ? destinationForRole(status) : "/my-courses";
  const dashboardLabel =
    status === "admin" ? "Admin Dashboard" : status === "teacher" ? "Teacher Dashboard" : "My Courses";

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setOpen(false);
    onNavigate?.();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" className={cn(className, "flex items-center gap-1.5")} onClick={() => setOpen((v) => !v)}>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-cream">
          {displayName.charAt(0).toUpperCase()}
        </span>
        <span className="truncate">{displayName}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0" />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 min-w-48 rounded-2xl border border-line bg-cream p-2 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
          <Link
            href={dashboardHref}
            className="block rounded-xl px-3 py-2 text-sm text-cocoa hover:bg-sage-tint"
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
          >
            {dashboardLabel}
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-cocoa hover:bg-sage-tint"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
