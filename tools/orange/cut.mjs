// Cuts heads and tails off the body frames and trims them, with every point moved along.
import { small, tidy, rim, at, copy, sheet } from './art.mjs';
import { POSES } from './poses.mjs';
import { HEADS } from './heads.mjs';

const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const calm = HEADS.calm.art.trim().split('\n'), [hx, hy] = HEADS.calm.c;
const inHead = (x, y) => { const r = calm[y + hy]; return !!r && !!r[x + hx] && r[x + hx] !== '.'; };
// small features the sheets lose at this size, stamped back crisp
const EYES = {
  dizzy: ['.kkk.', 'kccck', 'kckck', 'kckk.', '.k...'],
  wide: ['.kkk.', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.'],
  far: ['.....', '.kkk.', '.kwk.', '.kkk.', '.....'],
};
export function cut(p) {
  const [n, i] = p.s.split(':');
  let b = tidy(small(n, +i, p.zoom || 1));
  for (const poly of [p.tail, p.rub]) if (poly) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (inside(poly, x + .5, y + .5)) b.d[y * b.w + x] = 0;
  if (!p.own) {
    const s = copy(b), pad = p.pad ?? 2;
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
      if (!at(s, x, y)) continue;
      const dx = x - p.head[0], dy = y - p.head[1];
      if (dx * dx + dy * dy > 400) continue;
      let near = false;
      for (let j = -pad; j <= pad && !near; j++) for (let k = -pad; k <= pad; k++) if (Math.abs(j) + Math.abs(k) <= pad && inHead(dx + k, dy + j)) { near = true; break; }
      if (!near) continue;
      // the neck side stays: the head picture sits on top of it and hides the join when it turns
      const a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, [a0, a1] = p.nk || (p.neck[2] > 35 ? [62, 192] : [40, 185]);
      if ((a < a0 || a > a1) && !(p.keep && inside(p.keep, x + .5, y + .5))) b.d[y * b.w + x] = 0;
    }
  }
  b = rim(tidy(b));
  if (p.eyes) for (const [ex, ey, e] of p.eyes) EYES[e].forEach((r, y) => [...r].forEach((ch, x) => { const v = '.kodstblcuvprw'.indexOf(ch), X = ex - 2 + x, Y = ey - 2 + y; if (v > 0 && at(b, X, Y)) b.d[Y * b.w + X] = v; }));
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (at(b, x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, d = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d[y * w + x] = at(b, x + x0, y + y0);
  const mv = a => a && [a[0] - x0, a[1] - y0, ...a.slice(2)];
  return { w, h, d, head: mv(p.head), neck: mv([p.head[0] + p.neck[0], p.head[1] + p.neck[1], p.neck[2]]), tb: mv(p.tb) || null, c: mv(p.c), feet: p.feet - y0, paw: mv(p.paw), back: mv(p.back), grab: mv(p.grab), own: p.own ? 1 : 0, ha: p.ha || 0, up: p.up ? 1 : 0 };
}
export const bodies = () => Object.fromEntries(Object.entries(POSES).map(([k, p]) => [k, cut(p)]));
