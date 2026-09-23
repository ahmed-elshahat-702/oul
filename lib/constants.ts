export const RESERVED_USERNAMES: readonly string[] = [
  "login",
  "register",
  "inbox",
  "settings",
  "analytics",
  "complete-profile",
  "admin",
  "api",
  "auth",
  "about",
  "help",
  "privacy",
  "terms",
  "manifest",
  "robots",
  "sitemap",
  "sw",
  "dashboard",
  "home",
  "public",
];

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

export const ALLOWED_EMOJIS = ["❤️", "🔥", "😂", "👏", "😮"] as const;
