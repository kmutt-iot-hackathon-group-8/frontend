# ModTap website

The website for ModTap: find events, register, and see who has checked in as cards are tapped. The API and the check-in box are in the `backend` repo.

```bash
pnpm install
pnpm dev       # http://localhost:5173, sends /api to http://localhost:3000
pnpm test
pnpm lint
pnpm build
```

Set `API_URL` to send `/api` to a different server while developing.

## Mod

The mascot is drawn in `src/mod/drawing.js` and moved by `src/mod/puppet.ts`. After changing her, update the check-in box and the icons. This needs Brave or Chromium, ImageMagick, and Python with numpy, Pillow and fontTools. Check out the `backend` repo next to this one first.

```bash
cd design
npm install
npm run box      # films her and writes film.h and fonts.h for the box
npm run share    # the icons and the picture shown when a link is shared
```
