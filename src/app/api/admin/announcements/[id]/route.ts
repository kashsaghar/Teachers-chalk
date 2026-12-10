import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { updateAnnouncement, deleteAnnouncement } from "@/lib/content/announcements";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const { title, body: content, audience, isActive, startsAt, endsAt } = body as {
    title?: string;
    body?: string;
    audience?: "all" | "students" | "teachers";
    isActive?: boolean;
    startsAt?: string;
    endsAt?: string;
  };

  try {
    await updateAnnouncement(id, { title, body: content, audience, isActive, startsAt, endsAt });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update announcement" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  await deleteAnnouncement(id);
  return NextResponse.json({ ok: true });
}
