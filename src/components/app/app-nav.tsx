"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export type AppNavCounts = {
  active: number;
  inactive: number;
};

export type AppNavItem = {
  href: string;
  label: string;
  icon?: ReactNode;
  counts?: AppNavCounts;
  sub?: boolean;
};

export function AppNav({
  items,
  orientation = "horizontal",
  onNavigate,
  className,
}: {
  items: AppNavItem[];
  orientation?: "horizontal" | "vertical";
  onNavigate?: () => void;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Pool navigation"
      className={cn(
        "pixel-nav",
        orientation === "vertical" && "pixel-nav-vertical",
        className,
      )}
    >
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn("pixel-nav-link", item.sub && "pixel-nav-sub")}
          >
            {item.icon ? (
              <span className="pixel-nav-icon" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span className="pixel-nav-label">{item.label}</span>
            {item.counts ? (
              <span className="pixel-nav-counts">
                <span className="sr-only">
                  {item.counts.active} active rigs, {item.counts.inactive} inactive
                </span>
                <span className="pixel-nav-count pixel-nav-count-active" aria-hidden="true">
                  {item.counts.active}
                </span>
                <span className="pixel-nav-count pixel-nav-count-inactive" aria-hidden="true">
                  {item.counts.inactive}
                </span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
