import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deletePrivateVideo, updatePrivateVideo } from "@/lib/content/videos";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await request.json();

  try {
    const result = await updatePrivateVideo(admin, id, body);
    if ("notFound" in result) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if ("forbidden" in result) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update video" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const result = await deletePrivateVideo(admin, id);

  if ("notFound" in result) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if ("forbidden" in result) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json({ ok: true });
}
