# Hutcheon Photo — Claude Code Instructions

Freelance photography site for Michael Hutcheon (Knoxville, TN). Astro 7 + Keystatic CMS + Vercel.

**Full technical reference:** `../2026.06.28_Chat to Code Handoff/hutcheon-photo-context.md` (sibling of this repo in iCloud Drive: `~/Library/Mobile Documents/com~apple~CloudDocs/Claude/Claude Code/Freelance Photography Website/`). Keep it in sync when this file changes.

**Sessions:** `/code-start` syncs with GitHub and briefs from the handoff doc's `## Session Log`. `/code-wrap` adds a dated entry to that log and refreshes these docs. Both skills live in `.claude/skills/`.

---

## Key URLs
- Live site: https://michaelhutcheon.com
- CMS (prod): https://michaelhutcheon.com/keystatic — sign in with GitHub
- CMS (local): http://localhost:4321/keystatic — no login needed
- Repo: https://github.com/mhutcheon92/hutcheon-photo

## Local Dev
```bash
git pull        # ALWAYS first — Keystatic commits straight to GitHub
npm run dev     # → localhost:4321
npm run build   # verify before pushing — Vercel deploys on push to main, no CI typecheck
```
- **Node.js 24 is installed (Oct 2026)** at `/usr/local/bin`; add it to `PATH` in Bash if `node` isn't found. Start the dev server with the preview tools (`hutcheon-photo` in `.claude/launch.json`) so Michael can see it in the app's browser pane.
- **`node_modules` is a symlink to `node_modules.nosync`** so iCloud doesn't offload it (Astro hangs otherwise). `npm install` replaces the symlink with a real folder. Afterwards run `rm -rf node_modules.nosync && mv node_modules node_modules.nosync && ln -s node_modules.nosync node_modules`, and revert any `package-lock.json` churn.
- **Pushing:** git uses an HTTPS personal access token stored in macOS Keychain. From Claude's Bash tool, the push only works with the sandbox disabled (`GIT_TERMINAL_PROMPT=0 git push`).
- Pushing to `main` deploys to production. Every other branch gets an auth-protected preview at `https://hutcheon-photo-git-<branch-slug>-455tsckdg4-2712s-projects.vercel.app`.

## Design Workflow (how Michael and Claude change the look)
1. Put visual changes on a `design/<topic>` branch, never directly on `main`, and push it for a preview link.
2. On previews and the dev server, the **Design panel** (`src/components/DesignPanel.astro`, gold "Design" button / Shift+D) lets Michael pick elements and tweak type, colour, and spacing live, then **Copy CSS**. It only shows when `import.meta.env.DEV || process.env.VERCEL_ENV === 'preview'` (see `Base.astro`). Tweaks stay in his browser's localStorage until pasted to Claude.
3. Claude applies the pasted CSS to the real stylesheets:
   - `clamp()` for large sizes, so phones scale down;
   - `:global(em)` for `set:html` content;
   - tokens for anything that should be consistent site-wide.
   Flag side effects (site-wide components like Nav, consistency gaps), push, and share the preview link.
4. On approval: `git switch main && git pull && git merge --ff-only <branch> && git push`. If a Keystatic save landed on `main` meanwhile, `--ff-only` fails: use a plain `git merge --no-edit <branch>` instead (never rebase + force-push). Confirm the live `/_astro/*.css` changed. The commit status alone isn't proof, because the sha already carries the preview's "success".

---

## Critical Rules

### 1. Do NOT add `envField` to `astro.config.mjs`
Adding Astro env schema declarations for `KEYSTATIC_*` variables strips them from `import.meta.env` and breaks the CMS. Leave `astro.config.mjs` as-is unless adding integrations.

### 2. The OAuth token patch must stay intact
`scripts/patch-keystatic.mjs` runs on every `npm install` via `postinstall`. It patches Keystatic's OAuth token validation to handle GitHub's non-expiring tokens (which omit `expires_in` and `refresh_token`). Without it, logging into the CMS fails with "Authorization failed".

If the patch stops working after a Keystatic version bump, search `node_modules/@keystatic/core/dist/keystatic-core-api-generic.node.js` for `tokenDataResultType` and update the `oldSchema` in the patch script.

### 3. Keystatic repo config must be hardcoded
In `keystatic.config.js`, `owner: 'mhutcheon92'` and `name: 'hutcheon-photo'` must be string literals — not `process.env` values. The config runs client-side in the Keystatic UI where `process.env` is unavailable.

### 4. `.npmrc` must stay
`legacy-peer-deps=true` is required because `@keystatic/astro@5.1.0` only declares peer support for Astro 2-6. Removing it breaks Vercel builds with `ERESOLVE`.

---

## Content Structure

All CMS content is in `content/` (JSON/YAML managed by Keystatic). All uploaded images land in `public/images/[section]/`.

Read content in pages with:
```js
import { reader } from '../lib/reader.js';
const page = await reader.singletons.homePage.read();         // singleton
const story = await reader.collections.adventures.read(slug); // collection item
```

### Image fields — always objects, never bare strings
All image fields are `fields.object({ src, focal })`. They return `{ src: '/images/…', focal: 'center' }`. Always use `?.src` when reading and `?? 'center'` as a focal fallback:
```js
// Hero background
`background: url('${img?.src}') ${img?.focal ?? 'center'}/cover no-repeat;`
// Guard before rendering
{page.heroImage?.src && <img src={page.heroImage.src} />}
```

### Gallery images — additionally have `orientation`
Gallery fields (`elopementsPage.galleryImages`, `adventures.galleryImages`) use `galleryArray` in `keystatic.config.js`, which adds an `orientation` select (`'portrait'` | `'landscape'`). Render aspect ratio inline:
```astro
style={`background-image: url('${item.src}'); background-size: cover;
  background-position: ${item.focal ?? 'center'};
  aspect-ratio: ${item.orientation === 'landscape' ? '4/3' : '3/4'};`}
```
Gallery items also have an optional `title` (shown in the lightbox). Non-gallery image arrays (carousels, list thumbnails) use `imgArray` — no orientation field.

**Exception:** `highlights` items (adventures and blogPosts) are `{ image, alt }` where `image` is a **plain path string** (never cropped, so no focal/orientation).

### Keystatic config helpers (`keystatic.config.js`)
- `img(label, dir)` — single image with focal
- `imgArray(label, dir)` — array of images with focal (no orientation)
- `galleryArray(label, dir)` — array of gallery images with focal + orientation
- `highlightsArray(dir)` — Highlights filmstrip field (`{ image, alt }`, max 7), used by adventures and blogPosts
- `focal()` — reusable focal-point select field

### Two-tone accent titles (`<em>` convention)
Some `fields.text` title fields (`homePage.heroTitle`, `homePage.ctaTitle`, etc.) store raw HTML and are rendered with `set:html`, wrapping the gold-accented words in `<em>…</em>` — e.g. `Records of <em>My Life</em>`. Field `description`s in `keystatic.config.js` explain this to the editor.

**Gotcha:** Astro scoped CSS does *not* apply to HTML injected via `set:html` — children never get the component's `data-astro-cid-*` attribute, so a plain scoped selector like `.hero__title em { color: var(--accent); }` silently does nothing. Use `:global()` for the descendant: `.hero__title :global(em) { color: var(--accent); }`. (This bit both `hero__title` and `cta-title` before being caught — check any new accent-title styling for the same trap.)

### `patch-keystatic.mjs` — two independent patches
**Patch 1** — Token schema: allows non-expiring GitHub tokens (omit `expires_in`/`refresh_token`).  
**Patch 2** — OAuth URL: injects `scope=public_repo` so `createCommitOnBranch` has write access.  
Both patches check themselves independently — no early exit that would skip the second.

## Design System
All tokens in `src/styles/tokens.css`. Key values:
- `--bg: #0e0e0d` · `--accent: #c8a96e` (warm gold) · `--text-primary: #f0ece4`
- `--font-display: 'calluna'` · `--font-body: 'Inter'`
- Max width: `--max-w: 1280px` · Gutter: `--gutter: clamp(1.5rem, 4vw, 3rem)`

### Type system
- **Calluna** comes from the Adobe Fonts kit `syy7mdd` (`use.typekit.net/syy7mdd.css` in `Base.astro`). **Inter** is loaded separately from Google Fonts. Weights only render if they're enabled in the Adobe kit.
- `body` uses Calluna Light (300). Page hero H1s (every page except home, incl. the Your Adventure carousel title and story/post detail titles) are Calluna Regular (400), uppercase, `clamp(2.2rem, 6vw, 3rem)` (max 48px), set Oct 2026; they replaced Calluna Black 900. Section H2s use Calluna Semibold (600).
- **Closing CTA band** ("Planning something worth photographing?" etc.) is one component since Nov 2026: `src/components/ClosingCta.astro` (props `eyebrow`, `title` (HTML, `<em>`), `sub`, `buttonLabel`, `href`). Calluna Light (300), `clamp(1.75rem, 3vw, 2.25rem)`, `<em>` words `--text-primary`, non-italic. Change it there, not per page. Deep-link with `href="/contact?type=<session>"`.
- Exception: the **homepage** hero title is Calluna Regular (400) at 80% opacity, and its `<em>` accent words (plus the CTA's) are `--text-primary`, not gold. This was a deliberate choice (Oct 2026). Nav links are Calluna 12px in `--text-primary`; only the underline marks the active page, and hover turns them gold (`--accent`), desktop and mobile menu.
- **Eyebrows:** every `*eyebrow` class uses `font-size: var(--eyebrow-size)` (0.875rem = 14px) and `letter-spacing: var(--eyebrow-tracking)` (0.15em) from `tokens.css`. Change the token, not individual rules, and use the tokens on any new eyebrow.
- **Body paragraphs:** every body-copy paragraph (about, story/post body, pricing intro, package desc, add-ons, expect steps, CTA subs, "Always Included" list items) uses `var(--body-size)` (1rem = 16px) and `var(--body-leading)` (1.5) from `tokens.css`. Use them on any new paragraph style. Lead/intro statements (About, Your Adventure) keep their larger size but use 1.5 line-height. Package feature lists are 14px (0.875rem) with body leading, on purpose.
- UI text stays Inter: buttons, footer, form fields. `global.css` pins anything matching `[class*="eyebrow"]` or `[class*="__location"]` to Inter, so new eyebrow/location classes follow that naming to get it automatically.

## Hero Heights
- **Home** (`index.astro`): hero `65vh / min 560px`, copy centred. Below it, the **doors** (`.doors`, Nov 2026, spec v2 §3.2 replaced the stacked full-bleed previews): equal clickable cards Elopements / Family / My Adventures, `65vh / min 560px`, 2 or 3 across, stacked under 900px. The Family door appears only when Family's `navVisible` is true (always on previews, with a note).
- **All other pages**: `height: 50vh; min-height: 380px` — except `adventures/[slug].astro` which keeps `min-height: 520px`

## Image tile text (`tile__*` in `global.css`)
Clickable full-bleed image sections share one four-line text block, taken from the homepage "Your Adventure" section (Oct 2026):
- `tile__eyebrow`: Inter, 14px, gold, site-wide eyebrow tokens
- `tile__title`: Calluna 400, uppercase, `clamp(2.2rem, 6vw, 3rem)` (48px from ~800px wide)
- `tile__sub`: Calluna italic, 18px, line-height 1.2
- `tile__link`: Calluna, 12px, uppercase, grey. The `→` comes from `::after`, so don't put an arrow in the markup.

Used on the homepage doors and the Adventures and Blog list rows. Exception: three doors across shrink `tile__title` to `clamp(1.75rem, 2.6vw, 2.5rem)` (back to full size when stacked). Exception: on phones (≤768px) `blog.astro` shrinks its rows' tile text (eyebrow 12px, title 24px, sub 16px) because blog titles run long. Other tiles keep the shared sizes. New image tiles should use these classes, not their own type rules. The text-only prev/next story and post navs are not tiles.

## Nav Gradient (`src/components/Nav.astro`)
Multi-stop fade avoids the hard horizontal halo:
```css
background: linear-gradient(
  to bottom,
  rgba(14,14,13,0.75) 0%,
  rgba(14,14,13,0.50) 25%,
  rgba(14,14,13,0.22) 55%,
  rgba(14,14,13,0.05) 80%,
  transparent 100%
);
```
On phones (≤768px) the nav is solid `var(--bg)` from the first paint, and everywhere once scrolled (`.is-scrolled`). iOS Safari 26 keeps fixed headers below the status bar and fills that strip from the header's solid background-color. A gradient or rgba value isn't used, so the page shows through above the nav. Safari samples it at page load, so the phone rule must not wait for scroll. Don't make either state translucent again. The phone nav must also keep `pointer-events: auto`: Safari finds the bar by hit-testing the top edge, and the desktop's `pointer-events: none` made it hit the page instead (fixed Oct 12 2026). (`viewport-fit=cover` + safe-area padding was tried in Oct 2026 and didn't help.)

## Gallery Pattern (elopements + adventure detail pages)
Images distributed round-robin across 3 flex columns. Each item's `aspect-ratio` is set inline from its `orientation` field (`3/4` portrait, `4/3` landscape). Collapses to 2-per-row grid on mobile. Identical implementation in `elopements.astro` and `adventures/[slug].astro`.

**Lightbox** (`Base.astro`): the gallery opens it via `.g-img` clicks, desktop only (>600px). Other code calls `window.hpLightbox.open([{ src, title?, alt? }], index, { phones })`. Only the filmstrip passes `phones: true`; on phones the lightbox goes near full width with swipe and bottom arrows. Don't give non-gallery images the `.g-img` class, or they join the gallery's slideshow. The lightbox frame must stay `display: block`: as a flex column, WebKit (Safari, all iPhone browsers) sized it from the empty `<img>` and showed no photo (fixed Oct 12 2026).

## Highlights filmstrip (story + blog pages, Oct 2026)
- `src/components/HighlightsFilmstrip.astro`, placed right under the hero in `adventures/[slug].astro` and `blog/[slug].astro`, fed by `highlights` (max 7, renders nothing when empty).
- Side edges come from `--gutter` / `--max-w`, same as `.container`, so the strip lines up with the hero text, body text and gallery. Keep it that way.
- Uncropped frames at a shared height: desktop `clamp(260px, 40vw, 560px)`; phones (≤640px) 85vw ÷ the widest photo's ratio, strip edge to edge, smaller controls.
- Loops: frames render as copy · real · copy, and the script jumps silently from a copy to the real frame once scrolling settles. Copies are `aria-hidden`/`tabindex=-1`.
- Centred frame click opens the lightbox; side frame click centres it. Mouse drag, arrow keys (strip focus only), prev/next. No autoplay.
- Images: `imageInfo()` in `src/lib/resized-images.js` reads real dimensions with sharp and builds a srcset of `/_img/w{640,1080,1600,2200}/images/…`. `src/integrations/resized-images.mjs` serves those in dev and writes every `/_img/` URL found in the built HTML in `astro:build:generated`. Use `imageInfo()` for any new responsive `/images/…` photo.
- `sharp` comes with Astro and isn't in `package.json`. Adding it would be a new dependency.
- Spacing (Oct 12 2026, Design panel): 24px below the strip, story text `padding-block: 24px`, gallery 24px on top; blog `.post-body` 24px on top. Story and post text have no max-width, so they fill the container like the strip and gallery.

## About page layout (`about.astro`)
- No `section-rule` separators and no gaps: "The Work" and "How I Edit" (`about-feature`) sit back-to-back with `padding-block: 0`.
- Feature photos are full-bleed; their text aligns to the intro's container edge (`__content` has `max-width: var(--max-w)`, children capped at 580px).
- Intro grid is `2fr 3fr` (portrait 40%). The portrait stretches to the text height (min 425px) on desktop and stays 4:5 vertical, max 420px wide, on mobile.

## Git gotchas
- **Run `git pull` at the start of every session.** Keystatic CMS edits and work done from other machines commit straight to GitHub, so the local checkout is often weeks behind.
- Files with brackets (e.g. `[slug].astro`) can't be staged by path in zsh — use `git add -u` to stage all tracked modified files instead.
- If push is rejected (remote has new Keystatic commits), run `git pull --rebase` then `git push`.
- **Keystatic Save spinning forever** at the top usually means a stale tab that has been signed out. Reload `/keystatic` and sign in again before suspecting code.
- **Keystatic asks to "create a new branch" on Save** when `main` moved after the tab loaded (e.g. Claude pushed code meanwhile). The post lands on that branch, not live. Merge it into `main` (`git merge --no-edit origin/<branch>`, push, delete the branch). Reload `/keystatic` before editing to avoid it. If main also got a save of the same item meanwhile, the merge conflicts (add/add on re-uploaded images): keep the newest save's side for that item's files (`git checkout --theirs -- <files>`), as with `Montana` on Oct 12 2026.
- iCloud can create duplicate files like `src/pages/investment 2.astro`. Never commit them, because Astro turns any file in `src/pages/` into a page. Check `git status` for names ending in ` 2` and use `git add -u` or explicit paths, not `git add -A`. It duplicates brand-new files within days (Oct 2026: filmstrip code and highlight photos), so check after any session that adds files.
- `michaelhutcheon.com` 308-redirects to `www.`; use `curl -L` when checking the live site.
- **Dev server tangled** ("Invalid URL", "No cached compile metadata", Keystatic "Outdated Optimize Dep") after a branch switch or an `npm run build` alongside it: stop the preview server, `rm -rf node_modules.nosync/.vite`, restart. Stop the dev server before `npm run build`.
- **Curl to `/api/contact`** needs `-H "Origin: <same host>"` (Astro returns 403 otherwise). In zsh, a `$VAR` holding several flags doesn't word-split.
- **New Keystatic fields only reach the live CMS once merged.** To fill content for an unmerged branch, use local Keystatic on that branch and commit the content files.

## Nav visibility (CMS-driven)
Every page singleton except `homePage` has a `navVisible` checkbox ("Show in navigation", default `true`). `src/lib/nav.js` → `getNavLinks()` builds the header AND footer links (order: Elopements, Family, My Adventures, About, Blog, Contact) and drops any with `navVisible === false`; missing values count as visible. Contact is the button-style item. Blog is currently hidden. **Family is currently unlisted** (`navVisible: false`): that one flag also hides its homepage door, 404 link and sitemap entry and makes `/family` noindex. Ticking it launches Family everywhere.

## Adventure order (CMS-driven)
`adventuresPage.storyOrder` is a drag-to-reorder list of `relationship` fields in Keystatic (My Adventures). `getOrderedStories()` in `src/lib/adventures.js` returns stories in that order, then any unlisted ones alphabetically. Use it, not `reader.collections.adventures.list()`, wherever adventures are listed or linked prev/next (also the sitemap). It only returns **published** Stories: `published` checkbox (default on); drafts get no page, listing, prev/next or sitemap entry (Nov 2026).

## Pricing / packages (CMS-driven, `pricingPage` singleton)
- Packages, "Always Included" items and add-ons live in the **Packages (Elopements)** singleton (`pricingPage`) and render only on `elopements.astro` (via `PackageGrid` / `IncludedList`).
- `/investment` and `/pricing` 301 to `/elopements#packages` (`astro.config.mjs`); `investment.astro` and `pricing.astro` were deleted Nov 2026. `pricingPage`'s hero/nav fields are labelled "Unused" and kept only so its content file loads.
- `packages[].features` is a **multiline text string (one per line), not an array**. `PackageGrid` splits it; calling `.map` on it directly crashes the build.
- Loose ends: `pkg.featured` is checked but has no CMS field; `elopementsPage.pricingEyebrow/Title/Sub` and `pricingTiers` exist in the schema but aren't rendered.

## Site spec v2 systems (Nov 2026)
Spec: `~/Library/CloudStorage/Dropbox/Cowork OS/Areas/Creative/michaelhutcheon-site-spec-v2.md`. To-do list beside it: `michaelhutcheon-site-todo.md`.
- **Copy belongs to Michael.** Never write page copy; leave Keystatic fields empty. Empty slots render `<CopySlot label="…" />`, a dashed `[COPY]` marker shown only on dev and Vercel previews (`src/lib/copy-slot.js`), never in production.
- **Contact form:** `contact.astro` posts to `src/pages/api/contact.js` (`prerender = false`, Vercel function), which emails via Resend's HTTP API. Env vars in Vercel (Production + Preview): `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`. Env changes need a redeploy. Session-type values (`elopement, engagement, family, mini-session, other`) must match in both files; `?type=` pre-selects. Honeypot field `company`. Without a key in dev, the email is logged to the server console.
- **Site Settings** singleton (`content/settings.yaml`): public `email`, `instagramUrl`, `locationLine`. Read with `getSiteSettings()` (`src/lib/site.js`). `InstagramLink.astro` renders nothing until the URL is set.
- **Shared blocks** (Elopements + Family): `SessionSteps`, `PackageGrid`, `IncludedList`, `Faq` (`<details>`, FAQPage JSON-LD, unanswered questions hidden live), `Testimonials` (by slug, only with the `permission` box ticked). `Faq` and `Testimonials` take `divider` so empty sections never leave doubled `section-rule`s.
- **Testimonials** collection: first names, session type, quote, optional photo + alt, `permission`. Pages pick 1–3 (home 1–2) via relationship fields.
- **SEO:** `seoFields(dir)` adds `metaTitle`, `metaDescription`, `ogImage` to a singleton. `Base.astro` props `title`, `description`, `noindex`, `ogImage` (`/images/…` path, served as `/_img/w1600/…`; default homepage hero) → canonical (www, no trailing slash), `og:*`, `twitter:card`, plus `<slot name="head" />` (home's ProfessionalService JSON-LD). Always pass a fallback to the current text when adding SEO fields.
- **Sitemap / robots:** `src/pages/sitemap.xml.js` (no package; skips unlisted Family and draft Stories), `public/robots.txt`. `/sitemap-index.xml` 301s to it.
- **Alt text:** gallery items have optional `alt`; `galleryAlt()` in `src/lib/adventures.js` falls back to title, then "<page> — photo N". Gallery tiles are `role="img"` + `aria-label`, and the lightbox uses `data-lightbox-alt`. Portraits on Home and About are real `<img>`s with alt fields.
- **Filmstrip** is on Story and blog post pages only (removed from Elopements and Family, Nov 2026).

## CMS-driven Content (Keystatic `homePage` singleton)
- Hero image, eyebrow, title (`heroTitle`, see `<em>` convention above), subtitle, location tag, body text
- Door images: `elopementPreviewImage` / `familyPreviewImage` / `adventurePreviewImage`, single `img()` fields; door copy `elopements*`, `family*`, `adventures*` (Eyebrow/Title/Sub/Link)
- `testimonials` (max 2) for the strip above the CTA; SEO fields
- About portrait image + `aboutPortraitAlt`
- About headline + about body paragraph (`aboutHeadline`, `aboutBody` fields)
