"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui";

const emptySubscribe = () => () => {};

export type InsightsData = {
  username: string;
  totalVisitors: number;
  uniqueSenders: number;
  peakHour: string;
};

export default function InsightsStoryModal({
  isOpen,
  onClose,
  data,
  dict,
}: {
  isOpen: boolean;
  onClose: () => void;
  data: InsightsData;
  dict: Dictionary;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // إغلاق بـ زرار Escape
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isFullscreen, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = 1080;
    const height = 1920;
    canvas.width = width;
    canvas.height = height;

    function roundRect(
      context: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      radius: number,
    ) {
      context.beginPath();
      context.moveTo(x + radius, y);
      context.lineTo(x + w - radius, y);
      context.quadraticCurveTo(x + w, y, x + w, y + radius);
      context.lineTo(x + w, y + h - radius);
      context.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
      context.lineTo(x + radius, y + h);
      context.quadraticCurveTo(x, y + h, x, y + h - radius);
      context.lineTo(x, y + radius);
      context.quadraticCurveTo(x, y, x + radius, y);
      context.closePath();
    }

    // Gradient Background
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, "#070b14");
    bgGrad.addColorStop(0.5, "#0d1524");
    bgGrad.addColorStop(1, "#142045");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Decorative radial glow
    ctx.save();
    const glow = ctx.createRadialGradient(540, 600, 20, 540, 600, 500);
    glow.addColorStop(0, "rgba(59, 110, 246, 0.25)");
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(540, 600, 500, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // App Header
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 56px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("قول • Oul", width / 2, 220);

    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.font = "32px system-ui, sans-serif";
    ctx.fillText(dict.analytics.storyCardSummary, width / 2, 280);

    // Avatar Circle
    const avatarX = width / 2;
    const avatarY = 460;
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, 90, 0, Math.PI * 2);
    ctx.fillStyle = "#3b6ef6";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 76px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(data.username.slice(0, 1).toUpperCase(), avatarX, avatarY);
    ctx.restore();

    // Username
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 52px system-ui, sans-serif";
    ctx.fillText(`@${data.username}`, width / 2, 620);

    // Card 1: Visitors
    const cardW = 880;
    const cardX = 100;

    roundRect(ctx, cardX, 720, cardW, 220, 36);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#ddbf7e";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(
      `👥 ${dict.analytics.profileVisitors30Days}`,
      cardX + cardW - 50,
      790,
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px system-ui, sans-serif";
    ctx.fillText(
      `${data.totalVisitors.toLocaleString()}`,
      cardX + cardW - 50,
      880,
    );

    // Card 2: Unique Senders
    roundRect(ctx, cardX, 980, cardW, 220, 36);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText(
      `💬 ${dict.analytics.uniqueSenders}`,
      cardX + cardW - 50,
      1050,
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px system-ui, sans-serif";
    ctx.fillText(
      `${data.uniqueSenders.toLocaleString()}`,
      cardX + cardW - 50,
      1140,
    );

    // Card 3: Peak Hour
    roundRect(ctx, cardX, 1240, cardW, 220, 36);
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#facc15";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.fillText(
      `⏰ ${dict.analytics.peakVisitHour}`,
      cardX + cardW - 50,
      1310,
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px system-ui, sans-serif";
    ctx.fillText(data.peakHour, cardX + cardW - 50, 1400);

    setDataUrl(canvas.toDataURL("image/png"));
  }, [isOpen, data, dict]);

  async function handleDownload() {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.download = `oul-insights-${data.username}.png`;
    link.href = dataUrl;
    link.click();
    toast.success(dict.analytics.storyDownloadSuccess);
  }

  async function handleNativeShare() {
    if (!canvasRef.current) return;
    setIsGenerating(true);

    try {
      canvasRef.current.toBlob(async (blob) => {
        if (!blob) {
          setIsGenerating(false);
          return;
        }

        const file = new File([blob], `oul-insights-${data.username}.png`, {
          type: "image/png",
        });

        if (
          navigator.canShare &&
          navigator.canShare({ files: [file] }) &&
          navigator.share
        ) {
          await navigator.share({
            title: `${dict.analytics.title} @${data.username}`,
            text: dict.analytics.storyCardSummary,
            files: [file],
          });
        } else {
          handleDownload();
        }
        setIsGenerating(false);
      }, "image/png");
    } catch {
      setIsGenerating(false);
      handleDownload();
    }
  }

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-999 flex items-center justify-center p-4 bg-background/70 backdrop-blur-md anim-fade"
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
        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary-500/25 bg-primary-500/12 text-primary-400">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              {dict.analytics.storyCardTitle}
            </h3>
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

        {/* Canvas & Preview Container */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="group/preview relative flex items-center justify-center overflow-hidden rounded-2xl border border-border bg-elevated shadow-inner">
            <canvas ref={canvasRef} className="hidden" />
            {dataUrl ? (
              <>
                {/* Fullscreen Floating Trigger */}
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  title={dict.social.storyFullscreen}
                  aria-label={dict.social.storyFullscreen}
                  className="absolute top-2.5 inset-e-2.5 z-10 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/60 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-all hover:bg-black/85 active:scale-[0.97] cursor-pointer"
                >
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
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                  <span>{dict.social.storyFullscreen}</span>
                </button>

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={dataUrl}
                  alt={dict.analytics.storyCardTitle}
                  onClick={() => setIsFullscreen(true)}
                  title={dict.social.storyZoomPreview}
                  className="max-h-[55vh] w-auto cursor-zoom-in object-contain transition-transform duration-200"
                />
              </>
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                {dict.common.loading}...
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-2 border-t border-border px-5 py-4">
          <Button
            type="button"
            size="md"
            onClick={handleNativeShare}
            disabled={isGenerating || !dataUrl}
            className="flex-1"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span>{dict.social.shareToStory}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setIsFullscreen(true)}
            disabled={!dataUrl}
            title={dict.social.storyFullscreen}
            aria-label={dict.social.storyFullscreen}
          >
            <svg
              className="h-4 w-4 text-primary-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
            </svg>
            <span className="hidden sm:inline">
              {dict.social.storyFullscreen}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleDownload}
            disabled={isGenerating || !dataUrl}
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>{dict.social.downloadImage}</span>
          </Button>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {isFullscreen && dataUrl && (
        <div
          className="fixed inset-0 z-1000 flex flex-col items-center justify-between p-3 sm:p-6 bg-background/95 backdrop-blur-2xl anim-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFullscreen(false);
          }}
        >
          {/* Top Bar */}
          <div className="z-10 flex w-full max-w-4xl items-center justify-between px-2 py-1 text-white">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white/90 sm:text-sm">
                {dict.analytics.storyCardTitle}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 cursor-pointer active:scale-[0.97]"
              >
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
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>{dict.social.downloadImage}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                title={dict.social.storyCloseFullscreen}
                aria-label={dict.social.storyFullscreen}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white/90 transition-colors hover:bg-white/20 hover:text-white cursor-pointer active:scale-[0.97]"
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
              </button>
            </div>
          </div>

          {/* Centered High-Res Image */}
          <div
            className="my-auto flex w-full flex-1 items-center justify-center p-1"
            onClick={() => setIsFullscreen(false)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={dataUrl}
              alt={dict.analytics.storyCardTitle}
              className="max-h-[82vh] w-auto max-w-full rounded-2xl object-contain shadow-oul-lg transition-transform sm:max-h-[86vh]"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
