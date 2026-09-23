import "server-only";

function normalise(value: string) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "");
}

/** Returns true when content contains a configured system or recipient keyword. */
export function containsBlockedKeyword(
  content: string,
  recipientWords: string[],
) {
  const configuredWords = (process.env.BLOCKED_KEYWORDS || "")
    .split(",")
    .map((word) => word.trim())
    .filter(Boolean);
  const normalisedContent = normalise(content);
  return [...configuredWords, ...recipientWords].some((word) =>
    normalisedContent.includes(normalise(word)),
  );
}
