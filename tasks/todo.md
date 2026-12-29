# Review follow-up plan (2026-12-29)

Status: implemented and committed on 2026-12-29. Not deployed.

## 1. Updates

- [x] Upgrade `astro` 6.1.1 → 7.5.3 (see the pnpm note below).
- [x] Update `wrangler` 4.120.0 → 4.177.0.
- [x] Upgrade `@fontsource/roboto-mono` 5.2.8 → 6.0.1.
- [x] Re-run `pnpm audit`: 100 advisories (2 critical) → 9 (0 critical).
- [x] pnpm 10.30.1 → 12.31.0. `pnpm-workspace.yaml` now uses `allowBuilds`.
- [x] `astro` is on 7.5.3, not 7.5.4. pnpm 12 rejects packages published less than one day ago, and 7.5.4 was published on 2026-12-28. The built output is identical. Run `pnpm update astro` after 2026-12-30 to take 7.5.4.

## 2. Bugs

- [x] Theme flash: the `<head>` theme script is now `is:inline`.
- [x] Landing page: the "WebGL 2 required" fallback keeps the ENTER link.
- [x] Blog posts: added `.blog-post` styles for paragraphs, lists, code, quotes, rules and images.
- [x] Added `src/pages/404.astro` and `not_found_handling: "404-page"`.
- [x] Type check: fixed the 4 errors by simplifying the theme toggle script.

## 3. Simplify

- [x] Colour tokens use `color-scheme` + `light-dark()`.
- [x] Removed unused `.articles` CSS.
- [x] Removed the `pnpm` block from `package.json`. `pnpm-workspace.yaml` now also ignores `workerd`.
- [x] Blog: `getPublishedPosts()` in `src/lib/blog.ts`, used by both blog pages.
- [x] Landing page: `uCell` and `uGap` read from `state`.
- [ ] Not done: latin-only fonts. See the review below.

## 4. Tooling

- [x] Added `@astrojs/check` + `typescript@6` and `pnpm check`.
- [x] Updated `CLAUDE.md`.

## Not recommended

- Splitting the landing page script into modules. It is one self-contained file and works. The gain is small.

## Open questions

- Add `<meta name="description">` and Open Graph tags? Needs a site description from the owner.
- `/blog` is linked in the nav but shows no posts. Hide the link until the first post is published?
- Landing page version string is still `v1.2`. Bump it for the fallback fix?

## Second batch (2026-12-29)

- [x] Internal links use a trailing slash. `trailingSlash: "always"` in `astro.config.mjs`.
- [x] `public/_headers`: one-year cache for `/_astro/*`, plus `X-Content-Type-Options` and `Referrer-Policy`.
- [x] pnpm 12 (see section 1).

Still open from the second review: a CI workflow, `prefers-reduced-motion` on the landing page, meta description and Open Graph tags.

## Review

Verified with `pnpm check` (0 errors), `pnpm build` (4 pages), `pnpm wrangler deploy --dry-run`, `pnpm wrangler dev` (unknown URLs return the 404 page) and headless Chrome screenshots (home light and dark, theme toggle click, blog list, a test post, 404, landing grid, landing without WebGL).

Changes that were not in the plan:

- Astro 7 collapses template whitespace. That removed the line breaks in the landing page zoom message and the space before each nav separator. Both are now explicit in the markup, so the pages render as before.
- `astro.config.mjs` now sets `vite.build.cssTarget`. Without it the build ships `light-dark()` as-is, which Safari before 17.5 and Chrome before 123 do not support. With it the build generates a fallback. It also adds `-webkit-backdrop-filter`, so the zoom message blur now works in Safari 16.4 to 17.
- The theme toggle label (`DARK` / `LIGHT`) now comes from CSS, not from JS.
- Blog code blocks use the site font.

Plan items that changed:

- Latin-only fonts: skipped. Fontsource 6 dropped `.woff`, so the build already ships 12 font files, not 24. Browsers download only the subsets a page uses. Latin-only would make non-latin characters fall back to a system font.

Remaining audit findings: 9 advisories (2 high, 7 moderate) in `domutils` and `css-what`, both pulled in by `astro > svgo`. They are denial-of-service issues in build tooling. The fixed versions are new majors, so they need an upstream release.
