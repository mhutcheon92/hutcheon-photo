// Generated at build time. Lists every public page; leaves out /404, /api and /keystatic.
import { reader } from '../lib/reader.js';
import { getOrderedStories } from '../lib/adventures.js';

const STATIC_PAGES = ['/', '/elopements', '/family', '/adventures', '/about', '/contact', '/blog', '/privacy'];

// Pages hidden from the nav in Keystatic are left out of the sitemap too (and marked noindex on the page).
async function hiddenPages() {
  const family = await reader.singletons.familyPage.read();
  return family?.navVisible === false ? ['/family'] : [];
}

export async function GET({ site }) {
  const [adventures, posts, hidden] = await Promise.all([
    getOrderedStories().then((stories) => stories.map((s) => s.slug)),
    reader.collections.blogPosts.list(),
    hiddenPages(),
  ]);

  const paths = [
    ...STATIC_PAGES.filter((p) => !hidden.includes(p)),
    ...adventures.map((slug) => `/adventures/${slug}`),
    ...posts.map((slug) => `/blog/${slug}`),
  ];

  const urls = paths
    .map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
