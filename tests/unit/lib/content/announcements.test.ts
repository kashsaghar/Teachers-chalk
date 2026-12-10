import { describe, it, expect } from "vitest";
import { isAnnouncementVisible } from "@/lib/content/announcements";

const NOW = new Date("2026-06-15T00:00:00Z");

describe("isAnnouncementVisible", () => {
  it("shows an 'all' audience announcement to every role", () => {
    const announcement = { audience: "all" as const, starts_at: null, ends_at: null };
    expect(isAnnouncementVisible(announcement, "student", NOW)).toBe(true);
    expect(isAnnouncementVisible(announcement, "teacher", NOW)).toBe(true);
    expect(isAnnouncementVisible(announcement, "admin", NOW)).toBe(true);
  });

  it("restricts a 'students' audience announcement to students (and admin)", () => {
    const announcement = { audience: "students" as const, starts_at: null, ends_at: null };
    expect(isAnnouncementVisible(announcement, "student", NOW)).toBe(true);
    expect(isAnnouncementVisible(announcement, "teacher", NOW)).toBe(false);
    expect(isAnnouncementVisible(announcement, "admin", NOW)).toBe(true);
  });

  it("restricts a 'teachers' audience announcement to teachers (and admin)", () => {
    const announcement = { audience: "teachers" as const, starts_at: null, ends_at: null };
    expect(isAnnouncementVisible(announcement, "teacher", NOW)).toBe(true);
    expect(isAnnouncementVisible(announcement, "student", NOW)).toBe(false);
    expect(isAnnouncementVisible(announcement, "admin", NOW)).toBe(true);
  });

  it("hides an announcement that hasn't started yet", () => {
    const announcement = { audience: "all" as const, starts_at: "2026-07-01T00:00:00Z", ends_at: null };
    expect(isAnnouncementVisible(announcement, "student", NOW)).toBe(false);
  });

  it("hides an announcement that has already ended", () => {
    const announcement = { audience: "all" as const, starts_at: null, ends_at: "2026-06-01T00:00:00Z" };
    expect(isAnnouncementVisible(announcement, "student", NOW)).toBe(false);
  });

  it("shows an announcement whose window currently includes now", () => {
    const announcement = {
      audience: "all" as const,
      starts_at: "2026-06-01T00:00:00Z",
      ends_at: "2026-07-01T00:00:00Z",
    };
    expect(isAnnouncementVisible(announcement, "student", NOW)).toBe(true);
  });
});
