"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";

const emptySubscribe = () => () => {};

export type StoryCardProps = {
  isOpen: boolean;
  onClose: () => void;
  dict: Dictionary;
  type: "profile" | "message";
  username: string;
  avatarUrl?: string | null;
  profileUrl?: string;
  messageContent?: string;
  replyContent?: string;
};

const THEMES = [
  {
    id: "cosmic",
    name: "بنفسجي كوني",
    gradientStart: "#1e1b4b",
    gradientEnd: "#3b0764",
    accent: "#a855f7",
    cardBg: "rgba(255, 255, 255, 0.08)",
    cardBorder: "rgba(255, 255, 255, 0.15)",
  },
  {
    id: "sunset",
    name: "غروب دافئ",
    gradientStart: "#4c0519",
    gradientEnd: "#7c2d12",
    accent: "#fb7185",
    cardBg: "rgba(255, 255, 255, 0.09)",
    cardBorder: "rgba(255, 255, 255, 0.16)",
  },
  {
    id: "emerald",
    name: "زمردي هادئ",
    gradientStart: "#022c22",
    gradientEnd: "#0f172a",
    accent: "#34d399",
    cardBg: "rgba(255, 255, 255, 0.08)",
    cardBorder: "rgba(255, 255, 255, 0.15)",
  },
];

export default function StoryCardModal({
  isOpen,
  onClose,
  dict,
  type,
  username,
  avatarUrl,
  profileUrl,
  messageContent,
  replyContent,
}: StoryCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedTheme, setSelectedTheme] = useState(THEMES[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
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
    // امنع سكرول الصفحة اللي وراء المودال وهو مفتوح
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

    // Standard 9:16 Instagram Story dimensions
    const width = 1080;
    const height = 1920;
    canvas.width = width;
    canvas.height = height;

    // Helper: Wrap text
    function wrapText(
      context: CanvasRenderingContext2D,
      text: string,
      x: number,
      y: number,
      maxWidth: number,
      lineHeight: number,
    ) {
      const words = text.split(" ");
      let line = "";
      let currentY = y;

      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + " ";
        const metrics = context.measureText(testLine);
        const testWidth = metrics.width;
        if (testWidth > maxWidth && n > 0) {
          context.fillText(line, x, currentY);
          line = words[n] + " ";
          currentY += lineHeight;
        } else {
          line = testLine;
        }
      }
      context.fillText(line, x, currentY);
      return currentY + lineHeight;
    }

    // Helper: Rounded rect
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

    // Draw background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, selectedTheme.gradientStart);
    bgGrad.addColorStop(1, selectedTheme.gradientEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle decorative glow circles
    ctx.save();
    const glow1 = ctx.createRadialGradient(250, 400, 10, 250, 400, 450);
    glow1.addColorStop(0, selectedTheme.accent + "33");
    glow1.addColorStop(1, "transparent");
    ctx.fillStyle = glow1;
    ctx.beginPath();
    ctx.arc(250, 400, 450, 0, Math.PI * 2);
    ctx.fill();

    const glow2 = ctx.createRadialGradient(850, 1400, 10, 850, 1400, 400);
    glow2.addColorStop(0, selectedTheme.accent + "22");
    glow2.addColorStop(1, "transparent");
    ctx.fillStyle = glow2;
    ctx.beginPath();
    ctx.arc(850, 1400, 400, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Top Header: App Branding
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 52px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("قول • Oul", width / 2, 220);

    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.font = "32px system-ui, sans-serif";
    ctx.fillText("رسائل صريحة ومجهولة تماماً", width / 2, 280);

    if (type === "profile") {
      // ── Profile Card Mode ──
      const cardX = 100;
      const cardY = 460;
      const cardW = 880;
      const cardH = 960;

      // Card Background
      roundRect(ctx, cardX, cardY, cardW, cardH, 48);
      ctx.fillStyle = selectedTheme.cardBg;
      ctx.fill();
      ctx.strokeStyle = selectedTheme.cardBorder;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Avatar circle
      const avatarX = width / 2;
      const avatarY = cardY + 220;
      const avatarRadius = 110;

      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarX, avatarY, avatarRadius, 0, Math.PI * 2);
      ctx.fillStyle = selectedTheme.accent;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 90px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(username.slice(0, 1).toUpperCase(), avatarX, avatarY);
      ctx.restore();

      // Username
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 58px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`@${username}`, width / 2, cardY + 410);

      // Main Prompt Callout
      ctx.fillStyle = "#f1f5f9";
      ctx.font = "bold 46px system-ui, sans-serif";
      wrapText(
        ctx,
        "صارحني برسالة سرية ومجهولة بدون ما أعرف هويتك! 💬",
        width / 2,
        cardY + 540,
        720,
        64,
      );

      // Link badge pill
      const pillW = 680;
      const pillH = 110;
      const pillX = width / 2 - pillW / 2;
      const pillY = cardY + 740;

      roundRect(ctx, pillX, pillY, pillW, pillH, 55);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 38px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const cleanUrl = (profileUrl || `oul.app/${username}`).replace(
        /^https?:\/\//,
        "",
      );
      ctx.fillText(cleanUrl, width / 2, pillY + pillH / 2);
    } else {
      // ── Message & Reply Mode ──
      // Message Question Card
      const qCardX = 100;
      const qCardY = 460;
      const qCardW = 880;
      const qCardH = 460;

      roundRect(ctx, qCardX, qCardY, qCardW, qCardH, 40);
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = selectedTheme.accent;
      ctx.font = "bold 34px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("💬 رسالة مجهولة:", qCardX + qCardW - 50, qCardY + 70);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 44px system-ui, sans-serif";
      ctx.textAlign = "center";
      wrapText(
        ctx,
        `"${messageContent || "رسالة سرية"}"`,
        width / 2,
        qCardY + 160,
        760,
        60,
      );

      // Reply Card
      const rCardX = 100;
      const rCardY = 980;
      const rCardW = 880;
      const rCardH = 500;

      roundRect(ctx, rCardX, rCardY, rCardW, rCardH, 40);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      ctx.fillStyle = "#64748b";
      ctx.font = "bold 32px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`رد @${username} ✍️`, rCardX + rCardW - 50, rCardY + 75);

      ctx.fillStyle = "#0f172a";
      ctx.font = "500 42px system-ui, sans-serif";
      ctx.textAlign = "center";
      wrapText(
        ctx,
        replyContent || "لا يوجد رد بعد",
        width / 2,
        rCardY + 170,
        760,
        60,
      );
    }

    // Bottom Footer Call to action
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.font = "bold 38px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      "اسحب الشاشة للأعلى أو اضغط على الرابط للإرسال 👆",
      width / 2,
      1680,
    );

    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.font = "30px system-ui, sans-serif";
    ctx.fillText(process.env.AUTH_URL || "oul.app", width / 2, 1750);

    setDataUrl(canvas.toDataURL("image/png"));
  }, [
    isOpen,
    selectedTheme,
    type,
    username,
    avatarUrl,
    profileUrl,
    messageContent,
    replyContent,
  ]);

  async function handleDownload() {
    if (!dataUrl) return;

    const link = document.createElement("a");
    link.download = `oul-story-${username}-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    toast.success(
      dict.social?.storyCardSaved || "تم تحميل بطاقة الستوري بنجاح! 📸",
    );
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

        const file = new File([blob], `oul-story-${username}.png`, {
          type: "image/png",
        });

        if (
          navigator.canShare &&
          navigator.canShare({ files: [file] }) &&
          navigator.share
        ) {
          await navigator.share({
            title: `بطاقة ستوري @${username}`,
            text: `صارحني برسالة مجهولة على قول! 💬`,
            files: [file],
          });
        } else {
          // Fallback to direct download
          handleDownload();
        }
        setIsGenerating(false);
      }, "image/png");
    } catch (err: unknown) {
      setIsGenerating(false);
      if ((err as { name?: string })?.name !== "AbortError") {
        handleDownload();
      }
    }
  }

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-999 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={(e) => {
        // اقفل لو المستخدم دوس على الخلفية السودا نفسها (مش على الكارت)
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md bg-card border border-border rounded-lg p-5 shadow-lg flex flex-col max-h-[90vh] overflow-y-auto">
        {/* Header */}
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
              <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
            </svg>
            <h3 className="font-bold text-base text-foreground">
              {dict.social?.storyCardTitle || "بطاقة الستوري"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-sm p-1.5 rounded-md hover:bg-muted transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Theme Picker */}
        <div className="py-3 flex items-center justify-center gap-2">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => setSelectedTheme(theme)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                selectedTheme.id === theme.id
                  ? "border border-primary-600 bg-primary-50/20 dark:bg-primary-950/20 text-foreground"
                  : "border border-border bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              <span
                className="w-3 h-3 rounded-full"
                style={{
                  background: `linear-gradient(135deg, ${theme.gradientStart}, ${theme.accent})`,
                }}
              />
              <span>{theme.name}</span>
            </button>
          ))}
        </div>

        {/* Canvas & Preview Container */}
        <div className="relative group/preview flex items-center justify-center my-2 rounded-md overflow-hidden bg-neutral-900 border border-border shadow-inner max-h-115">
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
                alt="Story Preview"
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
        <div className="pt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={isGenerating || !dataUrl}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 text-white py-2.5 px-3 sm:px-4 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <span>{dict.social?.shareToStory || "مشاركة للستوري"}</span>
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
            <span>{dict.social?.downloadImage || "تحميل"}</span>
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
                {dict.social?.storyCardTitle || "بطاقة الستوري"}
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
                <span>{dict.social?.downloadImage || "تحميل"}</span>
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
              alt="Story Preview Fullscreen"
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
