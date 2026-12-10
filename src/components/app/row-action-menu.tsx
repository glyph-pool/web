"use client";

import type { ReactNode } from "react";
import { MenuDotsIcon } from "@solar-icons/react/outline";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type RowAction = {
  label: string;
  onSelect: () => void;
  tone?: "default" | "destructive";
  icon?: ReactNode;
};

export function RowActionMenu({
  label,
  actions,
}: {
  label: string;
  actions: RowAction[];
}) {
  const destructive = actions.filter((action) => action.tone === "destructive");
  const standard = actions.filter((action) => action.tone !== "destructive");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-ascii="fade"
          className="pixel-row-action pixel-row-action-icon"
          aria-label={`Actions for ${label}`}
        >
          <MenuDotsIcon size={16} aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="pixel-menu w-48">
        {standard.map((action) => (
          <DropdownMenuItem key={action.label} onSelect={action.onSelect}>
            {action.icon}
            {action.label}
          </DropdownMenuItem>
        ))}
        {destructive.length > 0 && standard.length > 0 ? <DropdownMenuSeparator /> : null}
        {destructive.map((action) => (
          <DropdownMenuItem
            key={action.label}
            variant="destructive"
            onSelect={action.onSelect}
          >
            {action.icon}
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
