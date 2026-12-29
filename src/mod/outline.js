// How long a path is, and where each distance along it falls. The browser can say this too, but asking it
// for every point of every pen line held a phone up for half a second.
const PIECES = 64;

export function outline(d) {
  const xs = [], ys = [], along = [];
  let x = 0, y = 0, length = 0;
  const to = (nextX, nextY, drawn = true) => {
    if (drawn) length += Math.hypot(nextX - x, nextY - y);
    x = nextX;
    y = nextY;
    xs.push(x);
    ys.push(y);
    along.push(length);
  };
  for (const [, command, rest] of d.matchAll(/([MLVC])([^MLVC]*)/g)) {
    const v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    if (command === "V") v.forEach((next) => to(x, next));
    else if (command === "C") {
      for (let i = 0; i < v.length; i += 6) {
        const [x0, y0, [x1, y1, x2, y2, x3, y3]] = [x, y, v.slice(i, i + 6)];
        for (let step = 1; step <= PIECES; step++) {
          const t = step / PIECES, s = 1 - t;
          to(s * s * s * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * x3, s * s * s * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t * y3);
        }
      }
    } else for (let i = 0; i < v.length; i += 2) to(v[i], v[i + 1], command === "L" || i > 0);
  }
  return {
    length,
    at(distance) {
      let low = 0, high = along.length - 1;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (along[middle] < distance) low = middle + 1;
        else high = middle;
      }
      const before = Math.max(0, low - 1), span = along[low] - along[before], t = span ? (distance - along[before]) / span : 0;
      return { x: xs[before] + (xs[low] - xs[before]) * t, y: ys[before] + (ys[low] - ys[before]) * t };
    },
  };
}
