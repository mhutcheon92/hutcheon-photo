// Generated at build time. Lists every public page; leaves out /404, /api and /keystatic.
import { reader } from '../lib/reader.js';

const STATIC_PAGES = ['/', '/elopements', '/family', '/adventures', '/about', '/contact', '/blog', '/privacy'];

export async function GET({ site }) {
  const [adventures, posts] = await Promise.all([
    reader.collections.adventures.list(),
    reader.collections.blogPosts.list(),
  ]);

  const paths = [
    ...STATIC_PAGES,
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
