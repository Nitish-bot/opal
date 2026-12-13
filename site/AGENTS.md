# Opal website: agent guide

The website for opalhq.xyz: an Astro site with a landing page, docs at `/docs`, a blog at `/blog` and a Contact page at `/contact`.

## Tickets and words

Start from the ticket you were given: read it, and if it is a sub-issue, read its parent spec too. A task may have no spec. The program's specs don't apply here.

[`GLOSSARY.md`](GLOSSARY.md) in this folder holds the site's words. Use them as written, and avoid the words it lists under _Avoid_. Product words the program already has, such as Question and Answer, are defined in the root [`GLOSSARY.md`](../GLOSSARY.md). When a change alters a decision, update the ticket's spec if it has one, or this folder's glossary, in the same PR.

## Rules

- **Ink and Light.** Use Ink for text and controls, with light blue for Contact buttons and pale lilac for docs buttons. Light is the opal spectrum, whose five colours are in `src/styles/tokens.css`. It appears only as light: in the Hero artwork, glass reflections, the code block's top edge in the Dark band, hover and focus. It is never a flat fill or a text colour.
- **The Dark theme.** Only the docs have one: paper text on an Ink ground, picked with a light and dark switch that follows the system theme until the visitor chooses a theme. Light stays light there too, never a fill or a text colour.
- **Type.** Use Basic Sans (`--font-display`) for headings, navigation and controls. The [Adobe kit](https://use.typekit.net/dxs8xrg.css) is the only exception to self-hosting. Load it in both `Base.astro` and Starlight's head. Use 600 for buttons and navigation and 700 for headings. The kit has no 500. Self-host Alegreya Sans (`--font-body`) for prose and Geist Mono (`--font-mono`) for code, handles and small technical labels through Fontsource in `src/styles/tokens.css`.
- **Icons.** Use [Hugeicons Free Stroke](https://github.com/hugeicons/hugeicons/blob/main/README.md) from `@hugeicons/core-free-icons`. Keep its [MIT notice](public/hugeicons-license.txt) in the build. Register path-only icons in `src/lib/icons.ts` and use `<StrokeIcon name="book" />` beside a label. The 24-unit viewBox and 1.5 stroke scale with the text and inherit its colour. Icons are decorative. Give an icon-only link or button its own accessible name. Use this package exclusively across the website and docs, including X, Telegram and GitHub. The Vite plugin routes Starlight icons through the same renderer. CSS masks come from `src/pages/icons/[name].svg.ts`. Check keyboard focus, press and single-tap activation with reduced motion and in both docs themes.
- **Defined terms.** Write them in lowercase on the landing page and the blog. Capitalise them in the docs.
- **Positioning.** Opal is "a programmable resolution engine for markets on Solana". For now the site targets prediction and other markets: write for market founders, and leave DAOs, awards sites and other uses to the FAQ.
- **Brand assets.** Use the design team's [logo](public/opal.svg) from opal-mockup.vercel.app/assets/logo.svg and [Hero artwork](public/hero.webp) extracted from page 1 of the design study. Ask the team for new assets.
- **Claims.** Never call Opal an oracle. Never say "audited" until an audit report exists. Never mention a bonded, dispute-and-token-vote route, and never suggest Integrators can compose their own Routes.
- **Docs follow the program.** The docs describe only what the program does. A program PR that changes how Integrators use Opal updates the docs and landing page in the same PR.
- **Motion.** The page scrolls normally and nothing is pinned or scrubbed. Under reduced motion nothing moves: the Routes mark shows its Still, feedback stays static and scrolling stays native.
- **Routes.** The section explains that the Integrator chooses a Route per Question, says more Routes are coming, and describes each live Route in a line, with a Bead for each of its Steps. Routes not yet in the program, such as asset price, appear dashed and marked as coming. It shows no Question's states: Pending, Answered and Resolved belong in the docs.
- **Privacy.** No cookies and no consent banner.
- **Every page** has a title, a description and a share image. Build pages on `src/layouts/Base.astro`, which also gives them the nav, the skip link and the Footer: the full Footer with the Founder's note on the landing page, and the Quiet Footer everywhere else. The docs are the exception: Starlight lays them out, with the shared nav links from `src/components/nav-links.ts` in its header and no Footer, and each docs page sets its title and description in its frontmatter, with the share image from `astro.config.mjs`. A review page kept off the public site, like the Artwork review, passes `noindex` to `Base.astro` and is filtered out of the sitemap in `astro.config.mjs`.

## Header and Hero

Keep Blog and Docs visible beside a single primary action, Contact us, linking to Contact. Keep one translucent surface with Ink lettering and faint edge reflections. Let the page show through the blur without switching colours on scroll. Keep navigation and buttons free of hover underlines. Keep inline links underlined and keyboard focus visible. On phones keep a 44px tap target around the smaller Contact us pill. Check it with blur disabled too. Keep the logo and Footer wordmark static. Check that the focus ring stays visible and a single tap goes home. The docs are the exception: to keep them minimal and readable, their header shows the same links as plain text, with no Contact us pill.

Keep the devnet Explorer link above the two-line heading and explain the builder's choice just below. Leave actions in the header. Place the static joined drops above the copy on phones and to its upper right on wider screens. Reserve their space before the image loads. Check both layouts with the Adobe kit blocked.

## FAQs, Footer and Contact

Keep the FAQs as native disclosures on the Dark band, separated by hairlines only, with no cards or joined shapes. Check every answer against the docs whenever the program changes, especially the Fee, Void, and when a posted Answer is final. Name Routes not yet in the program as planned. Don't change the Founder's note without Nitish's approval. Keep text over the Wordmark at full Ink contrast. Put Telegram and email first, in `src/components/channels.ts`, which Contact and the Footer share. A button that shows a Channel's handle, like the Footer's direct Channels, sets it in Geist Mono at 400: the one exception to Basic Sans 600 on buttons. Channels and FAQs respond to focus and press, never hover.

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
