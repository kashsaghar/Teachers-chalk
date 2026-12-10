"use client";

import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { VideoUploadForm, type SubjectAssignment } from "@/components/admin/VideoUploadForm";
import { ContentEditForm } from "@/components/admin/ContentEditForm";
import { subjects } from "@/data/subjects";

type PrivateVideo = {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  level: string | null;
  required_tag: string;
};

export function TeacherVideosPanel() {
  const [videos, setVideos] = useState<PrivateVideo[] | null>(null);
  const [assignments, setAssignments] = useState<SubjectAssignment[] | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadVideos = async () => {
    const res = await fetch("/api/teacher/videos");
    const data = await res.json();
    if (res.ok) setVideos(data.videos);
  };

  useEffect(() => {
    let ignore = false;

    (async () => {
      const [videosRes, assignmentsRes] = await Promise.all([
        fetch("/api/teacher/videos"),
        fetch("/api/teacher/assignments"),
      ]);
      const videosData = await videosRes.json();
      const assignmentsData = await assignmentsRes.json();
      if (ignore) return;

      if (videosRes.ok) setVideos(videosData.videos);
      if (assignmentsRes.ok) {
        setAssignments(
          (assignmentsData.assignments as { subject_slug: string; allowed_tags: string[] }[]).map((a) => ({
            subjectSlug: a.subject_slug,
            subjectLabel: subjects.find((s) => s.slug === a.subject_slug)?.label ?? a.subject_slug,
            allowedTags: a.allowed_tags,
          }))
        );
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this video? This also removes it from Bunny Stream.")) return;
    await fetch(`/api/teacher/videos/${id}`, { method: "DELETE" });
    loadVideos();
  };

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Your Videos</h2>

      <div className="mt-4">
        {assignments === null ? (
          <p className="text-sm text-cocoa-muted">Loading...</p>
        ) : assignments.length === 0 ? (
          <p className="rounded-[18px] bg-sage-tint p-4 text-sm text-cocoa">
            You haven&apos;t been assigned a subject yet. Ask your admin to assign one before uploading.
          </p>
        ) : (
          <VideoUploadForm endpoint="/api/teacher/videos" assignments={assignments} onUploaded={loadVideos} />
        )}
      </div>

      <div className="mt-6 space-y-3">
        {videos === null && <p className="text-sm text-cocoa-muted">Loading...</p>}
        {videos?.length === 0 && <p className="text-sm text-cocoa-muted">No videos uploaded yet.</p>}
        {videos?.map((video) =>
          editingId === video.id ? (
            <ContentEditForm
              key={video.id}
              kind="video"
              endpoint={`/api/teacher/videos/${video.id}`}
              initial={{
                title: video.title,
                description: video.description,
                subject: video.subject,
                level: video.level,
                requiredTag: video.required_tag,
              }}
              assignments={assignments ?? []}
              onSaved={() => {
                setEditingId(null);
                loadVideos();
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <div key={video.id} className="flex items-center justify-between rounded-[22px] border border-line p-3">
              <div>
                <p className="text-sm font-semibold text-cocoa">{video.title}</p>
                <p className="text-xs text-cocoa-muted">
                  {[video.subject, video.level].filter(Boolean).join(" · ")} · tag: {video.required_tag}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  onClick={() => setEditingId(video.id)}
                  aria-label={`Edit ${video.title}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-cocoa-muted hover:bg-sage-tint"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(video.id)}
                  aria-label={`Delete ${video.title}`}
                  className="flex h-11 w-11 items-center justify-center rounded-full text-stamp hover:bg-peach-tint"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
}
