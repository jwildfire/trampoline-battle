// reads a PNG (indexed, RGB or RGBA) into plain RGBA bytes
import zlib from 'node:zlib';
import fs from 'node:fs';
export function readPng(file) {
  const b = fs.readFileSync(file), idat = [];
  let o = 8, W, H, bd, ct, pal, trns;
  while (o < b.length) {
    const len = b.readUInt32BE(o), type = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') { W = d.readUInt32BE(0); H = d.readUInt32BE(4); bd = d[8]; ct = d[9]; }
    else if (type === 'PLTE') pal = d; else if (type === 'tRNS') trns = d; else if (type === 'IDAT') idat.push(d);
    o += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), ch = { 2: 3, 3: 1, 6: 4 }[ct], bpp = Math.max(1, ch * bd / 8), rl = Math.ceil(W * ch * bd / 8), out = new Uint8Array(W * H * 4);
  let prev = new Uint8Array(rl), p = 0;
  for (let y = 0; y < H; y++) {
    const f = raw[p++], r = Uint8Array.from(raw.subarray(p, p + rl)); p += rl;
    for (let i = 0; i < rl; i++) {
      const a = i >= bpp ? r[i - bpp] : 0, u = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = 0;
      if (f === 1) v = a; else if (f === 2) v = u; else if (f === 3) v = (a + u) >> 1;
      else if (f === 4) { const q = a + u - c, x = Math.abs(q - a), z = Math.abs(q - u), w = Math.abs(q - c); v = x <= z && x <= w ? a : z <= w ? u : c; }
      r[i] = (r[i] + v) & 255;
    }
    prev = r;
    for (let x = 0; x < W; x++) {
      const k = (y * W + x) * 4;
      if (ct === 3) { const bit = x * bd, n = (r[bit >> 3] >> (8 - bd - (bit & 7))) & ((1 << bd) - 1); out[k] = pal[n * 3]; out[k + 1] = pal[n * 3 + 1]; out[k + 2] = pal[n * 3 + 2]; out[k + 3] = trns && n < trns.length ? trns[n] : 255; }
      else { out[k] = r[x * ch]; out[k + 1] = r[x * ch + 1]; out[k + 2] = r[x * ch + 2]; out[k + 3] = ct === 6 ? r[x * 4 + 3] : 255; }
    }
  }
  return { W, H, d: out };
}
