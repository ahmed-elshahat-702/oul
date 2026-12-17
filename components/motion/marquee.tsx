"use client";

import type { ReactNode } from "react";

/**
 * An infinite ribbon. Content is rendered twice; the second pass is hidden
 * from assistive technology so the words are announced only once.
 */
export default function Marquee({
  children,
  className = "",
  speed = 42,
  reverse = false,
  fade = true,
}: {
  children: ReactNode;
  className?: string;
  speed?: number;
  reverse?: boolean;
  fade?: boolean;
}) {
  return (
    <div
      className={`group relative overflow-hidden ${className}`}
      style={
        fade
          ? {
              maskImage:
                "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)",
              WebkitMaskImage:
                "linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)",
            }
          : undefined
      }
    >
      <div
        className={`marquee ${reverse ? "marquee-reverse" : ""}`}
        style={{ animationDuration: `${speed}s` }}
      >
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
