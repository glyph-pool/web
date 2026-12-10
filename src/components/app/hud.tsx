import type { ReactNode } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";

export type StatusTone = "ok" | "warn" | "bad" | "idle" | "accent";

/** Square-keyline status badge. No dots, no sprites — the text carries state. */
export function StatusBadge({
  tone = "idle",
  children,
  className,
}: {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
}) {
  return <span data-ascii="fade" className={cn("pixel-badge", `pixel-badge-${tone}`, className)}>
      {children}
    </span>;
}

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export function PixelBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="pixel-breadcrumb">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="pixel-breadcrumb-item">
          {index > 0 ? (
            <span className="pixel-breadcrumb-sep" aria-hidden="true">
              /
            </span>
          ) : null}
          {item.href ? (
            <Link href={item.href}>{item.label}</Link>
          ) : (
            <span className="pixel-breadcrumb-current" aria-current="page">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PixelPageHeader({
  title,
  meta,
  actions,
  breadcrumb,
}: {
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: BreadcrumbItem[];
}) {
  return (
    <header className="pixel-page-head">
      <div className="pixel-page-heading">
        {breadcrumb && breadcrumb.length > 0 ? <PixelBreadcrumb items={breadcrumb} /> : null}
        <h1 className="pixel-h1">{title}</h1>
        {meta ? <p className="pixel-page-meta">{meta}</p> : null}
      </div>
      {actions ? <div className="pixel-actions">{actions}</div> : null}
    </header>
  );
}

export function HudPanel({
  title,
  id,
  anchorId,
  action,
  className,
  bodyClassName,
  toolbar,
  children,
}: {
  title: ReactNode;
  id?: string;
  anchorId?: string;
  action?: ReactNode;
  className?: string;
  bodyClassName?: string;
  toolbar?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={anchorId}
      aria-labelledby={id}
      data-ascii="surface"
      className={cn("pixel-panel", className)}
    >
      <div className="pixel-panel-head">
        <h2 id={id} className="pixel-panel-title">
          <span>{title}</span>
        </h2>
        {action ? <div className="pixel-panel-actions">{action}</div> : null}
      </div>
      {toolbar}
      <div className={cn("pixel-panel-body", bodyClassName)}>{children}</div>
    </section>
  );
}

export function HudToolbar({ children }: { children: ReactNode }) {
  return <div className="pixel-toolbar" data-ascii="skip">{children}</div>;
}
