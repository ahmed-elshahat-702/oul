import { describe, expect, it } from "vitest";
import { ALLOWED_EMOJIS, USERNAME_REGEX } from "@/lib/constants";
import { containsBlockedKeyword } from "@/lib/keyword-filter";

describe("test environment smoke checks", () => {
  it("stubs the server-only virtual module", () => {
    expect(containsBlockedKeyword("hello", ["hello"])).toBe(true);
  });

  it("resolves @/ path aliases", () => {
    expect(USERNAME_REGEX.test("ahmed_123")).toBe(true);
    expect(ALLOWED_EMOJIS.length).toBeGreaterThan(0);
  });

  it("provides a jsdom DOM environment", () => {
    const el = document.createElement("div");
    el.textContent = "hello";
    document.body.appendChild(el);
    expect(el).toBeInTheDocument();
  });
});
