import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listAnnouncementsForAdmin, createAnnouncement } from "@/lib/content/announcements";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const announcements = await listAnnouncementsForAdmin();
  return NextResponse.json({ announcements });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { title, body: content, audience, isActive, startsAt, endsAt } = body as {
    title?: string;
    body?: string;
    audience?: "all" | "students" | "teachers";
    isActive?: boolean;
    startsAt?: string;
    endsAt?: string;
  };

  if (!title || !content) {
    return NextResponse.json({ error: "title and body are required" }, { status: 400 });
  }

  try {
    await createAnnouncement(admin, { title, body: content, audience, isActive, startsAt, endsAt });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create announcement" },
      { status: 500 }
    );
  }
}
