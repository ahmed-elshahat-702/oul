export const RESERVED_USERNAMES = [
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
] as const;

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;
