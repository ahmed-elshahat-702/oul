import "server-only";
import { headers } from "next/headers";
import { db } from "@/prisma/db";
import { redis } from "@/lib/redis";

export interface SenderClues {
  device: string;
  browser: string;
  timeOfDay: string;
  country: string;
  isRecurring: boolean;
  messageCount: number;
}

/**
 * Safely parse User-Agent to get high-level device and browser info
 * without violating user anonymity.
 */
export function parseUserAgentSafe(ua: string): { device: string; browser: string } {
  const uaLower = ua.toLowerCase();

  // Device
  let device = "جهاز ذكي";
  if (/iphone/.test(uaLower)) {
    device = "iPhone 📱";
  } else if (/ipad/.test(uaLower)) {
    device = "iPad 📟";
  } else if (/android/.test(uaLower)) {
    device = "هاتف Android 📱";
  } else if (/macintosh|mac os x/.test(uaLower)) {
    device = "جهاز Mac 💻";
  } else if (/windows nt/.test(uaLower)) {
    device = "كمبيوتر Windows 🖥️";
  } else if (/linux/.test(uaLower)) {
    device = "نظام Linux 🐧";
  }

  // Browser
  let browser = "متصفح ويب";
  if (/edg\//.test(uaLower)) {
    browser = "Microsoft Edge";
  } else if (/chrome|crios\//.test(uaLower) && !/edg\//.test(uaLower)) {
    browser = "Google Chrome";
  } else if (/safari/.test(uaLower) && !/chrome|crios\//.test(uaLower)) {
    browser = "Apple Safari";
  } else if (/firefox|fxios\//.test(uaLower)) {
    browser = "Mozilla Firefox";
  }

  return { device, browser };
}

/**
 * Determine a human-readable time-of-day category.
 */
export function getTimeOfDayCategory(hour: number): string {
  if (hour >= 0 && hour < 5) return "في منتصف الليل الهادئ 🌙";
  if (hour >= 5 && hour < 12) return "في الصباح الباكر ☀️";
  if (hour >= 12 && hour < 17) return "وقت الظهيرة 🌤️";
  if (hour >= 17 && hour < 21) return "في وقت المساء 🌆";
  return "أواخر الليل قبل النوم 🛌";
}

const COUNTRY_MAP: Record<string, string> = {
  EG: "مصر 🇪🇬",
  SA: "السعودية 🇸🇦",
  AE: "الإمارات 🇦🇪",
  KW: "الكويت 🇰🇼",
  QA: "قطر 🇶🇦",
  OM: "عمان 🇴🇲",
  BH: "البحرين 🇧🇭",
  JO: "الأردن 🇯🇴",
  IQ: "العراق 🇮🇶",
  MA: "المغرب 🇲🇦",
  DZ: "الجزائر 🇩🇿",
  TN: "تونس 🇹🇳",
  LY: "ليبيا 🇱🇾",
  SD: "السودان 🇸🇩",
  YE: "اليمن 🇾🇪",
  PS: "فلسطين 🇵🇸",
  SY: "سوريا 🇸🇾",
  LB: "لبنان 🇱🇧",
  TR: "تركيا 🇹🇷",
  US: "الولايات المتحدة 🇺🇸",
  GB: "المملكة المتحدة 🇬🇧",
  DE: "ألمانيا 🇩🇪",
  FR: "فرنسا 🇫🇷",
  CA: "كندا 🇨🇦",
  IT: "إيطاليا 🇮🇹",
  ES: "إسبانيا 🇪🇸",
  NL: "هولندا 🇳🇱",
  SE: "السويد 🇸🇪",
};

export function formatCountrySafe(raw: string | null): string {
  if (!raw) return "غير محدد 🌍";
  const code = raw.trim().toUpperCase();
  return COUNTRY_MAP[code] || `${code} 🌍`;
}

/**
 * Capture clues at message submission and save to Redis.
 */
export async function captureAndSaveClues(
  messageId: string,
  recipientId: string,
  senderFingerprint: string,
): Promise<SenderClues> {
  const headersList = await headers();
  const ua = headersList.get("user-agent") || "";
  const countryHeader =
    headersList.get("cf-ipcountry") ||
    headersList.get("x-vercel-ip-country") ||
    headersList.get("x-country-code");

  const { device, browser } = parseUserAgentSafe(ua);
  const now = new Date();
  const timeOfDay = getTimeOfDayCategory(now.getUTCHours());
  const country = formatCountrySafe(countryHeader);

  // Check previous messages from this fingerprint to recipient
  let pastCount = 0;
  try {
    const rawCount = await db.orm.public.Message.where({
      recipientId,
      senderFingerprint,
    }).count();
    pastCount = Number(rawCount) || 1;
  } catch {
    pastCount = 1;
  }

  const clues: SenderClues = {
    device,
    browser,
    timeOfDay,
    country,
    isRecurring: pastCount > 1,
    messageCount: pastCount,
  };

  // Cache in Redis for 30 days
  try {
    if (redis) {
      await redis.set(
        `message:clues:${messageId}`,
        JSON.stringify(clues),
        "EX",
        60 * 60 * 24 * 30,
      );
    }
  } catch (err) {
    console.warn("[Clues] Could not save to Redis:", err);
  }

  return clues;
}

/**
 * Retrieve saved clues for a message.
 */
export async function getMessageClues(
  messageId: string,
  recipientId: string,
  senderFingerprint?: string,
): Promise<SenderClues | null> {
  // Try Redis first
  try {
    if (redis) {
      const data = await redis.get(`message:clues:${messageId}`);
      if (data) {
        return JSON.parse(data) as SenderClues;
      }
    }
  } catch (err) {
    console.warn("[Clues] Redis fetch error:", err);
  }

  // Fallback: derive basic clues from fingerprint history
  if (senderFingerprint) {
    try {
      const rawCount = await db.orm.public.Message.where({
        recipientId,
        senderFingerprint,
      }).count();
      const pastCount = Number(rawCount) || 1;

      return {
        device: "جهاز ذكي 📱",
        browser: "متصفح الويب",
        timeOfDay: "وقت الإرسال 🕒",
        country: "دولة عربية / دولية 🌍",
        isRecurring: pastCount > 1,
        messageCount: pastCount,
      };
    } catch {
      return null;
    }
  }

  return null;
}
