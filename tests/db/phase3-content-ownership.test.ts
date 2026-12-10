import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { localAdminClient, ensureLocalStackReachable, LOCAL_URL, LOCAL_SERVICE_ROLE_KEY } from "./client";
import type { Role } from "@/lib/roles";
import type { Profile } from "@/lib/auth";

// Point the app's own admin client (used inside src/lib/content/*) at the
// local stack before any of those modules are called. These are the same
// fixed, non-secret local-CLI defaults documented in ./client.ts — this can
// never accidentally touch production, since it's set unconditionally here
// regardless of anything in .env.local.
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

describe("assertTeacherTagAllowed — real DB lookup", () => {
  it("resolves when the teacher is assigned that subject + tag", async () => {
    const { assertTeacherTagAllowed } = await import("@/lib/content/tagAuthorization");
    const teacher = await createTestUser("tag-ok");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: teacher.id, subject_slug: "physics", allowed_tags: ["physics-o-level"] });

    await expect(assertTeacherTagAllowed(teacher.id, "physics", "physics-o-level")).resolves.toBeUndefined();
  });

  it("throws for a tag outside the assignment", async () => {
    const { assertTeacherTagAllowed, TagNotAuthorizedError } = await import("@/lib/content/tagAuthorization");
    const teacher = await createTestUser("tag-bad");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: teacher.id, subject_slug: "physics", allowed_tags: ["physics-o-level"] });

    await expect(assertTeacherTagAllowed(teacher.id, "physics", "physics-a-level")).rejects.toBeInstanceOf(
      TagNotAuthorizedError
    );
  });

  it("throws when the teacher has no assignment for that subject at all", async () => {
    const { assertTeacherTagAllowed, TagNotAuthorizedError } = await import("@/lib/content/tagAuthorization");
    const teacher = await createTestUser("tag-none");

    await expect(assertTeacherTagAllowed(teacher.id, "chemistry", "chemistry-o-level")).rejects.toBeInstanceOf(
      TagNotAuthorizedError
    );
  });
});

describe("createPrivateVideo / listPrivateVideos — teacher ownership, real DB", () => {
  it("rejects an unauthorized subject/tag combination before writing any row", async () => {
    const { createPrivateVideo } = await import("@/lib/content/videos");
    const { TagNotAuthorizedError } = await import("@/lib/content/tagAuthorization");
    const teacher = await createTestUser("video-reject");

    await expect(
      createPrivateVideo(asProfile(teacher, "teacher"), {
        title: "Should never be written",
        subjectSlug: "physics",
        requiredTag: "physics-o-level",
      })
    ).rejects.toBeInstanceOf(TagNotAuthorizedError);

    const { data } = await supabase.from("private_videos").select("id").eq("title", "Should never be written");
    expect(data).toEqual([]);
  });

  it("a teacher only sees their own videos, never another teacher's", async () => {
    const { listPrivateVideos } = await import("@/lib/content/videos");
    const teacherA = await createTestUser("video-a");
    const teacherB = await createTestUser("video-b");

    await supabase.from("private_videos").insert([
      { title: "A's video", bunny_video_id: "guid-a", required_tag: "physics-o-level", created_by: teacherA.id },
      { title: "B's video", bunny_video_id: "guid-b", required_tag: "physics-o-level", created_by: teacherB.id },
    ]);

    const { data } = await listPrivateVideos(asProfile(teacherA, "teacher"));

    expect(data?.map((v) => v.title)).toEqual(["A's video"]);
  });

  it("an admin sees every teacher's videos", async () => {
    const { listPrivateVideos } = await import("@/lib/content/videos");
    const admin = await createTestUser("video-admin", "admin");
    const teacher = await createTestUser("video-owner-for-admin");

    await supabase
      .from("private_videos")
      .insert({ title: "Owned by teacher", bunny_video_id: "guid-c", required_tag: "physics-o-level", created_by: teacher.id });

    const { data } = await listPrivateVideos(asProfile(admin, "admin"));

    expect(data?.some((v) => v.title === "Owned by teacher")).toBe(true);
  });
});

describe("teacher students view — access_tags overlap, real DB", () => {
  it("only matches students whose access_tags overlap the teacher's allowed_tags", async () => {
    const teacher = await createTestUser("students-teacher");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: teacher.id, subject_slug: "physics", allowed_tags: ["physics-o-level"] });

    const matchingStudent = await createTestUser("matching-student", "student");
    await supabase.from("profiles").update({ access_tags: ["physics-o-level"] }).eq("id", matchingStudent.id);

    const nonMatchingStudent = await createTestUser("non-matching-student", "student");
    await supabase.from("profiles").update({ access_tags: ["chemistry-o-level"] }).eq("id", nonMatchingStudent.id);

    const { data: assignments } = await supabase
      .from("teacher_assignments")
      .select("allowed_tags")
      .eq("teacher_id", teacher.id);
    const allowedTags = Array.from(new Set((assignments ?? []).flatMap((a) => a.allowed_tags)));

    const { data: students } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "student")
      .overlaps("access_tags", allowedTags);

    const ids = students?.map((s) => s.id) ?? [];
    expect(ids).toContain(matchingStudent.id);
    expect(ids).not.toContain(nonMatchingStudent.id);
  });
});
