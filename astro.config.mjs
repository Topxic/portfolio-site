import { defineConfig } from 'astro/config';

// SITE_URL is needed for absolute Open Graph URLs; set it in CI (e.g. https://yourname.dev).
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://example.com',
  output: 'static',
  build: { format: 'directory' },
});
