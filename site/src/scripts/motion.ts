// The landing page's motion: headings reveal line by line, and smooth
// scrolling on mouse and trackpad. Under reduced motion none of it runs.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduced && matchMedia("(hover: hover) and (pointer: fine)").matches) {
  // Lenis smooths the wheel only; touch keeps the browser's own scrolling.
  const lenis = new Lenis({ autoRaf: false });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

if (!reduced) {
  // Split only once the fonts are in, so lines break where they will stay.
  await document.fonts.ready;
  // If the fonts took so long that the headings already showed, leave them.
  const headings = document.documentElement.classList.contains("reveal")
    ? document.querySelectorAll<HTMLElement>("[data-reveal]")
    : [];
  for (const heading of headings) {
    SplitText.create(heading, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      onSplit: (split) => {
        return gsap.from(split.lines, {
          yPercent: 110,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.09,
          scrollTrigger: { trigger: heading, start: "top 88%", once: true },
        });
      },
    });
  }
}
// Headings stay hidden until split, so they don't flash before revealing.
document.documentElement.classList.remove("reveal");
