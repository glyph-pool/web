"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { CloseIcon } from "@solar-icons/react/outline";

import { Button } from "@/components/ui/button";

export type BulkAction = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: "default" | "destructive";
  disabled?: boolean;
};

export function BulkActionBar({
  count,
  actions,
  onClear,
}: {
  count: number;
  actions: BulkAction[];
  onClear: () => void;
}) {
  useEffect(() => {
    if (count === 0) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClear();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [count, onClear]);

  if (count === 0) return null;

  return (
    <div className="pixel-bulk-bar" role="region" aria-label="Bulk actions">
      <span className="pixel-bulk-count" aria-live="polite">
        {count} selected
      </span>
      <div className="pixel-bulk-actions">
        {actions.map((action) => (
          <Button
            key={action.label}
            type="button"
            size="sm"
            variant={action.tone === "destructive" ? "destructive" : "outline"}
            disabled={action.disabled}
            onClick={action.onSelect}
          >
            {action.icon}
            {action.label}
          </Button>
        ))}
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label="Clear selection"
          onClick={onClear}
        >
          <CloseIcon size={15} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
