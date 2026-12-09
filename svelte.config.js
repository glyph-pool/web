import adapterCloudflare from '@sveltejs/adapter-cloudflare';
import adapterNode from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const node = process.env.ADAPTER === 'node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // Production web is a Cloudflare Worker. Docker Compose and local
    // production-mode smoke tests use `ADAPTER=node`.
    adapter: node ? adapterNode() : adapterCloudflare(),
  },
};

export default config;
