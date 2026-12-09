import adapterCloudflare from '@sveltejs/adapter-cloudflare';
import adapterNode from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const cloudflare = process.env.ADAPTER === 'cloudflare';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // Docker, systemd, and Tunnel deployments use adapter-node by default.
    // `ADAPTER=cloudflare bun run build:cloudflare` selects the Workers adapter.
    adapter: cloudflare ? adapterCloudflare() : adapterNode(),
  },
};

export default config;
