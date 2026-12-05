import Link from "next/link";
import { Button } from "@/components/ui/button";
import { HeaderAccount } from "./header-account";
import { Wordmark } from "./wordmark";

const nav = [
  { href: "/#live", label: "Pool" },
  { href: "/#protocol", label: "Protocol" },
  { href: "/#payouts", label: "Payouts" },
  { href: "/#fees", label: "Fees" },
  { href: "/#governance", label: "Governance" },
  { href: "/download", label: "Downloads" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="shell flex h-[60px] items-center justify-between gap-6">
        <Link href="/" aria-label="Glyph Pool home" className="shrink-0">
          <Wordmark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-[13px] text-muted transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <HeaderAccount />
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/onboarding">Start a miner</Link>
          </Button>

          <details className="group relative lg:hidden">
            <summary className="flex h-8 cursor-pointer list-none items-center rounded-[2px] border border-line px-3 text-[12px] text-muted transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
              Menu
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 top-[calc(100%+10px)] z-50 grid w-56 gap-0 border border-line bg-surface p-1"
            >
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3 py-2 text-[13px] text-muted transition-colors hover:bg-accent hover:text-foreground"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/login?next=%2Fdashboard"
                className="px-3 py-2 text-[13px] text-muted transition-colors hover:bg-accent hover:text-foreground"
              >
                Sign in
              </Link>
              <Link
                href="/onboarding"
                className="px-3 py-2 text-[13px] text-foreground transition-colors hover:bg-accent"
              >
                Start a miner
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
