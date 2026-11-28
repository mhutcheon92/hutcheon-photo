import { reader } from './reader.js';

// Header and footer links, in order. A page's "Show in navigation" checkbox in Keystatic hides it from both.
export async function getNavLinks() {
  const [elopements, family, adventures, about, blog, contact] = await Promise.all([
    reader.singletons.elopementsPage.read(),
    reader.singletons.familyPage.read(),
    reader.singletons.adventuresPage.read(),
    reader.singletons.aboutPage.read(),
    reader.singletons.blogListPage.read(),
    reader.singletons.contactPage.read(),
  ]);

  return [
    { href: '/elopements', label: 'Elopements',    id: 'elopements', visible: elopements?.navVisible !== false },
    { href: '/family',     label: 'Family',        id: 'family',     visible: family?.navVisible !== false },
    { href: '/adventures', label: 'My Adventures', id: 'adventures', visible: adventures?.navVisible !== false },
    { href: '/about',      label: 'About',         id: 'about',      visible: about?.navVisible !== false },
    { href: '/blog',       label: 'Blog',          id: 'blog',       visible: blog?.navVisible !== false },
    { href: '/contact',    label: 'Contact',       id: 'contact',    visible: contact?.navVisible !== false, button: true },
  ].filter((l) => l.visible);
}
