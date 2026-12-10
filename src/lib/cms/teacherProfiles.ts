import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { teachers as staticTeachers, type Teacher } from "@/data/teachers";
import type { Level } from "@/lib/tagVideo";

function slugify(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "teacher"
  );
}

export type TeacherProfileRow = {
  id: string;
  slug: string;
  name: string;
  photo: string | null;
  subjects: string[];
  levels: string[];
  qualifications: string;
  years_experience: number;
  bio: string;
  best_results: string | null;
  sort_order: number;
};

function rowToTeacher(row: TeacherProfileRow): Teacher {
  return {
    slug: row.slug,
    name: row.name,
    photo: row.photo ?? undefined,
    subjects: row.subjects,
    levels: row.levels as Level[],
    qualifications: row.qualifications,
    yearsExperience: row.years_experience,
    bio: row.bio,
    bestResults: row.best_results ?? undefined,
  };
}

/**
 * For public pages: the full faculty roster, admin-managed. Unlike subjects
 * or homepage sections, there's no fixed structural set to merge over — the
 * DB rows (in sort_order) ARE the roster. Falls back to the static
 * src/data/teachers.ts list only when the DB is unreachable or not yet
 * seeded, so the page is never blank.
 */
export async function getResolvedTeachers(): Promise<Teacher[]> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.from("teacher_profiles").select("*").order("sort_order");
    if (error || !data || data.length === 0) return staticTeachers;
    return data.map(rowToTeacher);
  } catch {
    return staticTeachers;
  }
}

export async function listTeacherProfilesForAdmin(): Promise<TeacherProfileRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("teacher_profiles").select("*").order("sort_order");
  if (error) throw error;
  return data;
}

export type TeacherProfileInput = {
  name: string;
  photo?: string | null;
  subjects: string[];
  levels: string[];
  qualifications: string;
  yearsExperience: number;
  bio: string;
  bestResults?: string | null;
};

export async function createTeacherProfile(input: TeacherProfileInput): Promise<TeacherProfileRow> {
  const supabase = createAdminClient();

  const { data: last } = await supabase
    .from("teacher_profiles")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  const nextOrder = last && last[0] ? last[0].sort_order + 1 : 0;

  const baseSlug = slugify(input.name);
  let slug = baseSlug;
  let suffix = 1;
  while (true) {
    const { data: clash } = await supabase.from("teacher_profiles").select("id").eq("slug", slug).maybeSingle();
    if (!clash) break;
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const { data, error } = await supabase
    .from("teacher_profiles")
    .insert({
      slug,
      name: input.name,
      photo: input.photo ?? null,
      subjects: input.subjects,
      levels: input.levels,
      qualifications: input.qualifications,
      years_experience: input.yearsExperience,
      bio: input.bio,
      best_results: input.bestResults ?? null,
      sort_order: nextOrder,
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to create teacher profile");
  return data;
}

export async function updateTeacherProfile(
  id: string,
  input: Partial<TeacherProfileInput> & { sortOrder?: number }
): Promise<void> {
  const supabase = createAdminClient();
  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.photo !== undefined) updates.photo = input.photo;
  if (input.subjects !== undefined) updates.subjects = input.subjects;
  if (input.levels !== undefined) updates.levels = input.levels;
  if (input.qualifications !== undefined) updates.qualifications = input.qualifications;
  if (input.yearsExperience !== undefined) updates.years_experience = input.yearsExperience;
  if (input.bio !== undefined) updates.bio = input.bio;
  if (input.bestResults !== undefined) updates.best_results = input.bestResults;
  if (input.sortOrder !== undefined) updates.sort_order = input.sortOrder;

  const { error } = await supabase.from("teacher_profiles").update(updates).eq("id", id);
  if (error) throw error;
}

export async function deleteTeacherProfile(id: string): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("teacher_profiles").delete().eq("id", id);
  if (error) throw error;
}
