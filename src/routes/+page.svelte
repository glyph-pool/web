<svelte:head>
  <title>Glyph Pool — community mining pool for Qubic L1</title>
  <meta
    name="description"
    content="Glyph Pool is a community mining pool for Qubic L1. Typed miner sessions, native share scoring, and provider-backed settlement."
  />
  <link rel="canonical" href="https://pool.glyphq.org/" />
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-5 pt-20 pb-16 sm:px-8 sm:pt-24 lg:pt-28">
  <div class="grid gap-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-16">
    <div>
      <div class="flex items-center gap-3">
        <span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
        <p class="eyebrow">Community infrastructure · Qubic L1</p>
      </div>

      <h1
        class="mt-8 max-w-3xl font-display text-[2.6rem] leading-[1.04] tracking-[-0.035em] text-bone-50 sm:text-6xl lg:text-[4.25rem]"
      >
        A pool built around the miner, not the dashboard.
      </h1>

      <p class="mt-7 max-w-xl text-base leading-relaxed text-bone-300 sm:text-lg">
        Glyph Pool is a community-run mining pool for Qubic L1. Miners hold one persistent session
        over a typed, versioned protocol. Accepted shares are re-scored by a native engine, and
        credit follows the mining provider's authoritative verdict — never a local shortcut.
      </p>

      <div class="mt-10 flex flex-wrap items-center gap-4">
        <a
          href="https://github.com/glyph-pool"
          class="inline-flex h-11 items-center border border-bone-50 bg-bone-50 px-6 font-mono text-[11px] font-medium tracking-[0.18em] text-ink-950 uppercase transition-colors hover:bg-bone-100"
          target="_blank"
          rel="noreferrer"
        >
          Browse repositories
        </a>
        <a
          href="https://github.com/glyph-pool/protocol"
          class="inline-flex h-11 items-center border border-line-strong px-6 font-mono text-[11px] tracking-[0.18em] text-bone-100 uppercase transition-colors hover:border-bone-500 hover:text-bone-50"
          target="_blank"
          rel="noreferrer"
        >
          Read the protocol
        </a>
      </div>

      <div class="mt-12 flex items-center gap-3">
        <span class="size-1.5 rounded-full bg-bone-300" aria-hidden="true"></span>
        <p class="font-mono text-[11px] tracking-[0.08em] text-bone-500">
          Status: early access. Username accounts are live; mining flows are not.
        </p>
      </div>
    </div>

    <aside class="corner-frame bg-ink-900/40 p-6 sm:p-8" aria-label="System overview">
      <div class="flex items-start justify-between gap-6">
        <img
          src="/brand/glyph-on-dark.png"
          alt="Glyph Pool mark"
          width="72"
          height="72"
          class="size-16"
          decoding="async"
        />
        <span class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">v0.1</span>
      </div>

      <dl class="mt-10 divide-y divide-line font-mono text-[11px] tracking-[0.06em]">
        <div class="flex items-center justify-between gap-6 py-3">
          <dt class="text-bone-500 uppercase">web</dt>
          <dd class="text-bone-100">pool.glyphq.org</dd>
        </div>
        <div class="flex items-center justify-between gap-6 py-3">
          <dt class="text-bone-500 uppercase">api</dt>
          <dd class="text-bone-100">api.pool.glyphq.org</dd>
        </div>
        <div class="flex items-center justify-between gap-6 py-3">
          <dt class="text-bone-500 uppercase">transport</dt>
          <dd class="text-bone-100">wss · msgpack</dd>
        </div>
        <div class="flex items-center justify-between gap-6 py-3">
          <dt class="text-bone-500 uppercase">scorer</dt>
          <dd class="text-bone-100">c++20</dd>
        </div>
        <div class="flex items-center justify-between gap-6 py-3">
          <dt class="text-bone-500 uppercase">state</dt>
          <dd class="text-bone-100">scaffold</dd>
        </div>
      </dl>
    </aside>
  </div>
</section>

<section class="border-t border-line">
  <div class="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
    <div class="flex items-center gap-3">
      <span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
      <p class="eyebrow">How the pool is shaped</p>
    </div>

    <div class="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
      <article class="bg-ink-950 p-6 sm:p-8">
        <p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">01</p>
        <h2 class="mt-5 font-display text-xl tracking-[-0.02em] text-bone-50">
          One session, fully typed
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-bone-300">
          A persistent WebSocket session carries handshake, capability negotiation, epoch phase,
          jobs, share submits, and verdicts. One MessagePack envelope per binary frame, with
          idempotency keys on every share.
        </p>
      </article>

      <article class="bg-ink-950 p-6 sm:p-8">
        <p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">02</p>
        <h2 class="mt-5 font-display text-xl tracking-[-0.02em] text-bone-50">
          Scored twice, settled once
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-bone-300">
          The pool re-scores every accepted share through the native C++20 engine. The mining
          provider's verdict remains authoritative for credit; the pool never substitutes its own
          accounting.
        </p>
      </article>

      <article class="bg-ink-950 p-6 sm:p-8">
        <p class="font-mono text-[10px] tracking-[0.18em] text-bone-500 uppercase">03</p>
        <h2 class="mt-5 font-display text-xl tracking-[-0.02em] text-bone-50">
          Provider-backed lifecycle
        </h2>
        <p class="mt-3 text-sm leading-relaxed text-bone-300">
          Identity claims, assignments, ant context, solutions, balances, and telemetry all flow
          through the configured mining provider over HTTP. No pool component talks to a Qubic node
          directly.
        </p>
      </article>
    </div>
  </div>
</section>

<section class="border-t border-line">
  <div class="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
    <div class="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
      <div>
        <div class="flex items-center gap-3">
          <span class="h-px w-8 bg-line-strong" aria-hidden="true"></span>
          <p class="eyebrow">Repositories</p>
        </div>
        <h2
          class="mt-6 max-w-sm font-display text-3xl leading-tight tracking-[-0.03em] text-bone-50"
        >
          Small, independent pieces.
        </h2>
        <p class="mt-4 max-w-sm text-sm leading-relaxed text-bone-300">
          Each part of the system has its own repository, build, and release path. The protocol is
          a specification, not an npm package.
        </p>
      </div>

      <ul class="divide-y divide-line border-y border-line">
        <li>
          <a
            href="https://github.com/glyph-pool/protocol"
            class="group flex items-baseline justify-between gap-6 py-5 transition-colors hover:text-bone-50"
            target="_blank"
            rel="noreferrer"
          >
            <span class="flex items-baseline gap-5">
              <span class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase"
                >spec</span
              >
              <span class="font-display text-lg tracking-[-0.01em] text-bone-100">protocol</span>
            </span>
            <span class="max-w-xs text-right text-xs leading-relaxed text-bone-500"
              >Canonical transport spec, JSON Schema, and conformance fixtures.</span
            >
          </a>
        </li>
        <li>
          <a
            href="https://github.com/glyph-pool/pool"
            class="group flex items-baseline justify-between gap-6 py-5 transition-colors hover:text-bone-50"
            target="_blank"
            rel="noreferrer"
          >
            <span class="flex items-baseline gap-5">
              <span class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase"
                >svc</span
              >
              <span class="font-display text-lg tracking-[-0.01em] text-bone-100">pool</span>
            </span>
            <span class="max-w-xs text-right text-xs leading-relaxed text-bone-500"
              >Miner sessions, lifecycle orchestration, credit accounting, and HTTP API.</span
            >
          </a>
        </li>
        <li>
          <a
            href="https://github.com/glyph-pool/scorer"
            class="group flex items-baseline justify-between gap-6 py-5 transition-colors hover:text-bone-50"
            target="_blank"
            rel="noreferrer"
          >
            <span class="flex items-baseline gap-5">
              <span class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase"
                >engine</span
              >
              <span class="font-display text-lg tracking-[-0.01em] text-bone-100">scorer</span>
            </span>
            <span class="max-w-xs text-right text-xs leading-relaxed text-bone-500"
              >C++20 scoring engine as a library, CLI, HTTP service, and stdio sidecar.</span
            >
          </a>
        </li>
        <li>
          <a
            href="https://github.com/glyph-pool/miner"
            class="group flex items-baseline justify-between gap-6 py-5 transition-colors hover:text-bone-50"
            target="_blank"
            rel="noreferrer"
          >
            <span class="flex items-baseline gap-5">
              <span class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase"
                >client</span
              >
              <span class="font-display text-lg tracking-[-0.01em] text-bone-100">miner</span>
            </span>
            <span class="max-w-xs text-right text-xs leading-relaxed text-bone-500"
              >Terminal miner with a persistent session and bundled scorer sidecar.</span
            >
          </a>
        </li>
        <li>
          <a
            href="https://github.com/glyph-pool/web"
            class="group flex items-baseline justify-between gap-6 py-5 transition-colors hover:text-bone-50"
            target="_blank"
            rel="noreferrer"
          >
            <span class="flex items-baseline gap-5">
              <span class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase"
                >site</span
              >
              <span class="font-display text-lg tracking-[-0.01em] text-bone-100">web</span>
            </span>
            <span class="max-w-xs text-right text-xs leading-relaxed text-bone-500"
              >This site: SvelteKit over the pool HTTP API. No database access.</span
            >
          </a>
        </li>
        <li>
          <a
            href="https://github.com/glyph-pool/infra"
            class="group flex items-baseline justify-between gap-6 py-5 transition-colors hover:text-bone-50"
            target="_blank"
            rel="noreferrer"
          >
            <span class="flex items-baseline gap-5">
              <span class="font-mono text-[10px] tracking-[0.14em] text-bone-500 uppercase"
                >ops</span
              >
              <span class="font-display text-lg tracking-[-0.01em] text-bone-100">infra</span>
            </span>
            <span class="max-w-xs text-right text-xs leading-relaxed text-bone-500"
              >Compose, Caddy, Tunnel, and deployment configuration.</span
            >
          </a>
        </li>
      </ul>
    </div>
  </div>
</section>

<section class="border-t border-line">
  <div class="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8">
    <div
      class="corner-frame flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8"
    >
      <div>
        <p class="eyebrow">Current state</p>
        <p class="mt-3 max-w-2xl text-sm leading-relaxed text-bone-300">
          Username accounts and the authenticated dashboard work against the pool API. Mining
          sessions, payouts, miner installers, and live pool endpoints are specified but not
          implemented. Nothing here reports live network data.
        </p>
      </div>
      <a
        href="https://github.com/glyph-pool"
        class="inline-flex h-11 shrink-0 items-center border border-line-strong px-6 font-mono text-[11px] tracking-[0.18em] text-bone-100 uppercase transition-colors hover:border-bone-500 hover:text-bone-50"
        target="_blank"
        rel="noreferrer"
      >
        Follow along
      </a>
    </div>
  </div>
</section>
