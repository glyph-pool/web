import { Wordmark } from "./Wordmark";

const links = [
  { href: "#live", label: "Live pool" },
  { href: "#how", label: "How it works" },
  { href: "#pplns", label: "PPLNS" },
  { href: "#fees", label: "Fees" },
  { href: "#governance", label: "Governance" },
  { href: "#quickstart", label: "Quickstart" },
];

export default function Header() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <a className="wordmark-link" href="#top" aria-label="Glyph Pool, back to top">
          <Wordmark />
        </a>
        <nav className="site-nav" aria-label="Primary">
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <a className="header-login" href="/dashboard">Dashboard</a>
          <a className="header-login" href="/login">Sign in</a>
          <a className="btn btn-primary btn-small header-cta" href="#quickstart">
            Start mining
          </a>
        </div>
      </div>
    </header>
  );
}
