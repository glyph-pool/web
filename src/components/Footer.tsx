import { Wordmark } from "./Wordmark";

const poolLinks = [
  { href: "#live", label: "Live pool" },
  { href: "#pplns", label: "PPLNS" },
  { href: "#fees", label: "Fees" },
  { href: "#governance", label: "Governance" },
];

const repos = [
  { href: "https://github.com/glyph-pool/web", label: "web" },
  { href: "https://github.com/glyph-pool/miner", label: "miner" },
  { href: "https://github.com/glyph-pool/platform", label: "platform" },
  { href: "https://github.com/glyph-pool/infra", label: "infra" },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Wordmark />
          <p>Qubic mining, verified and shared.</p>
          <p className="mono footer-fine">1.2% pool fee · pool-wide PPLNS</p>
        </div>

        <nav className="footer-col" aria-labelledby="footer-pool">
          <h2 id="footer-pool">Pool</h2>
          {poolLinks.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <nav className="footer-col" aria-labelledby="footer-repos">
          <h2 id="footer-repos">Repositories</h2>
          {repos.map((repo) => (
            <a key={repo.href} href={repo.href} rel="noreferrer">
              {repo.label}
            </a>
          ))}
        </nav>

        <div className="footer-col">
          <h2>Gateway</h2>
          <a href="https://pool.glyphq.org/api" rel="noreferrer" className="mono footer-gateway">
            pool.glyphq.org/api
          </a>
          <a href="https://github.com/glyph-pool" rel="noreferrer">
            github.com/glyph-pool
          </a>
        </div>
      </div>

      <div className="shell footer-base">
        <span>© {new Date().getFullYear()} Glyph Pool</span>
        <span className="mono">Built for Qubic</span>
      </div>
    </footer>
  );
}
