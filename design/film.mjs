// Films the website's Mod for the box: node film.mjs, then python3 pack.py.
// Every mood starts the moment she changes into it. The box plays it once, then swings back and forth over the end.
import { chromium } from "playwright-core";
import { mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";

const here = new URL("./", import.meta.url).pathname, out = here + "film/";
const { build } = await import(createRequire(here + "../package.json").resolve("vite").replace("index.cjs", "dist/node/index.js"));
const only = process.argv[2]?.split(",");
const FPS = 12;
// mood: [frames, hand, seconds left out at the start]. She gets drowsy for DROWSY frames before she sleeps.
const DROWSY = 10;
const clips = {
  waiting: [34, "card", 0.1], curious: [15, "card", 0.1], happy: [24, "wave", 0.1], wink: [18, "wave", 0.1],
  sparkle: [18, "wave", 0.1], sorry: [16, "wave", 0.1], dizzy: [18, "wave", 0.1], asleep: [23, "wave", 0.05], petted: [13, "wave", 0.1], surprised: [10, "wave", 0.05], laughing: [13, "wave", 0.1],
  shy: [24, "wave", 0.1], smug: [16, "wave", 0.1], pout: [20, "wave", 0.1],
};
const bundle = await build({ logLevel: "silent", configFile: false, root: here + "..", build: { write: false, minify: false, lib: { entry: here + "../src/mod/puppet.ts", name: "M", formats: ["iife"] } } });
const code = bundle[0].output[0].code;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/brave", headless: true });
if (!only) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const jobs = Object.entries(clips).filter(([mood]) => !only || only.includes(mood));
await Promise.all([0, 1, 2].map(async () => {
  const page = await browser.newPage({ viewport: { width: 156, height: 150 }, deviceScaleFactor: 4 });
  for (let job; (job = jobs.shift());) {
    const [mood, [frames, hand, skip]] = job;
    await page.setContent(`<style>body{margin:0;overflow:hidden}#mod{width:156px;height:150px;overflow:hidden}.fx{display:none}</style><div id="mod"></div>`);
    await page.addScriptTag({ content: code });
    await page.evaluate(([mood, hand, skip]) => {
      let seed = 7;
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const go = (seconds) => { for (let t = 0; t < seconds; t += 0.05) she.run(0.05); };
      const she = (window.she = new M.Puppet(document.getElementById("mod"), { waiting: "happy", asleep: "surprised" }[mood] ?? "waiting", hand, false));
      document.querySelector("#mod svg").setAttribute("viewBox", "-74 -30 537 516");
      // Down to her waist, so her tail shows. It comes up a little, to be easier to press.
      const tail = document.querySelector("#mod .tail"), raised = document.createElementNS("http://www.w3.org/2000/svg", "g");
      raised.setAttribute("transform", "translate(-4 -9) rotate(6 108 468)");
      tail.replaceWith(raised);
      raised.append(tail);
      go(2.4);
      she.feel(mood === "asleep" ? "sleepy" : mood);
      if (mood === "petted") she.returnAt = 1e9;
      go(skip);
    }, [mood, hand, skip]);
    for (let i = 0; i < frames; i++) {
      await page.evaluate(([mood, i, step, drowsy]) => {
        if (mood === "asleep" && i === drowsy) she.feel(mood);
        if (mood === "petted") { she.hand.x = Math.sin(i * 1.0) * 0.8; she.hand.press = 1; }
        she.run(step / 1.0); she.draw();
      }, [mood, i, 1 / FPS, DROWSY]);
      await page.screenshot({ path: `${out}${mood}-${String(i).padStart(2, "0")}.png`, omitBackground: true });
    }
  }
}));
// The small things that float around her.
const bits = {
  heart: '<path d="M10 18.500C-3 9.500 -1 0 5 0C8 0 10 2 10 5C10 2 12 0 15 0C21 0 23 9.500 10 18.500Z" transform="translate(0 .7) scale(.98)" fill="#f48a94" stroke="#fffdfa" stroke-width="1.6"/>'.replaceAll(".500", ".5"),
  star: '<path d="M10 0C11.6 7 13 8.400 20 10C13 11.6 11.6 13 10 20C8.400 13 7 11.6 0 10C7 8.400 8.400 7 10 0Z" fill="#f7c94f"/>'.replaceAll("8.400", "8.4"),
  zed: '<path d="M3 3H16L4 17H17" fill="none" stroke="#a99bc4" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
};
const page = await browser.newPage({ viewport: { width: 20, height: 20 }, deviceScaleFactor: 4 });
for (const [name, drawing] of Object.entries(bits)) {
  await page.setContent(`<style>body{margin:0}</style><svg width="20" height="20" viewBox="0 0 20 20" style="display:block">${drawing}</svg>`);
  await page.screenshot({ path: `${out}bit-${name}.png`, omitBackground: true });
}
await browser.close();
