import "server-only";
import { randomUUID } from "crypto";
import type { Profile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertTeacherTagAllowed } from "@/lib/content/tagAuthorization";
import { subjects } from "@/data/subjects";
import type { DeleteResult } from "@/lib/content/types";

const NOTES_BUCKET = "notes";

export type NoteInput = {
  title: string;
  description?: string;
  teacher?: string;
  /** Free-text subject label — the admin path, unrestricted. */
  subject?: string;
  /** Subject slug from a teacher's assignments — triggers the tag-authorization check. */
  subjectSlug?: string;
  level?: string;
  topic?: string;
  requiredTag: string;
  file: File;
};

export type NoteUpdateInput = Partial<Omit<NoteInput, "file">>;

/** Admin sees every note (with its creator's name); a teacher sees only their own. */
export function listPrivateNotes(caller: Profile) {
  const supabase = createAdminClient();
  const query = supabase
    .from("private_notes")
    .select(
      "id, title, description, teacher, subject, level, topic, required_tag, file_name, created_by, created_at, creator:profiles!created_by(full_name, email)"
    )
    .order("created_at", { ascending: false });

  return caller.role === "teacher" ? query.eq("created_by", caller.id) : query;
}

export async function createPrivateNote(caller: Profile, input: NoteInput) {
  let subjectLabel = input.subject ?? null;

  if (caller.role === "teacher") {
    if (!input.subjectSlug) throw new Error("subjectSlug is required");
    await assertTeacherTagAllowed(caller.id, input.subjectSlug, input.requiredTag);
    subjectLabel = subjects.find((s) => s.slug === input.subjectSlug)?.label ?? input.subjectSlug;
  }

  const supabase = createAdminClient();
  const filePath = `${randomUUID()}/${input.file.name}`;

  const { error: uploadError } = await supabase.storage
    .from(NOTES_BUCKET)
    .upload(filePath, Buffer.from(await input.file.arrayBuffer()), {
      contentType: input.file.type || "application/octet-stream",
      upsert: false,
    });
  if (uploadError) throw uploadError;

  const { data: row, error } = await supabase
    .from("private_notes")
    .insert({
      title: input.title,
      description: input.description || null,
      teacher: input.teacher || null,
      subject: subjectLabel,
      level: input.level || null,
      topic: input.topic || null,
      required_tag: input.requiredTag,
      file_path: filePath,
      file_name: input.file.name,
      created_by: caller.id,
    })
    .select("id")
    .single();

  if (error) {
    await supabase.storage.from(NOTES_BUCKET).remove([filePath]);
    throw error;
  }

  return { id: row.id };
}

/** Metadata-only edit — does not touch the uploaded file. */
export async function updatePrivateNote(caller: Profile, id: string, input: NoteUpdateInput): Promise<DeleteResult> {
  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("private_notes")
    .select("created_by, subject, required_tag")
    .eq("id", id)
    .single();

  if (!existing) return { notFound: true };
  if (caller.role === "teacher" && existing.created_by !== caller.id) return { forbidden: true };

  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.description !== undefined) updates.description = input.description || null;
  if (input.level !== undefined) updates.level = input.level || null;
  if (input.topic !== undefined) updates.topic = input.topic || null;
  if (caller.role === "admin" && input.teacher !== undefined) updates.teacher = input.teacher || null;

  const requiredTag = input.requiredTag ?? existing.required_tag;
  let subjectLabel = existing.subject;

  if (caller.role === "teacher") {
    const subjectSlug = input.subjectSlug ?? subjects.find((s) => s.label === existing.subject)?.slug;
    if (!subjectSlug) throw new Error("subjectSlug is required");
    await assertTeacherTagAllowed(caller.id, subjectSlug, requiredTag);
    subjectLabel = subjects.find((s) => s.slug === subjectSlug)?.label ?? subjectSlug;
  } else if (input.subject !== undefined) {
    subjectLabel = input.subject || null;
  }

  updates.subject = subjectLabel;
  updates.required_tag = requiredTag;

  const { error } = await supabase.from("private_notes").update(updates).eq("id", id);
  if (error) throw error;

  return { ok: true };
}

export async function deletePrivateNote(caller: Profile, id: string): Promise<DeleteResult> {
  const supabase = createAdminClient();
  const { data: note } = await supabase.from("private_notes").select("created_by, file_path").eq("id", id).single();

  if (!note) return { notFound: true };
  if (caller.role === "teacher" && note.created_by !== caller.id) return { forbidden: true };

  await supabase.storage.from(NOTES_BUCKET).remove([note.file_path]);
  const { error } = await supabase.from("private_notes").delete().eq("id", id);
  if (error) throw error;

  return { ok: true };
}
