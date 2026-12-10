import { Megaphone } from "lucide-react";

type Announcement = { id: string; title: string; body: string };

export function AnnouncementsBanner({ announcements }: { announcements: Announcement[] }) {
  if (announcements.length === 0) return null;

  return (
    <div className="space-y-3">
      {announcements.map((a) => (
        <div key={a.id} className="flex items-start gap-3 rounded-[18px] border border-butter bg-butter-tint p-4">
          <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-cocoa" />
          <div>
            <p className="text-sm font-semibold text-cocoa">{a.title}</p>
            <p className="mt-0.5 text-sm text-cocoa-muted">{a.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
