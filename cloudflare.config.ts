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
			FEEDBACK: bindings.r2({ name: "guitar-feedback" }),
			REVIEW_MAIL: bindings.sendEmail({ allowedSenderAddresses: ["reviews@guitarwithmax.com"] }),
			BLOG: bindings.d1({ id: "4e7c0e81-7ebd-4d8a-ab13-1d58a10de035" }),
		},
		observability: {
			enabled: true,
		},
	},
});
