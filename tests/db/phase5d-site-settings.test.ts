import { describe, it, expect, beforeAll } from "vitest";
import { localAdminClient, ensureLocalStackReachable, LOCAL_URL, LOCAL_SERVICE_ROLE_KEY } from "./client";

process.env.NEXT_PUBLIC_SUPABASE_URL = LOCAL_URL;
process.env.SUPABASE_SERVICE_ROLE_KEY = LOCAL_SERVICE_ROLE_KEY;

const supabase = localAdminClient();

beforeAll(async () => {
  await ensureLocalStackReachable(supabase);
});

describe("getSiteSettings — DB row over static fallback, real DB", () => {
  it("returns the seeded settings row, deriving phoneHref from phone", async () => {
    const { getSiteSettings } = await import("@/lib/cms/siteSettings");

    const settings = await getSiteSettings();

    expect(settings.name).toBe("Teacher's Chalk");
    expect(settings.phone).toBe("+92 333 8760377");
    expect(settings.phoneHref).toBe("tel:+923338760377");
  });

  it("falls back to the static settings when the singleton row is missing", async () => {
    const { data: backup } = await supabase.from("site_settings").select("*").single();
    await supabase.from("site_settings").delete().eq("id", backup!.id);

    try {
      const { getSiteSettings } = await import("@/lib/cms/siteSettings");
      const { site: staticSite } = await import("@/data/site");
      const settings = await getSiteSettings();
      expect(settings.name).toBe(staticSite.name);
      expect(settings.phone).toBe(staticSite.phone);
    } finally {
      await supabase.from("site_settings").insert(backup!);
    }
  });

  it("admin edits via updateSiteSettings are reflected in the public read", async () => {
    const { getSiteSettings, updateSiteSettings, getSiteSettingsForAdmin } = await import("@/lib/cms/siteSettings");

    const row = await getSiteSettingsForAdmin();
    const original = { phone: row.phone, tagline: row.tagline };

    await updateSiteSettings(row.id, { phone: "+92 300 1234567", tagline: "Test tagline" });

    try {
      const settings = await getSiteSettings();
      expect(settings.phone).toBe("+92 300 1234567");
      expect(settings.phoneHref).toBe("tel:+923001234567");
      expect(settings.tagline).toBe("Test tagline");
    } finally {
      await updateSiteSettings(row.id, original);
    }
  });
});
