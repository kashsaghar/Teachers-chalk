import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const { fullName, isActive } = (await request.json()) as { fullName?: string; isActive?: boolean };

  const updates: Record<string, unknown> = {};
  if (fullName !== undefined) updates.full_name = fullName;
  if (isActive !== undefined) updates.is_active = isActive;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const supabase = createAdminClient();
  // Scoped to role = teacher so this endpoint can never be used to toggle
  // activation on a student or another admin by guessing an id.
  const { error } = await supabase.from("profiles").update(updates).eq("id", id).eq("role", "teacher");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const supabase = createAdminClient();

  const { data: teacher } = await supabase.from("profiles").select("role").eq("id", id).single();
  if (!teacher || teacher.role !== "teacher") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Keep their uploaded content in place for students who rely on it; just
  // drop the ownership link and subject assignments before removing the account.
  await supabase.from("private_videos").update({ created_by: null }).eq("created_by", id);
  await supabase.from("private_notes").update({ created_by: null }).eq("created_by", id);
  await supabase.from("teacher_assignments").delete().eq("teacher_id", id);

  const { error } = await supabase.auth.admin.deleteUser(id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
