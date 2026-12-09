<script lang="ts">
const nodes = [
  { x: 14, y: 62, w: 92, h: 50, label: 'RIG', detail: 'one credential' },
  { x: 134, y: 62, w: 92, h: 50, label: 'POOL', detail: 'sessions · ledger' },
  { x: 254, y: 62, w: 92, h: 50, label: 'PROVIDER', detail: 'work · verdict' },
  { x: 134, y: 170, w: 92, h: 44, label: 'SCORER', detail: 'replay · no credit' },
];
</script>

<figure class="min-w-0">
	<div class="pixel-grid border border-line bg-ink-950 p-3 sm:p-4">
		<svg
			viewBox="0 38 360 186"
			class="block h-auto w-full"
			role="img"
			aria-labelledby="system-map-title system-map-desc"
		>
			<title id="system-map-title">Glyph Pool system boundaries</title>
			<desc id="system-map-desc">
				A rig connects to the pool over GPP/1. The pool requests Qubic work from the mining
				provider over HTTPS and asks the native scorer to replay shares. The provider returns the
				authoritative verdict.
			</desc>

			<g shape-rendering="crispEdges">
				<!-- Rig to pool: jobs down, shares up. -->
				<path d="M106 76 H134" class="stroke-line-strong" fill="none" />
				<path d="M134 76 l-4 -3 v6 z" class="fill-bone-500" />
				<path d="M134 98 H106" class="stroke-line-strong" fill="none" />
				<path d="M106 98 l4 -3 v6 z" class="fill-bone-500" />
				<text
					x="120"
					y="52"
					text-anchor="middle"
					font-size="8.5"
					font-family="var(--font-mono)"
					letter-spacing="1.2"
					class="fill-bone-500">GPP/1 · WSS</text
				>

				<!-- Pool to provider: requests out, verdicts back. -->
				<path d="M226 76 H254" class="stroke-line-strong" fill="none" />
				<path d="M254 76 l-4 -3 v6 z" class="fill-bone-500" />
				<path d="M254 98 H226" class="stroke-line-strong" fill="none" />
				<path d="M226 98 l4 -3 v6 z" class="fill-bone-500" />
				<text
					x="240"
					y="52"
					text-anchor="middle"
					font-size="8.5"
					font-family="var(--font-mono)"
					letter-spacing="1.2"
					class="fill-bone-500">HTTPS</text
				>

				<!-- Pool to scorer and back. -->
				<path d="M176 112 V170" class="stroke-line-strong" fill="none" />
				<path d="M176 170 l-3 -4 h6 z" class="fill-bone-500" />
				<path d="M184 170 V112" class="stroke-line" fill="none" />
				<path d="M184 112 l-3 4 h6 z" class="fill-bone-500" />
				<text
					x="194"
					y="145"
					font-size="8.5"
					font-family="var(--font-mono)"
					letter-spacing="1"
					class="fill-bone-500">re-score</text
				>

				{#each nodes as node (node.label)}
					<rect
						x={node.x + 3}
						y={node.y + 3}
						width={node.w}
						height={node.h}
						class="fill-ink-800"
					/>
					<rect
						x={node.x}
						y={node.y}
						width={node.w}
						height={node.h}
						class="fill-ink-950 stroke-line-strong"
					/>
					<rect
						x={node.x}
						y={node.y}
						width={node.w}
						height={11}
						class="fill-ink-900"
					/>
					<text
						x={node.x + 8}
						y={node.y + 25}
						font-size="10"
						font-family="var(--font-mono)"
						letter-spacing="1.4"
						class="fill-bone-100">{node.label}</text
					>
					<text
						x={node.x + 8}
						y={node.y + 39}
						font-size="8"
						font-family="var(--font-mono)"
						letter-spacing="0.4"
						class="fill-bone-500">{node.detail}</text
					>
					<rect
						x={node.x + node.w - 19}
						y={node.y + 4}
						width="3"
						height="3"
						class="fill-bone-300"
					/>
					<rect
						x={node.x + node.w - 14}
						y={node.y + 4}
						width="3"
						height="3"
						class="fill-line-strong"
					/>
					<rect
						x={node.x + node.w - 9}
						y={node.y + 4}
						width="3"
						height="3"
						class="fill-line-strong"
					/>
				{/each}
			</g>
		</svg>
	</div>
	<figcaption class="mt-3 font-mono text-[10px] leading-relaxed tracking-[0.06em] text-bone-500">
		Schematic boundaries. The pool is the only component that talks to the provider and asks
		the scorer for a replay.
	</figcaption>
</figure>
