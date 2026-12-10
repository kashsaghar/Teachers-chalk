import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { updateHomepageSection } from "@/lib/cms/homepageSections";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const { content, isVisible } = body as { content?: unknown; isVisible?: boolean };

  try {
    await updateHomepageSection(id, { content, isVisible });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update section" },
      { status: 500 }
    );
  }
}
