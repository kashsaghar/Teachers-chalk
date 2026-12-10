"use client";

import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { NoteUploadForm } from "@/components/admin/NoteUploadForm";
import { ContentEditForm } from "@/components/admin/ContentEditForm";
import type { SubjectAssignment } from "@/components/admin/VideoUploadForm";
import { subjects } from "@/data/subjects";

type PrivateNote = {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  level: string | null;
  topic: string | null;
  required_tag: string;
  file_name: string;
};

export function TeacherNotesPanel() {
  const [notes, setNotes] = useState<PrivateNote[] | null>(null);
  const [assignments, setAssignments] = useState<SubjectAssignment[] | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadNotes = async () => {
    const res = await fetch("/api/teacher/notes");
    const data = await res.json();
    if (res.ok) setNotes(data.notes);
  };

  useEffect(() => {
    let ignore = false;

    (async () => {
      const [notesRes, assignmentsRes] = await Promise.all([
        fetch("/api/teacher/notes"),
        fetch("/api/teacher/assignments"),
      ]);
      const notesData = await notesRes.json();
      const assignmentsData = await assignmentsRes.json();
      if (ignore) return;

      if (notesRes.ok) setNotes(notesData.notes);
      if (assignmentsRes.ok) {
        setAssignments(
          (assignmentsData.assignments as { subject_slug: string; allowed_tags: string[] }[]).map((a) => ({
            subjectSlug: a.subject_slug,
            subjectLabel: subjects.find((s) => s.slug === a.subject_slug)?.label ?? a.subject_slug,
            allowedTags: a.allowed_tags,
          }))
        );
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this note? This also removes the uploaded file.")) return;
    await fetch(`/api/teacher/notes/${id}`, { method: "DELETE" });
    loadNotes();
  };

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Your Notes</h2>

      <div className="mt-4">
        {assignments === null ? (
          <p className="text-sm text-cocoa-muted">Loading...</p>
        ) : assignments.length === 0 ? (
          <p className="rounded-[18px] bg-sage-tint p-4 text-sm text-cocoa">
            You haven&apos;t been assigned a subject yet. Ask your admin to assign one before uploading.
          </p>
        ) : (
          <NoteUploadForm endpoint="/api/teacher/notes" assignments={assignments} onUploaded={loadNotes} />
        )}
      </div>

      <div className="mt-6 space-y-3">
        {notes === null && <p className="text-sm text-cocoa-muted">Loading...</p>}
        {notes?.length === 0 && <p className="text-sm text-cocoa-muted">No notes uploaded yet.</p>}
        {notes?.map((note) =>
          editingId === note.id ? (
            <ContentEditForm
              key={note.id}
              kind="note"
              endpoint={`/api/teacher/notes/${note.id}`}
              initial={{
                title: note.title,
                description: note.description,
                subject: note.subject,
                level: note.level,
                topic: note.topic,
                requiredTag: note.required_tag,
              }}
              assignments={assignments ?? []}
              onSaved={() => {
                setEditingId(null);
                loadNotes();
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <div key={note.id} className="flex items-center justify-between rounded-[22px] border border-line p-3">
              <div>
                <p className="text-sm font-semibold text-cocoa">{note.title}</p>
                <p className="text-xs text-cocoa-muted">
                  {[note.subject, note.level, note.topic].filter(Boolean).join(" · ")} · tag: {note.required_tag} ·{" "}
                  {note.file_name}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  onClick={() => setEditingId(note.id)}
                  aria-label={`Edit ${note.title}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-cocoa-muted hover:bg-sage-tint"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(note.id)}
                  aria-label={`Delete ${note.title}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-stamp hover:bg-peach-tint"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
}
