"use client";

export type CustomPromptBannerProps = {
  promptText: string;
  titleLabel: string;
  subtitleLabel: string;
};

export default function CustomPromptBanner({
  promptText,
  titleLabel,
  subtitleLabel,
}: CustomPromptBannerProps) {
  if (!promptText || promptText.trim().length === 0) return null;

  return (
    <div className="oul-panel relative overflow-hidden p-4 text-start sm:p-5">
      <div
        className="oul-hairline pointer-events-none absolute inset-x-0 top-0 h-px"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-16 -inset-e-10 h-40 w-40 rounded-full bg-accent-400/12 blur-2xl"
        aria-hidden="true"
      />
      <div className="relative flex items-start gap-3.5 sm:gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-400/30 bg-accent-400/10 text-accent-300">
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
            <circle cx="12" cy="12" r="3.5" />
          </svg>
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <span className="block text-[11px] font-medium text-primary-300">
            {titleLabel}
          </span>
          <h3 className="text-balance text-[15px] font-semibold leading-snug tracking-tight text-foreground sm:text-base">
            &ldquo;{promptText}&rdquo;
          </h3>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {subtitleLabel.replace("💬", "").trim()}
          </p>
        </div>
        <span
          className="hidden shrink-0 rounded-md border border-accent-400/25 bg-accent-400/10 px-1.5 py-0.5 font-mono text-[9px] text-accent-300 sm:inline"
          aria-hidden="true"
        >
          PIN
        </span>
      </div>
    </div>
  );
}
