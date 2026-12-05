import Link from "next/link";
import { Terminal } from "@/components/site/terminal";

const runCommand = [
  "./glyph-pool-miner \\",
  "  --gateway https://pool.glyphq.org/api \\",
  "  --name my-rig",
].join("\n");

const registerCommand = [
  "curl -sS -X POST https://pool.glyphq.org/api/v1/workers/register \\",
  "  -H 'content-type: application/json' \\",
  `  -d '{"name":"my-rig","version":"0.1.0"}'`,
].join("\n");

const envCommand = [
  "export GLYPH_POOL_GATEWAY=https://pool.glyphq.org/api",
  "export GLYPH_POOL_WORKER_ID=w_...",
  "export GLYPH_POOL_TOKEN=wk_...",
  "./glyph-pool-miner --name my-rig",
].join("\n");

const assets = [
  { label: "Linux x86_64", detail: "raw executable", href: "/download/miner/linux" },
  { label: "Windows x86_64", detail: "raw .exe", href: "/download/miner/windows" },
  { label: "HiveOS", detail: "tar.gz package", href: "/download/miner/hiveos" },
];

export function OnboardingBody() {
  return (
    <div className="ledger-grid pt-8 lg:pt-12">
      <aside className="desktop-rail" aria-label="Worker credential facts">
        <div className="rail-sticky">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <span className="mono-label">Worker credentials</span>
            <span className="font-mono text-[10.5px] text-muted">gateway</span>
          </div>

          <dl className="mt-4 border-t border-line">
            <div className="border-b border-line-soft py-3">
              <dt className="mono-label">Endpoint</dt>
              <dd className="mt-1 break-all font-mono text-[11px]">POST /api/v1/workers/register</dd>
            </div>
            <div className="border-b border-line-soft py-3">
              <dt className="mono-label">Shown</dt>
              <dd className="mt-1 text-[12px]">Once, at registration</dd>
            </div>
            <div className="border-b border-line-soft py-3">
              <dt className="mono-label">Stored by gateway</dt>
              <dd className="mt-1 text-[12px]">SHA-256 hash only</dd>
            </div>
            <div className="border-b border-line-soft py-3">
              <dt className="mono-label">State file</dt>
              <dd className="mt-1 font-mono text-[11px]">~/.config/glyph-pool/miner.json</dd>
            </div>
          </dl>

          <p className="mt-5 border-l border-line pl-3 text-[11.5px] leading-relaxed text-muted">
            A worker token authenticates a miner. It is not your portal login and it cannot sign in to this console.
          </p>

          <div className="mt-5 flex flex-col gap-2 border-t border-line pt-3">
            <Link href="/download" className="text-link w-fit text-[12px]">
              Release downloads
              <span aria-hidden="true">→</span>
            </Link>
            <Link href="/dashboard" className="text-link w-fit text-[12px]">
              Portal console
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <section aria-labelledby="onboarding-title">
          <p className="mono-label">Worker onboarding</p>
          <h1 id="onboarding-title" className="display mt-4 text-[clamp(40px,6vw,72px)]">
            Get a worker
            <br />
            <span className="text-muted">token.</span>
          </h1>
          <p className="lede mt-6">
            A worker token authenticates a miner to the pool gateway. It is issued by the gateway at registration
            and stays separate from the dashboard login.
          </p>

          <div className="mt-6 grid gap-px border-y border-line bg-line-soft sm:grid-cols-3">
            <div className="bg-paper px-3 py-3">
              <p className="mono-label">Gateway</p>
              <p className="mt-1 font-mono text-[11px]">pool.glyphq.org/api</p>
            </div>
            <div className="bg-paper px-3 py-3">
              <p className="mono-label">Token prefix</p>
              <p className="mt-1 font-mono text-[11px]">wk_…</p>
            </div>
            <div className="bg-paper px-3 py-3">
              <p className="mono-label">Rotation</p>
              <p className="mt-1 text-[12px]">register a new worker</p>
            </div>
          </div>
        </section>

        <ol className="mt-10 border-t border-line">
          <li className="grid gap-5 border-b border-line-soft py-7 sm:grid-cols-[42px_minmax(0,1fr)]">
            <span className="font-mono text-[11px] text-muted">01</span>
            <div>
              <h2 className="text-[20px] font-medium tracking-[-0.025em]">Download a miner release.</h2>
              <p className="mt-2 max-w-[64ch] text-[13px] leading-relaxed text-muted">
                Pick the asset for the host. Linux and Windows are raw executables; HiveOS is a package that
                includes the rig scripts. Stable links follow the newest GitHub release.
              </p>
              <ul className="mt-4 border-t border-line">
                {assets.map((asset) => (
                  <li key={asset.label} className="border-b border-line-soft">
                    <a
                      href={asset.href}
                      className="flex items-baseline justify-between gap-4 py-2.5 transition-colors hover:text-muted"
                    >
                      <span className="text-[12.5px]">{asset.label}</span>
                      <span className="font-mono text-[10.5px] text-muted">{asset.detail}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
                Checksums and tagged archives are on the{" "}
                <a
                  href="https://github.com/glyph-pool/miner/releases/latest"
                  target="_blank"
                  rel="noreferrer"
                  className="text-link"
                >
                  latest release page
                  <span aria-hidden="true">↗</span>
                </a>
                . The download page has install commands and proxy notes.
              </p>
            </div>
          </li>

          <li className="grid gap-5 border-b border-line-soft py-7 sm:grid-cols-[42px_minmax(0,1fr)]">
            <span className="font-mono text-[11px] text-muted">02</span>
            <div>
              <h2 className="text-[20px] font-medium tracking-[-0.025em]">Register a token, or let the miner do it.</h2>
              <p className="mt-2 max-w-[64ch] text-[13px] leading-relaxed text-muted">
                The first run without a stored token calls the gateway and writes the credential to a private state
                file. Later starts reuse the token.
              </p>
              <div className="mt-4">
                <Terminal
                  title="shell · first run"
                  command={runCommand}
                  foot="state file: ~/.config/glyph-pool/miner.json (0600)"
                />
              </div>
              <p className="mt-4 max-w-[64ch] text-[13px] leading-relaxed text-muted">
                To provision a token yourself, register with the gateway. The response shows the token once; the
                gateway keeps only its hash. There is no account-scoped token listing or rotation endpoint today.
              </p>
              <div className="mt-4">
                <Terminal
                  title="shell · manual registration"
                  command={registerCommand}
                  foot={'response: {"worker_id":"w_…","token":"wk_…"}'}
                />
              </div>
            </div>
          </li>

          <li className="grid gap-5 border-b border-line-soft py-7 sm:grid-cols-[42px_minmax(0,1fr)]">
            <span className="font-mono text-[11px] text-muted">03</span>
            <div>
              <h2 className="text-[20px] font-medium tracking-[-0.025em]">Point the miner at the pool.</h2>
              <p className="mt-2 max-w-[64ch] text-[13px] leading-relaxed text-muted">
                Keep the gateway URL on the public origin. If you provisioned a token manually, pass both the worker
                id and the token. Environment values are not written to disk.
              </p>
              <div className="mt-4">
                <Terminal title="shell · explicit token" command={envCommand} />
              </div>
              <p className="mt-4 max-w-[64ch] text-[12px] leading-relaxed text-muted">
                Treat the token like a password. To rotate it, register a new worker and stop the old one. A{" "}
                <code className="text-foreground">401</code> from the gateway means the token is no longer valid.
              </p>
            </div>
          </li>

          <li className="grid gap-5 py-7 sm:grid-cols-[42px_minmax(0,1fr)]">
            <span className="font-mono text-[11px] text-muted">04</span>
            <div>
              <h2 className="text-[20px] font-medium tracking-[-0.025em]">Verify before walking away.</h2>
              <p className="mt-2 max-w-[64ch] text-[13px] leading-relaxed text-muted">
                The miner logs leases as they arrive. A <code className="text-foreground">204</code> means the
                gateway has no work for this worker yet; that is normal. The pool rail reads the same summary.
              </p>
              <dl className="mt-4 border-t border-line">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line-soft py-2.5">
                  <dt className="text-[12px] text-muted">Gateway</dt>
                  <dd className="font-mono text-[11px]">https://pool.glyphq.org/api</dd>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line-soft py-2.5">
                  <dt className="text-[12px] text-muted">Pool summary</dt>
                  <dd className="font-mono text-[11px]">GET /api/v1/pool/summary</dd>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line-soft py-2.5">
                  <dt className="text-[12px] text-muted">Worker registration</dt>
                  <dd className="font-mono text-[11px]">POST /api/v1/workers/register</dd>
                </div>
              </dl>
              <p className="mt-4 border-l border-line pl-3 text-[11.5px] leading-relaxed text-muted">
                Dashboard sign-in is only for the portal and advisory ballots. It does not create or claim a worker
                token.
              </p>
            </div>
          </li>
        </ol>
      </div>
    </div>
  );
}
