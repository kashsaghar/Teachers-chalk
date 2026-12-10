"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { subjects } from "@/data/subjects";
import { teachers } from "@/data/teachers";
import { LEVEL_OPTIONS } from "@/lib/filters";
import type { SubjectAssignment } from "@/components/admin/VideoUploadForm";

type NoteUploadFormProps = {
  onUploaded: () => void;
  /** Defaults to the admin endpoint; pass "/api/teacher/notes" for teachers. */
  endpoint?: string;
  /**
   * When provided, subject and tag become constrained dropdowns built from
   * these assignments instead of free text — the teacher path. Omit for the
   * unrestricted admin path.
   */
  assignments?: SubjectAssignment[];
};

export function NoteUploadForm({ onUploaded, endpoint = "/api/admin/notes", assignments }: NoteUploadFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [teacher, setTeacher] = useState("");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState("");
  const [topic, setTopic] = useState("");
  const [requiredTag, setRequiredTag] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const constrained = assignments !== undefined;
  const selectedAssignment = assignments?.find((a) => a.subjectSlug === subject);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setStatus("uploading");
    setError(null);

    try {
      const formData = new FormData();
      formData.set("title", title);
      formData.set("description", description);
      if (!constrained) formData.set("teacher", teacher);
      formData.set(constrained ? "subjectSlug" : "subject", subject);
      formData.set("level", level);
      formData.set("topic", topic);
      formData.set("requiredTag", requiredTag);
      formData.set("file", file);

      const res = await fetch(endpoint, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not upload note");

      setStatus("done");
      setTitle("");
      setDescription("");
      setTeacher("");
      setSubject("");
      setLevel("");
      setTopic("");
      setRequiredTag("");
      setFile(null);
      onUploaded();
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-[22px] bg-sage-tint p-4">
      <input
        type="text"
        required
        placeholder="Note title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
      />
      <textarea
        placeholder="Description (optional)"
        rows={2}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="w-full rounded-[18px] border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
      />
      <div className="grid grid-cols-2 gap-3">
        {!constrained && (
          <select
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
            className="min-h-11 rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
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
          className="min-h-11 rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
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
      </div>
      <div className="grid grid-cols-2 gap-3">
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="min-h-11 rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        >
          <option value="">Level</option>
          {LEVEL_OPTIONS.map((opt) => (
            <option key={opt.slug} value={opt.value}>
              {opt.value}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Topic (e.g. Organic Chemistry)"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="min-h-11 rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
      </div>

      {constrained ? (
        <select
          value={requiredTag}
          onChange={(e) => setRequiredTag(e.target.value)}
          required
          disabled={!selectedAssignment}
          className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none disabled:opacity-50"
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
          placeholder="Required access tag (e.g. chemistry-o-level)"
          value={requiredTag}
          onChange={(e) => setRequiredTag(e.target.value)}
          className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
      )}

      <input
        type="file"
        accept=".pdf,.doc,.docx,.ppt,.pptx,image/*"
        required
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="w-full rounded-[18px] border-[1.5px] border-dashed border-line bg-cream px-4 py-3 text-sm text-cocoa-muted"
      />

      <Button type="submit" size="md" disabled={status === "uploading"}>
        {status === "uploading" ? "Uploading..." : "Upload note"}
      </Button>

      {status === "done" && <p className="text-sm text-forest">Upload complete.</p>}
      {error && <p className="text-sm text-stamp">{error}</p>}
    </form>
  );
}
