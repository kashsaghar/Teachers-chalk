import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { subjects as staticSubjects, type Subject } from "@/data/subjects";

/**
 * For public pages: the static subject list (slug + videoSubject, both
 * developer-managed since they're load-bearing for video tagging, teacher
 * assignments and routing) with label/topics overridden from the DB when a
 * matching row exists. Never throws — a DB outage or a missing row degrades
 * to the static label/topics rather than blanking a subject's content.
 */
export async function getResolvedSubjects(): Promise<Subject[]> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.from("subject_sections").select("subject_slug, label, topics");
    if (error || !data) return staticSubjects;

    const bySlug = new Map(data.map((row) => [row.subject_slug, row]));
    return staticSubjects.map((subject) => {
      const row = bySlug.get(subject.slug);
      if (!row) return subject;
      return { ...subject, label: row.label, topics: row.topics as string[] };
    });
  } catch {
    return staticSubjects;
  }
}

export type SubjectSectionRow = { id: string; subject_slug: string; label: string; topics: string[] };

export async function listSubjectSectionsForAdmin(): Promise<SubjectSectionRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("subject_sections")
    .select("id, subject_slug, label, topics")
    .order("subject_slug");
  if (error) throw error;
  return data;
}

export async function updateSubjectSection(id: string, input: { label?: string; topics?: string[] }): Promise<void> {
  const supabase = createAdminClient();
  const updates: Record<string, unknown> = {};
  if (input.label !== undefined) updates.label = input.label;
  if (input.topics !== undefined) updates.topics = input.topics;
  const { error } = await supabase.from("subject_sections").update(updates).eq("id", id);
  if (error) throw error;
}
