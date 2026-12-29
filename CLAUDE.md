# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The source for https://notyce.systems. It is a static Astro 7 site with no client framework and no server code.

## Commands

Use pnpm 12. The version is pinned in `package.json` (`packageManager`). Change it with `pnpm self-update <version>`.

```sh
pnpm dev       # dev server
pnpm build     # static build into dist/
pnpm check     # astro check (type check of .astro and .ts files)
pnpm preview   # serve dist/ locally
pnpm deploy    # astro build && wrangler deploy (publishes the live site)
```

The project has no tests, no linter and no formatter. `pnpm check` and `pnpm build` are the only automated checks. `pnpm deploy` publishes to production, so run it only when asked. A push to `main` also publishes to production (see Deployment).

- `astro check` does not support TypeScript 7 yet. Keep `typescript` on 6.x until it does.
- In a non-interactive shell, `astro dev` starts in the background and returns. Stop it with `pnpm astro dev stop`.
- `pnpm wrangler dev` serves `dist/` in the local Cloudflare runtime. Use it to test redirects and the 404 page.
- `pnpm deploy` runs the `deploy` script only in pnpm 12. Older pnpm versions run a built-in command with that name.
- pnpm 12 rejects packages published less than one day ago (`minimumReleaseAge`). If an install fails for that reason, use the previous release. Do not turn the check off.
- `allowBuilds` in `pnpm-workspace.yaml` tells pnpm not to run dependency build scripts. The build works without them. pnpm 12 fails on a dependency build script that is not listed there.

## Deployment

`wrangler.jsonc` uploads `dist/` as Cloudflare Workers static assets. There is no Worker script and no Astro adapter. Every page must be prerendered. Unknown URLs get `src/pages/404.astro` (`not_found_handling: "404-page"`).

Cloudflare Workers Builds is connected to the GitHub repository. It builds and deploys on every push. The settings live in the Cloudflare dashboard (Worker `notyce-systems` → Settings → Builds), not in this repository.

- A push to `main` runs `pnpm run build`, then `npx wrangler deploy`. This publishes the live site within about one minute.
- A push to any other branch runs `pnpm run build`, then `npx wrangler versions upload`. This uploads a preview version. The live site does not change.

The Cloudflare build does not run `pnpm check`. Run `pnpm check` and `pnpm build` locally before a merge to `main`. `pnpm deploy` does the same as a push to `main`, from the local working tree.

Cloudflare serves each page at `/path/` and answers `/path` with a 307 redirect. Write internal links with the trailing slash (`/home/`, `/blog/<slug>/`). `trailingSlash: "always"` makes the dev server return 404 for a link without it.

`public/_headers` sets response headers: a one-year cache for the hashed files in `/_astro/`, and two security headers for all responses. There is no Content-Security-Policy, because the pages use inline scripts and styles.

`vite.build.cssTarget` in `astro.config.mjs` lists the oldest supported browsers. The build adds vendor prefixes and a `light-dark()` fallback for them. The dev server does not.

## Astro 7 whitespace

Astro 7 removes whitespace and line breaks between elements in templates (`compressHTML: 'jsx'`). Write `{" "}` where a space between inline elements matters. Put text with line breaks in a string expression. The nav in `Base.astro` and `#zoomMsg` in `index.astro` both depend on this.

## Architecture

The site has two separate visual systems. They share no markup, styles or scripts.

### Landing page (`/`)

`src/pages/index.astro` is a complete HTML document. It does not use the `Base` layout or `global.css`. It is always dark. All CSS and JS are inline, and the script uses `is:inline`, so Astro does not bundle or type-check it.

How the WebGL 2 grid works:

- One full-screen quad. The fragment shader draws the infinite grid procedurally from `gl_FragCoord`. It hashes each cell coordinate to get a pulse phase. The pulse is the only animation, and it needs no CPU-side state.
- Each page load randomly picks squares or circles for the cells (`SHAPE`).
- `frame()` runs on every animation frame but draws only when needed. While idle it draws 30 times per second, because one pulse takes 4.2 seconds. During a zoom it draws every frame. Set `needsDraw = true` after any change that the loop cannot detect, such as a resize.
- With `prefers-reduced-motion: reduce`, the pulse is frozen (`uTime` is 0) and the page draws only for a zoom or a resize.
- `initGL()` builds all GL state. It runs again on `webglcontextrestored`, so keep every piece of GL setup inside it.
- Zoom uses a target state and a smoothed state (`targetScale`/`scale`, `targetOrigin*`/`origin*`). Wheel input adds zoom velocity with inertia. Touch pinch and Safari `gesture*` events set the target directly. On iOS both fire, so the gesture handlers do nothing while `pinch.active` is true.
- `#zoomMsg` fades in between scale 6 and `maxScale` (8). Its second line is the landing page version as ASCII hex bytes (`76 31 2E 33` = `v1.3`). Past commits bump it when landing page behaviour changes.

### Content pages (`/home`, `/blog`, `/blog/<slug>`)

These pages use `src/layouts/Base.astro`. The layout provides the nav (`navLinks` array), the theme toggle, Roboto Mono and `src/styles/global.css`.

Theme:

- An `is:inline` script in `<head>` sets `data-theme` on `<html>` before first paint. It reads `localStorage.theme`, then falls back to `prefers-color-scheme`. It must stay `is:inline`: Astro turns a plain `<script>` into a deferred module, which causes a flash of the wrong theme.
- `global.css` defines each colour token once with `light-dark(light, dark)`. `color-scheme` on `<html>` selects the value. `data-theme` overrides the system preference.
- The toggle button has no text in the markup. CSS sets its label (`DARK` or `LIGHT`) from `data-theme`.

Blog:

- `src/content.config.ts` defines the `blog` collection. It loads `src/data/blog/**/*.md`.
- Frontmatter: `date` and `title` are required. `description` and `draft` are optional.
- The URL slug is the entry `id`, which is the file name without `.md`. Name files `YYYY-MM-DD-title.md`.
- `getPublishedPosts()` in `src/lib/blog.ts` removes `draft: true` posts and sorts newest first. Both blog pages use it. Do not call `getCollection("blog")` directly in a page.
- `.blog-post` rules in `global.css` style the rendered Markdown. The CSS reset removes all default margins and list markers, so new Markdown elements need a rule there.
- Dates are formatted in UTC so that a date-only frontmatter value does not shift by a day.

## Conventions

Commits use Conventional Commits with a scope, for example `feat(landing): ...` and `chore(deploy): ...`.
