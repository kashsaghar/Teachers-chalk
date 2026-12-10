import { describe, it, expect } from "vitest";
import { destinationForRole, resolvePostAuthRedirect } from "@/lib/roles";

describe("destinationForRole", () => {
  it.each([
    ["admin", "/admin"],
    ["teacher", "/teacher"],
    ["student", "/my-courses"],
  ] as const)("%s -> %s", (role, expected) => {
    expect(destinationForRole(role)).toBe(expected);
  });
});

describe("resolvePostAuthRedirect", () => {
  it("rejects when there is no profile", () => {
    expect(resolvePostAuthRedirect(null, null)).toEqual({ ok: false, reason: "no-profile" });
  });

  it("rejects a deactivated account regardless of role", () => {
    expect(resolvePostAuthRedirect({ role: "admin", is_active: false }, null)).toEqual({
      ok: false,
      reason: "deactivated",
    });
  });

  it("honors an explicit redirect for an active account", () => {
    expect(resolvePostAuthRedirect({ role: "student", is_active: true }, "/my-courses/notes")).toEqual({
      ok: true,
      destination: "/my-courses/notes",
    });
  });

  it("falls back to the role's default destination", () => {
    expect(resolvePostAuthRedirect({ role: "teacher", is_active: true }, null)).toEqual({
      ok: true,
      destination: "/teacher",
    });
  });
});
