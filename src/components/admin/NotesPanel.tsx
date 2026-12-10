"use client";

import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { NoteUploadForm } from "@/components/admin/NoteUploadForm";
import { ContentEditForm } from "@/components/admin/ContentEditForm";

type PrivateNote = {
  id: string;
  title: string;
  description: string | null;
  teacher: string | null;
  subject: string | null;
  level: string | null;
  topic: string | null;
  required_tag: string;
  file_name: string;
  created_by: string | null;
  creator: { full_name: string | null; email: string } | null;
};

type Teacher = { id: string; email: string; full_name: string | null };

export function NotesPanel() {
  const [notes, setNotes] = useState<PrivateNote[] | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadNotes = async () => {
    const res = await fetch("/api/admin/notes");
    const data = await res.json();
    if (res.ok) setNotes(data.notes);
  };

  useEffect(() => {
    let ignore = false;

    (async () => {
      const [notesRes, teachersRes] = await Promise.all([fetch("/api/admin/notes"), fetch("/api/admin/teachers")]);
      const notesData = await notesRes.json();
      const teachersData = await teachersRes.json();
      if (ignore) return;
      if (notesRes.ok) setNotes(notesData.notes);
      if (teachersRes.ok) setTeachers(teachersData.teachers);
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this note? This also removes the uploaded file.")) return;
    await fetch(`/api/admin/notes/${id}`, { method: "DELETE" });
    loadNotes();
  };

  const filteredNotes = notes?.filter((n) => teacherFilter === "all" || n.created_by === teacherFilter);

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Notes</h2>

      <div className="mt-4">
        <NoteUploadForm onUploaded={loadNotes} />
      </div>

      {teachers.length > 0 && (
        <div className="mt-4 flex items-center gap-2">
          <label className="text-sm font-medium text-cocoa-muted">Uploaded by</label>
          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="min-h-10 rounded-full border-[1.5px] border-line bg-cream px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
          >
            <option value="all">Everyone</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name || t.email}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {notes === null && <p className="text-sm text-cocoa-muted">Loading...</p>}
        {filteredNotes?.length === 0 && <p className="text-sm text-cocoa-muted">No notes uploaded yet.</p>}
        {filteredNotes?.map((note) =>
          editingId === note.id ? (
            <ContentEditForm
              key={note.id}
              kind="note"
              endpoint={`/api/admin/notes/${note.id}`}
              initial={{
                title: note.title,
                description: note.description,
                teacher: note.teacher,
                subject: note.subject,
                level: note.level,
                topic: note.topic,
                requiredTag: note.required_tag,
              }}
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
                  {[note.teacher, note.subject, note.level, note.topic].filter(Boolean).join(" · ")} · tag:{" "}
                  {note.required_tag} · {note.file_name} · by {note.creator?.full_name || note.creator?.email || "Admin"}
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
