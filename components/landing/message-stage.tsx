"use client";

import { useEffect, useRef, useState } from "react";
import Tilt from "@/components/motion/tilt";

export type DemoMessage = {
  text: string;
  reply: string;
  clue: string;
  time: string;
  trust: string;
};

type Labels = {
  anonymous: string;
  publicReply: string;
  clue: string;
  next: string;
  stage: string;
};

const REACTIONS = [
  { emoji: "❤️", count: 14 },
  { emoji: "🔥", count: 8 },
  { emoji: "👏", count: 5 },
];

export default function MessageStage({
  messages,
  labels,
  locale,
}: {
  messages: DemoMessage[];
  labels: Labels;
  locale: "ar" | "en";
}) {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [showReply, setShowReply] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);
  const timers = useRef<number[]>([]);

  const current = messages[index % messages.length];

  useEffect(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTyped("");
    setShowReply(false);

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduced) {
      setTyped(current.text);
      setShowReply(true);
      return;
    }

    let charIndex = 0;
    const type = () => {
      charIndex += 1;
      setTyped(current.text.slice(0, charIndex));
      if (charIndex < current.text.length) {
        timers.current.push(window.setTimeout(type, 22));
      } else {
        timers.current.push(
          window.setTimeout(() => setShowReply(true), 420),
        );
        timers.current.push(
          window.setTimeout(() => {
            setIndex((prev) => (prev + 1) % messages.length);
          }, 7200),
        );
      }
    };

    timers.current.push(window.setTimeout(type, 520));

    return () => {
      timers.current.forEach((timer) => window.clearTimeout(timer));
      timers.current = [];
    };
  }, [index, current.text, messages.length, cycleKey]);

  function next() {
    setIndex((prev) => (prev + 1) % messages.length);
    setCycleKey((prev) => prev + 1);
  }

  return (
    <div className="relative mx-auto w-full max-w-[34rem]">
      {/* Depth cards behind the main surface */}
      <div
        aria-hidden="true"
        className="absolute inset-x-6 -top-4 h-24 rounded-[1.75rem] border border-border/60 bg-card/60 blur-[1px]"
        style={{ transform: "rotate(-2.2deg)" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-3 -top-2 h-24 rounded-[1.75rem] border border-border/70 bg-card/80"
        style={{ transform: "rotate(1.1deg)" }}
      />

      {/* Floating clue chip */}
      <div className="absolute -top-8 inset-e-0 z-20 hidden sm:flex float-slow">
        <div className="flex items-center gap-2 rounded-xl border border-border-strong/70 bg-card/90 px-3 py-2 shadow-oul backdrop-blur-md">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-accent-400/12 text-accent-300">
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </span>
          <div className="text-start">
            <p className="text-[10px] font-medium text-muted-foreground">
              {labels.clue}
            </p>
            <p className="font-mono text-[11px] font-semibold text-foreground" dir="ltr">
              {current.clue}
            </p>
          </div>
        </div>
      </div>

      {/* Floating trust chip */}
      <div className="absolute -bottom-7 inset-s-2 z-20 hidden sm:block float-slower">
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-card/90 px-3 py-2 shadow-oul backdrop-blur-md">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-success/12 text-success">
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <span className="font-mono text-[11px] font-semibold text-success">
            {current.trust}
          </span>
        </div>
      </div>

      <Tilt max={5} className="relative z-10 group">
        <div
          className="oul-panel overflow-hidden p-5 sm:p-6"
          role="img"
          aria-label={`${labels.stage}: ${current.text} — ${current.reply}`}
        >
          {/* Story-style progress segments */}
          <div className="mb-5 flex items-center gap-1.5" aria-hidden="true">
            {messages.map((_, i) => (
              <span
                key={i}
                className="h-[3px] flex-1 overflow-hidden rounded-full bg-muted"
              >
                <span
                  className={`block h-full origin-[0%] rounded-full bg-linear-to-r from-primary-400 to-accent-300 ${
                    i < index
                      ? "w-full"
                      : i === index
                        ? "w-full"
                        : "w-0"
                  }`}
                  style={
                    i === index
                      ? {
                          animation: "oul-progress 7.4s linear both",
                          animationDelay: "0.4s",
                        }
                      : undefined
                  }
                />
              </span>
            ))}
          </div>

          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-primary-500/25 bg-primary-500/10 text-primary-300">
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 13c0 3.87-3.58 7-8 7-1.05 0-2.06-.18-2.97-.5L4 21l1.2-3.6C4.45 16.23 4 14.67 4 13c0-3.87 3.58-7 8-7s8 3.13 8 7Z" />
                  <path d="M9.5 12.5h.01M14.5 12.5h.01" />
                </svg>
              </span>
              <div className="min-w-0 text-start">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-foreground">
                    {labels.anonymous}
                  </span>
                  <span className="live-dot" aria-hidden="true" />
                </div>
                <span className="font-mono text-[10px] text-subtle-foreground">
                  {current.time}
                </span>
              </div>
            </div>

            <span className="flex h-7 items-center rounded-lg border border-border/70 bg-elevated/70 px-2 font-mono text-[10px] font-medium text-muted-foreground">
              {locale === "ar" ? "مجهول" : "anon"}
            </span>
          </div>

          {/* The message itself — typed live */}
          <div className="relative mt-5 min-h-[7.25rem] text-start">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 inset-s-0 font-serif text-6xl leading-none text-primary-400/25"
            >
              &ldquo;
            </span>
            <p className="oul-message-text relative z-10 ps-1 text-[15px] sm:text-[16.5px]">
              {typed}
              {!showReply && (
                <span className="caret" aria-hidden="true" />
              )}
            </p>
          </div>

          {/* Owner reply slides in */}
          <div
            className={`mt-4 border-t border-border/60 pt-4 text-start transition-all duration-700 ease-apple ${
              showReply
                ? "translate-y-0 opacity-100"
                : "pointer-events-none translate-y-3 opacity-0"
            }`}
          >
            <div className="mb-2 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-500/20 font-mono text-[9px] font-bold text-primary-300">
                A
              </span>
              <span className="text-[11px] font-semibold text-primary-300">
                {labels.publicReply}
              </span>
            </div>
            <p className="rounded-xl border border-primary-500/20 bg-primary-500/8 px-3.5 py-3 text-[13px] leading-relaxed text-foreground/90">
              {current.reply}
            </p>
          </div>

          {/* Footer: reactions + cue */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {REACTIONS.map((reaction, i) => (
                <span
                  key={reaction.emoji}
                  className={`flex h-7 items-center gap-1 rounded-lg border border-border/70 bg-elevated/60 px-2 text-[11px] transition-all duration-500 ${
                    showReply
                      ? "translate-y-0 opacity-100"
                      : "translate-y-1 opacity-40"
                  }`}
                  style={{ transitionDelay: `${i * 90}ms` }}
                >
                  <span>{reaction.emoji}</span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {reaction.count}
                  </span>
                </span>
              ))}
            </div>
            <span className="flex items-center gap-1 text-[10px] text-subtle-foreground">
              <svg
                className="h-3 w-3 text-success"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>{locale === "ar" ? "مشفّر من الطرفين" : "End-to-end"}</span>
            </span>
          </div>
        </div>
      </Tilt>

      {/* Manual advance */}
      <div className="relative z-20 mt-5 flex items-center justify-center">
        <button
          type="button"
          onClick={next}
          className="group inline-flex min-h-11 items-center gap-2 rounded-xl border border-border/70 bg-card/60 px-3.5 py-2.5 text-[11px] font-medium text-muted-foreground transition-all duration-200 ease-apple hover:border-primary-500/40 hover:text-foreground active:scale-[0.97] cursor-pointer"
        >
          <svg
            className="h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-180"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <polyline points="21 3 21 9 15 9" />
          </svg>
          {labels.next}
        </button>
      </div>
    </div>
  );
}
