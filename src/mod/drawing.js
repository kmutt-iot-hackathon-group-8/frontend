// Draws Mod: thin pen lines, flat fills with a few soft blends. puppet.ts moves her.
// Soft on purpose: every line is a deeper shade of what it outlines, nothing is close to black.
import { outline } from "./outline.js";

const INK = "#ad5f5c", DARK = "#6f464b", SKIN = "#fff0e6", SKIN_SHADE = "#fbdccf", HAIR_SHADE = "#f5d0b4", CORAL = "#f7a698", SUIT_SHADE = "#e08480", WHITE = "#fffdfa", CREAM = "#fff6ea", MINT = "#a9e2d4", TEAL = "#6dbdb1";
const HAIR_INK = "#c48d70";
const n = (v) => v.toFixed(1);
function sample(d, gap = 2) {
  const line = outline(d), count = Math.max(6, Math.round(line.length / gap));
  return Array.from({ length: count + 1 }, (_, i) => {
    const { x, y } = line.at((line.length * i) / count);
    // A hand isn't perfectly steady.
    return [x + 0.5 * Math.sin(y * 0.07 + x * 0.02), y + 0.5 * Math.sin(x * 0.06 - y * 0.02)];
  });
}
// One pen stroke: thin where it starts and ends.
function pen(d, width = 2.4, { from = 0.25, to = 0.15, color = INK } = {}) {
  const points = sample(d), last = points.length - 1;
  const runs = [];
  for (let i = 1; i <= last; i++) {
    const t = (i - 0.5) / last, full = width * Math.min(1, from + (1 - from) * t * 4, to + (1 - to) * (1 - t) * 3);
    // Widths a fifth apart look the same, and neighbours of one width are painted as one line.
    const w = (Math.round(full * 5) / 5).toFixed(1);
    const end = points[i].map(n).join(" ");
    if (runs.at(-1)?.w === w) runs.at(-1).d += ` ${end}`;
    else runs.push({ w, d: `M${points[i - 1].map(n).join(" ")}L${end}` });
  }
  return `<g stroke="${color}" fill="none" stroke-linecap="round" stroke-linejoin="round">${runs.map(({ d, w }) => `<path d="${d}" stroke-width="${w}"/>`).join("")}</g>`;
}
const flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const shape = (d, fill, width = 1.8, color = INK) => `<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;

const fade = (id, y1, y2, stops) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y1}" y2="${y2}">${stops.map(([at, color, opacity = 1]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${opacity}"/>`).join("")}</linearGradient>`;
const blends = `<svg width="0" height="0" style="position:absolute"><defs>
  ${fade("fringe", 98, 266, [[0, "#f6cfae"], [0.3, "#ffebd2"], [0.7, "#fff1df"], [1, "#ffd9c4"]])}
  ${fade("side", 200, 332, [[0, "#ffedd8"], [0.45, "#ffdcc6"], [1, "#f9b3a5"]])}
  ${fade("mouthIn", 276, 304, [[0, "#de7d87"], [1, "#ea959b"]])}
  ${fade("tongue", 292, 316, [[0, "#f9a9b0"], [1, "#ffc0c2"]])}
  ${fade("tuftLine", 86, 109, [[0, INK], [1, HAIR_INK]])}
  ${fade("ahoge", 34, 108, [[0, "#f9b3a5"], [0.4, "#ffd9c4"], [0.8, "#ffebd2"], [1, "#f7d3b4"]])}
  ${fade("strand", 128, 236, [[0, CORAL, 0], [0.45, CORAL, 0.9], [1, "#f3938a"]])}
  ${fade("suit", 50, 350, [[0, "#fab0a2"], [0.55, "#f49a90"], [1, "#ec8d87"]])}
  ${fade("iris", -20, 26, [[0, "#3a7d85"], [0.4, "#57aba8"], [0.68, "#8dd8ca"], [1, "#d3f7ea"]])}
  ${fade("irisEdge", -20, 20, [[0, "#34727a"], [0.6, "#3f868c", 0.8], [1, "#6fbdb4", 0.3]])}
  <radialGradient id="blush"><stop offset="0" stop-color="#ffb0b0" stop-opacity=".7"/><stop offset="1" stop-color="#ffb8b2" stop-opacity="0"/></radialGradient>
  <linearGradient id="tail" x1="0" x2="1"><stop offset="0" stop-color="#ec8d87"/><stop offset="1" stop-color="#fab0a2"/></linearGradient>
  <clipPath id="tailEdge"><path d="M0 -7C8 -8 13 -12 17 -18C28 -36 50 -45 71 -41C93 -36 108 -19 127 6C109 9 101 21 85 28C62 37 34 32 18 14C13 9 8 7 0 7Z"/></clipPath>
</defs></svg>`;

const HOOD = "M206 48C112 44 46 116 44 214C42 272 58 324 92 352C102 376 124 391 152 395C176 399 196 405 209 413C222 405 242 399 266 395C294 391 316 376 324 352C358 324 374 272 372 212C370 114 302 50 206 48Z";
const OPENING = "M208 98C132 96 84 146 84 218C84 264 96 300 124 324C156 344 190 355 209 377C228 355 260 344 294 324C322 300 334 264 334 216C334 146 284 100 208 98Z";
const FACE = "M100 190C97 220 97 242 102 260C107 283 124 305 152 322C173 334 192 342 208 342C224 342 243 334 264 322C292 305 308 283 313 260C318 240 318 214 314 190C292 128 124 130 100 190Z";
// Fringe: a wide middle lock, uneven neighbours, both edges of a lock bending the same way.
const FRINGE = "M222 84C142 82 85 138 88 217C89 241 95 262 106 280C107 262 112 247 120 236C120 243 122 250 126 257C131 232 144 209 163 181C168 215 182 241 204 254C204 255 205 248 207 242C212 253 220 263 231 266C227 241 232 211 246 177C256 207 274 225 301 234C300 228 300 222 301 216C306 238 312 260 319 280C324 260 327 240 327 217C326 138 288 86 222 84Z";
const LEFT = "M92 208C91 244 97 270 102 292C105 308 101 322 89 335C105 335 119 327 126 314C128 322 127 330 123 338C135 329 141 315 138 299C133 274 122 250 121 214Z";
const RIGHT = "M326 208C327 244 321 270 316 292C313 306 316 318 327 329C313 331 300 324 293 312C291 320 292 327 295 334C284 326 278 313 280 298C285 274 296 250 297 214Z";

const EYES = [[157, 249], [261, 249]];
const LASH = "#83504a";
let ids = 0;
// The upper lid runs from a thin inner corner to a thick outer one. When it closes it also gets flatter, the way a real lid does.
function lidLines(lid) {
  const inner = -5 + lid * 13, outer = -5 + lid * 12, top = -28 + lid * (lid < 0 ? 12 : 37), thick = 7 - Math.max(0, lid) * 1.4;
  const arch = (middle, a, b) => (middle - (a + b) / 8) * 4 / 3, up = arch(top, inner, outer - 4), low = arch(top + thick, inner, outer + 1), mid = arch(top + thick * 0.5, inner, outer + 2);
  return { low: top + thick, lash: `M-31 ${n(inner + 2)}C-22 ${n(up)} 14 ${n(up)} 39 ${n(outer - 5)}C37.5 ${n(outer + 2)} 35.5 ${n(outer + 8)} 32.5 ${n(outer + 13)}C31.5 ${n(outer + 8)} 30 ${n(outer + 4)} 27.5 ${n(outer + 1)}C17 ${n(low)} -17 ${n(low)} -31 ${n(inner + 2)}Z`, cut: `M-46 ${n(inner + 12)}L-31 ${n(inner + 2)}C-20 ${n(mid)} 15 ${n(mid)} 34 ${n(outer + 2)}L46 ${n(outer + 10)}` };
}
// Wide eyes with a heavy soft lash. The iris sits under the lid with white on both sides, and has no ring around it.
// lid: 0 open to 1 closed. low: how far the lower lid is pushed up. iris: size of the coloured part. shine: bigger lights for joy.
function eye([x, y], side, { look = [0, 0], tears = false, lid = 0, iris = 1, shine = false, slant = 0, low = 0 } = {}) {
  const [lx, ly] = look, white = "M-28 -6C-18 -28 14 -30 32 -8C29.5 3 22.5 12.5 13 19C6 22.4 -6 22.4 -12.5 19C-20.5 13 -26 4 -28 -6Z", id = `e${ids}${side + 1}`, tall = lid < 0 ? 1 - lid * 0.6 : 1, bottom = 21.4 * tall - low, line = lidLines(lid), hx = lx - side * 3, hy = Math.max(ly - 9, line.low + 8);
  const light = (dx, dy, rx, ry, opacity = 1) => `<ellipse cx="${n(dx)}" cy="${n(dy)}" rx="${rx}" ry="${ry}" fill="${WHITE}" opacity="${opacity}"/>`;
  return `<g transform="translate(${x} ${y}) scale(1.03 .98)"><clipPath id="${id}"><path d="${white}" transform="scale(${side} ${tall})"/></clipPath><clipPath id="${id}d"><path transform="rotate(${slant * side}) scale(${side} 1)" d="${line.cut}V${n(bottom - low * 0.4)}C20 ${n(bottom + 0.6)} -20 ${n(bottom + 0.6)} -46 ${n(bottom - low * 0.4)}Z"/></clipPath><g clip-path="url(#${id}d)">
    <g transform="scale(${side} ${tall})">${flat(white, WHITE)}</g><path transform="rotate(${slant * side}) translate(0 5) scale(${side} 1)" d="${line.lash}" fill="#e6d9df"/>
    <g clip-path="url(#${id})"><g transform="translate(${hx} ${n(ly - 1)}) scale(${n(iris * 0.86)} ${n(iris * 0.88)})">
      <path d="M0 -29C14 -29 20.5 -14 19.6 2C18.6 16 11 25 0 25C-11 25 -18.6 16 -19.6 2C-20.5 -14 -14 -29 0 -29Z" fill="url(#iris)" stroke="url(#irisEdge)" stroke-width="1.4"/>
      <ellipse cy="0" rx="11" ry="14" fill="#3f858b" opacity=".28"/><ellipse cy="-1" rx="6.2" ry="9" fill="#2f6b75" opacity=".72"/>
      <path d="M-13.5 11C-7 18.5 7 18.5 13.5 11C11.6 19.6 6.5 23.4 0 23.4C-6.5 23.4 -11.6 19.6 -13.5 11Z" fill="#f4fff9" opacity=".6"/></g>${tears ? `<path d="M-34 5C-24 16 -10 20.5 1 19.5C13 19 24 14 34 4V36H-34Z" fill="#d4f0fa" opacity=".85"/><path d="M-22 13C-13 18.5 -5 20.5 3 19.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>` : ""}</g>
    ${shine ? light(hx - 6.5, hy + 0.5, 5.6, 6.6) + light(hx + 6.5, ly + 8.5, 3, 3.4, 0.9) + light(hx - 6.5, ly + 12, 1.5, 1.7, 0.8) : light(hx - 6, hy, lid > 0.3 ? 4.2 : 4.8, lid > 0.3 ? 4.6 : 5.8) + (lid > 0.3 ? "" : light(hx + 6, ly + 8, 1.9, 2.1, 0.85))}</g>
    <path transform="rotate(${slant * side}) scale(${side} 1)" d="${line.lash}" fill="${LASH}"/>
    ${pen(`M${-12} ${n(bottom)}C-4 ${n(bottom + 1.8 - low * 0.5)} 5 ${n(bottom + 1.8 - low * 0.5)} 13 ${n(bottom - 0.4)}`, 1.5, { color: "#c98d80" })}</g>`;
}
const eyes = (options) => eye(EYES[0], -1, options) + eye(EYES[1], 1, options);
// A closed eye is one thick lash that thins out at both ends, with a small wing on the outside.
const shut = ([x, y], side, bend) => `<g transform="translate(${x} ${y}) scale(${side} ${bend})">${flat("M-31 12C-23 -7 -7 -15.5 8 -12.6C17 -10.8 24 -6 28.6 -0.6C32 -1.4 35.4 -3.4 38 -6.6C37.6 -0.6 36 5 33.6 10.6C25 1.6 15 -4 4 -5C-10 -6 -21.6 -0.6 -31 12Z", LASH)}</g>`;
const both = (bend, dy = 0) => shut([EYES[0][0], 248 + dy], -1, bend) + shut([EYES[1][0], 248 + dy], 1, bend);
// Small, round and deep, with a big tongue. The fang is a tiny bump of skin near one corner.
const MOUTH = "M190.2 281.6C196.4 284 202.8 282.4 208.2 279.8C212.8 281.8 216.6 283.2 219.8 283.6C220.6 285.8 221.6 287.8 222.6 287.8C223.6 287.8 224.2 285.6 224.8 283.6C226.2 283.4 227.4 283 228.6 282.4C231.4 296 224.6 312 209.6 312C194.6 312 187.6 296 190.2 281.6Z";
// Her closed mouths are one hair-thin line, never symmetrical. 
const LIP = "#b9696a";
const lip = (d, width = 1.7) => pen(d, width, { from: 0.55, to: 0.55, color: LIP });
const openMouth = `<clipPath id="mouth"><path d="${MOUTH}"/></clipPath><path d="${MOUTH}" fill="url(#mouthIn)"/><g clip-path="url(#mouth)"><ellipse cx="209.4" cy="308" rx="17.5" ry="12.5" fill="url(#tongue)"/></g><path d="${MOUTH}" fill="none" stroke="${LIP}" stroke-width="1.5" stroke-linejoin="round"/>`
  + lip("M187.6 279.6C188.4 280.8 189.2 281.3 190.4 281.7", 1.4) + lip("M228.4 282.5C229.6 282 230.4 281.2 231 280.2", 1.4);
const smile = lip("M189 293.4C193.5 299 202 299.4 208.6 295.4C215.5 299.4 224 299 229.5 292.8");
// A tiny :3 close under her nose, for head pats.
const purr = lip("M196.4 286.6C197.4 293.4 205.4 294.6 209.2 288.8C213 294.6 221 293.2 221.8 286.2", 1.8);
const asleepSmile = lip("M200.5 295.2C204.5 298.6 212.5 298.8 217.5 294.8");
const smug = lip("M189 293.6C192.5 299.6 202 300.8 207.5 294.8C213 300.8 223.5 300 229.5 290.6");
const wobbly = lip("M196 301.6C198.6 295.8 203.4 294.2 207.2 296.2C209.4 297.4 211.2 297.4 213.4 296.3C217 294.6 221 296.4 223 301.2");
const dozing = lip("M195 296C199 292.5 204 297.5 209 296C213.5 294.5 217 296 222 293");
const oh = shape("M206 291C210 288.5 216.5 290.5 217.5 296C217.5 301 211 304 207 301C203 299 202.5 293.5 206 291Z", "#de7d87", 1.3, LIP);
const inside = (key, d, tongue, lines) => { const id = `${key}${ids}`; return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="url(#mouthIn)"/><g clip-path="url(#${id})"><path d="${tongue}" fill="url(#tongue)"/></g>${lines}`; };
const gasp = () => inside("g", "M197 289.5C202 286 206 288.5 210 286.8C215 285 221 286.5 223.5 290.5C228.5 299 226 312.5 211 313C196.5 313 192 299 197 289.5Z", "M190 308C200 297 220 296 232 307V318H190Z", lip("M203 312C194 308 192.5 296 197 289.5C202 286 206 288.5 210 286.8C215 285 221 286.5 223.5 290.5C228 299 226.5 308 218 312", 1.5));
const WAIL = "M190.5 303.5C190 293 199 286.5 210 286.5C221 286.5 230 293 229.5 303.5C229.3 308.5 224.5 309 220.5 306.6C213.5 303 206.5 303 199.5 306.6C195.5 309 190.7 308.5 190.5 303.5Z";
const wail = () => inside("w", WAIL, "M194 309C200 296.5 220 296.5 226 309V314H194Z", `<path d="${WAIL}" fill="none" stroke="${LIP}" stroke-width="1.7" stroke-linejoin="round"/>`);
const wave = lip("M193.6 299.4C197 293.6 201.6 293.4 205.4 297.4C209 301.4 212.4 301.4 216 297.2C219.4 293.4 223.4 294 226.4 299");
const pouting = lip("M198.6 301.4C201.6 296 205.4 293.8 209.4 293.8C213.6 293.9 217.2 296.4 220 301");
const bashful = lip("M196 296.5C199 292.8 202 299 206 295.6C210 292.6 212.5 298.8 216.5 295.4C218.6 293.8 220.6 294.6 222 296.4", 1.6);
const cross = lip("M194.4 302C198.6 295.4 204.6 292.8 210 293C216.4 293.3 221.4 296.8 224.4 302.4");
// >< eyes, spirals, and the little marks around a face
const squeezed = EYES.map(([ex, y], i) => [ex, y]).map(([x, y], i) => pen(i ? `M${x + 25} ${y - 14}C${x + 10} ${y - 8} ${x - 4} ${y - 4} ${x - 17} ${y + 1}C${x - 4} ${y + 5} ${x + 10} ${y + 9} ${x + 23} ${y + 16}` : `M${x - 25} ${y - 14}C${x - 10} ${y - 8} ${x + 4} ${y - 4} ${x + 17} ${y + 1}C${x + 4} ${y + 5} ${x - 10} ${y + 9} ${x - 23} ${y + 16}`, 6.6, { from: 0.4, to: 0.35, color: LASH })).join("");
const spiral = (x, y, turn = 0) => `<g transform="rotate(${turn} ${x} ${y})">` + pen(`M${x + 1} ${y + 1}C${x + 7} ${y - 6} ${x + 11} ${y + 5} ${x + 1} ${y + 9}C${x - 13} ${y + 12} ${x - 17} ${y - 7} ${x - 3} ${y - 14}C${x + 13} ${y - 20} ${x + 26} ${y - 3} ${x + 18} ${y + 13}`, 4.4, { from: 0.45, to: 0.5, color: LASH }) + "</g>";
const spirals = EYES.map(([x, y]) => spiral(x, y)).join("");
const glow = `<ellipse cx="150" cy="280" rx="34" ry="17" fill="url(#blush)"/><ellipse cx="268" cy="280" rx="34" ry="17" fill="url(#blush)"/>`;
const bead = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0 -11C4 -4 8 1 7 6C6 12 -6 12 -7 6C-8 1 -4 -4 0 -11Z" fill="#d4f0fa" stroke="#9fd0e2" stroke-width="1.2"/><circle cx="${x - 2 * size}" cy="${y + 4 * size}" r="${1.7 * size}" fill="#fff"/>`;
// A fat drop that has gathered under the lashes at the outer corner of a closed eye. grow: 0 to 1, how full it is.
const welling = (x, y, grow = 1) => `<g transform="translate(${x} ${y}) scale(${0.45 + grow * 0.55})"><path d="M0 -9C5 -2.4 9.6 3.4 9.4 9C9.2 15 5 18.4 0 18.4C-5 18.4 -9.2 15 -9.4 9C-9.6 3.4 -5 -2.4 0 -9Z" fill="#d4f0fa" stroke="#9fd0e2" stroke-width="1.3" stroke-linejoin="round"/><path d="M-5.6 10.6C-4.6 14 -2 15.6 1.4 15.4" fill="none" stroke="#b5e0ef" stroke-width="2" stroke-linecap="round"/><ellipse cx="-3.4" cy="5.2" rx="2.1" ry="3" fill="#fff"/><circle cx="3.6" cy="11" r="1.2" fill="#fff"/></g>`;
const TEARS = [[150, 256], [268, 256]];
const beads = `<g class="beads">${TEARS.map(([x, y], i) => welling(x, y) + bead(x + (i ? -3 : 3), y + 37, 0.72)).join("")}</g>`;
const drop = `<path d="M306 176C314 188 318 196 316 203C314 210 303 210 301 203C299 196 302 186 306 176Z" fill="#d4f0fa" stroke="#8fc3d6" stroke-width="1.4"/>`;
const vein = pen("M300 150C304 158 304 164 298 170", 2.6, { from: 0.8, to: 0.8, color: "#e07a78" }) + pen("M308 150C306 158 310 164 318 166", 2.6, { from: 0.8, to: 0.8, color: "#e07a78" }) + pen("M302 178C308 174 314 174 320 178", 2.6, { from: 0.8, to: 0.8, color: "#e07a78" });

const cheeks = [[139, 288], [279, 288]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="25" ry="14" fill="url(#blush)"/>` + [-13, -7, -1, 5, 11].map((dx, i) => pen(`M${x + dx + 5} ${y - 6 + (i % 2) * 2}L${x + dx - 4} ${y + 6 - (i % 2)}`, 1.2, { color: "#f3b4b0" })).join("")).join("");
const brows = (a, b, width = 2.6, color = "#ab7459") => pen(a, width, { color }) + pen(b, width, { color });

// eyes: options for open eyes, which can blink, or a drawing that can't.
const bigger = (mouth, by, x = 209, y = 281) => `<g transform="translate(${x} ${y}) scale(${by}) translate(${-x} ${-y})">${mouth}</g>`;
// A small smile that lifts on one side
const smirk = lip("M195.6 292.4C199.4 296.6 206.4 297.6 212.4 295C216.4 293.2 219.4 290 221.2 286.4", 1.8) + lip("M219 285.8C220.4 285.4 221.8 285.6 223 286.4", 1.3);
const cheeky = smug + shape("M209.4 297.2C208.6 304 211.4 309.4 216.6 309C221.8 308.4 223.6 303.4 222.6 298.2C217.6 299.6 213 299.2 209.4 297.2Z", "#f39aa0", 1.4, LIP) + pen("M215.8 300.4L216.2 304.4", 1.1, { color: "#d9777f" });
const drool = `<path d="M217 296.6C219.6 299 221.4 303.6 220.6 307.6C219.8 311.4 215.4 311.4 215 307.4C214.8 303.6 216.4 300 217 296.6Z" fill="#d4f0fa" stroke="#9fd0e2" stroke-width="1" stroke-linejoin="round"/>`;

const moods = {
  waiting: { ground: "#def3eb", tilt: -4, eyes: { lid: -0.12 }, mouth: bigger(smile, 0.84, 209, 294), brows: ["M136 205C145 199 156 198 167 202", "M250 201C262 197 273 199 283 206"] },
  curious: { ground: "#def3eb", tilt: 11, eyes: { look: [3, -3], lid: -0.14 }, mouth: oh, brows: ["M134 199C144 192 156 192 167 196", "M250 195C262 190 274 192 285 200"] },
  happy: { ground: "#b5e8d0", tilt: -5, eyes: () => both(1), mouth: openMouth, brows: ["M137 207C146 201 156 200 166 203", "M251 202C263 198 273 200 281 206"] },
  wink: { ground: "#cbe1f6", tilt: -8, eyes: () => eye(EYES[0], -1, { lid: -0.1 }) + shut(EYES[1], 1, 1), mouth: bigger(cheeky, 0.86, 209, 294), brows: ["M134 201C144 194 156 194 167 199", "M250 209C262 205 274 206 284 212"] },
  sorry: { ground: "#fbd9d2", tilt: 6, eyes: { tears: true, slant: 7, iris: 1.16, lid: -0.18 }, mouth: wobbly, brows: ["M134 210C145 208 156 202 165 194", "M252 194C261 202 273 208 285 211"] },
  asleep: { ground: "#dde1ea", tilt: 9, eyes: () => both(-1, 4), mouth: asleepSmile + drool, brows: ["M137 212C147 208 157 208 166 211", "M251 211C263 208 273 208 281 212"] },
  laughing: { ground: "#fdeccb", tilt: -9, eyes: () => squeezed, mouth: bigger(openMouth, 1.06, 209, 284), brows: ["M137 203C146 196 157 195 167 199", "M251 198C262 193 273 195 282 202"] },
  sparkle: { ground: "#fff1c9", tilt: -4, eyes: { shine: true, iris: 1.08, lid: -0.16 }, mouth: openMouth, brows: ["M134 198C143 191 155 190 167 195", "M250 194C262 189 274 191 285 198"] },
  surprised: { ground: "#e3ecf7", tilt: 3, eyes: { iris: 0.88, lid: -0.2 }, mouth: bigger(oh, 1.5, 210, 294), brows: ["M134 190C143 183 155 183 166 188", "M251 187C262 182 274 183 285 190"] },
  shy: { ground: "#fde0e4", tilt: 8, eyes: { look: [-8, 6], lid: 0.2, slant: 6 }, mouth: bashful, under: glow, brows: ["M135 208C146 204 157 200 166 195", "M252 194C261 199 273 204 284 208"] },
  smug: { ground: "#e8e2f4", tilt: -7, eyes: { lid: 0.42, low: 3, look: [3, 1] }, mouth: smirk, browWidth: 3, brows: ["M134 206C144 203 156 204 167 209", "M250 190C261 182 274 183 285 192"] },
  pout: { ground: "#fbe3d3", tilt: 5, eyes: { look: [6, 2], lid: 0.2, slant: -7 }, mouth: pouting, under: glow, brows: ["M135 199C146 201 157 206 166 212", "M252 212C261 206 273 201 284 199"] },
  angry: { ground: "#fad3cd", tilt: 2, eyes: { iris: 0.94, lid: 0.24, slant: -13 }, mouth: cross, extra: `<g transform="translate(-168 -80) scale(1.5)">${vein}</g>`, browWidth: 4, brows: ["M133 192C146 195 160 204 171 217", "M247 217C258 204 272 195 286 192"] },
  crying: { ground: "#d8e8f6", tilt: 6, eyes: () => both(1, 2), mouth: wail(), under: beads, brows: ["M134 210C145 208 156 202 165 194", "M252 194C261 202 273 208 285 211"] },
  sleepy: { ground: "#e4e3f0", tilt: 10, eyes: { lid: 0.56, look: [0, 4] }, mouth: dozing, brows: ["M137 210C147 206 157 206 166 209", "M251 209C263 206 273 206 281 210"] },
  petted: { ground: "#fde0e4", tilt: 0, eyes: () => both(0.94, 2), mouth: purr, under: glow, brows: ["M136 211C146 206 157 205 166 207", "M251 207C263 204 273 206 282 211"] },
  dizzy: { ground: "#e2f0dc", tilt: 11, eyes: () => spirals, mouth: wave, extra: drop, brows: ["M134 206C145 204 156 199 165 192", "M252 192C261 199 273 204 285 207"] },
};
// blink: 0 is the mood's own lid, 1 is shut.
const drawEyes = ({ eyes: look }, blink = 0) => typeof look === "function" ? look() : blink >= 1 ? both(-1, 4) : eyes({ ...look, lid: (look.lid ?? 0) * (1 - blink) + blink * 0.9 });

// Ants have elbows in their antennae.
const antennae = `<g class="antL"><g transform="translate(-14 7)">` + shape("M155 64C155 44 148 28 132 24C116 20.5 100 24 86 32C78 38 82 48 92 46C103 39.5 114 36 124 37.5C137 39.5 142.5 52 143 68Z", SUIT_SHADE) + `</g></g><g class="antR"><g transform="translate(16 7)">` + shape("M258 62C259 42 266 27 282 23.5C298 20 314 25 328 34C335 41 330 50 320 47C309 40 298 36.5 289 37.5C276 39 271 52 271 67Z", SUIT_SHADE) + "</g></g>";
const hoodEye = (x, turn) => `<g transform="translate(${x} 72) rotate(${turn}) scale(.76)"><ellipse rx="9" ry="12" fill="${DARK}"/><ellipse cx="-2.5" cy="-5" rx="3" ry="3.8" fill="${WHITE}"/></g>`;

// An ant's tail is its back end: a thin waist that swells into a teardrop with a pointed tip. Its underside is rounder than its back.
const TAIL = "M0 -7C8 -8 13 -12 17 -18C28 -36 50 -45 71 -41C93 -36 108 -19 127 6C109 9 101 21 85 28C62 37 34 32 18 14C13 9 8 7 0 7Z";
const tail = `<g transform="translate(108 468) rotate(-155)">${flat(TAIL, "url(#tail)")}<g clip-path="url(#tailEdge)">${flat("M102 -30C110 -14 110 4 103 20L140 20V-30Z", "#e0848070")}${flat("M10 -14C36 -30 74 -30 127 6L100 -50H0Z", "#d977732e")}${pen("M41 -46C52 -18 52 12 43 34", 1.8, { from: 0.8, to: 0.8, color: "#cf7671" })}${pen("M74 -46C86 -18 87 10 78 34", 1.8, { from: 0.8, to: 0.8, color: "#cf7671" })}${pen("M102 -30C110 -14 110 4 103 20", 1.7, { from: 0.8, to: 0.8, color: "#cf7671" })}</g><path d="${TAIL}" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/></g>`;

// The suit hangs loose from under the hood and gets wider towards the hem.
// Below the hem: two slim legs in boots with fluffy tops, toes turned in.
const boot = (side) => `<g transform="translate(209 0) scale(${side} 1)">${shape("M11 500C12 522 14.5 538 16 556H38C40 538 44 522 46 500Z", SKIN, 1.7)}${flat("M11.6 508C22 520 38 521 45.2 508L44 523C36 530 20 530 13 522Z", SKIN_SHADE)}`
  + shape("M15 556C15 566 11 570 6 575.5C-0.5 583 2.5 592.5 14 593.5C24 594.4 36 593.5 39.5 587C43 579 40.5 567 39.5 556Z", "url(#suit)") + flat("M3.2 584C4.5 590 8.5 592.6 14 593C24 594 35.5 593 39 587L39.900 584C32 588 14 589 3.2 584Z", CREAM) + pen("M3 583.5C14 588.6 31 587.8 40.3 583", 1.3, { from: 0.7, to: 0.7 })
  + shape("M12 553.5C9.5 548.5 13.5 544.5 18 546C23 542.8 31.5 542.8 36.5 545.8C41.5 544.3 45.5 548.8 43 553.5C45.5 558.5 41.5 562.5 36.5 561.3C31 564 23.5 564 18 561.5C13 563 9.5 558.5 12 553.5Z", WHITE, 1.4, HAIR_INK) + "</g>";
const legs = boot(-1) + boot(1);
const body = legs + shape("M146 366C150 356 156 352 164 350H254C262 352 268 356 272 366C269 412 278 458 287 500C288.5 508 285 512 278 513.5C240 521 178 521 140 513.5C133 512 129.5 508 131 500C140 458 149 412 146 366Z", "url(#suit)")
  + shape("M160 516.5C158 466 176 434 209 434C242 434 260 466 258 516.5C228 521 190 521 160 516.5Z", CREAM) + pen("M163 468C190 477 228 477 255 468", 1.6) + pen("M160 493C190 502 228 502 258 493", 1.6);
// Wide sleeves with a cream cuff. The free arm hangs down.
const freeArm = shape("M100 490C98 504 102 517 113 518C125 518 131 508 131 493Z", SKIN)
  + shape("M150 362C126 372 112 396 100 430C93 450 85 468 78 484C96 496 126 500 146 495C152 462 156 430 158 398Z", "url(#suit)") + pen("M157 402C156 418 154 432 151 444", 1.6)
  + shape("M77 478C96 490 126 494 147 490C151 494 150 502 146 505C124 509 94 505 74 493C71 488 73 481 77 478Z", CREAM) + pen("M76 486C96 497 124 501 148 498", 1.3, { from: 1, to: 1, color: CORAL });
// The raised arm is one sleeve: a round shoulder behind the body, elbow at the bottom, back up to the hand.
// The arm turns around the middle of that shoulder (puppet.ts), so it never comes loose.
const raisedArm = shape("M247 359C274 360 297 380 311 408L316 390L374 396C383 420 379 444 355 460C328 471 292 465 266 438C256 428 247 418 238 407C222 396 222 361 247 359Z", "url(#suit)") + pen("M311 408C313 420 317 430 324 438", 1.6) + pen("M302 455C311 457 320 455 328 450", 1.4);
const cuff = shape("M314 379C332 374 358 380 377 391C381 396 378 404 372 405C354 397 334 394 316 395C310 392 309 384 314 379Z", CREAM) + pen("M312 388C334 385 358 391 376 399", 1.3, { from: 1, to: 1, color: CORAL });
// Cords with fluffy ends hang from where the hood closes.
const puff = (x, y) => shape(`M${x - 9} ${y}C${x - 12} ${y - 7} ${x - 5} ${y - 12} ${x} ${y - 9}C${x + 6} ${y - 12} ${x + 12} ${y - 6} ${x + 9} ${y}C${x + 13} ${y + 6} ${x + 6} ${y + 12} ${x} ${y + 9}C${x - 6} ${y + 12} ${x - 13} ${y + 6} ${x - 9} ${y}Z`, WHITE, 1.4, HAIR_INK);
const cords = pen("M205 366C201 380 194 392 191 408", 3.2, { from: 1, to: 1, color: CREAM }) + pen("M202.5 367C199 380 192 392 188.8 407", 1.2, { from: 1, to: 1 }) + pen("M207 367C203 381 196 393 193.4 408", 1.2, { from: 1, to: 1 })
  + pen("M213 366C217 382 224 396 227 416", 3.2, { from: 1, to: 1, color: CREAM }) + pen("M210.8 367C215 382 222 397 224.7 416", 1.2, { from: 1, to: 1 }) + pen("M215.4 367C219 382 226 396 229.3 415", 1.2, { from: 1, to: 1 }) + puff(191, 414) + puff(227, 423);
const card = `<g transform="translate(352 326) rotate(9)">${shape("M-40 -27H40C44 -27 46 -25 46 -21V21C46 25 44 27 40 27H-40C-44 27 -46 25 -46 21V-21C-46 -25 -44 -27 -40 -27Z", WHITE)}${flat("M-37 -17H-19V-3H-37Z", MINT)}${pen("M22 -13C27 -8 27 -1 22 4M30 -18C37 -9 37 0 30 9", 0)}${pen("M20 -13C25 -8 25 -1 20 4", 2.6, { from: 0.9, to: 0.9, color: TEAL })}${pen("M28 -18C36 -9 36 0 28 9", 2.6, { from: 0.9, to: 0.9, color: TEAL })}</g>`;
const palm = shape("M327 392C323 376 326 360 334 350L377 352C382 364 380 380 370 398Z", SKIN, 1.7) + pen("M354 357C353 364 354 369 356 372", 1.4) + pen("M366 359C365 365 366 369 368 371", 1.3);
const thumb = flat("M328 384C326 370 329 358 336 349C341 342 350 343 351 350C351 357 347 361 347 368C347 377 341 384 334 387Z", SKIN) + pen("M328 384C326 370 329 358 336 349C341 342 350 343 351 350C351 357 347 361 347 368", 1.9, { from: 0.8, to: 0.3 }) + flat("M330 381C343 387 358 390 371 389L369 397C355 396 341 392 330 387Z", SKIN_SHADE);

// The same hand without a card: waving, or closed.
const openHand = shape("M327 396C321 380 314 368 308 359C304 351 311 345 317 351L327 361C324 347 322 333 324 323C326 315 335 315 337 323L341 341C341 330 342 319 346 312C350 306 358 309 357 317L355 339C358 330 362 321 367 317C373 313 379 318 376 326L368 346C372 341 377 338 381 339C387 341 387 347 383 351C375 361 373 376 371 398Z", SKIN, 1.7)
  + pen("M340 368C346 374 354 375 361 371", 1.3) + flat("M329 383C343 389 358 391 372 390L371 399C356 398 341 396 328 392Z", SKIN_SHADE);
const fist = shape("M326 395C319 379 319 362 329 352C338 343 352 341 362 344.6C377 347 384.6 358 381.6 373C380 383 376 391 371 398Z", SKIN, 1.7)
  + pen("M339 348C337.4 355 338 361 341 366", 1.4) + pen("M352 343.6C350.4 351 351 358 354 364", 1.4) + pen("M365 346C363.8 352 364.6 359 368 364", 1.4) + pen("M327 373C334 365 347 365 354 370C358.6 374 355.6 380.4 349 380C342 379.8 335 381 330 385", 1.6) + flat("M328 384C343 390 358 392 372 390L371 399C356 398 341 396 328 393Z", SKIN_SHADE);

const AHOGE = "C208 88 208 62 226 50C241 41 259 46 263 63C252 55 240 57 233 67C226 79 224 93 228 109";
const ahoge = flat(`M217 109${AHOGE}Z`, "url(#ahoge)") + `<path d="M217 109${AHOGE}" fill="none" stroke="url(#tuftLine)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;

// A cream band follows the whole edge of the hood.
const trim = (clip = "") => `<g fill="none" stroke-linejoin="round" ${clip}><path d="${OPENING}" stroke="${INK}" stroke-width="8.6"/><path d="${OPENING}" stroke="${CREAM}" stroke-width="5.4"/></g>`;

// hand: "card", "wave" or "fist". ground: false leaves the background out.
function mod(mood, { hand = "card", blink = 0, ground: filled = true } = {}) {
  const look = moods[mood], { ground, tilt, mouth, under = "", extra = "" } = look, lines = brows(...look.brows, look.browWidth, look.browWidth && LASH), id = `m${ids++}`;
  const turn = `translate(208 332) rotate(${tilt}) scale(1.02) translate(-208 -340)`, close = "translate(209 243) scale(1.16) translate(-209 -243)";
  const lock = (key, d, shade, strands) => shape(d, "url(#side)", 1.9, HAIR_INK) + `<g clip-path="url(#${id}${key})">${flat(shade, "#ec8f8245")}</g>` + strands;
  return `<svg viewBox="-48 -2 488 516" width="540" height="571">${filled ? `<rect x="-50" y="-4" width="492" height="522" fill="${ground}"/>` : ""}
    <defs><clipPath id="${id}f"><path d="${FACE}"/></clipPath><clipPath id="${id}i"><path d="${OPENING}"/></clipPath><clipPath id="${id}g"><path d="${FRINGE}"/></clipPath><clipPath id="${id}h"><path d="${HOOD}"/></clipPath><clipPath id="${id}l"><path d="${LEFT}"/></clipPath><clipPath id="${id}r"><path d="${RIGHT}"/></clipPath>
    <linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="98" y2="250"><stop offset="0" stop-color="#c98a68" stop-opacity=".3"/><stop offset="1" stop-color="#c98a68" stop-opacity="0"/></linearGradient>
    <mask id="${id}t" maskUnits="userSpaceOnUse" x="0" y="0" width="420" height="520"><path d="M0 0H420V262H0Z" fill="#fff"/></mask><clipPath id="${id}o"><path d="${OPENING}"/><path d="M0 261H420V520H0Z"/></clipPath></defs>
    <g transform="translate(0 9)"><g class="tail">${tail}</g><g class="arm"><g transform="translate(11 4)">${raisedArm}</g></g><g class="body">${freeArm}${body}</g></g>
    <g class="head" transform="${turn}">
      ${antennae}${shape(HOOD, "url(#suit)", 1.9)}
      <g clip-path="url(#${id}h)">${flat("M380 150C374 252 340 318 268 360C236 376 218 392 209 413L330 398L390 290Z", SUIT_SHADE)}${pen("M96 350C112 360 134 367 154 369", 1.5)}${pen("M320 350C306 359 286 366 268 368", 1.5)}</g>
      ${pen("M60 168C64 152 71 138 80 127", 1.4)}${pen("M353 176C350 162 345 150 338 139", 1.4)}${hoodEye(136, 28)}${hoodEye(280, -28)}
      <g transform="${close}">${shape(OPENING, "#cd7d75")}
      <g clip-path="url(#${id}i)">${flat("M70 90H350V262C338 292 326 306 306 318H112C92 306 80 292 70 262Z", "#efbf9f")}${flat("M190 320V349C184 357 170 360 150 362L209 387L268 362C248 360 234 357 228 349V320Z", SKIN)}${flat("M190 320V350C202 358 216 358 228 350V320Z", "#f7cdbd")}${pen("M190 334V349C187 353 183 356 178 358", 1.5, { from: 1 })}${pen("M228 334V349C231 353 235 356 240 358", 1.5, { from: 1 })}</g>
      ${trim()}
      ${shape(FACE, SKIN)}<g clip-path="url(#${id}f)"><path d="${FRINGE}" fill="${SKIN_SHADE}" transform="translate(4 11)"/>${cheeks}</g>
      <ellipse cx="209" cy="268" rx="3.8" ry="2.1" fill="#f3aa9c" opacity=".8"/><g class="face"><g class="under">${under}</g><g class="eyes">${drawEyes(look, blink)}</g><g class="mouth"><g transform="translate(0 12)">${mouth}</g></g><g class="brow">${lines}</g></g>
      <g clip-path="url(#${id}o)">
      <g class="lockL">${lock("l", LEFT, "M110 212C111 250 121 270 123 292C124.5 302 130 310 140 318V280L122 214Z", pen("M99 224C96 252 102 278 111 300", 1.4, { color: HAIR_INK }))}</g><g class="lockR">${lock("r", RIGHT, "M308 212C307 250 297 270 295 292C293.5 302 288 310 278 318V280L296 214Z", pen("M319 224C322 252 316 278 307 300", 1.4, { color: HAIR_INK }))}
      </g><g class="fringe">${shape(FRINGE, "url(#fringe)", 1.9, HAIR_INK)}
      <g clip-path="url(#${id}g)">
        ${flat("M217 107C186 132 168 158 163 181C168 215 182 241 204 254C197 232 194 206 198 180C201 158 209 136 221 112Z", "url(#strand)")}
        ${["M231 266C220 263 212 253 207 242C207 232 208 224 210 212C213 236 220 254 231 266Z", "M126 257C122 250 120 243 120 236C121 227 125 218 131 208C125 226 124 242 126 257Z", "M106 280C107 262 112 247 120 236C114 228 111 218 111 204C102 230 101 258 106 280Z", "M301 216C306 238 312 260 319 280C322 258 317 228 306 196C303 203 301 210 301 216Z", "M246 177C256 207 274 225 301 234C278 219 261 202 246 177Z"].map((d) => flat(d, HAIR_SHADE)).join("")}
        <g fill="#fffbf2"><ellipse cx="133" cy="160" rx="6" ry="9" transform="rotate(34 133 160)"/><ellipse cx="123" cy="175" rx="2.6" ry="4" transform="rotate(28 123 175)"/><ellipse cx="226" cy="150" rx="6" ry="9" transform="rotate(8 226 150)"/><ellipse cx="302" cy="174" rx="4.6" ry="8" transform="rotate(-28 302 174)"/></g>
      </g>
      ${pen("M163 181C168 158 186 132 217 108", 1.7, { to: 1, color: HAIR_INK })}${pen("M246 177C247 156 240 130 228 108", 1.7, { to: 1, color: HAIR_INK })}${pen("M120 236C120 206 132 176 152 154", 1.4, { color: HAIR_INK })}${pen("M301 216C298 190 288 168 270 148", 1.4, { color: HAIR_INK })}${pen("M204 254C197 232 194 206 198 180C201 158 209 138 218 124", 1.2, { color: HAIR_INK })}${pen("M207 242C206 226 207 212 211 198", 1.3, { color: HAIR_INK })}
      </g></g>
      <g clip-path="url(#${id}i)"><path d="${OPENING}" fill="none" stroke="url(#${id}s)" stroke-width="19"/></g>${trim(`mask="url(#${id}t)"`)}
      <g class="browOver" opacity=".6">${lines}</g>
      <g class="extra">${extra}</g><g class="ahoge">${ahoge}</g></g>
    </g>
    <g transform="translate(0 9)"><g class="cords">${cords}</g><g class="arm"><g transform="translate(11 4)">${hand === "card" ? palm + card + thumb : hand === "wave" ? openHand : fist}${cuff}</g></g></g></svg>`;
}
export { blends, mod, moods, eyes, eye, EYES, both, shut, spiral, brows, LASH, bigger, wail, wobbly, gasp, oh, pouting, bashful, welling, TEARS, drop, vein, n };
