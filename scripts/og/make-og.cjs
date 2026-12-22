// Render public/og.png from the hero of a running build.
// Usage: `node scripts/og/make-og.cjs http://localhost:3000`
const { chromium } = require("playwright");
const path = require("node:path");

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
  await page.goto(`${process.argv[2]}/?qa`); // ?qa keeps the 3D at full quality without a GPU
  await page.addStyleTag({
    content: ".top, .dock { display: none !important } .stage { height: 100vh !important } .name { top: 14px !important } .lead { bottom: 40px !important; width: 330px !important } .lead-links, .lead .textbtn { display: none !important }",
  });
  await page.evaluate(() => (document.querySelector(".lead p").textContent = "I build web apps and the automation that runs behind them. I also edit video."));
  await page.waitForTimeout(1000);
  await page.mouse.move(600, 300); // the scene starts on the first input where there is no GPU
  await page.mouse.move(610, 300);
  await page.waitForTimeout(12000);
  await page.screenshot({ path: path.join(__dirname, "../../public/og.png") });
  await browser.close();
})();
