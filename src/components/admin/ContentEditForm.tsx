"use client";

import { useState } from "react";
import { subjects } from "@/data/subjects";
import { teachers } from "@/data/teachers";
import { LEVEL_OPTIONS } from "@/lib/filters";
import type { SubjectAssignment } from "@/components/admin/VideoUploadForm";

type ContentEditFormProps = {
  kind: "video" | "note";
  endpoint: string;
  initial: {
    title: string;
    description: string | null;
    teacher?: string | null;
    subject: string | null;
    level: string | null;
    topic?: string | null;
    requiredTag: string;
  };
  /** When provided, subject/tag become constrained dropdowns — the teacher path. */
  assignments?: SubjectAssignment[];
  onSaved: () => void;
  onCancel: () => void;
};

export function ContentEditForm({ kind, endpoint, initial, assignments, onSaved, onCancel }: ContentEditFormProps) {
  const constrained = assignments !== undefined;
  const initialSlug = constrained ? assignments!.find((a) => a.subjectLabel === initial.subject)?.subjectSlug ?? "" : "";

  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description ?? "");
  const [teacherName, setTeacherName] = useState(initial.teacher ?? "");
  const [subject, setSubject] = useState(constrained ? initialSlug : initial.subject ?? "");
  const [level, setLevel] = useState(initial.level ?? "");
  const [topic, setTopic] = useState(initial.topic ?? "");
  const [requiredTag, setRequiredTag] = useState(initial.requiredTag);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedAssignment = assignments?.find((a) => a.subjectSlug === subject);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const body: Record<string, unknown> = {
      title,
      description,
      level,
      requiredTag,
      ...(constrained ? { subjectSlug: subject } : { subject }),
      ...(kind === "note" ? { topic, ...(constrained ? {} : { teacher: teacherName }) } : {}),
    };

    const res = await fetch(endpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error || "Could not save changes");
      return;
    }

    onSaved();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-[18px] bg-cream p-3">
      <input
        type="text"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="min-h-10 w-full rounded-full border-[1.5px] border-line bg-white px-4 py-2 text-sm focus:border-forest focus:outline-none"
      />
      <textarea
        rows={2}
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="w-full rounded-[16px] border-[1.5px] border-line bg-white px-4 py-2 text-sm focus:border-forest focus:outline-none"
      />
      <div className="grid grid-cols-2 gap-3">
        {kind === "note" && !constrained && (
          <select
            value={teacherName}
            onChange={(e) => setTeacherName(e.target.value)}
            className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
          >
            <option value="">Teacher</option>
            {teachers.map((t) => (
              <option key={t.slug} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        )}
        <select
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (constrained) setRequiredTag("");
          }}
          required={constrained}
          className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
        >
          <option value="">Subject</option>
          {constrained
            ? assignments!.map((a) => (
                <option key={a.subjectSlug} value={a.subjectSlug}>
                  {a.subjectLabel}
                </option>
              ))
            : subjects.map((s) => (
                <option key={s.slug} value={s.label}>
                  {s.label}
                </option>
              ))}
        </select>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
        >
          <option value="">Level</option>
          {LEVEL_OPTIONS.map((opt) => (
            <option key={opt.slug} value={opt.value}>
              {opt.value}
            </option>
          ))}
        </select>
      </div>

      {kind === "note" && (
        <input
          type="text"
          placeholder="Topic (optional)"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="min-h-10 w-full rounded-full border-[1.5px] border-line bg-white px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
      )}

      {constrained ? (
        <select
          value={requiredTag}
          onChange={(e) => setRequiredTag(e.target.value)}
          required
          disabled={!selectedAssignment}
          className="min-h-10 w-full rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none disabled:opacity-50"
        >
          <option value="">{selectedAssignment ? "Required access tag" : "Choose a subject first"}</option>
          {selectedAssignment?.allowedTags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="text"
          required
          placeholder="Required access tag"
          value={requiredTag}
          onChange={(e) => setRequiredTag(e.target.value)}
          className="min-h-10 w-full rounded-full border-[1.5px] border-line bg-white px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
      )}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-forest px-4 py-2 text-sm font-bold text-cream hover:bg-deep disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save changes"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-cocoa hover:bg-sage-tint"
        >
          Cancel
        </button>
      </div>
      {error && <p className="text-sm text-stamp">{error}</p>}
    </form>
  );
}
