import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { localAdminClient, ensureLocalStackReachable } from "./client";

const supabase = localAdminClient();
const createdUserIds: string[] = [];

async function createTestUser(label: string) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("failed to create test user");
  createdUserIds.push(data.user.id);
  return data.user;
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

describe("profiles — role + activation (migration 20261209184729)", () => {
  it("rejects a role outside student/teacher/admin", async () => {
    const user = await createTestUser("role-check");
    const { error } = await supabase.from("profiles").update({ role: "superadmin" }).eq("id", user.id);
    expect(error).not.toBeNull();
    expect(error!.message).toMatch(/profiles_role_check/);
  });

  it("accepts the new teacher role", async () => {
    const user = await createTestUser("teacher-role");
    const { error } = await supabase.from("profiles").update({ role: "teacher" }).eq("id", user.id);
    expect(error).toBeNull();
  });

  it("defaults is_active to true for a newly-created profile", async () => {
    const user = await createTestUser("active-default");
    const { data } = await supabase.from("profiles").select("is_active").eq("id", user.id).single();
    expect(data?.is_active).toBe(true);
  });

  it("stamps updated_at on profile update", async () => {
    const user = await createTestUser("updated-at");
    const { data: before } = await supabase.from("profiles").select("updated_at").eq("id", user.id).single();
    await new Promise((resolve) => setTimeout(resolve, 20));
    const { data: after } = await supabase
      .from("profiles")
      .update({ full_name: "Updated Name" })
      .eq("id", user.id)
      .select("updated_at")
      .single();
    expect(new Date(after!.updated_at).getTime()).toBeGreaterThan(new Date(before!.updated_at).getTime());
  });
});

describe("private_videos / private_notes — ownership columns (migration 20261209184746)", () => {
  it("accepts created_by and stamps updated_at on update", async () => {
    const user = await createTestUser("video-owner");

    const { data: video, error: insertError } = await supabase
      .from("private_videos")
      .insert({
        title: "Test video",
        bunny_video_id: "test-guid",
        required_tag: "physics-o-level",
        created_by: user.id,
      })
      .select("id, created_by, updated_at")
      .single();

    expect(insertError).toBeNull();
    expect(video?.created_by).toBe(user.id);

    await new Promise((resolve) => setTimeout(resolve, 20));
    const { data: updated } = await supabase
      .from("private_videos")
      .update({ title: "Test video (edited)" })
      .eq("id", video!.id)
      .select("updated_at")
      .single();

    expect(new Date(updated!.updated_at).getTime()).toBeGreaterThan(new Date(video!.updated_at).getTime());

    await supabase.from("private_videos").delete().eq("id", video!.id);
  });

  it("allows created_by to stay null for legacy/admin-only rows", async () => {
    const { data: video, error } = await supabase
      .from("private_notes")
      .insert({
        title: "Legacy note",
        required_tag: "physics-o-level",
        file_path: "legacy/test.pdf",
        file_name: "test.pdf",
      })
      .select("id, created_by")
      .single();

    expect(error).toBeNull();
    expect(video?.created_by).toBeNull();

    await supabase.from("private_notes").delete().eq("id", video!.id);
  });
});

describe("teacher_assignments (migration 20261209184752)", () => {
  it("enforces one row per teacher + subject", async () => {
    const user = await createTestUser("assignment");
    await supabase.from("profiles").update({ role: "teacher" }).eq("id", user.id);

    const { error: first } = await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: user.id, subject_slug: "physics", allowed_tags: ["physics-o-level"] });
    expect(first).toBeNull();

    const { error: duplicate } = await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: user.id, subject_slug: "physics", allowed_tags: ["physics-a-level"] });
    expect(duplicate).not.toBeNull();
  });

  it("cascades delete when the teacher's profile is removed", async () => {
    const user = await createTestUser("cascade");
    await supabase
      .from("teacher_assignments")
      .insert({ teacher_id: user.id, subject_slug: "chemistry", allowed_tags: ["chemistry-o-level"] });

    await supabase.auth.admin.deleteUser(user.id);
    createdUserIds.splice(createdUserIds.indexOf(user.id), 1);

    const { data } = await supabase.from("teacher_assignments").select("id").eq("teacher_id", user.id);
    expect(data).toEqual([]);
  });
});
