import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidEmail } from "@/lib/email";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, access_tags, is_active, created_at")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ students: data });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { email, fullName } = (await request.json()) as { email?: string; fullName?: string };
  if (!email) return NextResponse.json({ error: "email is required" }, { status: 400 });
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "That doesn't look like a valid email address." }, { status: 400 });
  }

  // No password set — students only ever sign in via Google. This just
  // pre-registers the email so you can assign tags before they first sign
  // in; Supabase links their Google identity to this same account the
  // moment they sign in with a matching email.
  const supabase = createAdminClient();
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // An admin pre-registering a student is itself the approval — unlike a
  // self-service sign-up, this account should be usable the moment the
  // student signs in, not stuck pending.
  await supabase
    .from("profiles")
    .update({ full_name: fullName || null, is_active: true })
    .eq("id", data.user.id);

  return NextResponse.json({ id: data.user.id, email });
}
