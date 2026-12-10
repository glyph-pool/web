"use client";

import { RefreshIcon } from "@solar-icons/react/outline";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";

export function RefreshButton({
  label = "Refresh",
  onRefresh,
}: {
  label?: string;
  onRefresh?: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() => {
        onRefresh?.();
        startTransition(() => router.refresh());
      }}
    >
      <RefreshIcon size={15} aria-hidden="true" />
      {pending ? "Refreshing" : label}
    </Button>
  );
}
