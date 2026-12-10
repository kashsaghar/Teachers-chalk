import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { destinationForRole } from "@/lib/roles";
import { PortalHeader } from "@/components/portal/PortalHeader";
import { PortalSidebar } from "@/components/portal/PortalSidebar";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/teacher");
  if (profile.role === "student") redirect("/my-courses?error=forbidden");
  if (profile.role !== "teacher") redirect(destinationForRole(profile.role));

  return (
    <div className="bg-cream">
      <PortalHeader variant="teacher" title="Teacher" subtitle={`Signed in as ${profile.email}`} />

      <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">
        <div className="flex flex-col gap-8 md:flex-row">
          <PortalSidebar variant="teacher" />
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
