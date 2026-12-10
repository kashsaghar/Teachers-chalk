import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { updateSubjectSection } from "@/lib/cms/subjects";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const { label, topics } = body as { label?: string; topics?: string[] };

  try {
    await updateSubjectSection(id, { label, topics });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update subject" },
      { status: 500 }
    );
  }
}
