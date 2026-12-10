import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { stats as staticStats, type Stat } from "@/data/stats";
import { faq as staticFaq, type FaqItem } from "@/data/faq";
import { testimonials as staticTestimonials, type Testimonial } from "@/data/testimonials";

export type SectionKey = "stats" | "faq" | "testimonials" | "cta_band";

export const SECTION_KEYS: SectionKey[] = ["stats", "faq", "testimonials", "cta_band"];

export type CtaBandContent = { eyebrow: string; heading: string; buttonLabel: string; badge: string };

type SectionContent = {
  stats: { items: Stat[] };
  faq: { items: FaqItem[] };
  testimonials: { items: Testimonial[] };
  cta_band: CtaBandContent;
};

/** The in-process safe fallback — used if a row is missing or the DB is unreachable. */
export const HOMEPAGE_SECTION_FALLBACKS: SectionContent = {
  stats: { items: staticStats },
  faq: { items: staticFaq },
  testimonials: { items: staticTestimonials },
  cta_band: {
    eyebrow: "your future won't wait",
    heading: "Book your free demo today",
    buttonLabel: "Chat on WhatsApp",
    badge: "New session · May/June 2027",
  },
};

export type ResolvedHomepageSections = {
  [K in SectionKey]: { content: SectionContent[K]; isVisible: boolean };
};

type LooseSections = Record<SectionKey, { content: unknown; isVisible: boolean }>;

function fallbackSections(): LooseSections {
  return {
    stats: { content: HOMEPAGE_SECTION_FALLBACKS.stats, isVisible: true },
    faq: { content: HOMEPAGE_SECTION_FALLBACKS.faq, isVisible: true },
    testimonials: { content: HOMEPAGE_SECTION_FALLBACKS.testimonials, isVisible: true },
    cta_band: { content: HOMEPAGE_SECTION_FALLBACKS.cta_band, isVisible: true },
  };
}

/**
 * For the public homepage: every section, DB content merged over the static
 * fallback. Never throws and never leaves a section missing — a DB outage
 * or a deleted row degrades to the last-known-good static content instead
 * of blanking part of the page. Built up loosely-typed (content: unknown)
 * since each key's shape differs, then cast once at the return boundary.
 */
export async function getHomepageSections(): Promise<ResolvedHomepageSections> {
  const result = fallbackSections();

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.from("homepage_sections").select("section_key, content, is_visible");
    if (error || !data) return result as ResolvedHomepageSections;

    for (const row of data) {
      const key = row.section_key as SectionKey;
      if (key in result) {
        result[key] = { content: row.content, isVisible: row.is_visible };
      }
    }
  } catch {
    // DB unreachable — serve the static fallback rather than a broken page.
  }

  return result as ResolvedHomepageSections;
}

export type HomepageSectionRow = {
  id: string;
  section_key: SectionKey;
  content: unknown;
  is_visible: boolean;
};

/** For the admin CMS screen: the real DB rows, unfiltered by visibility. */
export async function listHomepageSectionsForAdmin(): Promise<HomepageSectionRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("homepage_sections")
    .select("id, section_key, content, is_visible")
    .order("section_key");
  if (error) throw error;
  return data;
}

export async function updateHomepageSection(
  id: string,
  input: { content?: unknown; isVisible?: boolean }
): Promise<void> {
  const supabase = createAdminClient();
  const updates: Record<string, unknown> = {};
  if (input.content !== undefined) updates.content = input.content;
  if (input.isVisible !== undefined) updates.is_visible = input.isVisible;

  const { error } = await supabase.from("homepage_sections").update(updates).eq("id", id);
  if (error) throw error;
}
