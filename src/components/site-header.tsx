"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { AccountActions } from "@/components/account-actions";
import { CommandMenuTrigger } from "@/components/command-menu";
import { PoolStatus } from "@/components/pool-status";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const items = [
  { href: "/protocol", label: "Protocol" },
  { href: "/download", label: "Download" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="wrap grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-4">
        <Link
          href="/"
          aria-label="Glyph Pool home"
          className="justify-self-start"
          onClick={() => setOpen(false)}
        >
          <BrandMark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="col-start-3 flex items-center justify-self-end gap-2">
          <CommandMenuTrigger className="hidden h-9 md:inline-flex" />
          <div className="hidden md:block">
            <AccountActions />
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
              className="inline-flex size-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary md:hidden"
              aria-label="Open menu"
            >
              <Menu className="size-5" aria-hidden="true" />
            </SheetTrigger>
            <SheetContent
              side="right"
              className="marketing-sheet w-[min(20rem,86vw)] bg-paper-raised"
            >
              <SheetHeader className="px-5 pt-5">
                <SheetTitle>
                  <Link href="/" aria-label="Glyph Pool home" onClick={() => setOpen(false)}>
                    <BrandMark size={24} />
                  </Link>
                </SheetTitle>
                <SheetDescription className="sr-only">Site navigation and account</SheetDescription>
              </SheetHeader>

              <nav aria-label="Mobile" className="flex flex-col gap-0.5 px-2 py-2">
                {items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className="flex min-h-11 items-center rounded-full px-4 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-ink aria-[current=page]:text-ink"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="mt-auto flex flex-col gap-4 px-5 py-5">
                <AccountActions mobile onNavigate={() => setOpen(false)} />
                <PoolStatus showVersion className="text-[13px] text-faint" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
