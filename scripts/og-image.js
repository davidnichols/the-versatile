// Generates the social preview image and icons into public/, using the page's own geometry and quilt colours.
// No dependencies: a small polygon rasteriser with supersampling and a PNG encoder on node:zlib.
// Run with: npm run og
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { VARS } from '../src/geometry.js';
import { floors } from '../src/floors.js';
import { layout } from '../src/layout.js';
import { QUILT, hex } from '../src/quilt.js';

const out = (f) => new URL('../public/' + f, import.meta.url);

// ---- PNG encoding -------------------------------------------------------------------------------
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---- Rasterising: fill polygons at SS x resolution, then average down ---------------------------
function raster(w, h, bg, polys, SS = 4) {
  const W = w * SS, H = h * SS, px = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) px.set(bg, i * 4);
  for (const { pts, rgb } of polys) {
    const P = pts.map(([x, y]) => [x * SS, y * SS]);
    const y0 = Math.max(0, Math.floor(Math.min(...P.map((p) => p[1])))), y1 = Math.min(H - 1, Math.ceil(Math.max(...P.map((p) => p[1]))));
    for (let y = y0; y <= y1; y++) {
      const yc = y + 0.5, xs = [];
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [ax, ay] = P[i], [bx, by] = P[j];
        if ((ay > yc) != (by > yc)) xs.push(ax + ((yc - ay) * (bx - ax)) / (by - ay));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = Math.max(0, Math.round(xs[k])), xb = Math.min(W, Math.round(xs[k + 1]));
        for (let x = xa; x < xb; x++) px.set([...rgb, 255], (y * W + x) * 4);
      }
    }
  }
  const o = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) {
    let s = 0;
    for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) s += px[((y * SS + dy) * W + x * SS + dx) * 4 + c];
    o[(y * w + x) * 4 + c] = Math.round(s / SS / SS);
  }
  return o;
}

// ---- Social preview: the Rice 1995 floor in quilt colours ---------------------------------------
{
  const w = 1200, h = 630, size = 64, { list } = layout(floors[1], w, h, size);
  const polys = list.map((it) => ({ pts: it.pts.map(([x, y]) => [x + w / 2, y + h / 2]), rgb: hex(QUILT[it.q]) }));
  writeFileSync(out('og-image.png'), png(w, h, raster(w, h, [236, 239, 234, 255], polys, 3)));
}

// ---- Icons: one windmill trio in three fabrics --------------------------------------------------
const FABRICS = ['#1F5B9A', '#E3A93C', '#D8432E'];
function trio(box, pad) {
  const ps = VARS[0].ps, all = ps.flat(), xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = (box - 2 * pad) / Math.max(x1 - x0, y1 - y0);
  return ps.map((q) => q.map(([x, y]) => [box / 2 + (x - (x0 + x1) / 2) * s, box / 2 - (y - (y0 + y1) / 2) * s]));
}
{
  const svg = trio(64, 2).map((q, k) => `<polygon points="${q.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' ')}" fill="${FABRICS[k]}"/>`).join('');
  writeFileSync(out('favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${svg}</svg>\n`);
  const icon = (box, pad, bg) => png(box, box, raster(box, box, bg, trio(box, pad).map((pts, k) => ({ pts, rgb: hex(FABRICS[k]) })), 8));
  writeFileSync(out('favicon-32.png'), icon(32, 1, [0, 0, 0, 0]));
  writeFileSync(out('apple-touch-icon.png'), icon(180, 22, [236, 239, 234, 255]));
}
console.log('Wrote public/og-image.png, favicon.svg, favicon-32.png, apple-touch-icon.png');
