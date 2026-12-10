import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FileText, Download } from "lucide-react";
import { PortalHeader } from "@/components/portal/PortalHeader";
import { PortalSidebar } from "@/components/portal/PortalSidebar";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Notes | Teacher's Chalk",
};

type PrivateNoteRow = {
  id: string;
  title: string;
  description: string | null;
  teacher: string | null;
  subject: string | null;
  level: string | null;
  topic: string | null;
  file_path: string;
  file_name: string;
};

export default async function MyNotesPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/my-courses/notes");

  const admin = createAdminClient();
  const { data: notes } = profile.access_tags.length
    ? await admin
        .from("private_notes")
        .select("id, title, description, teacher, subject, level, topic, file_path, file_name")
        .in("required_tag", profile.access_tags)
        .order("created_at", { ascending: false })
    : { data: [] as PrivateNoteRow[] };

  const notesWithLinks = await Promise.all(
    (notes ?? []).map(async (note: PrivateNoteRow) => {
      const { data: signed } = await admin.storage.from("notes").createSignedUrl(note.file_path, 60 * 10);
      return { ...note, downloadUrl: signed?.signedUrl ?? null };
    })
  );

  return (
    <div className="bg-cream">
      <PortalHeader variant="student" title="Notes" subtitle={`Signed in as ${profile.email}`} />

      <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">
        <div className="flex flex-col gap-8 md:flex-row">
          <PortalSidebar variant="student" />

          <div className="min-w-0 flex-1">
            {notesWithLinks.length === 0 ? (
              <div className="rounded-[26px] bg-sage-tint p-12 text-center">
                <p className="text-base text-cocoa">No notes have been shared with you yet.</p>
                <p className="mt-2 text-sm text-cocoa-muted">
                  Once your teacher uploads notes for your class, they&apos;ll show up here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {notesWithLinks.map((note) => (
                  <div key={note.id} className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-butter text-cocoa">
                      <FileText className="h-6 w-6" />
                    </span>
                    <h3 className="mt-3 font-heading text-base font-extrabold text-deep">{note.title}</h3>
                    {(note.teacher || note.subject || note.level || note.topic) && (
                      <p className="mt-1 text-xs text-cocoa-muted">
                        {[note.teacher, note.subject, note.level, note.topic].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    {note.description && <p className="mt-2 text-sm text-cocoa/80">{note.description}</p>}
                    {note.downloadUrl ? (
                      <a
                        href={note.downloadUrl}
                        download={note.file_name}
                        className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
                      >
                        <Download className="h-4 w-4" /> Download
                      </a>
                    ) : (
                      <p className="mt-4 text-sm text-stamp">File unavailable</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
