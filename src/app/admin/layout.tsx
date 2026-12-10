import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PortalHeader } from "@/components/portal/PortalHeader";
import { PortalSidebar } from "@/components/portal/PortalSidebar";
import { MfaSoftReminder } from "@/components/admin/MfaSoftReminder";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/admin");
  if (profile.role !== "admin") redirect("/my-courses?error=forbidden");

  const supabase = await createClient();
  const { data: factorsData } = await supabase.auth.mfa.listFactors();
  const hasVerifiedTotp = factorsData?.totp?.some((factor) => factor.status === "verified") ?? false;

  return (
    <div className="bg-cream">
      <PortalHeader variant="admin" title="Admin" subtitle={`Signed in as ${profile.email}`} />

      <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">
        {!hasVerifiedTotp && <MfaSoftReminder />}
        <div className="flex flex-col gap-8 md:flex-row">
          <PortalSidebar variant="admin" />
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
