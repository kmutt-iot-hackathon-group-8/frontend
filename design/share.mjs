// Draws the icons and the picture shown when someone shares a link: node share.mjs
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";

const here = new URL("./", import.meta.url).pathname, site = here + "../";
const drawing = readFileSync(site + "src/mod/drawing.js", "utf8").replace(/^export \{.*$/m, "");
const fonts = site + "node_modules/@fontsource/mitr/files/";
const face = (weight) => `@font-face{font-family:Mitr;font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(`${fonts}mitr-latin-${weight}-normal.woff2`).toString("base64")})}`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/brave", headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(`<style>${face(500)}${face(400)}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#cbeee2;font-family:Mitr;color:#4a272b;position:relative;overflow:hidden}
  #floor{position:absolute;inset:auto 0 0;height:72px;background:#f4d9b8;border-top:4px solid #ad5f5c}
  #words{position:absolute;left:80px;top:150px;width:600px}b{font-weight:500;font-size:88px;line-height:1.08;display:block}p{font-size:36px;margin-top:28px;color:#79504f}
  #mod{position:absolute;right:50px;bottom:70px;width:500px;height:529px}#mod svg{width:100%;height:100%;display:block;overflow:visible}</style>
  <div id="shared"></div><div id="words"><b>One card for every event</b><p>ModTap. Tap in at the door.</p></div><div id="mod"></div><div id="floor"></div>
  <script>window.MOVE = true;\n${drawing}\nshared.innerHTML = blends; document.getElementById("mod").innerHTML = mod("happy", { hand: "card", ground: false });</script>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: site + "public/share.png" });
await page.evaluate(() => { document.body.innerHTML = `<div>${blends}</div><div id="mod" style="position:absolute;left:0;top:80px;width:976px;height:1032px">${mod("waiting", { hand: "card", ground: false })}</div>`; document.querySelector(".arm").remove(); document.body.style.cssText = "width:976px;height:1112px;background:none"; });
await page.setViewportSize({ width: 976, height: 1112 });
await page.screenshot({ path: here + "head.png", omitBackground: true, clip: { x: 65, y: 0, width: 860, height: 860 } });
await browser.close();
// A mint circle keeps the icon readable on any browser tab.
const round = ["-size", "860x860", "xc:none", "-fill", "#cbeee2", "-draw", "circle 430,430 430,2", here + "head.png", "-composite", "(", "-size", "860x860", "xc:none", "-fill", "white", "-draw", "circle 430,430 430,2", ")", "-compose", "DstIn", "-composite"];
execFileSync("magick", [...round, "-resize", "192x192", "-depth", "8", site + "public/icon.png"]);
execFileSync("magick", [...round, "-resize", "112x112", site + "src/assets/mod-head.webp"]);
rmSync(here + "head.png");
