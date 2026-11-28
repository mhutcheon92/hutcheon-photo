import { reader } from './reader.js';

// Adventures in the order set by "Story order" on the My Adventures page in Keystatic.
// Stories missing from that list follow, alphabetically, so a new story never disappears.
// Only published Stories are returned.
export async function getOrderedStories() {
  const [page, slugs] = await Promise.all([
    reader.singletons.adventuresPage.read(),
    reader.collections.adventures.list(),
  ]);
  const order = (page?.storyOrder ?? []).filter((slug, i, arr) => slug && slugs.includes(slug) && arr.indexOf(slug) === i);
  const rest = slugs.filter((slug) => !order.includes(slug)).sort();
  const stories = await Promise.all(
    [...order, ...rest].map(async (slug) => ({ slug, ...await reader.collections.adventures.read(slug) }))
  );
  // Drafts (Published unticked) never get a page or a link. Missing values count as published.
  return stories.filter((story) => story.published !== false);
}

// Alt text for a gallery image: its own alt, then its title, then "<page> — photo N".
export const galleryAlt = (item, pageTitle, i) =>
  item?.alt?.trim() || item?.title?.trim() || `${pageTitle} — photo ${i + 1}`;
