// One-off: render scripts/og/og.html to public/og.png with Playwright.
// Usage: `node scripts/og/make-og.cjs`.
const { chromium } = require("playwright");
const path = require("node:path");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto("file://" + path.join(__dirname, "og.html"), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(__dirname, "../../public/og.png") });
  await browser.close();
})();
