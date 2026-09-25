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
    <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-primary-600 via-purple-600 to-pink-600 p-5 sm:p-6 text-white shadow-xl shadow-primary-600/20 mb-6 text-start group border border-white/15">
      {/* Ambient decorative glow */}
      <div
        className="pointer-events-none absolute -top-10 -inset-e-10 w-36 h-36 bg-white/20 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-500"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-start gap-3.5 sm:gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md text-2xl shadow-inner border border-white/25">
          🎯
        </div>
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm border border-white/30 text-white">
              <span>✨</span>
              <span>
                {titleLabel || "سؤال مخصص من"} @{username}
              </span>
            </span>
          </div>
          <h3 className="text-base sm:text-xl font-extrabold leading-snug text-white tracking-tight wrap-break-word">
            &ldquo;{promptText}&rdquo;
          </h3>
          <p className="text-xs sm:text-sm text-white/90 font-medium">
            {subtitleLabel ||
              "أجب على هذا السؤال بصراحة وبسرية تامة بدون معرفة هويتك! 💬"}
          </p>
        </div>
      </div>
    </div>
  );
}
