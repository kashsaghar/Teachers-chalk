import { NextResponse } from "next/server";
import { requireTeacherOrAdmin } from "@/lib/auth";
import { deletePrivateVideo, updatePrivateVideo } from "@/lib/content/videos";
import { TagNotAuthorizedError } from "@/lib/content/tagAuthorization";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const caller = await requireTeacherOrAdmin();
  if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await request.json();

  try {
    const result = await updatePrivateVideo(caller, id, body);
    if ("notFound" in result) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if ("forbidden" in result) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof TagNotAuthorizedError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update video" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const caller = await requireTeacherOrAdmin();
  if (!caller) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const result = await deletePrivateVideo(caller, id);

  if ("notFound" in result) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if ("forbidden" in result) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json({ ok: true });
}
