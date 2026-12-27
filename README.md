![Mod, an anime girl in a red ant onesie, holds up a card next to the words "One card for every event"](public/share.png)

# ModTap website

ModTap checks people in to events with a card tap. You link a card once, then tap it on the box at the door. This is the website, where you find events, register, make your own and watch guests arrive as they tap. It's online at [modtap.oakar.dev](https://modtap.oakar.dev).

The API and the check-in box are in the [backend repo](https://github.com/kmutt-iot-hackathon-group-8/backend). Group 8 started ModTap at the KMUTT IoT Hackathon.

<p>
  <img src="docs/website.webp" alt="The home page on a laptop, with the event that's on now" height="380">
  <img src="docs/phone.webp" alt="The list of events on a phone" height="380">
</p>

## Run it

You need Node 20 or later, pnpm, and the backend running on port 3000. The site is React, TypeScript, Vite and Tailwind.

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

## License

[MIT](LICENSE)
