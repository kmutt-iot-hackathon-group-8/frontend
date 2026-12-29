# Tech debt

## The card page has no browser test in the repo
- Added: 2026-12-29
- Where: src/pages/CardLink.tsx, src/components/Step.tsx
- What was skipped: a browser test that lives here and runs on every push. The page was checked once, by a script kept outside the repo.
- Why: the repo only tests `src/lib` so far, and has no browser tests
- Risk: a later change can break the page a card's link opens, and nobody notices until someone taps a card
- Fix: add Playwright here, write the walk as a test (sign up from the link, confirm, the card is linked, another account can't take it), and start the API on a test database in the push check

## Cloudflare's analytics script is blocked on the live site
- Added: 2026-12-29
- Where: public/_headers (Content-Security-Policy), and Web Analytics in the Cloudflare dashboard
- What was skipped: deciding whether the site should have analytics. Cloudflare adds its script, and the site's own rules block it.
- Why: seen while checking the speed work, and it was there before
- Risk: an error in the browser console, and no visit numbers
- Fix: turn Web Analytics off for modtap.oakar.dev, or allow static.cloudflareinsights.com in the policy and say so on the privacy page

## The speed work hasn't been tried on a real phone
- Added: 2026-12-29
- Where: the whole site, mostly src/index.css (scroll and page motion) and src/components/Mod.tsx
- What was skipped: a run on a real iPhone and Android phone. It was measured and clicked through in a headless browser on a laptop with a slowed processor.
- Why: no phone can be driven from here
- Risk: scrolling or Mod could feel different on a cheap phone, and older iPhones skip the scroll and page motion
- Fix: open the site on both after it's online and scroll, tap the demo card and move between pages

## The main script is still large for a phone
- Added: 2026-12-29
- Where: src/main.tsx, src/router.tsx
- What was skipped: getting the first script (about 136 KB compressed) smaller, for example by loading sonner and the dialogs' code later
- Why: what's left is mostly React and the router
- Risk: on a slow phone the loading screen shows for about 1.5 seconds
- Fix: build with a bundle report and move what the front page doesn't need out of the first script

## Mod keeps a slow phone busy while she's on screen
- Added: 2026-12-29
- Where: src/mod/puppet.ts, src/mod/drawing.js
- What was skipped: repainting only the parts that moved. The whole drawing is painted again up to 30 times a second.
- Why: it needs the drawing split into layers. Giving her whole drawing its own layer (`will-change`) measured no better: 502 and 486 busy ms per second against 510 and 534 without.
- Risk: battery use, and less room for other work on old phones
- Fix: draw the still parts and the moving parts as separate SVG elements, then measure idle main-thread time again
