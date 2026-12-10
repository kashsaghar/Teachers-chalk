"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function LogoutButton({ dark = false }: { dark?: boolean }) {
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <button
      onClick={handleLogout}
      className={cn(
        "flex items-center gap-2 rounded-full border-[1.5px] px-4 py-2 text-sm font-medium transition-colors",
        dark
          ? "border-cream/30 text-cream hover:border-cream hover:bg-cream/10"
          : "border-cocoa text-cocoa hover:bg-cream"
      )}
    >
      <LogOut className="h-4 w-4" /> Sign out
    </button>
  );
}
