// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';

import tailwindcss from '@tailwindcss/vite';

const site = 'https://guitarwithmax.com';

export default defineConfig({
  site,
  output: 'server',
  session: false,
  adapter: cloudflare({ imageService: 'passthrough' }),

  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'en',
        locales: { en: 'en', ru: 'ru' },
      },
      serialize(item) {
        if (!item.links?.length) return item;
        return { ...item, links: [...item.links, { lang: 'x-default', url: item.links.find((l) => l.lang === 'en')?.url ?? `${site}/` }] };
      },
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});