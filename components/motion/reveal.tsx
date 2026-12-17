"use client";

import {
  createElement,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

type RevealTag =
  | "div"
  | "section"
  | "article"
  | "header"
  | "footer"
  | "aside"
  | "span"
  | "li"
  | "ul";

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Delay before the reveal starts, in milliseconds. */
  delay?: number;
  /** Vertical travel distance, in pixels. */
  y?: number;
  as?: RevealTag;
  /** Reveal only the first time it enters the viewport. */
  once?: boolean;
  /** Fraction of the element that must be visible. */
  threshold?: number;
  id?: string;
  role?: string;
  "aria-label"?: string;
  style?: CSSProperties;
};

export default function Reveal({
  children,
  className = "",
  delay = 0,
  y = 26,
  as = "div",
  once = true,
  threshold = 0.12,
  id,
  role,
  "aria-label": ariaLabel,
  style,
}: RevealProps) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!node) return;

    // Content must never stay hidden if motion is disabled or JS is slow.
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const reducedFrame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(reducedFrame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(node);

    // Safety net: reveal regardless after a moment (older browsers / odd layout).
    const fallback = window.setTimeout(() => setVisible(true), 1800);

    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, [node, once, threshold]);

  const mergedStyle = {
    ...style,
    "--reveal-delay": `${delay}ms`,
    "--reveal-y": `${y}px`,
  } as CSSProperties;

  return createElement(
    as,
    {
      ref: setNode,
      id,
      role,
      "aria-label": ariaLabel,
      className: `reveal ${className}`,
      "data-visible": visible ? "true" : "false",
      style: mergedStyle,
    },
    children,
  );
}
