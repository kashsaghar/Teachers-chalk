import { describe, it, expect } from "vitest";
import { isTagAllowed } from "@/lib/content/tagAuthorization";

describe("isTagAllowed", () => {
  it("allows a tag present in the list", () => {
    expect(isTagAllowed(["physics-o-level", "physics-a-level"], "physics-o-level")).toBe(true);
  });

  it("rejects a tag absent from the list", () => {
    expect(isTagAllowed(["physics-o-level"], "physics-a-level")).toBe(false);
  });

  it("rejects when there is no assignment at all", () => {
    expect(isTagAllowed(null, "physics-o-level")).toBe(false);
    expect(isTagAllowed(undefined, "physics-o-level")).toBe(false);
  });

  it("rejects against an empty allowed list", () => {
    expect(isTagAllowed([], "physics-o-level")).toBe(false);
  });
});
