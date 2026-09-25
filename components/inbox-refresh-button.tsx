"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";

export default function InboxRefreshButton({
  refreshLabel = "تحديث",
  refreshedLabel = "تم تحديث الرسائل",
}: {
  refreshLabel?: string;
  refreshedLabel?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleRefresh() {
    startTransition(() => {
      router.refresh();
      toast.info(refreshedLabel);
    });
  }

  return (
    <button
      onClick={handleRefresh}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-card text-foreground hover:bg-muted transition-colors disabled:opacity-50"
      title={refreshLabel}
      aria-label={refreshLabel}
    >
      <svg
        className={`w-3.5 h-3.5 transition-transform ${
          isPending ? "animate-spin text-primary-600" : ""
        }`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="2"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
        />
      </svg>
      <span>{isPending ? "..." : refreshLabel}</span>
    </button>
  );
}
