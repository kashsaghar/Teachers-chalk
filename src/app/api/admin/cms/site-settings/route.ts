import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSiteSettingsForAdmin } from "@/lib/cms/siteSettings";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const settings = await getSiteSettingsForAdmin();
  return NextResponse.json({ settings });
}
