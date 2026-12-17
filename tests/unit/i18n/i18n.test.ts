import { describe, expect, it } from "vitest";
import {
  defaultLocale,
  localeDirection,
  localeNames,
  locales,
} from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { dictionaries } from "@/tests/helpers/dictionaries";

function collectKeys(value: unknown, prefix = ""): string[] {
  if (value === null || typeof value !== "object") return [prefix];
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => collectKeys(item, `${prefix}[${i}]`));
  }
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    collectKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("i18n", () => {
  it("defines Arabic as default locale with LTR/RTL directions", () => {
    expect(locales).toEqual(["ar", "en"]);
    expect(defaultLocale).toBe("ar");
    expect(localeDirection).toEqual({ ar: "rtl", en: "ltr" });
    expect(localeNames.ar).toBe("العربية");
    expect(localeNames.en).toBe("English");
  });

  it("loads dictionaries for each locale", async () => {
    expect(await getDictionary("ar")).toEqual(dictionaries.ar);
    expect(await getDictionary("en")).toEqual(dictionaries.en);
  });

  it("keeps en and ar dictionaries structurally in sync", () => {
    const arKeys = collectKeys(dictionaries.ar).sort();
    const enKeys = collectKeys(dictionaries.en).sort();
    expect(arKeys.length).toBeGreaterThan(0);
    expect(arKeys).toEqual(enKeys);
  });

  it("has no empty string translations", () => {
    for (const [locale, dict] of Object.entries(dictionaries)) {
      const empties = collectKeys(dict).filter((key) => {
        const value = key.split(".").reduce<any>((acc, part) => {
          if (part.includes("[")) {
            const [name, index] = part.split("[");
            return acc?.[name]?.[Number(index.replace("]", ""))];
          }
          return acc?.[part];
        }, dict);
        return typeof value === "string" && value.trim() === "";
      });
      expect(empties, `empty values in ${locale}`).toEqual([]);
    }
  });
});
