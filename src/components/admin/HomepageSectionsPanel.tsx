"use client";

import { useEffect, useState } from "react";
import { ListFieldEditor } from "@/components/admin/ListFieldEditor";

type SectionKey = "stats" | "faq" | "testimonials" | "cta_band";

type SectionRow = {
  id: string;
  section_key: SectionKey;
  content: Record<string, unknown>;
  is_visible: boolean;
};

const SECTION_LABELS: Record<SectionKey, string> = {
  stats: "Stats strip",
  faq: "FAQ",
  testimonials: "Testimonials",
  cta_band: "CTA band",
};

export function HomepageSectionsPanel() {
  const [sections, setSections] = useState<SectionRow[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Record<string, unknown>>>({});
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    (async () => {
      const res = await fetch("/api/admin/cms/homepage-sections");
      const data = await res.json();
      if (ignore || !res.ok) return;

      setSections(data.sections);
      const nextDrafts: Record<string, Record<string, unknown>> = {};
      const nextVisible: Record<string, boolean> = {};
      for (const row of data.sections as SectionRow[]) {
        nextDrafts[row.id] = row.content;
        nextVisible[row.id] = row.is_visible;
      }
      setDrafts(nextDrafts);
      setVisible(nextVisible);
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const save = async (row: SectionRow) => {
    setSaving(row.id);
    setSavedId(null);
    const res = await fetch(`/api/admin/cms/homepage-sections/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: drafts[row.id], isVisible: visible[row.id] }),
    });
    setSaving(null);
    if (res.ok) setSavedId(row.id);
  };

  if (sections === null) return <p className="text-sm text-cocoa-muted">Loading...</p>;

  return (
    <div className="space-y-6">
      {sections.map((row) => (
        <section key={row.id} className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-extrabold text-deep">{SECTION_LABELS[row.section_key]}</h2>
            <label className="flex items-center gap-2 text-sm text-cocoa-muted">
              <input
                type="checkbox"
                checked={visible[row.id] ?? row.is_visible}
                onChange={(e) => setVisible((prev) => ({ ...prev, [row.id]: e.target.checked }))}
              />
              Visible on homepage
            </label>
          </div>

          <div className="mt-4">
            {row.section_key === "cta_band" ? (
              <CtaBandEditor
                content={(drafts[row.id] as { eyebrow: string; heading: string; buttonLabel: string; badge: string }) ?? {}}
                onChange={(content) => setDrafts((prev) => ({ ...prev, [row.id]: content }))}
              />
            ) : (
              <ListFieldEditor
                items={(drafts[row.id]?.items as Record<string, unknown>[]) ?? []}
                fields={fieldsFor(row.section_key)}
                newItemDefaults={newItemDefaultsFor(row.section_key)}
                onChange={(items) => setDrafts((prev) => ({ ...prev, [row.id]: { items } }))}
              />
            )}
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => save(row)}
              disabled={saving === row.id}
              className="rounded-full bg-forest px-5 py-2 text-sm font-bold text-cream hover:bg-deep disabled:opacity-50"
            >
              {saving === row.id ? "Saving..." : "Save changes"}
            </button>
            {savedId === row.id && <span className="text-sm text-forest">Saved.</span>}
          </div>
        </section>
      ))}
    </div>
  );
}

function fieldsFor(key: SectionKey) {
  switch (key) {
    case "stats":
      return [
        { key: "label", label: "Label", type: "text" as const },
        { key: "value", label: "Value (blank = —)", type: "number" as const },
        { key: "suffix", label: "Suffix (e.g. +)", type: "text" as const },
      ];
    case "faq":
      return [
        { key: "question", label: "Question", type: "text" as const },
        { key: "answer", label: "Answer", type: "textarea" as const },
      ];
    case "testimonials":
      return [
        { key: "name", label: "Name / initials", type: "text" as const },
        { key: "subject", label: "Subject", type: "text" as const },
        { key: "level", label: "Level", type: "text" as const },
        { key: "grade", label: "Grade", type: "text" as const },
        { key: "quote", label: "Quote", type: "textarea" as const },
        { key: "photo", label: "Photo URL (optional)", type: "text" as const },
        { key: "year", label: "Year (optional)", type: "number" as const },
      ];
    default:
      return [];
  }
}

function newItemDefaultsFor(key: SectionKey): Record<string, unknown> {
  switch (key) {
    case "stats":
      return { label: "", value: null, suffix: "" };
    case "faq":
      return { question: "", answer: "" };
    case "testimonials":
      return { id: crypto.randomUUID(), name: "", subject: "", level: "", grade: "", quote: "" };
    default:
      return {};
  }
}

function CtaBandEditor({
  content,
  onChange,
}: {
  content: { eyebrow?: string; heading?: string; buttonLabel?: string; badge?: string };
  onChange: (content: { eyebrow: string; heading: string; buttonLabel: string; badge: string }) => void;
}) {
  const set = (key: "eyebrow" | "heading" | "buttonLabel" | "badge", value: string) =>
    onChange({
      eyebrow: content.eyebrow ?? "",
      heading: content.heading ?? "",
      buttonLabel: content.buttonLabel ?? "",
      badge: content.badge ?? "",
      [key]: value,
    });

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <input
        type="text"
        placeholder="Eyebrow text"
        value={content.eyebrow ?? ""}
        onChange={(e) => set("eyebrow", e.target.value)}
        className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
      />
      <input
        type="text"
        placeholder="Heading"
        value={content.heading ?? ""}
        onChange={(e) => set("heading", e.target.value)}
        className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
      />
      <input
        type="text"
        placeholder="Button label"
        value={content.buttonLabel ?? ""}
        onChange={(e) => set("buttonLabel", e.target.value)}
        className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
      />
      <input
        type="text"
        placeholder="Badge text"
        value={content.badge ?? ""}
        onChange={(e) => set("badge", e.target.value)}
        className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
      />
    </div>
  );
}
