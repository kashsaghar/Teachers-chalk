import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidEmail } from "@/lib/email";
import { decideTeacherInvite } from "@/lib/content/teacherInvite";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, is_active, created_at")
    .eq("role", "teacher")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ teachers: data });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { email, fullName } = (await request.json()) as { email?: string; fullName?: string };
  if (!email) return NextResponse.json({ error: "email is required" }, { status: 400 });
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "That doesn't look like a valid email address." }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("email", email)
    .maybeSingle();

  const decision = decideTeacherInvite(existingProfile);

  if (decision.action === "blocked") {
    return NextResponse.json({ error: "This email already belongs to an admin account." }, { status: 409 });
  }

  // Always point invite/reset emails at the real public site, never at
  // whatever host the admin happened to be using the dashboard from
  // (e.g. localhost during local testing) — the recipient opens this
  // link on their own device, not the admin's.
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (decision.action === "invite") {
    const { data, error } = await supabase.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${origin}/auth/set-password`,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Inviting a teacher is an explicit admin approval, so the account is
    // active immediately rather than sitting in the default pending state.
    await supabase
      .from("profiles")
      .update({ role: "teacher", full_name: fullName || null, is_active: true })
      .eq("id", data.user.id);
    return NextResponse.json({ id: data.user.id, email, invited: true });
  }

  // promote-existing: an account for this email already exists (pre-registered
  // student or a Google-only signup) — update their role in place rather than
  // creating a second auth.users row, and send a password-set link since they
  // may not have one yet. Promoting them is also an implicit approval, so
  // clear any pending state (e.g. an unsupervised Google sign-up) too.
  const { error: updateError } = await supabase
    .from("profiles")
    .update({ role: "teacher", is_active: true, ...(fullName ? { full_name: fullName } : {}) })
    .eq("id", decision.userId);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/set-password` });
  return NextResponse.json({ id: decision.userId, email, invited: false, promoted: true });
}
