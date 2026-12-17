import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from '@astrojs/cloudflare/entrypoints/server' with { type: 'cf-worker' };

export default defineConfig({
	worker: {
		name: "guitarwithmax",
		compatibilityDate: "2026-12-08",
		compatibilityFlags: ['global_fetch_strictly_public'],
		entrypoint,
		domains: ['guitarwithmax.com', 'www.guitarwithmax.com'],
		env: {
			ASSETS: bindings.assets(),
			BLOG: bindings.d1({ id: "4e7c0e81-7ebd-4d8a-ab13-1d58a10de035" }),
			FLITT_MODE: bindings.secret(),
			FLITT_MERCHANT_ID: bindings.text('4060589'),
			FLITT_PAYMENT_KEY: bindings.secret(),
			CAL_API_KEY: bindings.secret(),
		},
		observability: {
			enabled: true,
		},
	},
});
