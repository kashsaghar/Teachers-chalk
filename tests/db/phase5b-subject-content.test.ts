import { describe, it, expect, beforeAll } from "vitest";
import { localAdminClient, ensureLocalStackReachable, LOCAL_URL, LOCAL_SERVICE_ROLE_KEY } from "./client";

process.env.NEXT_PUBLIC_SUPABASE_URL = LOCAL_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = LOCAL_SERVICE_ROLE_KEY;

const supabase = localAdminClient();

beforeAll(async () => {
  await ensureLocalStackReachable(supabase);
});

describe("getResolvedSubjects — DB label/topics over static fallback, real DB", () => {
  it("returns the seeded DB label and topics for every subject, keeping the static slug/videoSubject", async () => {
    const { getResolvedSubjects } = await import("@/lib/cms/subjects");
    const { subjects: staticSubjects } = await import("@/data/subjects");

    const resolved = await getResolvedSubjects();

    expect(resolved).toHaveLength(staticSubjects.length);
    const maths = resolved.find((s) => s.slug === "maths")!;
    expect(maths.label).toBe("Mathematics");
    expect(maths.videoSubject).toBe("Maths");
    expect(maths.topics.length).toBeGreaterThan(0);
  });

  it("falls back to the static label/topics for a subject row that's been deleted", async () => {
    const { getResolvedSubjects } = await import("@/lib/cms/subjects");
    const { subjects: staticSubjects } = await import("@/data/subjects");

    const { data: before } = await supabase
      .from("subject_sections")
      .select("*")
      .eq("subject_slug", "biology")
      .single();
    await supabase.from("subject_sections").delete().eq("subject_slug", "biology");

    try {
      const resolved = await getResolvedSubjects();
      const biology = resolved.find((s) => s.slug === "biology")!;
      const staticBiology = staticSubjects.find((s) => s.slug === "biology")!;
      expect(biology.label).toBe(staticBiology.label);
      expect(biology.topics).toEqual(staticBiology.topics);
    } finally {
      await supabase.from("subject_sections").insert(before!);
    }
  });

  it("admin edits via updateSubjectSection are reflected in the public read", async () => {
    const { getResolvedSubjects, updateSubjectSection, listSubjectSectionsForAdmin } = await import(
      "@/lib/cms/subjects"
    );

    const rows = await listSubjectSectionsForAdmin();
    const commerceRow = rows.find((r) => r.subject_slug === "commerce")!;
    const original = { label: commerceRow.label, topics: commerceRow.topics };

    await updateSubjectSection(commerceRow.id, { label: "Business & Commerce", topics: ["Test topic"] });

    try {
      const resolved = await getResolvedSubjects();
      const commerce = resolved.find((s) => s.slug === "commerce")!;
      expect(commerce.label).toBe("Business & Commerce");
      expect(commerce.topics).toEqual(["Test topic"]);
    } finally {
      await updateSubjectSection(commerceRow.id, original);
    }
  });

  it("rejects an unknown subject_slug via the check constraint", async () => {
    const { error } = await supabase
      .from("subject_sections")
      .insert({ subject_slug: "astrology", label: "Astrology", topics: [] });
    expect(error).not.toBeNull();
  });
});
