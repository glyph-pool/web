"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  DocumentIcon,
  HamburgerMenuIcon,
  ChartIcon,
  CheckCircleIcon,
  HomeIcon,
  ListCheckIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  ServerSquareIcon,
  SettingsIcon,
  ShieldCheckIcon,
  WalletIcon,
} from "@solar-icons/react/outline";

import { PageTransition } from "@/components/motion/page-transition";
import { CommandMenuTrigger } from "@/components/command-menu";
import { BrandMark } from "@/components/brand-mark";
import { AppAccountMenu } from "@/components/app/app-account-menu";
import { AppNav, type AppNavItem } from "@/components/app/app-nav";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export type RigCounts = {
  active: number;
  inactive: number;
};

export function AppShell({
  username,
  role,
  rigCounts,
  children,
}: {
  username: string;
  role: string;
  rigCounts: RigCounts | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const items: AppNavItem[] = [
    { href: "/dashboard", label: "Overview", icon: <HomeIcon size={18} /> },
    {
      href: "/rigs",
      label: "Workers",
      icon: <ServerSquareIcon size={18} />,
      ...(rigCounts ? { counts: rigCounts } : {}),
    },
    { href: "/payouts", label: "Payouts", icon: <WalletIcon size={18} /> },
    ...(role === "admin"
      ? [
          { href: "/ops", label: "Operations", icon: <ShieldCheckIcon size={18} /> },
          { href: "/ops/identities", label: "IDs", icon: <ListCheckIcon size={15} />, sub: true },
          { href: "/ops/candidates", label: "Candidates", icon: <ServerSquareIcon size={15} />, sub: true },
          { href: "/ops/progress", label: "Progress", icon: <CheckCircleIcon size={15} />, sub: true },
          { href: "/ops/scores", label: "Scores", icon: <ChartIcon size={15} />, sub: true },
          { href: "/ops/services", label: "Services", icon: <ServerSquareIcon size={15} />, sub: true },
        ]
      : []),
    { href: "/settings", label: "Settings", icon: <SettingsIcon size={18} /> },
  ];

  const currentRoute =
    [...items]
      .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
      .sort((left, right) => right.href.length - left.href.length)[0] ?? items[0];
  const extraSegment = pathname
    .slice(currentRoute.href.length)
    .split("/")
    .filter(Boolean)
    .join(" ");
  const trail = [
    {
      href: "/dashboard",
      label: "Overview",
      icon: <HomeIcon size={14} />,
    },
    ...(currentRoute.href === "/dashboard"
      ? []
      : [{ href: currentRoute.href, label: currentRoute.label, icon: currentRoute.icon }]),
    ...(extraSegment
      ? [
          {
            label: extraSegment.replaceAll("-", " "),
            icon: <DocumentIcon size={14} />,
          },
        ]
      : []),
  ];

  return (
    <div className="pixel-app app-shell h-dvh overflow-hidden lg:flex">
      <aside
        className={collapsed ? "pixel-sidebar is-collapsed" : "pixel-sidebar"}
        aria-label="Workspace"
      >
          <div className="pixel-sidebar-brand">
            <Link href="/dashboard" aria-label="Glyph Pool dashboard">
              <BrandMark showWordmark={!collapsed} />
            </Link>
            <button
              type="button"
              className="pixel-icon-button"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCollapsed((value) => !value)}
            >
              {collapsed ? (
                <PanelLeftOpenIcon size={18} aria-hidden="true" />
              ) : (
                <PanelLeftCloseIcon size={18} aria-hidden="true" />
              )}
            </button>
          </div>

          <AppNav items={items} orientation="vertical" className="pixel-sidebar-nav" />

          <div className="pixel-sidebar-footer">
            <AppAccountMenu username={username} role={role} />
          </div>
      </aside>

      <div className="pixel-workspace h-full min-h-0">
        <header className="pixel-utility-bar">
          <div className="pixel-utility-inner">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger className="pixel-icon-button pixel-mobile-menu" aria-label="Open navigation">
                <HamburgerMenuIcon size={20} aria-hidden="true" />
              </SheetTrigger>
              <SheetContent
                side="left"
                className="pixel-sheet pixel-sheet-sidebar w-[min(19rem,88vw)]"
              >
                <SheetHeader className="px-5 pt-5">
                  <SheetTitle>
                    <Link
                      href="/dashboard"
                      aria-label="Glyph Pool dashboard"
                      onClick={() => setOpen(false)}
                    >
                      <BrandMark size={24} />
                    </Link>
                  </SheetTitle>
                  <SheetDescription className="sr-only">Pool navigation</SheetDescription>
                </SheetHeader>

                <div className="flex min-h-0 flex-1 flex-col gap-8 px-3 py-5">
                  <AppNav
                    items={items}
                    orientation="vertical"
                    onNavigate={() => setOpen(false)}
                  />
                  <div className="mt-auto flex flex-col gap-4 px-1 pt-5">
                    <AppAccountMenu username={username} role={role} />
                  </div>
                </div>
              </SheetContent>
            </Sheet>


            <nav aria-label="Breadcrumb" className="pixel-header-crumb">
              {trail.map((item, index) => (
                <span key={`${item.label}-${index}`} className="pixel-header-crumb-item">
                  {index > 0 ? (
                    <span className="pixel-header-crumb-sep" aria-hidden="true">
                      /
                    </span>
                  ) : null}
                  {item.href ? (
                    <Link href={item.href}>
                      <span className="pixel-header-crumb-icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      {item.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="pixel-header-crumb-current">
                      <span className="pixel-header-crumb-icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      {item.label}
                    </span>
                  )}
                </span>
              ))}
            </nav>
            <CommandMenuTrigger className="ml-auto hidden h-9 sm:inline-flex" />
          </div>
        </header>

        <main id="main" className="app-main min-h-0 flex-1 overflow-y-auto">
          <PageTransition className="app-content">{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
