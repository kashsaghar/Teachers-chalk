import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { updateSiteSettings, type SiteSettingsInput } from "@/lib/cms/siteSettings";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = (await request.json()) as SiteSettingsInput;

  try {
    await updateSiteSettings(id, body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update site settings" },
      { status: 500 }
    );
  }
}
