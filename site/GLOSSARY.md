# Opal website

The words used to talk about opalhq.xyz: its landing page, docs, blog and contact page. Product words the program already has, such as **Question**, **Outcome**, **Answer**, **Reviewer**, **Integrator**, **Route**, **Step**, **Panel** and **Review**, are defined in the root [GLOSSARY.md](../GLOSSARY.md). So is the **Trusted attester**, the **Route** on which one address the Integrator names, the **Attester**, posts the Answer; the site calls it that, not "key". This file adds the product words the site uses ahead of the program, then the site's own words.

## Language

### Product words the site uses

**Vote**:
A **Step** in which a fixed list of **Voters** picks the **Outcome**. On its own it is also a **Route**.
_Avoid_: Poll, ballot, governance

**Voter**:
One address on a **Vote**'s list, which the **Integrator** sets.
_Avoid_: Member, delegate, juror

### Landing page

**Hero**, **Problem**, **Routes**, **Integrators**, **Beyond markets**, **Trust**, **Roadmap**, **FAQ**, **Close**, **Footer**:
The landing page's sections, in that order. A section's heading on the page may differ from its name here.
_Avoid_: How it works, pinned section, timeline

**Status line**:
The line in the **Hero** that says where Opal stands: live on Solana devnet.
_Avoid_: Badge, banner, announcement

**Example Question**:
The 2028 US presidential election Question, with Outcomes Alice, Bob, Carol and Other, used wherever the site shows a Question and always labelled as an example.
_Avoid_: Demo, sample market, mock

**Dark band**:
The **Integrators** section, the only landing-page section set on **Ink**.
_Avoid_: Dark mode, dark section, Dark theme

### Look

**Ink**:
The near-black that carries all text and interface. In the **Dark theme** it is the ground instead.
_Avoid_: Black, primary, foreground

**Dark theme**:
The docs' theme of paper text on an **Ink** ground, picked with a light and dark switch that follows the system theme until a visitor chooses a theme. Only the docs have it, and **Light** stays light in it.
_Avoid_: Dark mode, Dark band, night mode

**Light**:
The opal spectrum (cyan, sky, lilac, pink, peach) as one fixed gradient. It appears only as light, in the **Prism**, the **Beam**, the code block's top edge in the **Dark band**, hover and focus, and is never a flat fill or a text colour.
_Avoid_: Brand colour, accent, rainbow

**Prism**:
The one live WebGL visual, in the **Hero**. Questions arrive at uneven intervals, in runs, pairs and singles with pauses between, each a pulse of Ink: the **Beam**. A slab of dichroic glass catches each one; every **Route** it could take glows for a moment, then the slab launches it onto one, which lights in its band of **Light**. A second slab catches it and lets it go as one colour: the **Answer**. At rest the Routes are hairlines of Ink; they light only while a Question passes. Successive Questions take different Routes. It shows that a Question can take any of several Routes, not how any one Route works, so it names none.
_Avoid_: Stone, gem, crystal, orb, scene

**Beam**:
A pulse that enters the **Prism** as a **Question**, Ink while every **Outcome** is still possible, and leaves as one colour: the **Answer**.
_Avoid_: Ray, laser, signal

**Bead**:
A small ring of Ink on one of the **Prism**'s **Routes**, where a **Step** shows. It fills with the Route's colour as a Question reaches it, then fades. Lines carry one, two or three, because Routes have different numbers of Steps. **Routes** draws each live Route the same way, and fills its Beads with **Light** when the visitor hovers over it.
_Avoid_: Pane, Facet, node, block

**Still**:
One frame that stands in for moving artwork. The **Prism**'s shows several requests on different Routes, drawn once for visitors who prefer reduced motion. The **Routes mark**'s is its resting pose, shown while it loads, if playback fails and under reduced motion.
_Avoid_: Poster, snapshot

**Routes mark**:
The prerendered glass drops beside **Routes** that move apart and join into the mark. It plays once while at least half of it is in view, pauses when it leaves and rests on its last frame, which matches its **Still**. Scrolling never drives it.
_Avoid_: Metaballs, logo animation, scroll animation

**Wordmark**:
The glass render of the word Opal, without the mark or any page text, set large and pale behind the **Footer**. It stays still.
_Avoid_: Logo, footer image

**Artwork review**:
The page at `/artwork/` where designers judge the **Routes mark** and the **Wordmark** in a browser. It is left out of the navigation, the sitemap and search engines.
_Avoid_: Demo page, playground

**Stand-in**:
The CSS gradient of **Light** shown where the **Prism** can't run.
_Avoid_: Fallback, placeholder

### Contact page

**Channel**:
One way to reach the team, shown as a card on the Contact page.
_Avoid_: Social, link, contact method
