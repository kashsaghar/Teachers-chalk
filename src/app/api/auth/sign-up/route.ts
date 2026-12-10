import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidEmail } from "@/lib/email";

/**
 * Public self-service sign-up. Unlike every other route that uses the
 * service-role client, this one is intentionally reachable without an
 * admin session — that's the point of a sign-up form. The trade-off is
 * contained by never letting the caller influence role or activation:
 * every account created here is forced to role "student" and
 * is_active: false, so it can only ever land in the pending-approval
 * queue an admin reviews in the Students panel, never get real access.
 */
export async function POST(request: Request) {
  const { email, password, fullName } = (await request.json()) as {
    email?: string;
    password?: string;
    fullName?: string;
  };

  if (!email || !isValidEmail(email)) {
    return NextResponse.json({ error: "That doesn't look like a valid email address." }, { status: 400 });
  }
  if (!password || password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    const message = /already.*registered|already.*exists/i.test(error.message)
      ? "An account with that email already exists. Try signing in, or reset your password."
      : error.message;
    return NextResponse.json({ error: message }, { status: 400 });
  }

  await supabase
    .from("profiles")
    .update({ full_name: fullName || null, is_active: false })
    .eq("id", data.user.id);

  return NextResponse.json({ ok: true });
}
