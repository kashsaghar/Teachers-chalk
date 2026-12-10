import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listHomepageSectionsForAdmin } from "@/lib/cms/homepageSections";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const sections = await listHomepageSectionsForAdmin();
  return NextResponse.json({ sections });
}
