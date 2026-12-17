"use client";

import { useEffect, useRef } from "react";

/**
 * A quiet spotlight that follows the pointer inside its positioned parent.
 * Mouse-only, rAF-throttled, and disabled for reduced motion.
 */
export default function CursorGlow({
  className = "",
  size = 520,
  color = "color-mix(in oklab, var(--primary-400) 12%, transparent)",
}: {
  className?: string;
  size?: number;
  color?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;
    const parent = node?.parentElement;
    if (!node || !parent) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let pending: { x: number; y: number } | null = null;

    const apply = () => {
      frame = 0;
      if (!pending) return;
      node.style.setProperty("--px", `${pending.x}px`);
      node.style.setProperty("--py", `${pending.y}px`);
      node.style.opacity = "1";
      pending = null;
    };

    const handleMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = parent.getBoundingClientRect();
      pending = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (!frame) frame = requestAnimationFrame(apply);
    };

    const handleLeave = () => {
      node.style.opacity = "0";
    };

    parent.addEventListener("pointermove", handleMove, { passive: true });
    parent.addEventListener("pointerleave", handleLeave);
    return () => {
      parent.removeEventListener("pointermove", handleMove);
      parent.removeEventListener("pointerleave", handleLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-700 ${className}`}
      style={{
        background: `radial-gradient(${size}px circle at var(--px, 50%) var(--py, 20%), ${color}, transparent 68%)`,
      }}
    />
  );
}
