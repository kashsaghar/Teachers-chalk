import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listSubjectSectionsForAdmin } from "@/lib/cms/subjects";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const sections = await listSubjectSectionsForAdmin();
  return NextResponse.json({ sections });
}
