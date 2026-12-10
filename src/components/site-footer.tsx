import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { PoolStatus } from "@/components/pool-status";

const links = [
  { href: "/protocol", label: "Protocol" },
  { href: "/download", label: "Download" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/login", label: "Sign in" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto">
      <div className="content-column pt-24 pb-12 sm:pt-32">
        <div className="max-w-[42rem]">
          <BrandMark size={24} />
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
            A community mining pool for Qubic L1.
          </p>

          <nav aria-label="Footer" className="mt-10 flex flex-wrap gap-x-7 gap-y-2">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="footer-link">
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-14 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <PoolStatus showVersion className="text-[13px] text-faint" />
            <p className="text-xs text-faint">Apache-2.0 licensed</p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-faint">
            <span>pool.glyphq.org</span>
            <span>GPP/1 1.0.0-draft.1</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
