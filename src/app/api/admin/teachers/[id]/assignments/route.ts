import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("teacher_assignments")
    .select("id, subject_slug, allowed_tags")
    .eq("teacher_id", id)
    .order("subject_slug");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ assignments: data });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const { subjectSlug, allowedTags } = (await request.json()) as {
    subjectSlug?: string;
    allowedTags?: string[];
  };

  if (!subjectSlug || !allowedTags?.length) {
    return NextResponse.json({ error: "subjectSlug and allowedTags are required" }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("teacher_assignments")
    .upsert({ teacher_id: id, subject_slug: subjectSlug, allowed_tags: allowedTags }, { onConflict: "teacher_id,subject_slug" });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const { subjectSlug } = (await request.json()) as { subjectSlug?: string };
  if (!subjectSlug) return NextResponse.json({ error: "subjectSlug is required" }, { status: 400 });

  const supabase = createAdminClient();
  const { error } = await supabase.from("teacher_assignments").delete().eq("teacher_id", id).eq("subject_slug", subjectSlug);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
