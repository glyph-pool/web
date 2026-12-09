<script lang="ts">
import { Toaster } from '$lib/components/ui/sonner/index.js';
import '../app.css';

let { children } = $props();
</script>

<a
	href="#main"
	class="sr-only rounded-none border border-line bg-ink-900 px-4 py-2 font-mono text-xs text-bone-50 focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
>
	Skip to content
</a>

{@render children()}

<Toaster position="bottom-right" />
