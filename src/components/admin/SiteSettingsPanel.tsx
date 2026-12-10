"use client";

import { useEffect, useState } from "react";

type SettingsRow = {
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

type Draft = Omit<SettingsRow, "id">;

const FIELDS: { key: keyof Draft; label: string; type: "text" | "textarea" | "number" }[] = [
  { key: "name", label: "Site name", type: "text" },
  { key: "tagline", label: "Tagline", type: "text" },
  { key: "phone", label: "Phone number (e.g. +92 333 8760377)", type: "text" },
  { key: "email", label: "Contact email (optional)", type: "text" },
  { key: "youtube_url", label: "YouTube URL", type: "text" },
  { key: "instagram_url", label: "Instagram URL", type: "text" },
  { key: "facebook_url", label: "Facebook URL (optional)", type: "text" },
  { key: "announcement_text", label: "Homepage announcement badge text", type: "textarea" },
  { key: "copyright_year", label: "Copyright year", type: "number" },
];

export function SiteSettingsPanel() {
  const [id, setId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    (async () => {
      const res = await fetch("/api/admin/cms/site-settings");
      const data = await res.json();
      if (ignore || !res.ok) return;
      const row = data.settings as SettingsRow;
      setId(row.id);
      setDraft({
        name: row.name,
        tagline: row.tagline,
        phone: row.phone,
        email: row.email,
        youtube_url: row.youtube_url,
        instagram_url: row.instagram_url,
        facebook_url: row.facebook_url,
        announcement_text: row.announcement_text,
        copyright_year: row.copyright_year,
      });
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const set = (key: keyof Draft, value: string) =>
    setDraft((prev) => (prev ? { ...prev, [key]: key === "copyright_year" ? Number(value) || 0 : value } : prev));

  const save = async () => {
    if (!id || !draft) return;
    setSaving(true);
    setSaved(false);
    setError(null);

    const res = await fetch(`/api/admin/cms/site-settings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: draft.name,
        tagline: draft.tagline,
        phone: draft.phone,
        email: draft.email,
        youtubeUrl: draft.youtube_url,
        instagramUrl: draft.instagram_url,
        facebookUrl: draft.facebook_url,
        announcementText: draft.announcement_text,
        copyrightYear: draft.copyright_year,
      }),
    });
    setSaving(false);

    if (res.ok) {
      setSaved(true);
    } else {
      const data = await res.json();
      setError(data.error || "Failed to save");
    }
  };

  if (draft === null) return <p className="text-sm text-cocoa-muted">Loading...</p>;

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Site settings</h2>
      <p className="mt-1 text-sm text-cocoa-muted">
        Shown across the header, footer, contact page and site metadata.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map((field) =>
          field.type === "textarea" ? (
            <textarea
              key={field.key}
              rows={2}
              placeholder={field.label}
              value={String(draft[field.key])}
              onChange={(e) => set(field.key, e.target.value)}
              className="w-full rounded-[14px] border-[1.5px] border-line bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none sm:col-span-2"
            />
          ) : (
            <label key={field.key} className="block text-sm">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-cocoa-muted">
                {field.label}
              </span>
              <input
                type={field.type === "number" ? "number" : "text"}
                value={String(draft[field.key])}
                onChange={(e) => set(field.key, e.target.value)}
                className="min-h-10 w-full rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
              />
            </label>
          )
        )}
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
