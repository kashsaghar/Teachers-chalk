import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetUser = vi.fn();
const mockSingle = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: mockSingle,
        }),
      }),
    }),
  })),
}));

import { getCurrentProfile, requireAdmin, requireTeacher, requireTeacherOrAdmin } from "@/lib/auth";

function profile(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: "user-1",
    email: "person@example.com",
    full_name: "Person",
    role: "student",
    access_tags: [],
    is_active: true,
    ...overrides,
  };
}

beforeEach(() => {
  mockGetUser.mockReset();
  mockSingle.mockReset();
});

describe("getCurrentProfile", () => {
  it("returns null when signed out", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    expect(await getCurrentProfile()).toBeNull();
  });

  it("returns null when the profile is deactivated", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile({ is_active: false }) });
    expect(await getCurrentProfile()).toBeNull();
  });

  it("returns the profile when active", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile() });
    const result = await getCurrentProfile();
    expect(result?.id).toBe("user-1");
  });
});

describe("requireAdmin", () => {
  it("rejects a teacher", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile({ role: "teacher" }) });
    expect(await requireAdmin()).toBeNull();
  });

  it("accepts an admin", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile({ role: "admin" }) });
    expect((await requireAdmin())?.role).toBe("admin");
  });
});

describe("requireTeacher", () => {
  it("rejects an admin", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile({ role: "admin" }) });
    expect(await requireTeacher()).toBeNull();
  });

  it("accepts a teacher", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile({ role: "teacher" }) });
    expect((await requireTeacher())?.role).toBe("teacher");
  });
});

describe("requireTeacherOrAdmin", () => {
  it("rejects a student", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile({ role: "student" }) });
    expect(await requireTeacherOrAdmin()).toBeNull();
  });

  it.each(["teacher", "admin"])("accepts a %s", async (role) => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile({ role }) });
    expect((await requireTeacherOrAdmin())?.role).toBe(role);
  });

  it("rejects a deactivated teacher", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockSingle.mockResolvedValue({ data: profile({ role: "teacher", is_active: false }) });
    expect(await requireTeacherOrAdmin()).toBeNull();
  });
});
