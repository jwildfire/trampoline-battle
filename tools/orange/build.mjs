// Rebuilds the Orange look's lettering and the background cats, and writes them into index.html between the "orange data" marks.
// Run from the repo folder:  node tools/orange/build.mjs [folder of a Hex Machine checkout]
// The cats come from Hex Machine (https://github.com/jwildfire/hexmachine, MIT); everything else in the look is drawn by code in index.html.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGlyphs, makeFont, smear, grow } from './font.mjs';
import { readPng } from './png.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const ART = process.argv[2] || path.resolve(ROOT, '../hexmachine');

// ---- lettering ----
const G = readGlyphs(path.join(HERE, 'glyphs.txt')), each = f => Object.fromEntries(Object.entries(G).map(([k, v]) => [k, f(v, k)]));
const uri = b => `url(data:font/woff;base64,${b.toString('base64')}) format('woff')`;
const css = [
  `@font-face{font-family:'Orange Pixel';font-weight:400;src:${uri(makeFont('Orange Pixel', G, { em: 10, base: 7 }))}}`,
  `@font-face{font-family:'Orange Pixel';font-weight:700;src:${uri(makeFont('Orange Pixel Bold', each(smear), { em: 10, base: 7, weight: 700 }))}}`,
  `@font-face{font-family:'Orange Shout';src:${uri(makeFont('Orange Shout', each(grow), { em: 20, base: 15, weight: 700 }))}}`,
].join('\n');
const glyphs = JSON.stringify(Object.fromEntries(Object.entries(G).map(([k, g]) => [k, g.w.toString(36) + g.px.map(r => parseInt(r.map(v => v).join('').padEnd(7, '0'), 2).toString(16).padStart(2, '0')).join('')])));

// ---- cats: each pixel becomes a role (outline, stripe, coat, light coat, white, white in shade, pink, eye), so one drawing makes cats of every color ----
const ROLE = [[1, 0x5a, 0x34, 0x25], [1, 0x7a, 0x45, 0x2c], [2, 0xc4, 0x6e, 0x2f], [2, 0xb0, 0x5c, 0x2a], [3, 0xeb, 0xa3, 0x4e], [3, 0xe2, 0x92, 0x44], [4, 0xf6, 0xbd, 0x72], [5, 0xfb, 0xea, 0xcb], [5, 0xff, 0xf6, 0xe4], [6, 0xd9, 0xb6, 0x9a], [7, 0xe9, 0xa5, 0x9a]];
const roleOf = (r, g, b) => { let n = 1, best = 1e9; for (const [k, R, Gr, B] of ROLE) { const d = (R - r) ** 2 * .3 + (Gr - g) ** 2 * .59 + (B - b) ** 2 * .11; if (d < best) { best = d; n = k; } } return n; };
function shrink(img, sx, sy, sw, sh, w, h) {
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = new Array(8).fill(0); let all = 0;
    for (let v = Math.floor(y * sh / h); v < Math.max(Math.floor(y * sh / h) + 1, Math.floor((y + 1) * sh / h)); v++) for (let u = Math.floor(x * sw / w); u < Math.max(Math.floor(x * sw / w) + 1, Math.floor((x + 1) * sw / w)); u++) {
      const k = ((sy + v) * img.W + sx + u) * 4; all++;
      if (img.d[k + 3] > 127) n[roleOf(img.d[k], img.d[k + 1], img.d[k + 2])]++;
    }
    const solid = n.reduce((a, b) => a + b, 0);
    // outlines win ties, so they never break up
    out.push(solid * 2 < all ? 0 : n[1] * 2.2 >= Math.max(...n) ? 1 : n.indexOf(Math.max(...n)));
  }
  return out;
}
// run lengths: one letter holds a role and how many times it repeats
const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/-_.,:;!?@#%^&*()[]{}|~=<';
const pack = a => { let s = ''; for (let i = 0; i < a.length;) { let r = 1; while (r < 11 && a[i + r] === a[i]) r++; s += B[(r - 1) * 8 + a[i]]; i += r; } return s; };
const cats = {}, catList = [
  ['sit', 'skits/orange-sit.png', 0, 0, 116, 127, .5], ['sitTail', 'skits/orange-sit.png', 4, 0, 116, 127, .5], ['sitBlink', 'skits/orange-sit.png', 7, 0, 116, 127, .5], ['sitLook', 'skits/orange-sit.png', 14, 0, 116, 127, .5],
  ['nap', 'skits/orange-sleep.png', 0, 0, 132, 72, .5], ['napEar', 'skits/orange-sleep.png', 5, 0, 132, 72, .5],
];
for (const [name, file, f, y, w, h, k] of catList) {
  const img = readPng(path.join(ART, file)), W = Math.round(w * k), H = Math.round(h * k);
  cats[name] = [W, H, pack(shrink(img, f * w, y, w, h, W, H))];
}
const peek = readPng(path.join(ART, 'sprites/pose-peek.png'));
{ // just the head and paws, without the line they hang on
  let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
  for (let y = 0; y < peek.H; y++) for (let x = 0; x < peek.W; x++) if (peek.d[(y * peek.W + x) * 4 + 3] > 127) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (y < peek.H * .55 || true) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }
  const pad = Math.round((x1 - x0) * .1); x0 += pad; x1 -= pad;
  const W = 52, H = Math.round(W * (y1 - y0 + 1) / (x1 - x0 + 1));
  cats.peek = [W, H, pack(shrink(peek, x0, y0, x1 - x0 + 1, y1 - y0 + 1, W, H))];
}

const js = `const OGLYPH = ${glyphs};\nconst OCATS = ${JSON.stringify(cats)};`;
const file = path.join(ROOT, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const put = (a, b, text) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('mark not found: ' + a); html = html.slice(0, i + a.length) + '\n' + text + '\n' + html.slice(j); };
put('/* orange data: lettering */', '/* end orange data */', css);
put('// orange data (made by tools/orange/build.mjs)', '// end orange data', js);
fs.writeFileSync(file, html);
console.log(`lettering ${css.length} bytes, letters for the canvas ${glyphs.length}, cats ${js.length - glyphs.length}`);
