import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { site as staticSite } from "@/data/site";

export type SiteSettings = {
  name: string;
  tagline: string;
  phone: string;
  phoneHref: string;
  email: string;
  youtubeUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  announcementText: string;
  copyrightYear: number;
};

function phoneHrefFrom(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "";
}

export type SiteSettingsRow = {
  id: string;
  name: string;
  tagline: string;
  phone: string;
  email: string;
  youtube_url: string;
  instagram_url: string;
  facebook_url: string;
  announcement_text: string;
  copyright_year: number;
};

function rowToSettings(row: SiteSettingsRow): SiteSettings {
  return {
    name: row.name,
    tagline: row.tagline,
    phone: row.phone,
    phoneHref: phoneHrefFrom(row.phone),
    email: row.email,
    youtubeUrl: row.youtube_url,
    instagramUrl: row.instagram_url,
    facebookUrl: row.facebook_url,
    announcementText: row.announcement_text,
    copyrightYear: row.copyright_year,
  };
}

function fallbackSettings(): SiteSettings {
  return {
    name: staticSite.name,
    tagline: staticSite.tagline,
    phone: staticSite.phone,
    phoneHref: staticSite.phoneHref,
    email: staticSite.email,
    youtubeUrl: staticSite.youtubeUrl,
    instagramUrl: staticSite.instagramUrl,
    facebookUrl: staticSite.facebookUrl,
    announcementText: staticSite.announcementText,
    copyrightYear: staticSite.copyrightYear,
  };
}

/**
 * For public pages: the one site-settings row, admin-managed. Falls back to
 * the static src/data/site.ts values if the DB is unreachable or the
 * singleton row is missing, so the site is never left without a phone
 * number or title.
 */
export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.from("site_settings").select("*").limit(1).maybeSingle();
    if (error || !data) return fallbackSettings();
    return rowToSettings(data);
  } catch {
    return fallbackSettings();
  }
}

export async function getSiteSettingsForAdmin(): Promise<SiteSettingsRow> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from("site_settings").select("*").limit(1).single();
  if (error || !data) throw error ?? new Error("Site settings row is missing");
  return data;
}

export type SiteSettingsInput = Partial<{
  name: string;
  tagline: string;
  phone: string;
  email: string;
  youtubeUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  announcementText: string;
  copyrightYear: number;
}>;

export async function updateSiteSettings(id: string, input: SiteSettingsInput): Promise<void> {
  const supabase = createAdminClient();
  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.tagline !== undefined) updates.tagline = input.tagline;
  if (input.phone !== undefined) updates.phone = input.phone;
  if (input.email !== undefined) updates.email = input.email;
  if (input.youtubeUrl !== undefined) updates.youtube_url = input.youtubeUrl;
  if (input.instagramUrl !== undefined) updates.instagram_url = input.instagramUrl;
  if (input.facebookUrl !== undefined) updates.facebook_url = input.facebookUrl;
  if (input.announcementText !== undefined) updates.announcement_text = input.announcementText;
  if (input.copyrightYear !== undefined) updates.copyright_year = input.copyrightYear;

  const { error } = await supabase.from("site_settings").update(updates).eq("id", id);
  if (error) throw error;
}
