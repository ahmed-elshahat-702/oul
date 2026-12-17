"use client";

import { useEffect, useState, useTransition, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Dictionary } from "@/i18n/get-dictionary";
import { fetchMessageCluesAction } from "@/actions/messages";
import type { SenderClues } from "@/lib/clues";
import { Button } from "@/components/ui";

export type SenderCluesModalProps = {
  isOpen: boolean;
  onClose: () => void;
  messageId: string;
  dict: Dictionary;
};

const emptySubscribe = () => () => {};

export default function SenderCluesModal({
  isOpen,
  onClose,
  messageId,
  dict,
}: SenderCluesModalProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [clues, setClues] = useState<SenderClues | null>(null);
  const [isLoading, startLoading] = useTransition();
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      queueMicrotask(() => setRevealed(false));
      return;
    }

    startLoading(async () => {
      const res = await fetchMessageCluesAction(messageId);
      if (res.success && res.clues) {
        setClues(res.clues);
      }
    });
  }, [isOpen, messageId]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/70 backdrop-blur-md anim-fade"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="oul-panel anim-scale-in relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden">
        <div
          className="oul-hairline absolute inset-x-0 top-0 h-px"
          aria-hidden="true"
        />

        {/* Header */}
        <header className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-primary-500/25 bg-primary-500/12 text-primary-400">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                />
              </svg>
            </div>
            <div className="space-y-0.5">
              <h3 className="text-base font-semibold tracking-tight text-foreground">
                {dict.clues.title}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {dict.clues.subtitle}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label={dict.common.close}
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </Button>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 py-10 text-sm text-muted-foreground">
              <svg
                className="h-6 w-6 animate-spin text-primary-400"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 12a8 8 0 018-8v8H4z"
                />
              </svg>
              <span>{dict.common.loading}...</span>
            </div>
          ) : !revealed ? (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5 rounded-2xl border border-border bg-muted/40 p-4 text-center">
                <p className="text-sm font-semibold text-foreground">
                  {dict.clues.revealReadyTitle}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {dict.clues.revealReadyDescription}
                </p>
              </div>
            </div>
          ) : clues ? (
            <div className="grid grid-cols-2 gap-3 text-start anim-fade">
              {[
                {
                  id: "device",
                  label: dict.clues.device,
                  value: clues.device,
                  icon: (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                      <line x1="12" y1="18" x2="12.01" y2="18" />
                    </svg>
                  ),
                },
                {
                  id: "browser",
                  label: dict.clues.browser,
                  value: clues.browser,
                  icon: (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <line x1="2" y1="12" x2="22" y2="12" />
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                  ),
                },
                {
                  id: "time",
                  label: dict.clues.timeOfDay,
                  value: clues.timeOfDay,
                  icon: (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  ),
                },
                {
                  id: "region",
                  label: dict.clues.region,
                  value: clues.country,
                  icon: (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  ),
                },
                {
                  id: "nature",
                  label: dict.clues.senderNature,
                  value: (
                    <span
                      className={
                        clues.isRecurring
                          ? "text-primary-400"
                          : "text-success"
                      }
                    >
                      {clues.isRecurring
                        ? (
                            dict.clues.recurring
                          ).replace("{count}", String(clues.messageCount))
                        : (
                            dict.clues.newSender
                          )
                            .replace("🎉", "")
                            .trim()}
                    </span>
                  ),
                  icon: (
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                  ),
                },
              ].map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border border-border bg-muted/40 p-4 ${
                    item.id === "nature" ? "col-span-2" : ""
                  }`}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-elevated text-muted-foreground">
                    {item.icon}
                  </span>
                  <p className="mt-2.5 text-xs font-medium text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="mt-1 wrap-break-word text-sm font-semibold text-foreground">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center text-sm text-muted-foreground">
              {dict.clues.noClues}
            </div>
          )}
        </div>

        {/* Footer action row */}
        {!isLoading && !revealed && (
          <div className="border-t border-border px-5 py-4">
            <Button
              type="button"
              variant="accent"
              size="lg"
              onClick={() => setRevealed(true)}
              className="w-full"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 9.9-1" />
              </svg>
              {dict.clues.revealBtn
                .replace(/[🔓🔮]/g, "")
                .trim()}
            </Button>
          </div>
        )}

        {!isLoading && revealed && clues && (
          <div className="flex items-center justify-center gap-1.5 border-t border-border px-5 py-3.5 text-[11px] text-muted-foreground">
            <svg
              className="h-3 w-3 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span className="text-center">
              {dict.clues.anonymousNote
                .replace("🔒", "")
                .trim()}
            </span>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
