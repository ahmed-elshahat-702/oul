export const RESERVED_USERNAMES: readonly string[] = [
  "login",
  "register",
  "inbox",
  "settings",
  "analytics",
  "complete-profile",
  "admin",
  "api",
  "about",
  "help",
  "privacy",
  "terms",
];

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

export const ALLOWED_EMOJIS = ["❤️", "🔥", "😂", "👏", "😮"] as const;
