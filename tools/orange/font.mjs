// Reads glyphs.txt and makes the Orange look's lettering:
//   small: 7 pixel capitals, for sentences;  big: the same letters grown to 14 pixel capitals and thickened, for shouting.
import zlib from 'node:zlib';
import fs from 'node:fs';

export function readGlyphs(file) {
  const L = fs.readFileSync(file, 'utf8').split('\n').slice(1), out = {};
  let i = 0;
  while (i < L.length) {
    if (!L[i]) { i++; continue; }
    const ch = L[i].replace(/^\\/, ''), rows = [], w = L[i + 1].length;
    i++;
    while (i < L.length && rows.length < 9 && L[i].length === w && /^[.#]+$/.test(L[i])) rows.push(L[i++]);
    while (rows.length < 9) rows.push('.'.repeat(w));
    out[ch] = { w, h: 9, px: rows.map(r => [...r].map(c => c === '#' ? 1 : 0)) };
  }
  out[' '] = { w: 3, h: 9, px: Array.from({ length: 9 }, () => [0, 0, 0]) };
  return out;
}
const at = (p, x, y) => (p[y] && p[y][x]) || 0;
function scale2x(p, back) {
  const h = p.length, w = p[0].length, o = Array.from({ length: h * 2 }, () => new Array(w * 2).fill(0));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = at(p, x, y); if (back && !x) { o[y * 2][0] = o[y * 2][1] = o[y * 2 + 1][0] = o[y * 2 + 1][1] = e; continue; }
    const b = at(p, x, y - 1), d = at(p, x - 1, y), f = at(p, x + 1, y), g = at(p, x, y + 1);
    o[y * 2][x * 2] = d === b && b !== f && d !== g ? d : e;
    o[y * 2][x * 2 + 1] = b === f && b !== d && f !== g ? f : e;
    o[y * 2 + 1][x * 2] = d === g && d !== b && g !== f ? d : e;
    o[y * 2 + 1][x * 2 + 1] = g === f && d !== g && b !== f ? f : e;
  }
  return o;
}
const smear = g => ({ w: g.w + 1, h: g.h, px: g.px.map(r => [...r, 0].map((v, x) => v || (x && r[x - 1]) ? 1 : 0)) });
// twice the size, corners rounded (a D keeps its square back), then one pixel fatter to the right and below
export function grow(g, ch) {
  const p = scale2x(g.px, ch === 'D'), w = g.w * 2 + 1, h = g.h * 2 + 1;
  const px = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => at(p, x, y) || at(p, x - 1, y) || at(p, x, y - 1) || at(p, x - 1, y - 1) ? 1 : 0));
  return { w, h, px };
}
export { smear };

// outline of the filled pixels, as closed loops, so the font has no seams
function loops(px) {
  const next = new Map(), key = (x, y) => x + ',' + y;
  const add = (x0, y0, x1, y1) => { const k = key(x0, y0); if (!next.has(k)) next.set(k, []); next.get(k).push([x1, y1]); };
  px.forEach((r, y) => r.forEach((v, x) => {
    if (!v) return;
    if (!at(px, x, y - 1)) add(x, y, x + 1, y);
    if (!at(px, x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!at(px, x, y + 1)) add(x + 1, y + 1, x, y + 1);
    if (!at(px, x - 1, y)) add(x, y + 1, x, y);
  }));
  const out = [];
  for (const [k0] of next) while (next.get(k0) && next.get(k0).length) {
    const [sx, sy] = k0.split(',').map(Number), loop = [];
    let x = sx, y = sy, dx = 0, dy = 0;
    do {
      const list = next.get(key(x, y));
      // where two pixels touch at a corner, turn right so they stay separate shapes
      let n = 0; if (list.length > 1) list.forEach((q, j) => { if ((q[0] - x) * -dy + (q[1] - y) * dx > 0) n = j; });
      const [nx, ny] = list.splice(n, 1)[0];
      if (nx - x !== dx || ny - y !== dy) loop.push([x, y]);
      dx = nx - x; dy = ny - y; x = nx; y = ny;
    } while (x !== sx || y !== sy);
    out.push(loop);
  }
  return out;
}

// a small TrueType writer: em = `em` pixels, baseline after `base` rows
export function makeFont(name, glyphs, { em, base, gap = 1, weight = 400 }) {
  const U = 100, chars = Object.keys(glyphs).filter(c => c.length === 1).sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
  const w16 = (...v) => { const b = Buffer.alloc(v.length * 2); v.forEach((n, i) => b.writeUInt16BE(n & 65535, i * 2)); return b; };
  const w32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
  const box = { px: Array.from({ length: base }, (_, y) => Array.from({ length: 4 }, (_, x) => y === 0 || y === base - 1 || x === 0 || x === 3 ? 1 : 0)), w: 4 };
  const list = [box, ...chars.map(c => glyphs[c])];
  let maxP = 0, maxC = 0, xMin = 0, yMin = 0, xMax = 0, yMax = 0;
  const glyf = [], loca = [0], hmtx = []; let off = 0, advMax = 0;
  for (const g of list) {
    const ls = loops(g.px), pts = ls.flat(), adv = (g.w + gap) * U; advMax = Math.max(advMax, adv);
    let b = Buffer.alloc(0), lsb = 0;
    if (pts.length) {
      const P = ls.map(l => l.map(([x, y]) => [x * U, (base - y) * U]));
      const all = P.flat(), x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0])), y0 = Math.min(...all.map(p => p[1])), y1 = Math.max(...all.map(p => p[1]));
      lsb = x0; xMin = Math.min(xMin, x0); xMax = Math.max(xMax, x1); yMin = Math.min(yMin, y0); yMax = Math.max(yMax, y1);
      maxP = Math.max(maxP, all.length); maxC = Math.max(maxC, P.length);
      const ends = []; let n = -1; for (const l of P) ends.push(n += l.length);
      const fl = [], xs = [], ys = []; let px = 0, py = 0;
      for (const [x, y] of all) {
        const dx = x - px, dy = y - py; px = x; py = y; let f = 1;
        const enc = (d, arr, s, m) => { if (d === 0) f |= m; else if (Math.abs(d) < 256) { f |= s; if (d > 0) f |= m; arr.push(Buffer.from([Math.abs(d)])); } else arr.push(w16(d)); };
        enc(dx, xs, 2, 16); enc(dy, ys, 4, 32); fl.push(f);
      }
      const rl = []; for (let i = 0; i < fl.length;) { let r = 1; while (i + r < fl.length && fl[i + r] === fl[i] && r < 256) r++; if (r > 1) rl.push(fl[i] | 8, r - 1); else rl.push(fl[i]); i += r; }
      b = Buffer.concat([w16(P.length, x0, y0, x1, y1), w16(...ends), w16(0), Buffer.from(rl), ...xs, ...ys]);
      if (b.length % 4) b = Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]);
    }
    glyf.push(b); off += b.length; loca.push(off / 2); hmtx.push(w16(adv, lsb));
  }
  // cmap format 4
  const segs = []; chars.forEach((c, i) => { const cp = c.codePointAt(0), s = segs[segs.length - 1]; if (s && s[1] === cp - 1) s[1] = cp; else segs.push([cp, cp, i + 1]); });
  segs.push([65535, 65535, 0]);
  const sc = segs.length, sr = 2 * 2 ** Math.floor(Math.log2(sc));
  const sub = Buffer.concat([w16(4, 16 + sc * 8, 0, sc * 2, sr, Math.log2(sr / 2), sc * 2 - sr), w16(...segs.map(s => s[1])), w16(0), w16(...segs.map(s => s[0])), w16(...segs.map(s => s[0] === 65535 ? 1 : s[2] - s[0])), w16(...segs.map(() => 0))]);
  const cmap = Buffer.concat([w16(0, 1, 3, 1), w32(12), sub]);
  const asc = (base + 1) * U, desc = em * U - asc;
  const names = [[1, name], [2, 'Regular'], [3, name + ' 1'], [4, name], [6, name.replace(/ /g, '')]];
  let so = 0; const recs = [], strs = [];
  for (const [id, s] of names) { const b = Buffer.from(s, 'utf16le').swap16(); recs.push(w16(3, 1, 0x409, id, b.length, so)); so += b.length; strs.push(b); }
  const T = {
    'OS/2': Buffer.concat([w16(4, Math.round(advMax * .6), weight, 5, 0, 650, 700, 0, 140, 650, 700, 0, 480, 50, 250, 0), Buffer.alloc(10), w32(3), w32(0), w32(0), w32(0), Buffer.from('ORNG'), w16(64, chars[0].codePointAt(0), Math.min(65535, chars[chars.length - 1].codePointAt(0)), asc, -desc, 0, asc, desc), w32(1), w32(0), w16(5 * U, 7 * U, 0, 32, 1)]),
    cmap, glyf: Buffer.concat(glyf),
    head: Buffer.concat([w16(1, 0, 1, 0), w32(0), w32(0x5F0F3CF5), w16(11, em * U), Buffer.alloc(16), w16(xMin, yMin, xMax, yMax, 0, 8, 2, 0, 0)]),
    hhea: Buffer.concat([w16(1, 0, asc, -desc, 0, advMax, 0, 0, xMax, 1, 0, 0, 0, 0, 0, 0, 0, list.length)]),
    hmtx: Buffer.concat(hmtx), loca: w16(...loca),
    maxp: w16(1, 0, list.length, maxP, maxC, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0),
    name: Buffer.concat([w16(0, names.length, 6 + names.length * 12), ...recs, ...strs]),
    post: Buffer.concat([w16(3, 0, 0, 0, -100, 50), w32(0), Buffer.alloc(16)]),
  };
  const pad = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b;
  const sum = b => { const q = pad(b); let s = 0; for (let i = 0; i < q.length; i += 4) s = (s + q.readUInt32BE(i)) >>> 0; return s; };
  const tags = Object.keys(T).sort(), n = tags.length, r2 = 16 * 2 ** Math.floor(Math.log2(n));
  // whole-file checksum goes into 'head'
  let o = 12 + n * 16; const dir = [], body = [];
  for (const t of tags) { dir.push(Buffer.concat([Buffer.from(t), w32(sum(T[t])), w32(o), w32(T[t].length)])); body.push(pad(T[t])); o += pad(T[t]).length; }
  const file = Buffer.concat([w16(1, 0, n, r2, Math.log2(r2 / 16), n * 16 - r2), ...dir, ...body]);
  T.head.writeUInt32BE((0xB1B0AFBA - sum(file)) >>> 0, 8);
  // WOFF: the same tables, each zipped
  let wo = 44 + n * 20; const wd = [], wb = [];
  for (const t of tags) { let z = zlib.deflateSync(T[t], { level: 9 }); if (z.length >= T[t].length) z = T[t]; wd.push(Buffer.concat([Buffer.from(t), w32(wo), w32(z.length), w32(T[t].length), w32(t === 'head' ? sum(Buffer.concat([T.head.subarray(0, 8), Buffer.alloc(4), T.head.subarray(12)])) : sum(T[t]))])); wb.push(pad(z)); wo += pad(z).length; }
  return Buffer.concat([Buffer.from('wOFF'), w32(0x00010000), w32(wo), w16(n, 0), w32(12 + n * 16 + body.reduce((a, b) => a + b.length, 0)), w16(1, 0), Buffer.alloc(20), ...wd, ...wb]);
}
