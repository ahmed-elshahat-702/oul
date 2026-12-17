"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { Button } from "@/components/ui";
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
  const rawLabel = dict.analytics.shareStoryBtn;
  const label = rawLabel.replace(/📸|\s+$/g, "").trim();

  return (
    <>
      <Button
        type="button"
        size="md"
        onClick={() => setIsOpen(true)}
        className="group"
      >
        <svg
          className="h-4 w-4 transition-transform duration-200 ease-apple group-hover:-translate-y-0.5"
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
      </Button>

      <InsightsStoryModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        data={data}
        dict={dict}
      />
    </>
  );
}
