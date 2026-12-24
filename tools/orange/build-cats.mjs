// Builds Orange's atlas from the sheets in src/ and puts it in index.html, between the ORANGE ATLAS markers.
//   node tools/orange/build-cats.mjs            build and put it in the game
//   node tools/orange/build-cats.mjs --check    also draw every frame with its points marked (tmp/orange-check.png)
//   node tools/orange/build-cats.mjs --dry      build, print the size, change nothing
import fs from 'node:fs';
import path from 'node:path';
import { DIR, PAL, RGB } from './art.mjs';
import { HEADS } from './heads.mjs';
import { bodies } from './cut.mjs';
import { indexedPNG } from './png-indexed.mjs';

const args = new Set(process.argv.slice(2)), root = path.join(DIR, '..', '..'), L = '.kodstblcuvprwgG';
const parts = [];
for (const [name, b] of Object.entries(bodies())) parts.push({ name, b, w: b.w, h: b.h, d: b.d });
for (const [name, h] of Object.entries(HEADS)) {
  const rows = h.art.trim().split('\n'), w = Math.max(...rows.map(r => r.length)), d = new Uint8Array(w * rows.length);
  rows.forEach((r, y) => [...r].forEach((c, x) => { d[y * w + x] = Math.max(0, L.indexOf(c)); }));
  parts.push({ name, head: h, w, h: rows.length, d });
}
// onto shelves in the order they come, each from an even column: alike pictures side by side pack smallest
const W = 640; let x = 0, y = 0, row = 0;
for (const p of parts) {
  if (x + p.w > W) { x = 0; y += row; row = 0; }
  p.x = x; p.y = y; x += p.w + p.w % 2; row = Math.max(row, p.h);
}
const H = y + row, px = new Uint8Array(W * H);
for (const p of parts) for (let j = 0; j < p.h; j++) px.set(p.d.subarray(j * p.w, j * p.w + p.w), (p.y + j) * W + p.x);
const png = indexedPNG(W, H, px, RGB), uri = 'data:image/png;base64,' + png.toString('base64');
const F = {}, HD = {};
for (const p of parts) {
  const r = [p.x, p.y, p.w, p.h];
  if (p.b) { const { head, neck, tb, c, feet, paw, back, grab, own, ha, up } = p.b; F[p.name] = { r, head, neck, c, feet, paw, back, ...(tb && { tb }), ...(grab && { grab }), ...(own && { own, ha }), ...(up && { up }) }; }
  else { const { art, ...pts } = p.head; HD[p.name] = { r, ...Object.fromEntries(Object.entries(pts).filter(([, v]) => v)) }; }
}
const bare = o => JSON.stringify(o).replace(/"(\w+)":/g, '$1:'); // no quotes round the names: 1.5 KB less
const js = `const OF_PNG = ${JSON.stringify(PAL)};\nconst OF_ATLAS = '${uri}';\nconst OF_FRAMES = ${bare(F)};\nconst OF_HEADS = ${bare(HD)};\n`;
console.log(`${parts.length} pictures, ${W}x${H}, PNG ${png.length} bytes, ${js.length} bytes in the page`);
if (args.has('--check')) { fs.mkdirSync(path.join(root, 'tmp'), { recursive: true }); (await import('./check.mjs')).checkSheet(path.join(root, 'tmp', 'orange-check.png'), 5); fs.writeFileSync(path.join(root, 'tmp', 'orange-atlas.png'), png); }
if (!args.has('--dry')) {
  const f = path.join(root, 'index.html'), s = fs.readFileSync(f, 'utf8'), a = '// --- ORANGE ATLAS (built by tools/orange/build-cats.mjs, not by hand) ---\n', z = '// --- END ORANGE ATLAS ---';
  const i = s.indexOf(a), j = s.indexOf(z);
  if (i < 0 || j < i) throw new Error('no ORANGE ATLAS markers in index.html');
  fs.writeFileSync(f, s.slice(0, i + a.length) + js + s.slice(j));
}
