"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui";

export default function InboxRefreshButton({
  refreshLabel,
  refreshedLabel,
}: {
  refreshLabel: string;
  refreshedLabel: string;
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
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleRefresh}
      disabled={isPending}
      aria-busy={isPending}
      title={refreshLabel}
      aria-label={refreshLabel}
    >
      <svg
        className={`w-3.5 h-3.5 transition-transform duration-200 ease-apple ${
          isPending ? "animate-spin text-primary-400" : ""
        }`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth="2"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
        />
      </svg>
      <span>{refreshLabel}</span>
    </Button>
  );
}
