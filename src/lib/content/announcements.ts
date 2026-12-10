import "server-only";
import type { Profile } from "@/lib/auth";
import type { Role } from "@/lib/roles";
import { createAdminClient } from "@/lib/supabase/admin";

export type AnnouncementAudience = "all" | "students" | "teachers";

export type AnnouncementInput = {
  title: string;
  body: string;
  audience?: AnnouncementAudience;
  isActive?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
};

export type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  starts_at: string | null;
  ends_at: string | null;
};

/**
 * Pure predicate, unit-tested separately from the DB round trip below.
 * Admin always sees everything active and in-date, regardless of audience —
 * their dashboard is an operational view, not a targeted feed.
 */
export function isAnnouncementVisible(
  announcement: Pick<Announcement, "audience" | "starts_at" | "ends_at">,
  role: Role,
  now: Date
): boolean {
  const audienceMatches =
    role === "admin" ||
    announcement.audience === "all" ||
    (announcement.audience === "students" && role === "student") ||
    (announcement.audience === "teachers" && role === "teacher");

  if (!audienceMatches) return false;
  if (announcement.starts_at && new Date(announcement.starts_at) > now) return false;
  if (announcement.ends_at && new Date(announcement.ends_at) < now) return false;

  return true;
}

export async function listAnnouncementsForAdmin() {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("id, title, body, audience, is_active, starts_at, ends_at, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function createAnnouncement(caller: Profile, input: AnnouncementInput): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("announcements").insert({
    title: input.title,
    body: input.body,
    audience: input.audience ?? "all",
    is_active: input.isActive ?? true,
    starts_at: input.startsAt || null,
    ends_at: input.endsAt || null,
    created_by: caller.id,
  });
  if (error) throw error;
}

export async function updateAnnouncement(id: string, input: Partial<AnnouncementInput>): Promise<void> {
  const supabase = createAdminClient();
  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.body !== undefined) updates.body = input.body;
  if (input.audience !== undefined) updates.audience = input.audience;
  if (input.isActive !== undefined) updates.is_active = input.isActive;
  if (input.startsAt !== undefined) updates.starts_at = input.startsAt || null;
  if (input.endsAt !== undefined) updates.ends_at = input.endsAt || null;

  const { error } = await supabase.from("announcements").update(updates).eq("id", id);
  if (error) throw error;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) throw error;
}

/** For student/teacher/admin dashboards: active, in-date, audience-matched announcements. */
export async function listVisibleAnnouncementsFor(role: Role): Promise<Announcement[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("id, title, body, audience, starts_at, ends_at")
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const now = new Date();
  return (data ?? []).filter((a) => isAnnouncementVisible(a, role, now));
}
