import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/roles";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  role: Role;
  access_tags: string[];
  is_active: boolean;
};

/**
 * Returns the signed-in user's profile, or null if signed out OR
 * deactivated — callers throughout the app already treat a null profile
 * as "not logged in" and redirect to /login, so deactivation is enforced
 * here once rather than in every page/route individually.
 */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, access_tags, is_active")
    .eq("id", user.id)
    .single();

  if (!profile || !(profile as Profile).is_active) return null;

  return profile as Profile;
}

/** For API routes: returns the admin's profile, or null if not an admin. */
export async function requireAdmin(): Promise<Profile | null> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") return null;
  return profile;
}

/** For API routes: returns the teacher's profile, or null if not a teacher. */
export async function requireTeacher(): Promise<Profile | null> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "teacher") return null;
  return profile;
}

/** For API routes shared between teacher and admin content management. */
export async function requireTeacherOrAdmin(): Promise<Profile | null> {
  const profile = await getCurrentProfile();
  if (!profile || (profile.role !== "teacher" && profile.role !== "admin")) return null;
  return profile;
}
