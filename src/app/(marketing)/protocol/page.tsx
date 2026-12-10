import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketingPageHeader } from "../_components/page-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "GPP/1 protocol · Glyph Pool",
  description:
    "GPP/1 is the typed wire contract between a Glyph miner worker and the pool: WSS, MessagePack, idempotent shares, two-stage verdicts, and typed errors.",
  alternates: { canonical: "/protocol" },
  openGraph: {
    title: "GPP/1 protocol: Glyph Pool",
    description: "The typed wire contract between a Glyph miner worker and the pool.",
    url: "/protocol",
  },
};

const trace = [
  {
    direction: "miner → pool",
    message: "hello",
    detail: "Worker ID, protocol version, capabilities, optional resume token",
  },
  {
    direction: "pool → miner",
    message: "welcome",
    detail: "Session, negotiated capabilities, limits, heartbeat",
  },
  {
    direction: "pool → miner",
    message: "epoch · job · difficulty",
    detail: "Current snapshot after every connect or resume",
  },
  {
    direction: "miner → pool",
    message: "share",
    detail: "UUIDv7 share id, job id, 32-byte solution, search index",
  },
  {
    direction: "pool → miner",
    message: "verdict · stage=pool",
    detail: "Native replay result. Provisional.",
  },
  {
    direction: "pool → miner",
    message: "verdict · stage=provider",
    detail: "Provider verdict. Authoritative.",
  },
  {
    direction: "pool → miner",
    message: "credit",
    detail: "Epoch accounting update for accepted work",
  },
];

const registry = [
  { message: "hello", direction: "miner → pool", cap: "8 KiB" },
  { message: "welcome", direction: "pool → miner", cap: "8 KiB" },
  { message: "epoch", direction: "pool → miner", cap: "4 KiB" },
  { message: "job", direction: "pool → miner", cap: "256 KiB" },
  { message: "job_cancel", direction: "pool → miner", cap: "2 KiB" },
  { message: "difficulty", direction: "pool → miner", cap: "1 KiB" },
  { message: "share", direction: "miner → pool", cap: "128 KiB" },
  { message: "verdict", direction: "pool → miner", cap: "8 KiB" },
  { message: "credit", direction: "pool → miner", cap: "2 KiB" },
  { message: "error / close", direction: "either", cap: "8 KiB / 1 KiB" },
];

const rules = [
  {
    title: "Transport",
    body: "WSS only, TLS 1.2 or newer. One binary frame carries exactly one MessagePack envelope; text frames are a protocol violation. The absolute envelope cap is 262,144 bytes.",
  },
  {
    title: "Encoding",
    body: "A restricted MessagePack profile: no floats, extension types, duplicate keys, or nil for absent fields. The 34,816-byte network and other binary fields travel as raw MessagePack bin.",
  },
  {
    title: "Handshake",
    body: "The first data frame must be hello within 10 seconds. Semver negotiation and capability intersection finish before the pool issues a job.",
  },
  {
    title: "Failure",
    body: "Every rejection carries a stable code, a retryable flag, and an optional retryAfterMs. Clients branch on the code, never on the message text.",
  },
];

const work = [
  {
    title: "Jobs",
    body: "A job carries a ULID identity, anchor tick and digest, parent network, task descriptor, thresholds, nonce range, and deadline. Task bytes are content-addressed and fetched out of band over HTTPS.",
  },
  {
    title: "Shares",
    body: "Every share gets a client-generated UUIDv7 shareId and is deduplicated by that id and by (jobId, SHA-256 of the solution). Reconnects and retries cannot double-count work.",
  },
  {
    title: "Verdicts",
    body: "The pool re-scores accepted shares and emits a provisional stage=pool verdict. The provider stage=provider verdict is authoritative for credit; a disagreement keeps both records.",
  },
  {
    title: "Frame-0 floor",
    body: "A bpp9000 score is an unsigned error count; lower is better, but shift wins first. A share passes when shift > 0 or score is at or below thresholds.pool. A shifted child above the threshold is still acceptable; a shift-0 child is not.",
  },
  {
    title: "Resume",
    body: "An opaque, single-use resume token restores acknowledged state and a bounded window of recent verdicts. An unknown or expired token means a fresh hello, not a silent replay.",
  },
];

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2
      id={id}
      className="text-[clamp(1.6rem,3vw,2.1rem)] font-medium tracking-[-0.035em] text-foreground"
    >
      {children}
    </h2>
  );
}

export default function ProtocolPage() {
  return (
    <div className="content-column py-24 sm:py-32">
      <MarketingPageHeader
        title="The GPP/1 wire contract"
        description="The miner and pool exchange MessagePack envelopes over one WSS connection. Version, capability, job, share, verdict, and error semantics are specified in prose, JSON Schema, and byte-exact fixtures."
        meta={<p className="font-mono text-[12px] text-faint">GPP/1 1.0.0-draft.1</p>}
      />

      <p className="mt-14 text-[16px] leading-[1.75] text-muted-foreground">
        The Worker ID travels inside the authenticated hello envelope, never in the URL, query, or
        headers. A reconnect negotiates a fresh session or resumes acknowledged state with a
        single-use token.
      </p>
      <Link
        href="/download"
        className="link-quiet mt-7 inline-flex text-sm font-medium text-foreground"
      >
        Read the miner install contract
        <ArrowRight className="size-4" />
      </Link>

      <div className="surface mt-14 px-7 py-7 sm:px-9">
        <p className="text-[13px] text-faint">Canonical endpoint</p>
        <p className="mt-2 break-all font-mono text-[13px] leading-relaxed text-foreground">
          wss://api.pool.glyphq.org/gpp/v1
        </p>
        <dl className="mt-7 space-y-4">
          <div className="flex items-baseline justify-between gap-6">
            <dt className="text-[14px] text-muted-foreground">Hello window</dt>
            <dd className="font-mono text-[13px] text-foreground">10 s</dd>
          </div>
          <div className="flex items-baseline justify-between gap-6">
            <dt className="text-[14px] text-muted-foreground">Heartbeat</dt>
            <dd className="font-mono text-[13px] text-foreground">15 s / 45 s</dd>
          </div>
          <div className="flex items-baseline justify-between gap-6">
            <dt className="text-[14px] text-muted-foreground">Envelope cap</dt>
            <dd className="font-mono text-[13px] text-foreground">256 KiB</dd>
          </div>
        </dl>
      </div>

      <section className="mt-24" aria-labelledby="trace">
        <SectionHeading id="trace">One session, start to credit</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The sequence below is the draft contract, not a live session readout. It is the same order
          a miner and the pool follow on every connect.
        </p>

        <ol className="mt-10 space-y-8">
          {trace.map((row) => (
            <li key={row.message} className="grid gap-2 sm:grid-cols-[8rem_1fr] sm:gap-6">
              <span className="text-[12px] text-faint">{row.direction}</span>
              <div className="min-w-0">
                <p className="font-mono text-[13px] text-foreground">{row.message}</p>
                <p className="mt-1.5 text-[14px] leading-[1.7] text-muted-foreground">
                  {row.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-24" aria-labelledby="wire-rules">
        <SectionHeading id="wire-rules">Wire rules</SectionHeading>
        <div className="mt-10 space-y-10">
          {rules.map((rule) => (
            <article key={rule.title}>
              <h3 className="text-[17px] font-medium tracking-[-0.015em] text-foreground">
                {rule.title}
              </h3>
              <p className="mt-2.5 text-[15px] leading-[1.75] text-muted-foreground">{rule.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-24" aria-labelledby="work-rules">
        <SectionHeading id="work-rules">Jobs, shares, verdicts</SectionHeading>
        <div className="mt-10 space-y-10">
          {work.map((item) => (
            <article key={item.title}>
              <h3 className="text-[17px] font-medium tracking-[-0.015em] text-foreground">
                {item.title}
              </h3>
              <p className="mt-2.5 text-[15px] leading-[1.75] text-muted-foreground">{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-24" aria-labelledby="scoring">
        <SectionHeading id="scoring">Scoring boundary</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The pool re-scores every accepted share with the same native libglyph_scorer engine the
          miner uses. The miner loads the shared library through Bun FFI; the pool calls it over an
          internal HTTP service. There is no sidecar process and no scoring protocol between
          processes. The library reports ABI 2 and CPU dispatch for AVX-512, AVX2, or scalar.
        </p>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The local score stays advisory. Credit comes from the provider verdict.
        </p>
      </section>

      <section className="mt-24" aria-labelledby="registry">
        <SectionHeading id="registry">Message registry</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          Messages with their direction and maximum envelope size. Credit is optional under{" "}
          <code className="font-mono text-[13px] text-ink-soft">gpp/credit-1</code>; the rest are
          baseline. Any message outside this registry is a typed error.
        </p>

        <ul className="mt-10 space-y-5 sm:hidden">
          {registry.map((row) => (
            <li key={row.message} className="flex items-baseline justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-[13px] text-foreground">{row.message}</p>
                <p className="mt-1 text-[12px] text-faint">{row.direction}</p>
              </div>
              <p className="shrink-0 font-mono text-[12px] tabular-nums text-ink-soft">{row.cap}</p>
            </li>
          ))}
        </ul>

        <div className="mt-10 hidden overflow-x-auto sm:block">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">
              Baseline GPP/1 messages with direction and maximum envelope size
            </caption>
            <thead>
              <tr className="text-[12px] text-faint">
                <th scope="col" className="py-3 pr-4 font-normal">
                  Message
                </th>
                <th scope="col" className="py-3 pr-4 font-normal">
                  Direction
                </th>
                <th scope="col" className="py-3 text-right font-normal">
                  Max envelope
                </th>
              </tr>
            </thead>
            <tbody>
              {registry.map((row) => (
                <tr key={row.message} className="transition-colors hover:bg-paper-raised">
                  <th
                    scope="row"
                    className="py-4 pr-4 text-left font-mono text-[13px] font-normal text-foreground"
                  >
                    {row.message}
                  </th>
                  <td className="py-4 pr-4 text-[14px] text-muted-foreground">{row.direction}</td>
                  <td className="py-4 text-right font-mono text-[13px] tabular-nums text-ink-soft">
                    {row.cap}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-24" aria-labelledby="versioning">
        <SectionHeading id="versioning">Compatibility</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The envelope major version is the integer v: 1. Within major version 1, new optional fields
          and capabilities are additive: unknown fields are ignored, unknown capabilities are
          dropped, and unknown message types are typed errors. A major mismatch closes with 4003.
        </p>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The spec release is 1.0.0-draft.1. JSON Schema 2020-12 definitions and byte-exact
          conformance fixtures accompany the prose. There is no shared npm package and no runtime
          coupling between implementations.
        </p>
      </section>

      <section className="mt-24" aria-labelledby="publication">
        <SectionHeading id="publication">Publication status</SectionHeading>
        <p className="mt-4 text-[16px] leading-[1.75] text-muted-foreground">
          The canonical specification, schema, and fixtures are maintained with the protocol source.
          They are not republished on this site yet, and no example payload here is presented as a
          live fixture.
        </p>
        <p className="mt-4 text-[14px] leading-[1.75] text-faint">
          Endpoint reference only. A reachable endpoint does not prove a functional mining session;
          the pool status is the independent check.
        </p>
      </section>

      <section className="mt-24" aria-label="Get started">
        <p className="text-[16px] leading-[1.75] text-muted-foreground">
          The protocol is open source under Apache-2.0.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Button asChild className="h-11 px-5 text-sm">
            <Link href="/register">Create account</Link>
          </Button>
          <Link href="/download" className="link-quiet text-sm font-medium text-foreground">
            Miner download
          </Link>
        </div>
      </section>
    </div>
  );
}
