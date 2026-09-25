"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";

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
    bgGrad.addColorStop(0, "#09090b");
    bgGrad.addColorStop(0.5, "#18181b");
    bgGrad.addColorStop(1, "#311042");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Decorative radial glow
    ctx.save();
    const glow = ctx.createRadialGradient(540, 600, 20, 540, 600, 500);
    glow.addColorStop(0, "rgba(168, 85, 247, 0.25)");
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
    ctx.fillText("ملخص إحصائيات صراحتي 📊", width / 2, 280);

    // Avatar Circle
    const avatarX = width / 2;
    const avatarY = 460;
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, 90, 0, Math.PI * 2);
    ctx.fillStyle = "#9333ea";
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

    ctx.fillStyle = "#c084fc";
    ctx.font = "bold 34px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("👥 زوار الملف الشخصي (30 يوماً)", cardX + cardW - 50, 790);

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
    ctx.fillText("💬 مرسلو الرسائل الفريدون", cardX + cardW - 50, 1050);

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
    ctx.fillText("⏰ أكثر الأوقات نشاطاً", cardX + cardW - 50, 1310);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px system-ui, sans-serif";
    ctx.fillText(data.peakHour, cardX + cardW - 50, 1400);

    setDataUrl(canvas.toDataURL("image/png"));
  }, [isOpen, data]);

  async function handleDownload() {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.download = `oul-insights-${data.username}.png`;
    link.href = dataUrl;
    link.click();
    toast.success("تم تنزيل بطاقة الإحصائيات بنجاح! 📸");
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
            title: `إحصائيات @${data.username} على قول`,
            text: "ملخص صراحتي على منصة قول 📊",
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
      className="fixed inset-0 z-999 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-card border border-border rounded-lg p-5 shadow-lg flex flex-col max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-primary-600 dark:text-primary-400"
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
            <h3 className="font-bold text-base text-foreground">
              بطاقة ملخص الإحصائيات للستوري
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-sm p-1.5 rounded-md hover:bg-muted cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Canvas & Preview Container */}
        <div className="relative group/preview flex items-center justify-center my-3 rounded-md overflow-hidden bg-neutral-900 border border-border shadow-inner max-h-115">
          <canvas ref={canvasRef} className="hidden" />
          {dataUrl ? (
            <>
              {/* Fullscreen Floating Trigger */}
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                title="عرض بملء الشاشة"
                aria-label="عرض بملء الشاشة"
                className="absolute top-2.5 inset-e-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-black/60 hover:bg-black/85 text-white backdrop-blur-md border border-white/15 text-xs font-medium shadow-md transition-all active:scale-95 cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5"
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
                <span>ملء الشاشة</span>
              </button>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={dataUrl}
                alt="Insights Story Preview"
                onClick={() => setIsFullscreen(true)}
                title="اضغط للتكبير بملء الشاشة"
                className="max-h-110 w-auto object-contain rounded-md shadow-sm cursor-zoom-in transition-transform duration-200"
              />
            </>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
              {dict.common.loading}...
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="pt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={isGenerating || !dataUrl}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 text-white py-2.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <span>مشاركة للستوري</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            disabled={!dataUrl}
            title="عرض بملء الشاشة"
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border hover:bg-muted text-foreground py-2.5 px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <svg
              className="w-4 h-4 text-primary-500"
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
            <span className="hidden xs:inline">ملء الشاشة</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isGenerating || !dataUrl}
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-border hover:bg-muted text-foreground py-2.5 px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <svg
              className="w-4 h-4"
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
            <span>تحميل</span>
          </button>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {isFullscreen && dataUrl && (
        <div
          className="fixed inset-0 z-1000 flex flex-col items-center justify-between p-3 sm:p-6 bg-black/95 backdrop-blur-xl animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFullscreen(false);
          }}
        >
          {/* Top Bar */}
          <div className="w-full max-w-4xl flex items-center justify-between z-10 py-1 px-2 text-white">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-semibold text-white/90">
                بطاقة ملخص الإحصائيات
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer border border-white/15"
              >
                <svg
                  className="w-3.5 h-3.5"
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
                <span>تحميل</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="p-1.5 sm:p-2 rounded-md bg-white/10 hover:bg-white/20 text-white/90 hover:text-white transition-colors cursor-pointer border border-white/15 text-sm"
                title="إغلاق ملء الشاشة (Esc)"
                aria-label="إغلاق ملء الشاشة"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Centered High-Res Image */}
          <div
            className="flex-1 flex items-center justify-center my-auto w-full p-1"
            onClick={() => setIsFullscreen(false)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={dataUrl}
              alt="Insights Story Fullscreen"
              className="max-h-[82vh] sm:max-h-[86vh] max-w-full w-auto object-contain rounded-2xl shadow-2xl transition-transform"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
