"use client";

export type CustomPromptBannerProps = {
  promptText: string;
  username: string;
};

export default function CustomPromptBanner({
  promptText,
  username,
}: CustomPromptBannerProps) {
  if (!promptText || promptText.trim().length === 0) return null;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-600 to-indigo-600 p-5 text-white shadow-lg shadow-primary-500/10 mb-6 text-start">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md text-2xl">
          🎯
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-white/80">
              سؤال مخصص من @{username}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold leading-snug text-white">
            &ldquo;{promptText}&rdquo;
          </h3>
          <p className="text-xs text-white/80">
            أجب على هذا السؤال بصراحة تامة وبسرية تامة بدون معرفة هويتك! 💬
          </p>
        </div>
      </div>
    </div>
  );
}
