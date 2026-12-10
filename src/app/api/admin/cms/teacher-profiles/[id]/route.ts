import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { updateTeacherProfile, deleteTeacherProfile, type TeacherProfileInput } from "@/lib/cms/teacherProfiles";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = (await request.json()) as Partial<TeacherProfileInput> & { sortOrder?: number };

  try {
    await updateTeacherProfile(id, body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update teacher profile" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  try {
    await deleteTeacherProfile(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete teacher profile" },
      { status: 500 }
    );
  }
}
