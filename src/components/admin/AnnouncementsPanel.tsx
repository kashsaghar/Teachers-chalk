"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Audience = "all" | "students" | "teachers";

type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: Audience;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
};

export function AnnouncementsPanel() {
  const [announcements, setAnnouncements] = useState<Announcement[] | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/announcements");
    const data = await res.json();
    if (res.ok) setAnnouncements(data.announcements);
  };

  useEffect(() => {
    let ignore = false;

    (async () => {
      const res = await fetch("/api/admin/announcements");
      const data = await res.json();
      if (!ignore && res.ok) setAnnouncements(data.announcements);
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);

    const res = await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, audience }),
    });
    const data = await res.json();
    setCreating(false);

    if (!res.ok) {
      setError(data.error || "Failed to create announcement");
      return;
    }

    setTitle("");
    setBody("");
    setAudience("all");
    load();
  };

  const toggleActive = async (announcement: Announcement) => {
    await fetch(`/api/admin/announcements/${announcement.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !announcement.is_active }),
    });
    load();
  };

  const remove = async (announcement: Announcement) => {
    if (!confirm(`Delete "${announcement.title}"?`)) return;
    await fetch(`/api/admin/announcements/${announcement.id}`, { method: "DELETE" });
    load();
  };

  return (
    <section className="rounded-[26px] bg-white p-6 shadow-[0_18px_40px_rgba(71,60,51,0.14)]">
      <h2 className="font-heading text-lg font-extrabold text-deep">Announcements</h2>

      <form onSubmit={handleCreate} className="mt-4 space-y-3 rounded-[22px] bg-sage-tint p-4">
        <input
          type="text"
          required
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="min-h-11 w-full rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
        <textarea
          required
          rows={3}
          placeholder="Message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full rounded-[18px] border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        />
        <select
          value={audience}
          onChange={(e) => setAudience(e.target.value as Audience)}
          className="min-h-11 rounded-full border-[1.5px] border-line bg-cream px-4 py-2 text-sm focus:border-forest focus:outline-none"
        >
          <option value="all">Everyone</option>
          <option value="students">Students only</option>
          <option value="teachers">Teachers only</option>
        </select>
        <Button type="submit" size="md" disabled={creating}>
          {creating ? "Posting..." : "Post announcement"}
        </Button>
        {error && <p className="text-sm text-stamp">{error}</p>}
      </form>

      <div className="mt-6 space-y-3">
        {announcements === null && <p className="text-sm text-cocoa-muted">Loading...</p>}
        {announcements?.length === 0 && <p className="text-sm text-cocoa-muted">No announcements yet.</p>}
        {announcements?.map((a) => (
          <div key={a.id} className="flex items-start justify-between gap-3 rounded-[22px] border border-line p-4">
            <div>
              <p className="text-sm font-semibold text-cocoa">
                {a.title} {!a.is_active && <span className="text-cocoa-muted">(inactive)</span>}
              </p>
              <p className="mt-1 text-sm text-cocoa-muted">{a.body}</p>
              <p className="mt-1 text-xs text-cocoa-muted">Audience: {a.audience}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                onClick={() => toggleActive(a)}
                className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-cocoa hover:bg-sage-tint"
              >
                {a.is_active ? "Deactivate" : "Activate"}
              </button>
              <button
                onClick={() => remove(a)}
                aria-label={`Delete ${a.title}`}
                className="flex h-9 w-9 items-center justify-center rounded-full text-stamp hover:bg-peach-tint"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
