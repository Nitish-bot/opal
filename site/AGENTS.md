# Opal website: agent guide

The website for opalhq.xyz: an Astro site with a landing page, docs at `/docs`, a blog at `/blog` and a Contact page at `/contact`.

## Tickets and words

Start from the ticket you were given: read it, and if it is a sub-issue, read its parent spec too. A task may have no spec. The program's specs don't apply here.

[`GLOSSARY.md`](GLOSSARY.md) in this folder holds the site's words. Use them as written, and avoid the words it lists under _Avoid_. Product words the program already has, such as Question and Answer, are defined in the root [`GLOSSARY.md`](../GLOSSARY.md). When a change alters a decision, update the ticket's spec if it has one, or this folder's glossary, in the same PR.

## Rules

- **Ink and Light.** All text and interface is Ink. Light is the opal spectrum, whose five colours are in `src/styles/tokens.css`. It appears only as light: in the Prism, the Beam, the code block's top edge in the Dark band, hover and focus. It is never a flat fill or a text colour.
- **The Dark theme.** Only the docs have one: paper text on an Ink ground, picked with a light and dark switch that follows the system theme until the visitor chooses a theme. Light stays light there too, never a fill or a text colour.
- **Type.** Use Basic Sans (`--font-display`) for headings, navigation and controls. The [Adobe kit](https://use.typekit.net/dxs8xrg.css) is the only exception to self-hosting. Load it in both `Base.astro` and Starlight's head. Use 600 for buttons and navigation and 700 for headings. The kit has no 500. Self-host Alegreya Sans (`--font-body`) for prose and Geist Mono (`--font-mono`) for code, handles and small technical labels through Fontsource in `src/styles/tokens.css`.
- **Icons.** Use [Hugeicons Free Stroke](https://github.com/hugeicons/hugeicons/blob/main/README.md) from `@hugeicons/core-free-icons`. Keep its [MIT notice](public/hugeicons-license.txt) in the build. Register path-only icons in `src/lib/icons.ts` and use `<StrokeIcon name="book" />` beside a label. The 24-unit viewBox and 1.5 stroke scale with the text and inherit its colour. Icons are decorative. Give an icon-only link or button its own accessible name. Use this package exclusively across the website and docs, including X, Telegram and GitHub. The Vite plugin routes Starlight icons through the same renderer. CSS masks come from `src/pages/icons/[name].svg.ts`. Check keyboard focus, press and single-tap activation with reduced motion and in both docs themes.
- **Defined terms.** Write them in lowercase on the landing page and the blog. Capitalise them in the docs.
- **Positioning.** Opal is "a programmable resolution engine for markets on Solana". Don't make the site sound markets-only: an Integrator can also be a DAO or an awards site.
- **Brand assets.** Ask the design team for them instead of making them up. Their earlier mockup, opal-mockup.vercel.app, has a logo in `assets/logo.svg`, a mark of joined drops beside an italic "Opal", and a 3D glass render of the wordmark in `assets/footer-opal.webp`. The site uses neither yet: the nav and footer set "Opal" in Basic Sans, and `public/favicon.svg` is a placeholder ring.
- **Claims.** Never call Opal an oracle. Never say "audited" until an audit report exists. Never mention a bonded, dispute-and-token-vote route, and never suggest Integrators can compose their own Routes.
- **Docs follow the program.** The docs describe only what the program does. A program PR that changes how Integrators use Opal updates the docs and landing page in the same PR.
- **Motion.** The page scrolls normally and nothing is pinned or scrubbed. Under reduced motion nothing moves: the Prism and the Routes mark show their Stills, with no smooth scrolling.
- **Routes.** The section explains that the Integrator chooses a Route per Question, says more Routes are coming, and describes each live Route in a line, with a Bead for each of its Steps. Routes not yet in the program, such as asset price, appear dashed and marked as coming. It shows no Question's states: Pending, Answered and Resolved belong in the docs.
- **One scene.** The Prism is the only WebGL scene on the site.
- **Privacy.** No cookies and no consent banner.
- **Every page** has a title, a description and a share image. Build pages on `src/layouts/Base.astro`, which also gives them the nav, the skip link and the Footer. The docs are the exception: Starlight lays them out, with the shared nav links from `src/components/nav-links.ts` in its header and no Footer, and each docs page sets its title and description in its frontmatter, with the share image from `astro.config.mjs`. A review page kept off the public site, like the Artwork review, passes `noindex` to `Base.astro` and is filtered out of the sitemap in `astro.config.mjs`.

## The Prism

The founder judged four prototypes for the Hero's visual and chose light through glass (#64), now the Prism. It shows that a Question can take any of several Routes before it becomes an Answer. It doesn't draw or name any one Route: that is Routes' job, in words and a line of Beads for each.

- It plays by its own clock, never by scroll position: Questions arriving at uneven intervals, in runs, pairs and singles with pauses between, never in a pattern you can count, each on a different Route from the one before. On first showing it draws itself in, in about a second: the lines run out from the left, the slabs rise from the axis, and one glint runs down the glass as they settle, before the first Question sets off.
- At rest it is a diagram in Ink hairlines, with no labels: the headline beside it says what it is. Colour means a Question is there: a Route and its Beads light only as one passes, then fade. While a Question is held in the first slab every Route glows briefly at its start, then only the one it takes carries it on.
- Questions come in as Ink and leave as one colour of Light, deepened enough to read on white.
- Questions never move at a constant speed. The first slab catches each one and launches it, it crosses fast, and the second slab brakes it hard and lets it go at an easy pace, as its Answer. Its speed is set by where it is, and its streak runs back to where its head was a moment before, so it stretches in flight and gathers to a point in the glass.
- Its two slabs are thick dichroic glass, standing straight and seen from between them, so each shows its inner side. Against white, dichroic glass shows the colour it lets through, and the colour it reflects only at glancing angles, so: the face is all but clear, tinted faintly; the bevels round it darken where they turn away, take the reflected colour and catch the light along the top; the side shows the film edge-on at its most saturated. The glass shifts the line seen through it, as a slab does, and squeezes it into the bevels, split into colours. Its far face shows faintly through its near one. It casts a soft shadow, and a seam of the colour it lets through on the page beyond it. A Question passing lights it from inside, and the light runs along the glass to its ends. Its film's colours pool, drift and turn with the pointer.
- Lines keep their weight in CSS pixels at any density. It draws at the screen's own pixel ratio, up to three, within about two million pixels a frame.
- Its canvas sits in the page and scrolls with it. A canvas fixed over the viewport and moved to follow an element lags native scrolling and jitters on a fast scroll, so don't bring one back.
- It draws only while on screen, and its shader is raw WebGL 2: no three.js.

## Hosting

Cloudflare Workers serves the built site, as `wrangler.jsonc` sets out. `.github/workflows/site-ci.yml` builds the site and checks its links on every PR commit, and keeps the built files for a day. `.github/workflows/site-cd.yml` deploys `main` to opalhq.xyz on every push. `.github/workflows/site-preview.yml` runs after Site CI passes on a PR and uploads those built files as the PR's preview, linked in a comment. GitHub gives a PR from a fork no secrets, so Site CI builds without them, and Site Preview, which runs `main`'s copy of itself with the secrets, runs none of the PR's code. A PR gets a preview only if its author is an owner, member or collaborator of `jewl-labs/opal`. Deploys and previews need two repository secrets, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

A page wanted "at opalhq.xyz/x" means an Astro page at `/x` that shows up in the build and passes the link check: this workflow deploys it. Don't deploy by hand or ask for Cloudflare access unless someone asks for a live link.

## Dependencies

The site uses npm with `package-lock.json`, not pnpm or Bun. Pin every dependency exactly (`npm install --save-exact`), at the newest patch of the minor before the latest. Three take the latest minor, still pinned exactly: `wrangler`, because older minors bring in a `ws` that `npm audit` flags, `@astrojs/sitemap`, because older minors bring in a `zod` that `npm audit` flags, and `@astrojs/rss`, because older minors don't escape feed fields ([GHSA-8j5q-mfj2-5q9q](https://github.com/advisories/GHSA-8j5q-mfj2-5q9q)).

## Checks

Every PR runs the same workflow, which builds the whole site and checks every link in it. Run the same thing locally before pushing:

```bash
npm install
npm run build
npm run links
```

There are no unit tests and, for now, no end-to-end tests. The built site is the one test target, and every PR is reviewed by eye on its preview link. Check headings, prose, controls and code at phone and desktop widths on the landing page, Blog, Contact and both docs themes.
