// Turns the Hex Machine sheets (about 96 px tall cats, soft colors) into small, hard pixel art:
// every 2x2 block becomes one pixel from one shared palette, so all the sheets agree on pixel size and color.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPNG } from './png-indexed.mjs';

export const DIR = path.dirname(fileURLToPath(import.meta.url));
// 0 is see-through; the order is the order in the game's palette table
export const PAL = ['', '#2b1712', '#6b3a20', '#99552a', '#bd6c35', '#d47f3c', '#eda755', '#f9c274', '#fce8c8', '#dfb793', '#c08d6d', '#e8948c', '#b85a50', '#ffffff', '#4b4f5e', '#8d92a6'];
export const RGB = PAL.map(h => h ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : null);
const lum = (r, g, b) => .3 * r + .59 * g + .11 * b;
function near(r, g, b) {
  let k = 1, bd = 1e9;
  // the two grays are only for gray things (the steering wheel), never for shaded fur
  if (Math.abs(r - b) < 26 && Math.abs(r - g) < 20 && lum(r, g, b) < 175) return lum(r, g, b) < 60 ? 1 : lum(r, g, b) < 112 ? 14 : 15;
  for (let i = 1; i < 14; i++) {
    const c = RGB[i], pinkish = i === 11 || i === 12 ? 900 : 0;
    const d = (c[0] - r) ** 2 * .3 + (c[1] - g) ** 2 * .59 + (c[2] - b) ** 2 * .3 + pinkish * (r - g > 62 && b > g * .82 ? 0 : 1);
    if (d < bd) { bd = d; k = i; }
  }
  return k;
}
const sheets = {};
export function sheet(name) {
  if (!sheets[name]) {
    const im = readPNG(path.join(DIR, 'src', `orange-${name}.png`)), j = JSON.parse(fs.readFileSync(path.join(DIR, 'src', `orange-${name}.frames.json`)));
    const fr = Array.isArray(j.frames) ? j.frames : Object.values(j.frames);
    sheets[name] = { im, frames: fr.map(f => f.frame), n: fr.length };
  }
  return sheets[name];
}
// a frame at game resolution: {w, h, d} with palette numbers. `zoom` brings a sheet drawn a little large or small to the
// common size: each new pixel takes the color that fills most of its patch of the drawing, so nothing goes soft.
export function small(name, i, zoom = 1) {
  const { im, frames } = sheet(name), f = frames[i], st = 2 / zoom, w = Math.ceil(f.w / st), h = Math.ceil(f.h / st), d = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = 0, all = 0, R = 0, G = 0, B = 0; const cn = {};
    const x0 = Math.round(x * st), x1 = Math.max(x0 + 1, Math.round((x + 1) * st)), y0 = Math.round(y * st), y1 = Math.max(y0 + 1, Math.round((y + 1) * st));
    for (let sy = y0; sy < y1; sy++) for (let sx = x0; sx < x1; sx++) {
      all++;
      if (sx >= f.w || sy >= f.h) continue;
      const q = ((f.y + sy) * im.w + f.x + sx) * 4;
      if (im.d[q + 3] < 128) continue;
      n++; const r = im.d[q], g = im.d[q + 1], b = im.d[q + 2]; R += r; G += g; B += b;
      const p = near(r, g, b); cn[p] = (cn[p] || 0) + 1;
    }
    if (n * 2 < all) continue;
    const e = Object.entries(cn).sort((a, b) => b[1] - a[1]);
    d[y * w + x] = e[0][1] >= 2 || n === 1 ? +e[0][0] : near(R / n, G / n, B / n);
  }
  return { w, h, d };
}
export const at = (b, x, y) => x < 0 || y < 0 || x >= b.w || y >= b.h ? 0 : b.d[y * b.w + x];
export const copy = b => ({ w: b.w, h: b.h, d: b.d.slice() });
// clean the edge: drop stray specks and light fuzz, then make the outermost pixel a dark outline everywhere
export function tidy(b) {
  const o = copy(b), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // keep only pieces of 12 pixels or more
  const seen = new Uint8Array(o.w * o.h);
  for (let i = 0; i < seen.length; i++) if (o.d[i] && !seen[i]) {
    const st = [i], all = []; seen[i] = 1;
    while (st.length) { const k = st.pop(); all.push(k); const x = k % o.w, y = (k / o.w) | 0; for (const [a, c] of [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + a, Y = y + c, q = Y * o.w + X; if (X >= 0 && Y >= 0 && X < o.w && Y < o.h && o.d[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
    if (all.length < 12) for (const k of all) o.d[k] = 0;
  }
  // spikes: an edge pixel with fewer than two neighbours goes
  for (let pass = 0; pass < 2; pass++) { const s = copy(o); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (at(s, x, y) && N4.filter(([a, c]) => at(s, x + a, y + c)).length < 2) o.d[y * o.w + x] = 0; }
  // pinholes
  { const s = copy(o); for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) if (!at(s, x, y)) { const nb = N4.map(([a, c]) => at(s, x + a, y + c)); if (nb.every(Boolean)) o.d[y * o.w + x] = nb[0]; } }
  return o;
}
export function rim(b, col = 2) {
  const s = copy(b), o = copy(b);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (at(s, x, y) && (!at(s, x + 1, y) || !at(s, x - 1, y) || !at(s, x, y + 1) || !at(s, x, y - 1))) o.d[y * b.w + x] = b.d[y * b.w + x] > 13 ? 1 : col;
  return o;
}
export function lumOf(i) { const c = RGB[i]; return c ? lum(...c) : 0; }
