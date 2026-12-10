export type Role = "student" | "teacher" | "admin";

export function destinationForRole(role: Role): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "teacher":
      return "/teacher";
    default:
      return "/my-courses";
  }
}

export type PostAuthDecision =
  | { ok: true; destination: string }
  | { ok: false; reason: "no-profile" | "deactivated" };

/**
 * The one place that decides where a just-authenticated user goes, and
 * whether they're allowed through at all. Used by both the OAuth callback
 * (server) and the password-login form (client) so the deactivation check
 * can't drift between the two entry points.
 */
export function resolvePostAuthRedirect(
  profile: { role: Role; is_active: boolean } | null | undefined,
  explicitRedirect: string | null
): PostAuthDecision {
  if (!profile) return { ok: false, reason: "no-profile" };
  if (!profile.is_active) return { ok: false, reason: "deactivated" };
  return { ok: true, destination: explicitRedirect ?? destinationForRole(profile.role) };
}
