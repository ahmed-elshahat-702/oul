"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import InsightsStoryModal, { type InsightsData } from "@/components/insights-story-modal";

export default function AnalyticsStoryButton({
  data,
  dict,
}: {
  data: InsightsData;
  dict: Dictionary;
}) {
  const [isOpen, setIsOpen] = useState(false);

  // Clean label without emoji if present in dictionary string
  const rawLabel = dict.analytics?.shareStoryBtn || "مشاركة الإحصائيات كستوري";
  const label = rawLabel.replace(/📸|\s+$/g, "").trim();

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="group inline-flex items-center gap-2.5 rounded-2xl bg-linear-to-r from-purple-600 via-pink-600 to-amber-500 hover:from-purple-700 hover:via-pink-700 hover:to-amber-600 text-white px-4 py-2.5 text-xs sm:text-sm font-bold shadow-xs hover:shadow-md hover:shadow-pink-500/25 active:scale-95 transition-all duration-200 cursor-pointer shrink-0 select-none"
      >
        <span className="p-1 rounded-lg bg-white/20 text-white group-hover:scale-110 transition-transform duration-200">
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
          </svg>
        </span>
        <span>{label}</span>
        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
      </button>

      <InsightsStoryModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        data={data}
        dict={dict}
      />
    </>
  );
}
