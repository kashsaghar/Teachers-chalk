"use client";

import { useEffect, useState } from "react";
import { ListFieldEditor } from "@/components/admin/ListFieldEditor";

type SectionRow = { id: string; subject_slug: string; label: string; topics: string[] };

export function SubjectSectionsPanel() {
  const [sections, setSections] = useState<SectionRow[] | null>(null);
  const [labelDrafts, setLabelDrafts] = useState<Record<string, string>>({});
  const [topicDrafts, setTopicDrafts] = useState<Record<string, { value: string }[]>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    (async () => {
      const res = await fetch("/api/admin/cms/subjects");
      const data = await res.json();
      if (ignore || !res.ok) return;

      setSections(data.sections);
      const nextLabels: Record<string, string> = {};
      const nextTopics: Record<string, { value: string }[]> = {};
      for (const row of data.sections as SectionRow[]) {
        nextLabels[row.id] = row.label;
        nextTopics[row.id] = row.topics.map((topic) => ({ value: topic }));
      }
      setLabelDrafts(nextLabels);
      setTopicDrafts(nextTopics);
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const save = async (row: SectionRow) => {
    setSaving(row.id);
    setSavedId(null);
    const res = await fetch(`/api/admin/cms/subjects/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: labelDrafts[row.id],
        topics: (topicDrafts[row.id] ?? []).map((item) => item.value).filter((value) => value.trim() !== ""),
      }),
    });
    setSaving(null);
    if (res.ok) setSavedId(row.id);
  };

  if (sections === null) return <p className="text-sm text-cocoa-muted">Loading...</p>;

  return (
    <div className="space-y-6">
      <p className="text-sm text-cocoa-muted">
        Edit the display name and topics shown on each subject&apos;s page. Subjects themselves (and how lectures
        are tagged to them) aren&apos;t editable here — that requires developer work.
      </p>
      {sections.map((row) => (
        <section key={row.id} className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-extrabold text-deep">{row.subject_slug}</h2>
          </div>

          <label className="mt-4 block text-xs font-bold uppercase tracking-wide text-cocoa-muted">
            Display label
          </label>
          <input
            type="text"
            value={labelDrafts[row.id] ?? ""}
            onChange={(e) => setLabelDrafts((prev) => ({ ...prev, [row.id]: e.target.value }))}
            className="mt-1 min-h-10 w-full max-w-sm rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
          />

          <label className="mt-4 block text-xs font-bold uppercase tracking-wide text-cocoa-muted">Topics</label>
          <div className="mt-1">
            <ListFieldEditor
              items={topicDrafts[row.id] ?? []}
              fields={[{ key: "value", label: "Topic", type: "text" }]}
              newItemDefaults={{ value: "" }}
              onChange={(items) =>
                setTopicDrafts((prev) => ({ ...prev, [row.id]: items as { value: string }[] }))
              }
            />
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
