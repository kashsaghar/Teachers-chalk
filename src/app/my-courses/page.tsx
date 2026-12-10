import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PlayCircle, ShieldAlert } from "lucide-react";
import { PortalHeader } from "@/components/portal/PortalHeader";
import { PortalSidebar } from "@/components/portal/PortalSidebar";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { listVisibleAnnouncementsFor } from "@/lib/content/announcements";
import { AnnouncementsBanner } from "@/components/portal/AnnouncementsBanner";

export const metadata: Metadata = {
  title: "My Courses | Teacher's Chalk",
};

type PrivateVideoRow = {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  level: string | null;
  required_tag: string;
};

export default async function MyCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/my-courses");

  const admin = createAdminClient();
  const [{ data: videos }, announcements] = await Promise.all([
    profile.access_tags.length
      ? admin
          .from("private_videos")
          .select("id, title, description, subject, level, required_tag")
          .in("required_tag", profile.access_tags)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as PrivateVideoRow[] }),
    listVisibleAnnouncementsFor("student"),
  ]);

  return (
    <div className="bg-cream">
      <PortalHeader variant="student" title="My Courses" subtitle={`Signed in as ${profile.email}`} />

      <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">
        <div className="flex flex-col gap-8 md:flex-row">
          <PortalSidebar variant="student" />

          <div className="min-w-0 flex-1">
            {announcements.length > 0 && (
              <div className="mb-6">
                <AnnouncementsBanner announcements={announcements} />
              </div>
            )}

            {error === "forbidden" && (
              <div className="mb-6 flex items-center gap-2 rounded-[18px] border border-stamp/30 bg-peach-tint px-4 py-3 text-sm text-stamp">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                You don&apos;t have admin access, so you were brought here instead.
              </div>
            )}

            {!videos || videos.length === 0 ? (
              <div className="rounded-[26px] bg-sage-tint p-12 text-center">
                <p className="text-base text-cocoa">No private lectures have been shared with you yet.</p>
                <p className="mt-2 text-sm text-cocoa-muted">
                  Once your teacher uploads a recording for your class, it will show up here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {videos.map((video: PrivateVideoRow) => (
                  <Link
                    key={video.id}
                    href={`/my-courses/${video.id}`}
                    className="group block rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)] transition-transform duration-200 hover:-translate-y-1 motion-reduce:hover:-translate-y-0"
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-butter text-cocoa">
                      <PlayCircle className="h-6 w-6" />
                    </span>
                    <h3 className="mt-3 font-heading text-base font-extrabold text-deep">{video.title}</h3>
                    {(video.subject || video.level) && (
                      <p className="mt-1 text-xs text-cocoa-muted">
                        {[video.subject, video.level].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
