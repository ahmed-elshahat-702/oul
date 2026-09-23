"use client";

import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toast } from "@/components/ui/toast";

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
    ctx.fillText(`${data.totalVisitors.toLocaleString()}`, cardX + cardW - 50, 880);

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
    ctx.fillText(`${data.uniqueSenders.toLocaleString()}`, cardX + cardW - 50, 1140);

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

    // Call To Action Footer
    roundRect(ctx, cardX, 1560, cardW, 130, 65);
    ctx.fillStyle = "linear-gradient(90deg, #9333ea, #4f46e5)";
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 40px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("شاركني صراحتك عبر الرابط في البايو 👆", width / 2, 1640);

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-card border border-border rounded-3xl p-5 shadow-2xl flex flex-col max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="text-xl">📊</span>
            <h3 className="font-bold text-base text-foreground">
              بطاقة ملخص الإحصائيات للستوري
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground text-sm p-1.5 rounded-lg hover:bg-muted"
          >
            ✕
          </button>
        </div>

        <div className="flex items-center justify-center my-3 rounded-2xl overflow-hidden bg-neutral-900 border border-border shadow-inner max-h-[460px]">
          <canvas ref={canvasRef} className="hidden" />
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt="Insights Story Preview"
              className="max-h-[440px] w-auto object-contain rounded-xl shadow-lg"
            />
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-muted-foreground">
              {dict.common.loading}...
            </div>
          )}
        </div>

        <div className="pt-2 flex items-center gap-2.5">
          <button
            onClick={handleNativeShare}
            disabled={isGenerating}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white py-2.5 px-4 text-sm font-semibold shadow transition-all disabled:opacity-50"
          >
            <span>📱</span>
            <span>مشاركة للستوري</span>
          </button>

          <button
            onClick={handleDownload}
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border hover:bg-muted text-foreground py-2.5 px-4 text-sm font-medium transition-colors"
          >
            <span>⬇️</span>
            <span>تحميل</span>
          </button>
        </div>
      </div>
    </div>
  );
}
