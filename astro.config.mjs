// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';

const site = 'https://guitarwithmax.com';

export default defineConfig({
  site,
  output: 'server',
  session: false,
  adapter: cloudflare({ imageService: 'passthrough' }),

  vite: {
    plugins: [tailwindcss()],
  },
});