import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { resolvePostAuthRedirect } from "@/lib/roles";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const explicitRedirect = next && next.startsWith("/") ? next : null;

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", data.user.id)
        .single();

      const decision = resolvePostAuthRedirect(profile, explicitRedirect);

      if (!decision.ok) {
        await supabase.auth.signOut();
        return NextResponse.redirect(`${origin}/login?error=${decision.reason}`);
      }

      const forwardedHost = request.headers.get("x-forwarded-host");
      if (process.env.NODE_ENV === "development" || !forwardedHost) {
        return NextResponse.redirect(`${origin}${decision.destination}`);
      }
      return NextResponse.redirect(`https://${forwardedHost}${decision.destination}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=oauth`);
}
