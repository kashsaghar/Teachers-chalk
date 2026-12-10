"use client";

import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { VideoUploadForm } from "@/components/admin/VideoUploadForm";
import { ContentEditForm } from "@/components/admin/ContentEditForm";

type PrivateVideo = {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  level: string | null;
  required_tag: string;
  created_by: string | null;
  creator: { full_name: string | null; email: string } | null;
};

type Teacher = { id: string; email: string; full_name: string | null };

export function VideosPanel() {
  const [videos, setVideos] = useState<PrivateVideo[] | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);

  const loadVideos = async () => {
    const res = await fetch("/api/admin/videos");
    const data = await res.json();
    if (res.ok) setVideos(data.videos);
  };

  useEffect(() => {
    let ignore = false;

    (async () => {
      const [videosRes, teachersRes] = await Promise.all([fetch("/api/admin/videos"), fetch("/api/admin/teachers")]);
      const videosData = await videosRes.json();
      const teachersData = await teachersRes.json();
      if (ignore) return;
      if (videosRes.ok) setVideos(videosData.videos);
      if (teachersRes.ok) setTeachers(teachersData.teachers);
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this video? This also removes it from Bunny Stream.")) return;
    await fetch(`/api/admin/videos/${id}`, { method: "DELETE" });
    loadVideos();
  };

  const filteredVideos = videos?.filter((v) => teacherFilter === "all" || v.created_by === teacherFilter);

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Private Videos</h2>

      <div className="mt-4">
        <VideoUploadForm onUploaded={loadVideos} />
      </div>

      {teachers.length > 0 && (
        <div className="mt-4 flex items-center gap-2">
          <label className="text-sm font-medium text-cocoa-muted">Uploaded by</label>
          <select
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            className="min-h-10 rounded-full border-[1.5px] border-line bg-cream px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
          >
            <option value="all">Everyone</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name || t.email}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="mt-6 space-y-3">
        {videos === null && <p className="text-sm text-cocoa-muted">Loading...</p>}
        {filteredVideos?.length === 0 && <p className="text-sm text-cocoa-muted">No private videos yet.</p>}
        {filteredVideos?.map((video) =>
          editingId === video.id ? (
            <ContentEditForm
              key={video.id}
              kind="video"
              endpoint={`/api/admin/videos/${video.id}`}
              initial={{
                title: video.title,
                description: video.description,
                subject: video.subject,
                level: video.level,
                requiredTag: video.required_tag,
              }}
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
                  {[video.subject, video.level].filter(Boolean).join(" · ")} · tag: {video.required_tag} · by{" "}
                  {video.creator?.full_name || video.creator?.email || "Admin"}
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
