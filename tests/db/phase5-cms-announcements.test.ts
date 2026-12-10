import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { localAdminClient, ensureLocalStackReachable, LOCAL_URL, LOCAL_SERVICE_ROLE_KEY } from "./client";

// Same rationale as the other phase*-*.test.ts files: point the app's own
// admin client at the local stack before any src/lib/* call, using the
// fixed non-secret local-CLI defaults from ./client.ts.
process.env.NEXT_PUBLIC_SUPABASE_URL = LOCAL_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = LOCAL_SERVICE_ROLE_KEY;

const supabase = localAdminClient();
const createdAnnouncementIds: string[] = [];
const createdUserIds: string[] = [];

async function createTestAdmin() {
  const { data, error } = await supabase.auth.admin.createUser({
    email: `cms-admin-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`,
    email_confirm: true,
  });
  if (error || !data.user) throw error ?? new Error("failed to create test admin");
  createdUserIds.push(data.user.id);
  await supabase.from("profiles").update({ role: "admin" }).eq("id", data.user.id);
  return {
    id: data.user.id,
    email: data.user.email!,
    full_name: null,
    role: "admin" as const,
    access_tags: [],
    is_active: true,
  };
}

beforeAll(async () => {
  await ensureLocalStackReachable(supabase);
});

afterEach(async () => {
  while (createdAnnouncementIds.length) {
    await supabase.from("announcements").delete().eq("id", createdAnnouncementIds.pop()!);
  }
  while (createdUserIds.length) {
    await supabase.auth.admin.deleteUser(createdUserIds.pop()!);
  }
});

describe("getHomepageSections — DB content over static fallback, real DB", () => {
  it("returns the seeded DB content for every section key", async () => {
    const { getHomepageSections } = await import("@/lib/cms/homepageSections");
    const sections = await getHomepageSections();

    expect(sections.stats.content.items.length).toBeGreaterThan(0);
    expect(sections.faq.content.items.length).toBeGreaterThan(0);
    expect(sections.cta_band.content.heading).toBe("Book your free demo today");
    expect(sections.testimonials.isVisible).toBe(true);
  });

  it("falls back to the static content for a section row that's been deleted", async () => {
    const { getHomepageSections, HOMEPAGE_SECTION_FALLBACKS } = await import("@/lib/cms/homepageSections");

    const { data: before } = await supabase.from("homepage_sections").select("*").eq("section_key", "cta_band").single();
    await supabase.from("homepage_sections").delete().eq("section_key", "cta_band");

    try {
      const sections = await getHomepageSections();
      expect(sections.cta_band.content).toEqual(HOMEPAGE_SECTION_FALLBACKS.cta_band);
    } finally {
      // Restore the seed row so later tests (and `db:reset`-free reruns) see consistent state.
      await supabase.from("homepage_sections").insert(before!);
    }
  });

  it("admin edits via updateHomepageSection are reflected in the public read", async () => {
    const { getHomepageSections, updateHomepageSection, listHomepageSectionsForAdmin } = await import(
      "@/lib/cms/homepageSections"
    );

    const rows = await listHomepageSectionsForAdmin();
    const statsRow = rows.find((r) => r.section_key === "stats")!;
    const original = statsRow.content;

    await updateHomepageSection(statsRow.id, { content: { items: [{ label: "Test stat", value: 1 }] } });

    try {
      const sections = await getHomepageSections();
      expect(sections.stats.content.items).toEqual([{ label: "Test stat", value: 1 }]);
    } finally {
      await updateHomepageSection(statsRow.id, { content: original });
    }
  });
});

describe("announcements — audience + schedule filtering, real DB", () => {
  async function createAnnouncement(overrides: Partial<Record<string, unknown>> = {}) {
    const { data, error } = await supabase
      .from("announcements")
      .insert({
        title: "Test announcement",
        body: "Test body",
        audience: "all",
        is_active: true,
        ...overrides,
      })
      .select("id")
      .single();
    if (error || !data) throw error ?? new Error("failed to create announcement");
    createdAnnouncementIds.push(data.id);
    return data.id;
  }

  it("a teacher-only announcement is not returned for a student", async () => {
    const { listVisibleAnnouncementsFor } = await import("@/lib/content/announcements");
    const id = await createAnnouncement({ title: "Teacher memo", audience: "teachers" });

    const forTeacher = await listVisibleAnnouncementsFor("teacher");
    const forStudent = await listVisibleAnnouncementsFor("student");

    expect(forTeacher.some((a) => a.id === id)).toBe(true);
    expect(forStudent.some((a) => a.id === id)).toBe(false);
  });

  it("an inactive announcement is never returned", async () => {
    const { listVisibleAnnouncementsFor } = await import("@/lib/content/announcements");
    const id = await createAnnouncement({ title: "Draft", is_active: false });

    const forStudent = await listVisibleAnnouncementsFor("student");
    expect(forStudent.some((a) => a.id === id)).toBe(false);
  });

  it("a scheduled announcement outside its window is not returned", async () => {
    const { listVisibleAnnouncementsFor } = await import("@/lib/content/announcements");
    const id = await createAnnouncement({
      title: "Future event",
      starts_at: new Date(Date.now() + 86_400_000).toISOString(),
    });

    const forStudent = await listVisibleAnnouncementsFor("student");
    expect(forStudent.some((a) => a.id === id)).toBe(false);
  });

  it("createAnnouncement / updateAnnouncement / deleteAnnouncement round-trip against real DB", async () => {
    const { createAnnouncement: create, updateAnnouncement, deleteAnnouncement, listAnnouncementsForAdmin } =
      await import("@/lib/content/announcements");

    const admin = await createTestAdmin();

    await create(admin, { title: "Round trip", body: "Body" });
    const afterCreate = await listAnnouncementsForAdmin();
    const created = afterCreate.find((a) => a.title === "Round trip")!;
    createdAnnouncementIds.push(created.id);

    await updateAnnouncement(created.id, { title: "Round trip (edited)" });
    const afterUpdate = await listAnnouncementsForAdmin();
    expect(afterUpdate.find((a) => a.id === created.id)?.title).toBe("Round trip (edited)");

    await deleteAnnouncement(created.id);
    createdAnnouncementIds.splice(createdAnnouncementIds.indexOf(created.id), 1);
    const afterDelete = await listAnnouncementsForAdmin();
    expect(afterDelete.find((a) => a.id === created.id)).toBeUndefined();
  });
});
