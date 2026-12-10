"use client";

import { useEffect, useState } from "react";
import { ListFieldEditor } from "@/components/admin/ListFieldEditor";

type Draft = {
  id?: string;
  name: string;
  photo: string;
  subjectsText: string;
  levelsText: string;
  qualifications: string;
  yearsExperience: number | null;
  bio: string;
  bestResults: string;
};

type ProfileRow = {
  id: string;
  name: string;
  photo: string | null;
  subjects: string[];
  levels: string[];
  qualifications: string;
  years_experience: number;
  bio: string;
  best_results: string | null;
};

function rowToDraft(row: ProfileRow): Draft {
  return {
    id: row.id,
    name: row.name,
    photo: row.photo ?? "",
    subjectsText: row.subjects.join(", "),
    levelsText: row.levels.join(", "),
    qualifications: row.qualifications,
    yearsExperience: row.years_experience,
    bio: row.bio,
    bestResults: row.best_results ?? "",
  };
}

const FIELDS = [
  { key: "name", label: "Name", type: "text" as const },
  { key: "photo", label: "Photo URL (e.g. /teachers/name.jpeg)", type: "text" as const },
  { key: "subjectsText", label: "Subjects, comma-separated (e.g. Physics, Biology)", type: "text" as const },
  { key: "levelsText", label: "Levels, comma-separated (e.g. O Level, A Level)", type: "text" as const },
  { key: "qualifications", label: "Qualifications", type: "text" as const },
  { key: "yearsExperience", label: "Years of experience", type: "number" as const },
  { key: "bio", label: "Bio", type: "textarea" as const },
  { key: "bestResults", label: "Best results (optional)", type: "text" as const },
];

const NEW_DRAFT_DEFAULTS: Draft = {
  name: "",
  photo: "",
  subjectsText: "",
  levelsText: "",
  qualifications: "",
  yearsExperience: 0,
  bio: "",
  bestResults: "",
};

export function TeacherProfilesPanel() {
  const [originalIds, setOriginalIds] = useState<string[] | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    (async () => {
      const res = await fetch("/api/admin/cms/teacher-profiles");
      const data = await res.json();
      if (ignore || !res.ok) return;
      const rows = data.profiles as ProfileRow[];
      setOriginalIds(rows.map((r) => r.id));
      setDrafts(rows.map(rowToDraft));
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setError(null);

    try {
      const keptIds = new Set(drafts.map((d) => d.id).filter((id): id is string => Boolean(id)));
      const removedIds = (originalIds ?? []).filter((id) => !keptIds.has(id));

      for (const id of removedIds) {
        const res = await fetch(`/api/admin/cms/teacher-profiles/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to delete a removed teacher");
      }

      const nextIds: string[] = [];
      for (let i = 0; i < drafts.length; i++) {
        const draft = drafts[i];
        const payload = {
          name: draft.name,
          photo: draft.photo || null,
          subjects: draft.subjectsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          levels: draft.levelsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          qualifications: draft.qualifications,
          yearsExperience: draft.yearsExperience ?? 0,
          bio: draft.bio,
          bestResults: draft.bestResults || null,
        };

        if (draft.id) {
          const res = await fetch(`/api/admin/cms/teacher-profiles/${draft.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, sortOrder: i }),
          });
          if (!res.ok) throw new Error("Failed to save a teacher's changes");
          nextIds.push(draft.id);
        } else {
          const res = await fetch("/api/admin/cms/teacher-profiles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Failed to create teacher");
          await fetch(`/api/admin/cms/teacher-profiles/${data.profile.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sortOrder: i }),
          });
          nextIds.push(data.profile.id);
        }
      }

      setOriginalIds(nextIds);
      setDrafts((prev) => prev.map((d, i) => ({ ...d, id: nextIds[i] })));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (originalIds === null) return <p className="text-sm text-cocoa-muted">Loading...</p>;

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Faculty profiles</h2>
      <p className="mt-1 text-sm text-cocoa-muted">
        Shown on the homepage, the Faculty page, and each subject page. Add, edit, reorder or remove teachers below.
      </p>

      <div className="mt-4">
        <ListFieldEditor
          items={drafts as unknown as Record<string, unknown>[]}
          fields={FIELDS}
          newItemDefaults={NEW_DRAFT_DEFAULTS}
          onChange={(items) => setDrafts(items as unknown as Draft[])}
        />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="rounded-full bg-forest px-5 py-2 text-sm font-bold text-cream hover:bg-deep disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
        {saved && <span className="text-sm text-forest">Saved.</span>}
        {error && <span className="text-sm text-stamp">{error}</span>}
      </div>
    </section>
  );
}
