// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';
import react from '@astrojs/react';
import resizedImages from './src/integrations/resized-images.mjs';

export default defineConfig({
  site: 'https://www.michaelhutcheon.com',
  redirects: {
    // Packages now live only on /elopements (spec v2, 1.5)
    '/investment': { status: 301, destination: '/elopements#packages' },
    '/pricing': { status: 301, destination: '/elopements#packages' },
    '/sitemap-index.xml': { status: 301, destination: '/sitemap.xml' },
  },
  output: 'static',
  adapter: vercel(),
  integrations: [react(), keystatic(), resizedImages()],
});
