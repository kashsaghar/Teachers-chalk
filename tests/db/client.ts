import { createClient } from "@supabase/supabase-js";

// Fixed values for the local `supabase start` stack (default config.jsonc
// JWT secret) — these are the same for every developer running the CLI
// with default settings, not a secret tied to the production project.
// If the local JWT secret is ever customized, regenerate these via
// `supabase status -o json`.
export const LOCAL_URL = "http://127.0.0.1:54321";
export const LOCAL_SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
export const LOCAL_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";

export function localAdminClient() {
  return createClient(LOCAL_URL, LOCAL_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** A client using only the anon key — no session, for testing unauthenticated (RLS "anon") access. */
export function localAnonClient() {
  return createClient(LOCAL_URL, LOCAL_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * Creates a real auth user with the given profile role/tags, signs in as
 * them with the anon key, and returns a client scoped to that session —
 * for testing RLS policies as the "authenticated" role actually sees them,
 * not the service-role client (which bypasses RLS entirely). Call
 * `cleanup()` after the test to delete the user.
 */
export async function signInAsTestUser(
  admin: ReturnType<typeof localAdminClient>,
  profile: { role: "student" | "teacher" | "admin"; accessTags?: string[]; isActive?: boolean }
) {
  const email = `rls-${profile.role}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
  const password = "test-password-123!";

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createError || !created.user) throw createError ?? new Error("failed to create test user");

  const { error: updateError } = await admin
    .from("profiles")
    .update({
      role: profile.role,
      access_tags: profile.accessTags ?? [],
      is_active: profile.isActive ?? true,
    })
    .eq("id", created.user.id);
  if (updateError) throw updateError;

  const anon = localAnonClient();
  const { data: signedIn, error: signInError } = await anon.auth.signInWithPassword({ email, password });
  if (signInError || !signedIn.session) throw signInError ?? new Error("failed to sign in as test user");

  const client = createClient(LOCAL_URL, LOCAL_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${signedIn.session.access_token}` } },
  });

  return {
    client,
    userId: created.user.id,
    cleanup: () => admin.auth.admin.deleteUser(created.user.id),
  };
}

/**
 * Fails the test loudly if the local stack isn't up, rather than silently
 * skipping — a green run must mean the DB/RLS behavior was actually
 * exercised against real Postgres, not mocked away.
 */
export async function ensureLocalStackReachable(supabase: ReturnType<typeof localAdminClient>) {
  const { error } = await supabase.from("profiles").select("id").limit(1);
  if (error) {
    throw new Error(
      `Local Supabase stack isn't reachable at ${LOCAL_URL} (${error.message}). ` +
        `Run "npm run db:start" before "npm run test:db".`
    );
  }
}
