import { defineConfig } from 'astro/config';

// Absolute Open Graph and canonical URLs need the deployed origin. The CI workflow sets SITE_URL;
// the fallback is the Cloudflare Pages subdomain, so a local `npm run build` matches production.
export default defineConfig({
  site: process.env.SITE_URL ?? 'https://portfolio-site-d19.pages.dev',
  output: 'static',
  build: { format: 'directory' },
});
