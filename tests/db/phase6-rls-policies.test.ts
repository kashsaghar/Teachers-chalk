import { describe, it, expect, beforeAll, afterEach } from "vitest";
import {
  localAdminClient,
  localAnonClient,
  signInAsTestUser,
  ensureLocalStackReachable,
  LOCAL_URL,
  LOCAL_SERVICE_ROLE_KEY,
} from "./client";

process.env.NEXT_PUBLIC_SUPABASE_URL = LOCAL_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = LOCAL_SERVICE_ROLE_KEY;

const supabase = localAdminClient();
const cleanups: Array<() => PromiseLike<unknown>> = [];

beforeAll(async () => {
  await ensureLocalStackReachable(supabase);
});

afterEach(async () => {
  while (cleanups.length) {
    await cleanups.pop()!();
  }
});

describe("RLS — public content tables are readable without auth", () => {
  it("anon can read homepage_sections, subject_sections, teacher_profiles and site_settings", async () => {
    const anon = localAnonClient();

    const [homepage, subjects, teachers, settings] = await Promise.all([
      anon.from("homepage_sections").select("section_key").limit(1),
      anon.from("subject_sections").select("subject_slug").limit(1),
      anon.from("teacher_profiles").select("slug").limit(1),
      anon.from("site_settings").select("name").limit(1),
    ]);

    expect(homepage.error).toBeNull();
    expect(homepage.data!.length).toBeGreaterThan(0);
    expect(subjects.error).toBeNull();
    expect(subjects.data!.length).toBeGreaterThan(0);
    expect(teachers.error).toBeNull();
    expect(teachers.data!.length).toBeGreaterThan(0);
    expect(settings.error).toBeNull();
    expect(settings.data!.length).toBeGreaterThan(0);
  });

  it("anon cannot write to those public content tables", async () => {
    const anon = localAnonClient();
    const { error } = await anon
      .from("site_settings")
      .update({ name: "Hacked" })
      .eq("name", "Teacher's Chalk");
    // RLS silently filters to zero affected rows rather than erroring; confirm nothing changed.
    expect(error).toBeNull();
    const { data } = await supabase.from("site_settings").select("name").single();
    expect(data!.name).toBe("Teacher's Chalk");
  });
});

describe("RLS — private_videos role-based read mirrors listPrivateVideos/my-courses", () => {
  async function seedVideo(requiredTag: string, createdBy: string | null) {
    const { data, error } = await supabase
      .from("private_videos")
      .insert({
        title: "RLS test video",
        bunny_video_id: "test-bunny-id",
        subject: "Physics",
        required_tag: requiredTag,
        created_by: createdBy,
      })
      .select("id")
      .single();
    if (error || !data) throw error ?? new Error("failed to seed video");
    cleanups.push(() => supabase.from("private_videos").delete().eq("id", data.id));
    return data.id;
  }

  it("a student sees only videos whose required_tag is in their access_tags", async () => {
    const { client, cleanup } = await signInAsTestUser(supabase, { role: "student", accessTags: ["physics-o-level"] });
    cleanups.push(cleanup);

    const matchingId = await seedVideo("physics-o-level", null);
    const otherId = await seedVideo("chemistry-a-level", null);

    const { data, error } = await client.from("private_videos").select("id");
    expect(error).toBeNull();
    const ids = data!.map((r) => r.id);
    expect(ids).toContain(matchingId);
    expect(ids).not.toContain(otherId);
  });

  it("an inactive student sees nothing, even with a matching tag", async () => {
    const { client, cleanup } = await signInAsTestUser(supabase, {
      role: "student",
      accessTags: ["physics-o-level"],
      isActive: false,
    });
    cleanups.push(cleanup);

    await seedVideo("physics-o-level", null);

    const { data, error } = await client.from("private_videos").select("id");
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("a teacher sees only their own uploads, regardless of tag", async () => {
    const { client, userId, cleanup } = await signInAsTestUser(supabase, { role: "teacher" });
    cleanups.push(cleanup);

    const ownId = await seedVideo("anything-tag", userId);
    const otherTeacherId = await seedVideo("anything-tag", null);

    const { data, error } = await client.from("private_videos").select("id");
    expect(error).toBeNull();
    const ids = data!.map((r) => r.id);
    expect(ids).toContain(ownId);
    expect(ids).not.toContain(otherTeacherId);
  });

  it("an admin sees every video", async () => {
    const { client, cleanup } = await signInAsTestUser(supabase, { role: "admin" });
    cleanups.push(cleanup);

    const idA = await seedVideo("tag-a", null);
    const idB = await seedVideo("tag-b", null);

    const { data, error } = await client.from("private_videos").select("id");
    expect(error).toBeNull();
    const ids = data!.map((r) => r.id);
    expect(ids).toContain(idA);
    expect(ids).toContain(idB);
  });

  it("anon sees nothing at all", async () => {
    const anon = localAnonClient();
    await seedVideo("tag-a", null);

    const { data, error } = await anon.from("private_videos").select("id");
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("no one can write to private_videos via anon/authenticated", async () => {
    const { client, cleanup } = await signInAsTestUser(supabase, { role: "admin" });
    cleanups.push(cleanup);

    const { error } = await client.from("private_videos").insert({
      title: "Should not be allowed",
      bunny_video_id: "x",
      required_tag: "x",
    });
    expect(error).not.toBeNull();
  });
});

describe("RLS — announcements visibility mirrors isAnnouncementVisible", () => {
  async function seedAnnouncement(overrides: Record<string, unknown>) {
    const { data, error } = await supabase
      .from("announcements")
      .insert({ title: "RLS test announcement", body: "Body", audience: "all", is_active: true, ...overrides })
      .select("id")
      .single();
    if (error || !data) throw error ?? new Error("failed to seed announcement");
    cleanups.push(() => supabase.from("announcements").delete().eq("id", data.id));
    return data.id;
  }

  it("a student doesn't see a teachers-only announcement", async () => {
    const { client, cleanup } = await signInAsTestUser(supabase, { role: "student" });
    cleanups.push(cleanup);

    const teacherOnlyId = await seedAnnouncement({ audience: "teachers" });
    const allId = await seedAnnouncement({ audience: "all" });

    const { data } = await client.from("announcements").select("id");
    const ids = (data ?? []).map((r) => r.id);
    expect(ids).toContain(allId);
    expect(ids).not.toContain(teacherOnlyId);
  });

  it("an admin sees a teachers-only announcement too", async () => {
    const { client, cleanup } = await signInAsTestUser(supabase, { role: "admin" });
    cleanups.push(cleanup);

    const teacherOnlyId = await seedAnnouncement({ audience: "teachers" });

    const { data } = await client.from("announcements").select("id");
    expect((data ?? []).map((r) => r.id)).toContain(teacherOnlyId);
  });

  it("a future-scheduled announcement is hidden even from its matching audience", async () => {
    const { client, cleanup } = await signInAsTestUser(supabase, { role: "student" });
    cleanups.push(cleanup);

    const futureId = await seedAnnouncement({ starts_at: new Date(Date.now() + 86_400_000).toISOString() });

    const { data } = await client.from("announcements").select("id");
    expect((data ?? []).map((r) => r.id)).not.toContain(futureId);
  });
});
