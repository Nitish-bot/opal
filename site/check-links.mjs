// Checks every link in the built site. Links to opalhq.xyz itself, such as
// canonical and share-image URLs, are checked against the build, not the live
// site, so a page added in a PR doesn't fail before it is deployed.
import { LinkChecker } from "linkinator";

const port = 5799;
const checker = new LinkChecker();
checker.on("statusCodeWarning", ({ url, status }) => {
  console.warn(`[${status}] ${url} (warning only)`);
});

const result = await checker.check({
  path: "dist",
  port,
  recurse: true,
  // Retries stay bounded: `retry` would follow every Retry-After without limit.
  retryErrors: true,
  // Some sites, Solana Explorer among them, rate-limit checkers with 429.
  statusCodes: { 429: "warn" },
  urlRewriteExpressions: [
    { pattern: /^https:\/\/opalhq\.xyz/, replacement: `http://127.0.0.1:${port}` },
    // Linkinator's server redirects /docs to localhost:port/docs/, and it only
    // crawls pages on the host it started from, 127.0.0.1.
    { pattern: new RegExp(`^http://localhost:${port}`), replacement: `http://127.0.0.1:${port}` },
  ],
});

const broken = result.links.filter((link) => link.state === "BROKEN");
for (const link of broken) {
  console.error(`[${link.status}] ${link.url}\n  on ${link.parent}`);
}
console.log(`${result.links.length} links checked, ${broken.length} broken.`);
process.exit(result.passed ? 0 : 1);
