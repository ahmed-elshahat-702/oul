import { describe, expect, it } from "vitest";
import { ALLOWED_EMOJIS, RESERVED_USERNAMES, USERNAME_REGEX } from "@/lib/constants";

describe("lib/constants", () => {
  it("accepts valid usernames from 3 to 20 alphanumeric/underscore chars", () => {
    expect(USERNAME_REGEX.test("abc")).toBe(true);
    expect(USERNAME_REGEX.test("Ahmed_123")).toBe(true);
    expect(USERNAME_REGEX.test("a".repeat(20))).toBe(true);
  });

  it("rejects invalid usernames", () => {
    expect(USERNAME_REGEX.test("ab")).toBe(false);
    expect(USERNAME_REGEX.test("a".repeat(21))).toBe(false);
    expect(USERNAME_REGEX.test("has space")).toBe(false);
    expect(USERNAME_REGEX.test("عربي")).toBe(false);
    expect(USERNAME_REGEX.test("dash-name")).toBe(false);
    expect(USERNAME_REGEX.test("")).toBe(false);
  });

  it("reserves known application routes", () => {
    for (const name of ["login", "register", "inbox", "settings", "api", "admin", "dashboard"]) {
      expect(RESERVED_USERNAMES).toContain(name);
    }
  });

  it("exposes the allowed emoji reaction set", () => {
    expect(ALLOWED_EMOJIS).toEqual(["❤️", "🔥", "😂", "👏", "😮"]);
  });
});
