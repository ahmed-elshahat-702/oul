"use client";

import { useRef, type ReactNode } from "react";

/**
 * Wraps a control so it drifts gently toward a nearby pointer.
 * The inner element keeps its own styles; only the wrapper translates.
 */
export default function Magnetic({
  children,
  className = "",
  strength = 10,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const dx = ((event.clientX - rect.left) / rect.width - 0.5) * strength * 2;
    const dy = ((event.clientY - rect.top) / rect.height - 0.5) * strength;
    node.style.setProperty("--mx", `${dx.toFixed(1)}px`);
    node.style.setProperty("--my", `${dy.toFixed(1)}px`);
  }

  function handleLeave() {
    const node = ref.current;
    if (!node) return;
    node.style.setProperty("--mx", "0px");
    node.style.setProperty("--my", "0px");
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`magnetic inline-flex ${className}`}
    >
      {children}
    </div>
  );
}
