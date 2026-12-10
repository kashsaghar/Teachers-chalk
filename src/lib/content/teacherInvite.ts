import type { Role } from "@/lib/roles";

export type InviteDecision =
  | { action: "invite" }
  | { action: "promote-existing"; userId: string }
  | { action: "blocked"; reason: "already-admin" };

/**
 * Decides how to onboard a teacher by email without ever creating a second
 * auth.users row for an email that already has one (see Phase 2 notes on
 * identity-linking risk). An existing admin is never silently demoted.
 */
export function decideTeacherInvite(existing: { id: string; role: Role } | null): InviteDecision {
  if (!existing) return { action: "invite" };
  if (existing.role === "admin") return { action: "blocked", reason: "already-admin" };
  return { action: "promote-existing", userId: existing.id };
}
