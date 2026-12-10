import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { localAdminClient, ensureLocalStackReachable, LOCAL_URL, LOCAL_SERVICE_ROLE_KEY } from "./client";
import type { Role } from "@/lib/roles";
import type { Profile } from "@/lib/auth";

// Same rationale as phase3-content-ownership.test.ts: point the app's own
// admin client at the local stack before any src/lib/content/* call, using
// the fixed non-secret local-CLI defaults from ./client.ts.
process.env.NEXT_PUBLIC_SUPABASE_URL = LOCAL_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = LOCAL_SERVICE_ROLE_KEY;

const supabase = localAdminClient();
const createdUserIds: string[] = [];

async function createTestUser(label: string, role: Role = "teacher") {
  const { data, error } = await supabase.auth.admin.createUser({
    email: `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("failed to create test user");
  createdUserIds.push(data.user.id);
  await supabase.from("profiles").update({ role }).eq("id", data.user.id);
  return data.user;
}

function asProfile(user: { id: string; email?: string }, role: Role): Profile {
  return { id: user.id, email: user.email!, full_name: null, role, access_tags: [], is_active: true };
}

beforeAll(async () => {
  await ensureLocalStackReachable(supabase);
});

afterEach(async () => {
  while (createdUserIds.length) {
    const id = createdUserIds.pop()!;
    await supabase.from("teacher_assignments").delete().eq("teacher_id", id);
    await supabase.from("private_videos").delete().eq("created_by", id);
    await supabase.from("private_notes").delete().eq("created_by", id);
    await supabase.auth.admin.deleteUser(id);
  }
});

describe("updatePrivateVideo — ownership + re-authorization, real DB", () => {
  it("lets a teacher edit their own video's metadata", async () => {
    const { updatePrivateVideo } = await import("@/lib/content/videos");
    const teacher = await createTestUser("edit-own");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: teacher.id, subject_slug: "physics", allowed_tags: ["physics-o-level"] });

    const { data: video } = await supabase
      .from("private_videos")
      .insert({ title: "Original", bunny_video_id: "guid-edit-1", required_tag: "physics-o-level", created_by: teacher.id })
      .select("id")
      .single();

    const result = await updatePrivateVideo(asProfile(teacher, "teacher"), video!.id, {
      title: "Updated title",
      subjectSlug: "physics",
      requiredTag: "physics-o-level",
    });

    expect(result).toEqual({ ok: true });
    const { data: after } = await supabase.from("private_videos").select("title, subject").eq("id", video!.id).single();
    expect(after?.title).toBe("Updated title");
    expect(after?.subject).toBe("Physics");
  });

  it("re-validates the tag on every edit, even one that doesn't touch the tag", async () => {
    const { updatePrivateVideo } = await import("@/lib/content/videos");
    const { TagNotAuthorizedError } = await import("@/lib/content/tagAuthorization");
    const teacher = await createTestUser("edit-revoked");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: teacher.id, subject_slug: "physics", allowed_tags: ["physics-o-level"] });

    const { data: video } = await supabase
      .from("private_videos")
      .insert({
        title: "Original",
        subject: "Physics",
        bunny_video_id: "guid-edit-2",
        required_tag: "physics-o-level",
        created_by: teacher.id,
      })
      .select("id")
      .single();

    // Admin revokes the assignment after the video was created.
    await supabase.from("teacher_assignments").delete().eq("teacher_id", teacher.id);

    await expect(
      updatePrivateVideo(asProfile(teacher, "teacher"), video!.id, { title: "Just a title change" })
    ).rejects.toBeInstanceOf(TagNotAuthorizedError);

    const { data: after } = await supabase.from("private_videos").select("title").eq("id", video!.id).single();
    expect(after?.title).toBe("Original");
  });

  it("forbids a teacher from editing another teacher's video", async () => {
    const { updatePrivateVideo } = await import("@/lib/content/videos");
    const owner = await createTestUser("edit-owner");
    const intruder = await createTestUser("edit-intruder");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: intruder.id, subject_slug: "physics", allowed_tags: ["physics-o-level"] });

    const { data: video } = await supabase
      .from("private_videos")
      .insert({ title: "Owner's video", bunny_video_id: "guid-edit-3", required_tag: "physics-o-level", created_by: owner.id })
      .select("id")
      .single();

    const result = await updatePrivateVideo(asProfile(intruder, "teacher"), video!.id, { title: "Hijacked" });
    expect(result).toEqual({ forbidden: true });

    const { data: after } = await supabase.from("private_videos").select("title").eq("id", video!.id).single();
    expect(after?.title).toBe("Owner's video");
  });

  it("lets an admin edit any teacher's video, subject free text and all", async () => {
    const { updatePrivateVideo } = await import("@/lib/content/videos");
    const admin = await createTestUser("edit-admin", "admin");
    const teacher = await createTestUser("edit-admin-target");

    const { data: video } = await supabase
      .from("private_videos")
      .insert({ title: "Teacher's video", bunny_video_id: "guid-edit-4", required_tag: "physics-o-level", created_by: teacher.id })
      .select("id")
      .single();

    const result = await updatePrivateVideo(asProfile(admin, "admin"), video!.id, { subject: "Custom Subject" });
    expect(result).toEqual({ ok: true });

    const { data: after } = await supabase.from("private_videos").select("subject").eq("id", video!.id).single();
    expect(after?.subject).toBe("Custom Subject");
  });

  it("returns notFound for a video that doesn't exist", async () => {
    const { updatePrivateVideo } = await import("@/lib/content/videos");
    const admin = await createTestUser("edit-missing", "admin");

    const result = await updatePrivateVideo(asProfile(admin, "admin"), "00000000-0000-0000-0000-000000000000", {
      title: "Nope",
    });
    expect(result).toEqual({ notFound: true });
  });
});

describe("updatePrivateNote — ownership + re-authorization, real DB", () => {
  it("forbids a teacher from editing another teacher's note", async () => {
    const { updatePrivateNote } = await import("@/lib/content/notes");
    const owner = await createTestUser("note-owner");
    const intruder = await createTestUser("note-intruder");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: intruder.id, subject_slug: "chemistry", allowed_tags: ["chemistry-o-level"] });

    const { data: note } = await supabase
      .from("private_notes")
      .insert({
        title: "Owner's note",
        required_tag: "chemistry-o-level",
        file_path: "test/owner-note.pdf",
        file_name: "owner-note.pdf",
        created_by: owner.id,
      })
      .select("id")
      .single();

    const forbidden = await updatePrivateNote(asProfile(intruder, "teacher"), note!.id, { title: "Hijacked" });
    expect(forbidden).toEqual({ forbidden: true });

    const { data: after } = await supabase.from("private_notes").select("title").eq("id", note!.id).single();
    expect(after?.title).toBe("Owner's note");
  });

  it("re-validates a teacher's own tag on note edits too", async () => {
    const { updatePrivateNote } = await import("@/lib/content/notes");
    const { TagNotAuthorizedError } = await import("@/lib/content/tagAuthorization");
    const teacher = await createTestUser("note-reauth");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: teacher.id, subject_slug: "chemistry", allowed_tags: ["chemistry-o-level"] });

    const { data: note } = await supabase
      .from("private_notes")
      .insert({
        title: "Mine",
        required_tag: "chemistry-o-level",
        file_path: "test/mine.pdf",
        file_name: "mine.pdf",
        created_by: teacher.id,
      })
      .select("id")
      .single();

    await expect(
      updatePrivateNote(asProfile(teacher, "teacher"), note!.id, {
        subjectSlug: "chemistry",
        requiredTag: "chemistry-a-level",
      })
    ).rejects.toBeInstanceOf(TagNotAuthorizedError);
  });
});
