import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { localAdminClient, ensureLocalStackReachable, LOCAL_URL, LOCAL_SERVICE_ROLE_KEY } from "./client";

process.env.NEXT_PUBLIC_SUPABASE_URL = LOCAL_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = LOCAL_SERVICE_ROLE_KEY;

const supabase = localAdminClient();
const createdIds: string[] = [];

beforeAll(async () => {
  await ensureLocalStackReachable(supabase);
});

afterEach(async () => {
  while (createdIds.length) {
    await supabase.from("teacher_profiles").delete().eq("id", createdIds.pop()!);
  }
});

describe("getResolvedTeachers — DB roster over static fallback, real DB", () => {
  it("returns the seeded DB roster in sort_order", async () => {
    const { getResolvedTeachers } = await import("@/lib/cms/teacherProfiles");
    const { teachers: staticTeachers } = await import("@/data/teachers");

    const resolved = await getResolvedTeachers();

    expect(resolved).toHaveLength(staticTeachers.length);
    expect(resolved[0].slug).toBe("ghazanfar");
    expect(resolved.find((t) => t.slug === "hina-imran")?.levels).toContain("O Level");
  });

  it("falls back to the static roster when the table has no rows", async () => {
    const { data: backup } = await supabase.from("teacher_profiles").select("*");
    await supabase.from("teacher_profiles").delete().neq("id", "00000000-0000-0000-0000-000000000000");

    try {
      const { getResolvedTeachers } = await import("@/lib/cms/teacherProfiles");
      const { teachers: staticTeachers } = await import("@/data/teachers");
      const resolved = await getResolvedTeachers();
      expect(resolved).toEqual(staticTeachers);
    } finally {
      await supabase.from("teacher_profiles").insert(backup!);
    }
  });
});

describe("teacher profile CRUD — real DB", () => {
  it("createTeacherProfile assigns a unique slug and appends to the end of sort order", async () => {
    const { createTeacherProfile } = await import("@/lib/cms/teacherProfiles");

    const created = await createTeacherProfile({
      name: "Ghazanfar Sultan",
      subjects: ["Physics"],
      levels: ["O Level"],
      qualifications: "Test",
      yearsExperience: 1,
      bio: "Test bio",
    });
    createdIds.push(created.id);

    expect(created.slug).not.toBe("ghazanfar");
    expect(created.slug.startsWith("ghazanfar")).toBe(true);
    expect(created.sort_order).toBeGreaterThan(0);
  });

  it("updateTeacherProfile persists field and sort_order changes", async () => {
    const { createTeacherProfile, updateTeacherProfile, listTeacherProfilesForAdmin } = await import(
      "@/lib/cms/teacherProfiles"
    );

    const created = await createTeacherProfile({
      name: "Temp Teacher",
      subjects: ["Maths"],
      levels: ["A Level"],
      qualifications: "Test",
      yearsExperience: 2,
      bio: "Before",
    });
    createdIds.push(created.id);

    await updateTeacherProfile(created.id, { bio: "After", sortOrder: 99 });

    const rows = await listTeacherProfilesForAdmin();
    const updated = rows.find((r) => r.id === created.id)!;
    expect(updated.bio).toBe("After");
    expect(updated.sort_order).toBe(99);
  });

  it("deleteTeacherProfile removes the row", async () => {
    const { createTeacherProfile, deleteTeacherProfile, listTeacherProfilesForAdmin } = await import(
      "@/lib/cms/teacherProfiles"
    );

    const created = await createTeacherProfile({
      name: "Delete Me",
      subjects: [],
      levels: [],
      qualifications: "",
      yearsExperience: 0,
      bio: "",
    });

    await deleteTeacherProfile(created.id);

    const rows = await listTeacherProfilesForAdmin();
    expect(rows.find((r) => r.id === created.id)).toBeUndefined();
  });
});
