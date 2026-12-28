// The Moon's surface height. Large shapes come from NASA's LOLA elevation map; anything smaller than the map can show
// (below about 8 km) is made up: craters on nested grids, plus gentle rolling ground.
let map, mw, mh;
export function setMap(rgba, w, h) { mw = w; mh = h; map = new Float32Array(w * h); for (let i = 0; i < w * h; i++) map[i] = (rgba[i * 4] * 256 + rgba[i * 4 + 1]) / 2 - 10000; }
const cub = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function big(d) {
  const u = (Math.atan2(-d[2], d[0]) / 6.283185307179586 + .5) * mw - .5, v = (.5 - Math.asin(Math.max(-1, Math.min(1, d[1]))) / Math.PI) * mh - .5, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, r = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) { const y = Math.max(0, Math.min(mh - 1, j - 1 + k)) * mw, x = i - 1 + mw; r[k] = cub(map[y + x % mw], map[y + (x + 1) % mw], map[y + (x + 2) % mw], map[y + (x + 3) % mw], fu); }
  return cub(r[0], r[1], r[2], r[3], fv);
}
const hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 61); h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return (h ^ h >>> 16) >>> 0; };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * t * (t * (t * 6 - 15) + 10), a = s(x - i), b = s(y - j), c = s(z - k), g = (p, q, r) => hash(i + p, j + q, k + r) / 2147483648 - 1;
  const l = (p, q, t) => p + (q - p) * t; return l(l(l(g(0, 0, 0), g(1, 0, 0), a), l(g(0, 1, 0), g(1, 1, 0), a), b), l(l(g(0, 0, 1), g(1, 0, 1), a), l(g(0, 1, 1), g(1, 1, 1), a), b), c);
}
// cube faces: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z
export const faceDir = (f, u, v) => { const s = f & 1 ? -1 : 1, l = 1 / Math.sqrt(1 + u * u + v * v); return f < 2 ? [s * l, v * l, -s * u * l] : f < 4 ? [u * l, s * l, -s * v * l] : [s * u * l, v * l, s * l]; };
function faceUV(d) { const x = Math.abs(d[0]), y = Math.abs(d[1]), z = Math.abs(d[2]); if (x >= y && x >= z) { const f = d[0] < 0 ? 1 : 0; return [f, (f ? d[2] : -d[2]) / x, d[1] / x]; } if (y >= z) { const f = d[1] < 0 ? 3 : 2; return [f, d[0] / y, (f === 3 ? d[2] : -d[2]) / y]; } const f = d[2] < 0 ? 5 : 4; return [f, (f === 5 ? -d[0] : d[0]) / z, d[1] / z]; }
export const FINE = 19, COARSE = 9;               // crater cell sizes run from 2^-9 of a cube face (about 5 km) to 2^-19 (5 m)
export const info = { fresh: 0 };                   // brightness of young crater rims, read straight after height()
const OCT = 8, OF = 2.7, OA = .37, F0 = .16, A0 = 34;   // rolling ground, from 6 km swells down to a few metres
function roll(d, from, to) { const p = 1737.4; let h = 0; for (let k = from; k < to; k++) { const f = p * F0 * OF ** k; h += A0 * OA ** k * noise(d[0] * f + k * 17, d[1] * f, d[2] * f); } return h; }
const octaves = fine => { let k = 0; while (k < OCT && F0 * OF ** k * 6 < 2 ** (fine - 9)) k++; return k; };
function craters(d, fine) {
  let h = 0; const [f, u, v] = faceUV(d), U = u * .5 + .5, V = v * .5 + .5; info.fresh = 0;
  for (let k = COARSE; k <= fine; k++) {
    const n = 2 ** k, size = 2.73e6 / n;
    for (let o = 0; o < 2; o++) {
      const x = U * n + o * .5, y = V * n + o * .37, i = Math.floor(x), j = Math.floor(y); if (o && (i < 1 || j < 1 || i >= n || j >= n)) continue;
      const a = hash(i + o * 7919, j, k * 6 + f); if ((a & 255) > 150) continue; const b = hash(j, i + o * 104729, k * 6 + f + 77);
      const q = (a >>> 8 & 1023) / 1023, r = .05 + .16 * q * q * q + .03 * q, m = r * 2.1, cx = m + (1 - 2 * m) * (b & 65535) / 65535, cy = m + (1 - 2 * m) * (b >>> 16) / 65535, X = (x - i - cx) / r, Y = (y - j - cy) / r, D2 = X * X + Y * Y; if (D2 > 4.41) continue;
      const D = Math.sqrt(D2), age = (a >>> 18 & 255) / 255, depth = r * size * (.05 + .30 * age * age); let s;
      if (D < 1) s = -1 + 1.22 * D2 * (1.6 - .6 * D); else { const e = (2.1 - D) / 1.1; s = .22 * e * e * e; }
      h += depth * s * (size < 40 ? .75 : 1); if (age > .8) info.fresh += (age - .8) * (D < 1 ? .5 + D * .5 : (2.1 - D) / 1.1) * (size > 1000 ? .5 : 1);
    }
  }
  return h;
}
export function height(d, fine = FINE) { return big(d) + roll(d, 0, octaves(fine)) + craters(d, fine); }
// The same height for a whole small tile, faster: shapes much wider than the tile are worked out at 16 points and curved between them
export function tileHeight(f, u0, v0, s, L, fine) {
  if (L < 9) return (d) => height(d, fine);
  const wide = 2.73e6 / 2 ** L * 2.5, n = octaves(fine); let k = 0; while (k < n && 1000 / (F0 * OF ** k) > wide) k++;
  const g = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const d = faceDir(f, u0 + (i / 3 * 1.1 - .05) * s, v0 + (j / 3 * 1.1 - .05) * s); g.push(big(d) + roll(d, 0, k)); }
  const w = t => { t = (t + .05) / 1.1 * 3; return [-(t - 1) * (t - 2) * (t - 3) / 6, t * (t - 2) * (t - 3) / 2, -t * (t - 1) * (t - 3) / 2, t * (t - 1) * (t - 2) / 6]; };
  return (d, x, y) => { const a = w(x), b = w(y); let h = 0; for (let j = 0; j < 4; j++) h += b[j] * (a[0] * g[j * 4] + a[1] * g[j * 4 + 1] + a[2] * g[j * 4 + 2] + a[3] * g[j * 4 + 3]); return h + roll(d, k, n) + craters(d, fine); };
}
export const tint = d => noise(d[0] * 900, d[1] * 900, d[2] * 900) * .5 + noise(d[0] * 7000, d[1] * 7000, d[2] * 7000) * .3 + noise(d[0] * 60000, d[1] * 60000, d[2] * 60000) * .3;
