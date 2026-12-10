import "server-only";
import type { Profile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createBunnyVideo, deleteBunnyVideo, getTusUploadAuth } from "@/lib/bunnyStream";
import { assertTeacherTagAllowed } from "@/lib/content/tagAuthorization";
import type { DeleteResult } from "@/lib/content/types";
import { subjects } from "@/data/subjects";

export type VideoInput = {
  title: string;
  description?: string;
  /** Free-text subject label — the admin path, unrestricted. */
  subject?: string;
  /** Subject slug from a teacher's assignments — triggers the tag-authorization check. */
  subjectSlug?: string;
  level?: string;
  requiredTag: string;
};

export type VideoUpdateInput = Partial<VideoInput>;

/** Admin sees every video (with its creator's name); a teacher sees only their own. */
export function listPrivateVideos(caller: Profile) {
  const supabase = createAdminClient();
  const query = supabase
    .from("private_videos")
    .select(
      "id, title, description, subject, level, required_tag, bunny_video_id, created_by, created_at, creator:profiles!created_by(full_name, email)"
    )
    .order("created_at", { ascending: false });

  return caller.role === "teacher" ? query.eq("created_by", caller.id) : query;
}

export async function createPrivateVideo(caller: Profile, input: VideoInput) {
  let subjectLabel = input.subject ?? null;

  if (caller.role === "teacher") {
    if (!input.subjectSlug) throw new Error("subjectSlug is required");
    await assertTeacherTagAllowed(caller.id, input.subjectSlug, input.requiredTag);
    subjectLabel = subjects.find((s) => s.slug === input.subjectSlug)?.label ?? input.subjectSlug;
  }

  const bunnyVideoId = await createBunnyVideo(input.title);

  const supabase = createAdminClient();
  const { data: row, error } = await supabase
    .from("private_videos")
    .insert({
      title: input.title,
      description: input.description || null,
      subject: subjectLabel,
      level: input.level || null,
      required_tag: input.requiredTag,
      bunny_video_id: bunnyVideoId,
      created_by: caller.id,
    })
    .select("id")
    .single();

  if (error) throw error;

  return { videoRowId: row.id, bunnyVideoId, upload: getTusUploadAuth(bunnyVideoId) };
}

/**
 * Metadata-only edit — does not touch the uploaded file. A teacher's
 * subject/tag are always re-validated against their current assignments,
 * even when unchanged, so a later admin edit to those assignments takes
 * effect immediately rather than only on the next upload.
 */
export async function updatePrivateVideo(caller: Profile, id: string, input: VideoUpdateInput): Promise<DeleteResult> {
  const supabase = createAdminClient();
  const { data: existing } = await supabase
    .from("private_videos")
    .select("created_by, subject, required_tag")
    .eq("id", id)
    .single();

  if (!existing) return { notFound: true };
  if (caller.role === "teacher" && existing.created_by !== caller.id) return { forbidden: true };

  const updates: Record<string, unknown> = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.description !== undefined) updates.description = input.description || null;
  if (input.level !== undefined) updates.level = input.level || null;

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

  const { error } = await supabase.from("private_videos").update(updates).eq("id", id);
  if (error) throw error;

  return { ok: true };
}

export async function deletePrivateVideo(caller: Profile, id: string): Promise<DeleteResult> {
  const supabase = createAdminClient();
  const { data: video } = await supabase
    .from("private_videos")
    .select("created_by, bunny_video_id")
    .eq("id", id)
    .single();

  if (!video) return { notFound: true };
  if (caller.role === "teacher" && video.created_by !== caller.id) return { forbidden: true };

  await deleteBunnyVideo(video.bunny_video_id);
  const { error } = await supabase.from("private_videos").delete().eq("id", id);
  if (error) throw error;

  return { ok: true };
}
