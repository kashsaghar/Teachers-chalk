import { describe, it, expect } from "vitest";
import { decideTeacherInvite } from "@/lib/content/teacherInvite";

describe("decideTeacherInvite", () => {
  it("invites fresh when no profile exists for that email", () => {
    expect(decideTeacherInvite(null)).toEqual({ action: "invite" });
  });

  it("promotes an existing student without creating a duplicate identity", () => {
    expect(decideTeacherInvite({ id: "user-1", role: "student" })).toEqual({
      action: "promote-existing",
      userId: "user-1",
    });
  });

  it("re-affirms an existing teacher (idempotent re-invite)", () => {
    expect(decideTeacherInvite({ id: "user-1", role: "teacher" })).toEqual({
      action: "promote-existing",
      userId: "user-1",
    });
  });

  it("refuses to silently demote an existing admin", () => {
    expect(decideTeacherInvite({ id: "user-1", role: "admin" })).toEqual({
      action: "blocked",
      reason: "already-admin",
    });
  });
});
