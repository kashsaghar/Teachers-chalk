import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const { isActive } = (await request.json()) as { isActive?: boolean };
  if (isActive === undefined) {
    return NextResponse.json({ error: "isActive is required" }, { status: 400 });
  }

  const supabase = createAdminClient();
  // Scoped to role = student so this endpoint can never be used to toggle
  // activation on a teacher or another admin by guessing an id.
  const { error } = await supabase
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", id)
    .eq("role", "student");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
