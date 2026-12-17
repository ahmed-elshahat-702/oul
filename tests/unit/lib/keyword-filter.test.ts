import { describe, expect, it, afterEach } from "vitest";
import { containsBlockedKeyword } from "@/lib/keyword-filter";

describe("lib/keyword-filter", () => {
  afterEach(() => {
    process.env.BLOCKED_KEYWORDS = "";
  });

  it("matches recipient words case-insensitively", () => {
    expect(containsBlockedKeyword("Hello WORLD", ["world"])).toBe(true);
    expect(containsBlockedKeyword("hello there", ["WORLD"])).toBe(false);
  });

  it("normalises Arabic diacritics and ligature forms", () => {
    process.env.BLOCKED_KEYWORDS = "كلمة";
    expect(containsBlockedKeyword("كَلِمَةٌ سيئة", [])).toBe(true);
    // Arabic presentation forms normalize under NFKC
    expect(containsBlockedKeyword("ﻛﻠﻤﺔ", [])).toBe(true);
  });

  it("reads comma-separated global words from BLOCKED_KEYWORDS, ignoring blanks", () => {
    process.env.BLOCKED_KEYWORDS = " spam , , scam ,";
    expect(containsBlockedKeyword("this is SPAM", [])).toBe(true);
    expect(containsBlockedKeyword("this is scam", [])).toBe(true);
    expect(containsBlockedKeyword("clean message", [])).toBe(false);
  });

  it("handles empty content/word lists safely", () => {
    process.env.BLOCKED_KEYWORDS = "";
    expect(containsBlockedKeyword("anything", [])).toBe(false);
    expect(containsBlockedKeyword("", ["x"])).toBe(false);
  });

  it("skips empty configured keywords", () => {
    process.env.BLOCKED_KEYWORDS = ",,,";
    expect(containsBlockedKeyword("safe", [])).toBe(false);
  });
});
