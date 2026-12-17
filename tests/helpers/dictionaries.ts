import ar from "@/i18n/dictionaries/ar.json";
import en from "@/i18n/dictionaries/en.json";

export const dictionaries = { ar, en } as const;

export type TestDictionary = typeof ar;
export type TestLocale = keyof typeof dictionaries;
