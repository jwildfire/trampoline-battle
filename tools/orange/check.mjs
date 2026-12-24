// Draws the body frames with their points marked, so a wrong anchor shows at a glance.
import { small, tidy, rim, at, copy, RGB } from './art.mjs';
import { POSES } from './poses.mjs';
import { HEADS } from './heads.mjs';
import { bodies } from './cut.mjs';
import { writePNG } from './png-indexed.mjs';
export function checkSheet(out, S = 5, only = null) {
  const list = Object.entries(bodies()).filter(([k]) => !only || only.includes(k)), cw = 100, ch = 70, cols = Math.min(4, list.length), rows = Math.ceil(list.length / cols), W = cols * cw * S, H = rows * ch * S, o = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { const x = (i % W) / S | 0, y = (i / W | 0) / S | 0; o.set(x % cw === 0 || y % ch === 0 ? [30, 30, 50, 255] : [96, 130, 176, 255], i * 4); }
  const px = (X, Y, x, y, c) => { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = (Y + y) * S + j, b = (X + x) * S + i; if (a >= 0 && b >= 0 && a < H && b < W) o.set([...c, 255], (a * W + b) * 4); } };
  const dot = (X, Y, x, y, c) => { for (let j = -S; j <= S; j++) for (let i = -S; i <= S; i++) { if (Math.abs(i) > 2 && Math.abs(j) > 2) continue; const a = Math.round((Y + y + .5) * S) + j, b = Math.round((X + x + .5) * S) + i; if (a >= 0 && b >= 0 && a < H && b < W) o.set([...c, 255], (a * W + b) * 4); } };
  const line = (X, Y, x, y, deg, len, c) => { for (let t = 0; t < len * S; t++) { const a = Math.round((Y + y + .5) * S + Math.sin(deg * Math.PI / 180) * t), b = Math.round((X + x + .5) * S + Math.cos(deg * Math.PI / 180) * t); for (const [i, j] of [[0, 0], [1, 0], [0, 1]]) if (a + j >= 0 && b + i >= 0 && a + j < H && b + i < W) o.set([...c, 255], ((a + j) * W + b + i) * 4); } };
  list.forEach(([k, b], n) => {
    const X = (n % cols) * cw + 2, Y = ((n / cols) | 0) * ch + 2, feet = Y + ch - 6 - b.feet;
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const v = at(b, x, y); if (v) px(X, feet, x, y, RGB[v]); }
    line(X, feet, 0, b.feet, 0, 90, [255, 255, 255]);
    dot(X, feet, ...b.head, [255, 0, 255]); dot(X, feet, ...b.c, [255, 255, 255]); dot(X, feet, ...b.paw, [255, 0, 0]);
    line(X, feet, ...b.neck, 9, [0, 80, 255]); line(X, feet, b.neck[0], b.neck[1], b.neck[2] + 180, 9, [0, 80, 255]);
    line(X, feet, ...b.back, 8, [0, 220, 60]); line(X, feet, b.back[0], b.back[1], b.back[2] - 90, 8, [0, 220, 60]);
    if (b.tb) line(X, feet, ...b.tb, 10, [255, 255, 0]);
  });
  writePNG(out, W, H, o);
}
