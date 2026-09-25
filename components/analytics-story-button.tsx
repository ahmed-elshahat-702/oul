"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import InsightsStoryModal, {
  type InsightsData,
} from "@/components/insights-story-modal";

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
        className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-primary-600 hover:bg-primary-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
      >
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
        <span>{label}</span>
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
