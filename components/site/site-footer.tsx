import Link from "next/link";
import { Wordmark } from "./wordmark";

const pool = [
  { href: "/#live", label: "Pool state" },
  { href: "/#protocol", label: "Protocol" },
  { href: "/#payouts", label: "PPLNS" },
  { href: "/#fees", label: "Fees" },
  { href: "/#governance", label: "Governance" },
];

const use = [
  { href: "/download", label: "Downloads" },
  { href: "/onboarding", label: "Worker tokens" },
  { href: "/dashboard", label: "Console" },
];

const repos = [
  { href: "https://github.com/glyph-pool/web", label: "web" },
  { href: "https://github.com/glyph-pool/miner", label: "miner" },
  { href: "https://github.com/glyph-pool/platform", label: "platform" },
  { href: "https://github.com/glyph-pool/infra", label: "infra" },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="shell grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-[30ch] text-[13px] leading-relaxed text-muted">
            Qubic work is leased by epoch, replayed by an independent verifier, and settled from one pool-wide
            ledger.
          </p>
          <p className="mt-5 font-mono text-[11px] text-muted">
            1.2% pool fee · 6.0% provider · 7.2% all-in
          </p>
        </div>

        <nav aria-labelledby="footer-pool" className="grid content-start gap-2.5">
          <h2 id="footer-pool" className="mb-1 font-mono text-[11px] text-muted">
            Pool
          </h2>
          {pool.map((item) => (
            <Link key={item.href} href={item.href} className="w-fit text-[13px] transition-colors hover:text-muted">
              {item.label}
            </Link>
          ))}
        </nav>

        <nav aria-labelledby="footer-use" className="grid content-start gap-2.5">
          <h2 id="footer-use" className="mb-1 font-mono text-[11px] text-muted">
            Use
          </h2>
          {use.map((item) => (
            <Link key={item.href} href={item.href} className="w-fit text-[13px] transition-colors hover:text-muted">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="grid content-start gap-2.5">
          <h2 className="mb-1 font-mono text-[11px] text-muted">Source</h2>
          {repos.map((item) => (
            <a
              key={item.href}
              href={item.href}
              rel="noreferrer"
              target="_blank"
              className="w-fit text-[13px] transition-colors hover:text-muted"
            >
              {item.label}
            </a>
          ))}
          <span className="mt-2 font-mono text-[11px] text-muted">pool.glyphq.org/api</span>
        </div>
      </div>

      <div className="shell flex flex-col gap-2 border-t border-line-soft py-5 font-mono text-[10.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <span>© 2026 Glyph Pool</span>
        <span>Built for Qubic · accounting starts at the commit</span>
      </div>
    </footer>
  );
}
