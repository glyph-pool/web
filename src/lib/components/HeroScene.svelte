<script lang="ts">
/**
 * HeroScene: a client-only, decorative 3D stage for the marketing hero.
 *
 * Usage (design contract):
 *   <div class="hero-stage"> … HeroScene … </div>
 *
 * Only `class` is accepted. The component fills its parent's box; give the
 * parent a height (`height: clamp(280px, 42vh, 440px)` works well). It renders
 * a transparent, centred sculpture with a still fallback underneath: SSR, a
 * reduced-motion preference, Save-Data, or missing WebGL all keep the still.
 * The figure is `aria-hidden` and never focusable; pointer parallax listens on
 * `window`, so the canvas does not capture clicks or scrolling.
 *
 * Styling hook: set `--hero-scene-accent` on an ancestor to override the
 * cobalt edge colour; keep it a solid accent, not a gradient.
 */

import { onMount } from 'svelte';
import { base } from '$app/paths';
import type { GlyphSceneHandle } from '$lib/three/glyph-scene';
import { cn } from '$lib/utils.js';

type Props = {
  class?: string;
};

let { class: className = '' }: Props = $props();

let host = $state<HTMLElement>();
let canvas = $state<HTMLCanvasElement>();

onMount(() => {
  const node = host;
  const surface = canvas;
  if (!node || !surface) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  const canUseWebGL = () => {
    try {
      const probe = document.createElement('canvas');
      return Boolean(probe.getContext('webgl2') ?? probe.getContext('webgl'));
    } catch {
      return false;
    }
  };

  if (motion.matches || connection?.saveData || !canUseWebGL()) return;

  const mobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 720;
  const controller = new AbortController();
  let handle: GlyphSceneHandle | undefined;
  let cancelled = false;

  const idleWindow = window as Window & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
    cancelIdleCallback?: (handle: number) => void;
  };

  const schedule = (run: () => void) => {
    if (idleWindow.requestIdleCallback) {
      const id = idleWindow.requestIdleCallback(run, { timeout: 1_200 });
      return () => idleWindow.cancelIdleCallback?.(id);
    }
    const id = globalThis.setTimeout(run, 120);
    return () => globalThis.clearTimeout(id);
  };

  const cancelSchedule = schedule(() => {
    void (async () => {
      try {
        const { createGlyphScene } = await import('$lib/three/glyph-scene');
        if (cancelled) return;
        handle = await createGlyphScene({
          host: node,
          canvas: surface,
          modelUrl: `${base}/models/glyph-node.glb`,
          mobile,
          signal: controller.signal,
        });
      } catch (error) {
        if (cancelled) return;
        node.dataset.failed = 'true';
        if (import.meta.env.DEV) console.warn('HeroScene: WebGL scene unavailable.', error);
      }
    })();
  });

  const onMotionChange = (event: MediaQueryListEvent) => {
    if (!event.matches) return;
    controller.abort();
    handle?.dispose();
    handle = undefined;
    node.removeAttribute('data-ready');
  };
  motion.addEventListener('change', onMotionChange);

  return () => {
    cancelled = true;
    cancelSchedule();
    motion.removeEventListener('change', onMotionChange);
    controller.abort();
    handle?.dispose();
    node.removeAttribute('data-ready');
  };
});
</script>

<figure bind:this={host} class={cn('hero-scene', className)} aria-hidden="true">
	<picture class="hero-scene__still">
		<source
			media="(max-width: 700px)"
			srcset="{base}/models/glyph-node-still-tall.webp"
			type="image/webp"
		/>
		<img
			src="{base}/models/glyph-node-still-wide.webp"
			alt=""
			width="1760"
			height="880"
			decoding="async"
			fetchpriority="high"
		/>
	</picture>
	<canvas bind:this={canvas} class="hero-scene__canvas"></canvas>
</figure>

<style>
	.hero-scene {
		position: relative;
		display: block;
		inline-size: 100%;
		block-size: 100%;
		min-block-size: 0;
		margin: 0;
		overflow: hidden;
		pointer-events: none;
		contain: layout paint;
	}

	.hero-scene__still,
	.hero-scene__canvas {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
	}

	.hero-scene__still {
		display: grid;
		place-items: center;
		transition: opacity 700ms ease;
	}

	.hero-scene__still img {
		inline-size: 100%;
		block-size: 100%;
		object-fit: contain;
	}

	.hero-scene__canvas {
		display: block;
		opacity: 0;
		transition: opacity 900ms cubic-bezier(0.22, 0.61, 0.36, 1);
		will-change: opacity;
	}

	:global(.hero-scene[data-ready='true']) .hero-scene__canvas {
		opacity: 1;
	}

	:global(.hero-scene[data-ready='true']) .hero-scene__still {
		opacity: 0;
	}

	:global(.hero-scene[data-failed='true']) .hero-scene__canvas {
		display: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.hero-scene__still,
		.hero-scene__canvas {
			transition: none;
		}
	}
</style>
