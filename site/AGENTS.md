# Opal website: agent guide

The website for opalhq.xyz: an Astro site with a landing page, docs at `/docs`, a blog at `/blog` and a Contact page at `/contact`.

## Spec and words

[jewl-labs/opal#60](https://github.com/jewl-labs/opal/issues/60) specifies the site, and its sub-issues are the tickets. Read #60 and the ticket before starting work. The program's spec, #33, doesn't apply here.

[`GLOSSARY.md`](GLOSSARY.md) in this folder holds the site's words. Use them as written, and avoid the words it lists under _Avoid_. Product words the program already has, such as Question and Answer, are defined in the root [`GLOSSARY.md`](../GLOSSARY.md). When a change alters a decision, update #60 or this folder's glossary in the same PR.

## Rules

- **Ink and Light.** All text and interface is Ink. Light is the opal spectrum, whose five colours are in `src/styles/global.css`. It appears only as light: in the Prism, the Beam, the code block's top edge in the Dark band, hover and focus. It is never a flat fill or a text colour.
- **Type.** Fonts load from the site itself, never from a third party. Figtree stands in for Basic Sans through `--font-display`, so changing that one variable swaps the face. Geist Mono is for small labels and code.
- **Defined terms.** Write them in lowercase on the landing page and the blog. Capitalise them in the docs and on the Question card.
- **Claims.** Never call Opal an oracle. Never say "audited" until an audit report exists. Never mention a bonded, dispute-and-token-vote route, and never suggest Integrators can compose their own Routes.
- **Docs follow the program.** The docs describe only what the program does. A program PR that changes how Integrators use Opal updates the docs and landing page in the same PR.
- **Motion.** The page scrolls normally. The only pinned section is Routes. Under reduced motion nothing moves: the Prism becomes the Still, with no smooth scrolling or scrubbing.
- **One scene.** The Prism is the only WebGL scene on the site.
- **Privacy.** No cookies and no consent banner.
- **Every page** has a title, a description and a share image. Build pages on `src/layouts/Base.astro`, which also gives them the nav, the skip link and the Footer.

## The Prism

The founder judged four prototypes for the Hero's visual and chose light through glass (#64), now the Prism. It shows that a Question can take any of several Routes before it becomes an Answer. It doesn't draw or name any one Route: that is Routes' job, in words and the Question card.

- It plays by its own clock, never by scroll position: a steady stream of Questions, each on a different Route from the one before, with no pause and no moment where every Route is lit at once. On first showing it draws itself in, lines from the left and then the slabs, before the first Question sets off.
- At rest it is a diagram in Ink hairlines, with small mono labels, Question and Answer. Colour means a Question is there: a Route and its Beads light only as one passes, then fade. As a Question enters the glass every Route glows briefly at its start, then only the one it takes carries it on.
- Questions come in as Ink and leave as one colour of Light, deepened enough to read on white.
- Its two slabs are dichroic glass, standing straight: a clear face under a thin film whose colours pool and shift unevenly and turn with the pointer, and a side that shows the film edge-on, so the slab reads on white whatever colour its face has turned. A Question crossing glows softly only where it passes.
- Questions never move at a constant speed: they ease a little through each slab and pick up speed between, and their tails stretch and gather with their speed.
- Its canvas sits in the page and scrolls with it. A canvas fixed over the viewport and moved to follow an element lags native scrolling and jitters on a fast scroll, so don't bring one back.
- It draws only while on screen, and its shader is raw WebGL 2: no three.js.

## Hosting

Cloudflare Workers serves the built site, as `wrangler.jsonc` sets out. `.github/workflows/site-ci.yml` builds the site and checks its links on every PR commit. `.github/workflows/site-cd.yml` ships it: a push to `main` deploys to opalhq.xyz, and a PR gets a preview link in a comment. It needs two repository secrets, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

Push site branches to `jewl-labs/opal`, not to a fork: GitHub gives a fork's PR no secrets, so it gets no preview.

## Checks

Every PR runs the same workflow, which builds the whole site and checks every link in it. Run the same thing locally before pushing:

```bash
npm install
npm run build
npm run links
```

There are no unit tests and, for now, no end-to-end tests. The built site is the one test target, and every PR is reviewed by eye on its preview link.

Before opening a PR that changes what a page looks like or says, run the design skill's checks (`taste-skill:design-taste-frontend`) on the built page, passing `--root dist`:

- **Copy:** `copy-lint.mjs`.
- **Layout at every width:** `assets/layout/check.mjs` and `consistency.mjs`, at 1440, 1024, 820, 768 and 390.
- **Accessibility:** focus, the skip link, names and contrast, as `consistency.mjs` reports them.
- **Speed:** `perf.mjs`.

Read the screenshots too, and fix what they show. Where the skill and #60 disagree, #60 wins. The skill's dealt palettes, heroes, photographs and its ban on violet don't apply: the look is Ink and Light, and Light includes lilac.
