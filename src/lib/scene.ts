/* The night scene behind the site: a small observatory and lab on a hill, under an aurora.
   Everything is drawn into a low-resolution RGBA grid that the page scales up with crisp pixels.
   The ground is filled with the page's own background colour, so the hill runs into the page. */

export type RGB = [number, number, number];
/** A box of text. "soft" is for large display type, which stays readable over a brighter sky. */
export type Rect = { x0: number; y0: number; x1: number; y1: number; soft?: boolean };

export type SceneOptions = {
  w: number;
  h: number;
  /** Column of the dome's centre, and the row of the ground it stands on. */
  siteX: number;
  siteY: number;
  /** Ground rows at the left and right edges of the picture. */
  leftY: number;
  rightY: number;
  /** The page background. */
  ground: RGB;
  /** Where the page's text sits: the aurora keeps to its faint shades there and stars thin out. */
  clear?: Rect[];
  /** Column where the lantern path leaves the bottom of the picture. Leave out for no path. */
  pathExitX?: number;
  /** One low band of aurora along the horizon, for the shallow picture behind a page header. */
  low?: boolean;
};

export type Scene = { frame: (t: number) => Uint8ClampedArray };

// Ordered (Bayer 4x4) dithering blends two colours without inventing a third.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function on(x: number, y: number, f: number): boolean {
  return f > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}
function hash(x: number, y: number): number {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function rgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v;
}
function ease(u: number): number {
  const v = clamp(u, 0, 1);
  return v * v * (3 - 2 * v);
}
function noise(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i, seed);
  const b = hash(i + 1, seed);
  return a + (b - a) * f * f * (3 - 2 * f);
}

const SKY = ["#070b22", "#0b1130", "#101840", "#162150", "#1d2b62", "#263874"].map(rgb);
const STAR = rgb("#fbf6e4");
const STAR_MID = rgb("#b9c2ee");
const STAR_DIM = rgb("#7482c4");
const LANTERN = rgb("#ffcc55");
const LANTERN_HOT = rgb("#ffe9a6");
const WALL = rgb("#2b376d");
const WALL_LIT = rgb("#3b4a88");
const WALL_DARK = rgb("#212b59");
const TRIM = rgb("#5a6aa8");
const DOME = rgb("#44538f");
const DOME_LIT = rgb("#6577b8");
const DOME_DARK = rgb("#2f3b74");
const SLIT = rgb("#080c22");
const SCOPE = rgb("#a3afdb");
// The aurora, faintest first: violet fringe, teal, green, and the bright lower edge.
const AURORA = ["#30318a", "#1f8c92", "#3fd4a0", "#a8f8ce"].map(rgb);

type Curtain = {
  /** Height of the lower edge above the hilltop, tilt across the width, and how far it waves. */
  lift: number;
  tilt: number;
  wave: number;
  /** How far the light trails upward, and how bright the curtain is. */
  tail: number;
  gain: number;
  /** Where it fades in and out across the width, as shares of it. */
  from: number;
  to: number;
  cycles: [number, number];
  seed: number;
};
const CURTAINS: Curtain[] = [
  { lift: 0.42, tilt: 0.3, wave: 0.075, tail: 0.15, gain: 1, from: 0.08, to: 2, cycles: [1.4, 3.3], seed: 11 },
  { lift: 0.76, tilt: -0.12, wave: 0.05, tail: 0.1, gain: 0.6, from: 0.4, to: 1.02, cycles: [1.9, 4.1], seed: 29 },
];
const LOW_CURTAINS: Curtain[] = [
  { lift: 0.3, tilt: 0, wave: 0.07, tail: 0.2, gain: 0.9, from: 0.03, to: 0.74, cycles: [1.2, 2.9], seed: 11 },
];

export function createScene(o: SceneOptions): Scene {
  const w = o.w;
  const h = o.h;
  const siteX = Math.round(o.siteX);
  const siteY = Math.round(o.siteY);
  const ground = o.ground;
  const sky = new Uint8ClampedArray(w * h * 4);
  const fg = new Uint8ClampedArray(w * h * 4);
  const out = new Uint8ClampedArray(w * h * 4);
  const hush = new Uint8Array(w * h);
  const clear = o.clear ?? [];
  const curtains = o.low ? LOW_CURTAINS : CURTAINS;

  function put(buf: Uint8ClampedArray, x: number, y: number, c: RGB) {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const i = (y * w + x) * 4;
    buf[i] = c[0];
    buf[i + 1] = c[1];
    buf[i + 2] = c[2];
    buf[i + 3] = 255;
  }
  const paint = (x: number, y: number, c: RGB) => put(fg, x, y, c);
  function under(x: number, y: number): RGB {
    const i = (clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)) * 4;
    const src = fg[i + 3] ? fg : sky;
    return [src[i], src[i + 1], src[i + 2]];
  }
  const tint = (x: number, y: number, c: RGB, a: number) => paint(x, y, mix(under(x, y), c, a));
  function box(x0: number, y0: number, x1: number, y1: number, c: RGB) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) paint(x, y, c);
  }

  // The hill: a flat shelf for the building, easing down to each edge.
  const shelfL = siteX - 37;
  const shelfR = siteX + 17;
  function groundAt(x: number): number {
    let y = siteY;
    let off = 0;
    if (x < shelfL) {
      off = shelfL - x;
      y = siteY + (o.leftY - siteY) * ease(off / Math.max(1, shelfL));
    } else if (x > shelfR) {
      off = x - shelfR;
      y = siteY + (o.rightY - siteY) * ease(off / Math.max(1, w - 1 - shelfR));
    }
    const bumps = Math.sin(x * 0.11) * 0.8 + Math.sin(x * 0.043 + 1) * 1.3;
    return Math.round(y + bumps * Math.min(1, off / 14));
  }
  const lowest = Math.max(o.leftY, o.rightY, siteY) + 3;

  // Sky: flat bands with a narrow dithered seam between them.
  const bands = SKY.length - 1;
  for (let y = 0; y < h; y++) {
    const s = Math.pow(clamp(y / Math.max(1, lowest - 1), 0, 1), 1.25) * bands;
    const i = Math.min(bands - 1, Math.floor(s));
    const g = clamp((s - i - 0.3) / 0.4, 0, 1);
    for (let x = 0; x < w; x++) put(sky, x, y, on(x, y, g) ? SKY[i + 1] : SKY[i]);
  }
  const skyLow = SKY[bands];

  // Near text the aurora steps down through two quieter sets of shades, so the words stay
  // readable; the steps are dithered, and reach well past the text so no box shows.
  function near(r: Rect, x: number, y: number): number {
    const dx = x < r.x0 ? r.x0 - x : x > r.x1 ? x - r.x1 : 0;
    const dy = y < r.y0 ? r.y0 - y : y > r.y1 ? y - r.y1 : 0;
    return Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 26);
  }
  function clearness(x: number, y: number): number {
    let best = 0;
    for (const r of clear) best = Math.max(best, near(r, x, y));
    return best;
  }
  if (clear.length) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = 0;
        for (const r of clear) v = Math.max(v, Math.min(near(r, x, y) * 2.6, r.soft ? 1 : 2));
        const i = Math.floor(v);
        hush[y * w + x] = i < 2 && on(x, y, v - i) ? i + 1 : i;
      }
  }
  const SHADES = [
    AURORA,
    AURORA.map((c, i) => mix(SKY[2], c, [0.62, 0.56, 0.5, 0.44][i])),
    AURORA.map((c, i) => mix(SKY[2], c, [0.36, 0.3, 0.24, 0.18][i])),
  ];

  // Stars, fixed for this picture; a few are four-point crosses.
  type Star = { x: number; y: number; kind: number; rate: number; phase: number };
  const stars: Star[] = [];
  const starCount = Math.round((w * lowest) / 230);
  for (let i = 0; i < starCount; i++) {
    const x = Math.floor(hash(i, 1) * w);
    const y = Math.floor(Math.pow(hash(i, 2), 1.2) * lowest * 0.96);
    const inText = clearness(x, y) > 0.85;
    if (inText && hash(i, 7) < 0.7) continue;
    const roll = hash(i, 3);
    const kind = inText ? 0 : roll < 0.2 ? 2 : roll < 0.5 ? 1 : 0;
    stars.push({ x, y, kind, rate: 1.1 + hash(i, 5) * 1.9, phase: hash(i, 6) * 6.283 });
  }
  const crosses: Star[] = [];
  for (let i = 0; i < 40 && crosses.length < 3 + Math.round(w / 110); i++) {
    const x = 3 + Math.floor(hash(i, 41) * (w - 6));
    const y = 3 + Math.floor(hash(i, 43) * Math.max(1, siteY - 34));
    if (clearness(x, y) > 0.6) continue;
    crosses.push({ x, y, kind: 3, rate: 0.5 + hash(i, 45) * 0.6, phase: hash(i, 47) * 6.283 });
  }

  // A far line of low hills with a fringe of treetops, only a shade off the ground.
  const far = mix(ground, skyLow, 0.34);
  for (let x = 0; x < w; x++) {
    const roll = Math.sin(x * 0.045 + 0.6) * 0.55 + Math.sin(x * 0.113 + 2.1) * 0.3;
    const top = Math.round(o.leftY - h * 0.035 - (0.5 + 0.5 * roll) * h * 0.05);
    const fringe = (hash(x, 61) < 0.4 ? 1 : 0) + (hash(x >> 1, 63) < 0.25 ? 1 : 0);
    for (let y = top - fringe; y < h; y++) paint(x, y, far);
  }

  // The hill itself, lit along its top edge.
  const rim = mix(ground, rgb("#5f86c4"), 0.42);
  const rimSoft = mix(ground, rim, 0.45);
  for (let x = 0; x < w; x++) {
    const gy = groundAt(x);
    for (let y = gy; y < h; y++) {
      let c = ground;
      const d = y - gy;
      if (d === 0) c = rim;
      else if (d === 1 && on(x, y, 0.5)) c = rimSoft;
      else if (d < 16 && hash(x, y) < 0.05 * (1 - d / 16)) c = rimSoft;
      paint(x, y, c);
    }
    if (hash(x, 5) < 0.16) paint(x, gy - 1, rimSoft);
  }

  // Pines in two clumps, darker than the hill, with one edge catching the sky.
  const pine = mix(ground, rgb("#03061a"), 0.55);
  const pineLit = mix(pine, rgb("#3fd4a0"), 0.2);
  function tree(x: number, height: number) {
    if (x < 3 || x > w - 4) return;
    const base = groundAt(x) + 1;
    if (clearness(x, base - (height >> 1)) > 0.8) return;
    const leaves = height - 2;
    for (let r = 0; r < leaves; r++) {
      const half = Math.min(Math.floor(r / 3) + (r % 3), 5);
      const y = base - height + r;
      for (let dx = -half; dx <= half; dx++) paint(x + dx, y, dx === half && half > 0 ? pineLit : pine);
    }
    paint(x, base - 2, pine);
    paint(x, base - 1, pine);
  }
  const trees: [number, number][] = [[-51, 13], [-60, 18], [-70, 11], [27, 15], [36, 10]];
  if (w > 300) trees.push([-158, 12], [-166, 9], [78, 12]);
  for (const [dx, height] of trees) tree(siteX + dx, height);

  // The lantern path, from the door down the hill and out of the bottom of the picture.
  if (o.pathExitX !== undefined) {
    const startX = siteX - 3;
    const exitX = clamp(Math.round(o.pathExitX), 2, startX - 12);
    const drop = h - 3 - groundAt(exitX);
    const trail = mix(ground, rgb("#aab6e6"), 0.3);
    const pathY = (x: number) => {
      const u = (startX - x) / (startX - exitX);
      return Math.round(groundAt(x) + 2 + drop * Math.pow(u, 1.7) + Math.sin(u * 8) * 1.6 * (1 - u));
    };
    let prev = pathY(startX);
    let step = 0;
    for (let x = startX; x >= exitX; x--) {
      const y = pathY(x);
      const lo = Math.min(prev, y);
      const hi = Math.max(prev, y);
      for (let yy = lo; yy <= hi; yy++) {
        if ((step >> 1) % 2 === 0) paint(x, yy, trail);
        step++;
      }
      prev = y;
    }
    const posts = w > 300 ? [0.17, 0.33, 0.5, 0.68, 0.86] : [0.2, 0.5, 0.8];
    for (const u of posts) {
      const x = Math.round(startX - u * (startX - exitX));
      const y = pathY(x) - 1;
      if (y > h - 3) continue;
      for (const [dx, dy] of [[-1, -2], [1, -2], [0, -3], [-1, 0], [1, 0]]) tint(x + dx, y + dy, LANTERN, 0.26);
      paint(x, y, pine);
      paint(x, y - 1, pine);
      paint(x, y - 2, LANTERN);
    }
  }

  // The observatory: a round tower with a dome, its slit open and a telescope looking out.
  const gy = siteY;
  for (let y = gy - 10; y < gy; y++)
    for (let x = siteX - 10; x <= siteX + 10; x++) {
      const dx = x - siteX;
      let c = WALL;
      if (dx < -5 || (dx === -5 && on(x, y, 0.5))) c = WALL_LIT;
      if (dx > 6 || (dx === 6 && on(x, y, 0.5))) c = WALL_DARK;
      paint(x, y, c);
    }
  box(siteX - 11, gy - 11, siteX + 11, gy - 11, TRIM);
  const domeRim = mix(DOME_LIT, AURORA[2], 0.5);
  for (let j = 0; j <= 10; j++) {
    const half = Math.round(Math.sqrt(11.5 * 11.5 - (j + 0.5) * (j + 0.5)));
    const y = gy - 12 - j;
    for (let dx = -half; dx <= half; dx++) {
      const x = siteX + dx;
      const light = (-dx / 11.5) * 0.7 + (j / 10) * 0.8;
      let c = DOME;
      if (light > 0.62 || (light > 0.5 && on(x, y, 0.5))) c = DOME_LIT;
      if (light < 0.02 || (light < 0.14 && on(x, y, 0.5))) c = DOME_DARK;
      const above = Math.round(Math.sqrt(Math.max(0, 11.5 * 11.5 - (j + 1.5) * (j + 1.5))));
      if ((j === 10 || Math.abs(dx) > above) && dx < 7) c = domeRim;
      paint(x, y, c);
    }
  }
  box(siteX + 2, gy - 22, siteX + 4, gy - 13, SLIT);
  for (let i = 0; i < 7; i++) {
    const x = siteX + 3 + i;
    const y = gy - 19 - Math.round(i * 1.2);
    paint(x, y, SCOPE);
    paint(x, y + 1, i === 6 ? WALL_DARK : mix(SCOPE, WALL, 0.45));
  }

  // The lab beside it, with its windows lit and an aerial on the roof.
  box(siteX - 30, gy - 8, siteX - 11, gy - 1, WALL);
  box(siteX - 30, gy - 8, siteX - 30, gy - 1, WALL_LIT);
  box(siteX - 31, gy - 9, siteX - 11, gy - 9, TRIM);
  box(siteX - 26, gy - 17, siteX - 26, gy - 10, mix(TRIM, WALL, 0.3));
  box(siteX - 27, gy - 15, siteX - 25, gy - 15, mix(TRIM, WALL, 0.3));
  const lit: [number, number, number, number][] = [
    [siteX - 28, gy - 6, siteX - 26, gy - 4],
    [siteX - 22, gy - 6, siteX - 20, gy - 4],
    [siteX - 16, gy - 6, siteX - 14, gy - 4],
    [siteX - 1, gy - 5, siteX + 1, gy - 1],
  ];
  for (const [x0, y0, x1, y1] of lit) {
    for (let y = y0 - 1; y <= y1 + 1; y++)
      for (let x = x0 - 1; x <= x1 + 1; x++) if (fg[(y * w + x) * 4 + 3] && y < gy) tint(x, y, LANTERN, 0.2);
    box(x0, y0, x1, y1, LANTERN);
    box(x0, y0, x1, y0, LANTERN_HOT);
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      tint(x, gy, LANTERN, 0.45);
      if (on(x, gy + 1, 0.5)) tint(x, gy + 1, LANTERN, 0.28);
      if (on(x, gy + 2, 0.25)) tint(x, gy + 2, LANTERN, 0.2);
    }
  }

  // Everything above is fixed, so each frame only redraws the stars and the aurora.
  const solid: number[] = [];
  for (let i = 0; i < w * h; i++) if (fg[i * 4 + 3]) solid.push(i);
  const unit = Math.min(siteY, w * 0.77);
  const glow = new Float32Array(h);

  function frame(t: number): Uint8ClampedArray {
    out.set(sky);

    for (const s of stars) {
      const beat = Math.sin(t * s.rate + s.phase);
      if (s.kind === 0) {
        if (beat > -0.5) put(out, s.x, s.y, STAR_DIM);
      } else if (s.kind === 1) {
        put(out, s.x, s.y, beat > -0.3 ? STAR_MID : STAR_DIM);
      } else {
        put(out, s.x, s.y, beat > -0.2 ? STAR : STAR_MID);
      }
    }
    for (const s of crosses) {
      const beat = Math.sin(t * s.rate + s.phase);
      put(out, s.x, s.y, STAR);
      if (beat > -0.1) {
        const arm = beat > 0.6 ? STAR_MID : STAR_DIM;
        put(out, s.x - 1, s.y, arm);
        put(out, s.x + 1, s.y, arm);
        put(out, s.x, s.y - 1, arm);
        put(out, s.x, s.y + 1, arm);
      }
    }

    for (let x = 0; x < w; x++) {
      glow.fill(0);
      let top = h;
      let bottom = 0;
      for (const c of curtains) {
        const u = x / w;
        const fade = ease((u - c.from) / 0.26) * (1 - ease((u - c.to + 0.14) / 0.14));
        if (fade <= 0) continue;
        const rays = 0.74 * noise(x / 7 + t * 0.1, c.seed) + 0.26 * noise(x / 2.6 - t * 0.16, c.seed + 1);
        const body = noise(x / 17 - t * 0.05, c.seed + 2);
        const breath = 0.85 + 0.15 * Math.sin(t * 0.13 + c.seed);
        const base =
          siteY - c.lift * unit - c.tilt * unit * ((siteX - x) / w) +
          c.wave * unit *
            (0.65 * Math.sin(6.283 * c.cycles[0] * u + c.seed + t * 0.07) +
              0.35 * Math.sin(6.283 * c.cycles[1] * u + c.seed * 2 - t * 0.11));
        const tail = c.tail * unit * (0.5 + rays);
        const gain = c.gain * fade * breath * (0.42 + 0.78 * body) * (0.7 + 0.3 * rays);
        const y0 = Math.max(0, Math.floor(base - tail * 4.2));
        const y1 = Math.min(h - 1, Math.ceil(base + 1));
        for (let y = y0; y <= y1; y++) {
          const dy = base - y;
          const shape = dy < 0 ? Math.max(0, 0.5 * (1 + dy / 1.5)) : Math.exp(-dy / tail);
          glow[y] = 1 - (1 - glow[y]) * (1 - gain * shape);
        }
        if (y0 < top) top = y0;
        if (y1 > bottom) bottom = y1;
      }
      for (let y = top; y <= bottom; y++) {
        const s = Math.min((glow[y] - 0.045) * 4.7, 3.999);
        if (s < 0.04) continue;
        const i = Math.floor(s);
        const pick = on(x, y, clamp((s - i - 0.18) / 0.64, 0, 1)) ? i : i - 1;
        if (pick < 0) continue;
        put(out, x, y, SHADES[hush[y * w + x]][pick]);
      }
    }

    for (const i of solid) {
      const k = i * 4;
      out[k] = fg[k];
      out[k + 1] = fg[k + 1];
      out[k + 2] = fg[k + 2];
    }
    return out;
  }

  return { frame };
}
