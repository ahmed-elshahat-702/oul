import type { ReactNode } from "react";

const SIZES = {
  sm: "h-8 w-8 rounded-lg",
  md: "h-9 w-9 rounded-xl",
  lg: "h-11 w-11 rounded-xl",
} as const;

/**
 * The Oul mark: a speech bubble carrying a small voice waveform.
 * Inline SVG, color-adaptive, zero network cost.
 */
export default function BrandMark({
  size = "md",
  className = "",
  label,
}: {
  size?: keyof typeof SIZES;
  className?: string;
  label?: ReactNode;
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-primary-500/25 bg-primary-500/10 text-primary-300 ${SIZES[size]} ${className}`}
      aria-hidden={label ? undefined : true}
      aria-label={label ? String(label) : undefined}
      role={label ? "img" : undefined}
    >
      {/* Corner glow */}
      <span
        className="pointer-events-none absolute -top-2 -end-2 h-6 w-6 rounded-full bg-accent-300/25 blur-md"
        aria-hidden="true"
      />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="relative h-[58%] w-[58%]"
        aria-hidden="true"
      >
        <path d="M20 11.6c0 3.53-3.58 6.4-8 6.4-.86 0-1.69-.11-2.46-.32L5 19.2l.86-2.7C4.7 15.25 4 13.51 4 11.6 4 8.07 7.58 5.2 12 5.2s8 2.87 8 6.4Z" />
        <path d="M8.6 10.5v2.1M11.3 9v5M14 10v2.6M16.7 11v.1" />
      </svg>
    </span>
  );
}
