"use client";

export type CustomPromptBannerProps = {
  promptText: string;
  username: string;
  titleLabel?: string;
  subtitleLabel?: string;
};

export default function CustomPromptBanner({
  promptText,
  username,
  titleLabel,
  subtitleLabel,
}: CustomPromptBannerProps) {
  if (!promptText || promptText.trim().length === 0) return null;

  return (
    <div className="relative rounded-lg bg-card border border-border border-s-4 border-s-primary-600 p-4 sm:p-5 mb-6 text-start shadow-sm">
      <div className="flex items-start gap-3.5 sm:gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-500/10 text-primary-600 dark:text-primary-400">
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <circle cx="12" cy="12" r="6" />
            <circle cx="12" cy="12" r="2" />
          </svg>
        </div>
        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-primary-600 dark:text-primary-400">
              {titleLabel || "سؤال مخصص من"} @{username}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold leading-snug text-foreground tracking-tight wrap-break-word">
            &ldquo;{promptText}&rdquo;
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {(subtitleLabel ||
              "أجب على هذا السؤال بصراحة وبسرية تامة بدون معرفة هويتك!").replace("💬", "").trim()}
          </p>
        </div>
      </div>
    </div>
  );
}
