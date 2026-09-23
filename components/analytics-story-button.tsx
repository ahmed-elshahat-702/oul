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

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white px-4 py-2.5 text-sm font-semibold shadow-sm transition-all active:scale-95 cursor-pointer"
      >
        <span>📸</span>
        <span>{dict.analytics?.shareStoryBtn || "مشاركة الإحصائيات كستوري"}</span>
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
