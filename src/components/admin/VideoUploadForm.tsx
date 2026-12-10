"use client";

import { useState } from "react";
import { Upload as TusUpload } from "tus-js-client";
import { Button } from "@/components/ui/Button";
import { subjects } from "@/data/subjects";
import { LEVEL_OPTIONS } from "@/lib/filters";

export type SubjectAssignment = { subjectSlug: string; subjectLabel: string; allowedTags: string[] };

type VideoUploadFormProps = {
  onUploaded: () => void;
  /** Defaults to the admin endpoint; pass "/api/teacher/videos" for teachers. */
  endpoint?: string;
  /**
   * When provided, subject and tag become constrained dropdowns built from
   * these assignments instead of free text — the teacher path. Omit for the
   * unrestricted admin path.
   */
  assignments?: SubjectAssignment[];
};

export function VideoUploadForm({ onUploaded, endpoint = "/api/admin/videos", assignments }: VideoUploadFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState("");
  const [requiredTag, setRequiredTag] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const constrained = assignments !== undefined;
  const selectedAssignment = assignments?.find((a) => a.subjectSlug === subject);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setStatus("uploading");
    setProgress(0);
    setError(null);

    try {
      const body = constrained
        ? { title, description, subjectSlug: subject, level, requiredTag }
        : { title, description, subject, level, requiredTag };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create video");

      const { upload } = data as {
        upload: {
          endpoint: string;
          libraryId: string;
          videoId: string;
          authorizationSignature: string;
          authorizationExpire: number;
        };
      };

      const tusUpload = new TusUpload(file, {
        endpoint: upload.endpoint,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        headers: {
          AuthorizationSignature: upload.authorizationSignature,
          AuthorizationExpire: String(upload.authorizationExpire),
          VideoId: upload.videoId,
          LibraryId: upload.libraryId,
        },
        metadata: {
          filetype: file.type,
          title,
        },
        onError: (err) => {
          setStatus("error");
          setError(err.message);
        },
        onProgress: (bytesUploaded, bytesTotal) => {
          setProgress(Math.round((bytesUploaded / bytesTotal) * 100));
        },
        onSuccess: () => {
          setStatus("done");
          setTitle("");
          setDescription("");
          setSubject("");
          setLevel("");
          setRequiredTag("");
          setFile(null);
          onUploaded();
        },
      });

      tusUpload.start();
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
        placeholder="Video title"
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
          placeholder="Required access tag (e.g. physics-o-level)"
          value={requiredTag}
          onChange={(e) => setRequiredTag(e.target.value)}
          className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
      )}

      <input
        type="file"
        accept="video/*"
        required
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        className="w-full rounded-[18px] border-[1.5px] border-dashed border-line bg-cream px-4 py-3 text-sm text-cocoa-muted"
      />

      <Button type="submit" size="md" disabled={status === "uploading"}>
        {status === "uploading" ? `Uploading... ${progress ?? 0}%` : "Upload video"}
      </Button>

      {status === "done" && <p className="text-sm text-forest">Upload complete.</p>}
      {error && <p className="text-sm text-stamp">{error}</p>}
    </form>
  );
}
