import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { subjects } from "@/data/subjects";
import { listVisibleAnnouncementsFor } from "@/lib/content/announcements";
import { AnnouncementsBanner } from "@/components/portal/AnnouncementsBanner";

export const metadata: Metadata = {
  title: "Teacher Dashboard | Teacher's Chalk",
};

export default async function TeacherDashboardPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/teacher");

  const supabase = createAdminClient();
  const [{ data: assignments }, { count: videoCount }, { count: noteCount }, announcements] = await Promise.all([
    supabase.from("teacher_assignments").select("subject_slug, allowed_tags").eq("teacher_id", profile.id),
    supabase.from("private_videos").select("*", { count: "exact", head: true }).eq("created_by", profile.id),
    supabase.from("private_notes").select("*", { count: "exact", head: true }).eq("created_by", profile.id),
    listVisibleAnnouncementsFor("teacher"),
  ]);

  const allowedTags = Array.from(new Set((assignments ?? []).flatMap((a) => a.allowed_tags)));
  const { count: studentCount } = allowedTags.length
    ? await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "student")
        .overlaps("access_tags", allowedTags)
    : { count: 0 };

  return (
    <div className="space-y-6">
      <AnnouncementsBanner announcements={announcements} />

      <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
        <h2 className="font-heading text-lg font-extrabold text-deep">Your subjects</h2>
        {assignments?.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {assignments.map((a) => {
              const label = subjects.find((s) => s.slug === a.subject_slug)?.label ?? a.subject_slug;
              return (
                <li key={a.subject_slug} className="rounded-full bg-sage-tint px-3 py-1.5 text-sm text-cocoa">
                  <strong className="font-semibold">{label}</strong> — {a.allowed_tags.join(", ")}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-cocoa-muted">
            No subjects assigned yet — ask your admin to assign you one before you can upload content.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Videos uploaded" value={videoCount ?? 0} />
        <StatCard label="Notes uploaded" value={noteCount ?? 0} />
        <StatCard label="Students reachable" value={studentCount ?? 0} />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[22px] bg-white p-5 text-center shadow-[0_10px_30px_rgba(71,60,51,0.08)]">
      <p className="font-heading text-3xl font-extrabold text-deep">{value}</p>
      <p className="mt-1 text-sm text-cocoa-muted">{label}</p>
    </div>
  );
}
