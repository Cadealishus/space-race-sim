// Ground that gets finer as you get closer: each cube face splits into quarters down to about 65 cm between points.
// Tile positions stay in 64-bit until the ship's position is subtracted, so nothing shakes at real planetary distances.
import * as THREE from 'three';
import { faceDir, height, tileHeight, tint, info } from './moon.js';
const N = 32, SKIRT = 4 * (N + 1);
const index = flip => { const a = [], S = N + 1, tri = (x, y, z) => flip ? a.push(x, z, y) : a.push(x, y, z); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = j * S + i; tri(p, p + 1, p + S + 1); tri(p, p + S + 1, p + S); } const e = [k => k, k => N - k + S * N, k => (N - k) * S, k => k * S + N]; for (let s = 0; s < 4; s++) for (let k = 0; k < N; k++) { const p = e[s](k), q = e[s](k + 1), o = S * S + s * S + k; tri(p, o + 1, q); tri(p, o, o + 1); } return new THREE.BufferAttribute(new Uint16Array(a), 1); };
let I0, I1; const edge = [k => k, k => N - k + (N + 1) * N, k => (N - k) * (N + 1), k => k * (N + 1) + N];

export class Terrain {
  constructor(R, map, detail, { rough = true, max = 17, near = 1.5, color = 0xffffff } = {}) {
    I0 ??= index(false); I1 ??= index(true); Object.assign(this, { R, rough, max, near }); this.group = new THREE.Group(); this.queue = []; this.count = 0;
    this.far = new THREE.MeshLambertMaterial({ map, color, vertexColors: true }); this.close = new THREE.MeshLambertMaterial({ map, color, vertexColors: true, normalMap: detail, normalScale: new THREE.Vector2(rough ? .9 : .3, rough ? .9 : .3) }); if (detail) detail.channel = 1;
    this.roots = [0, 1, 2, 3, 4, 5].map(f => this.tile(f, 0, 0, 0)); this.roots.forEach(t => this.build(t));
  }
  tile(f, L, x, y) { const s = 2 / 2 ** L, d = faceDir(f, -1 + (x + .5) * s, -1 + (y + .5) * s); return { f, L, x, y, s, c: [d[0] * this.R, d[1] * this.R, d[2] * this.R], size: this.R * 1.5708 / 2 ** L, kids: null, mesh: null, seen: 0 }; }
  build(t) {
    const S = N + 1, B = N + 3, H = new Float64Array(B * B * 3), h = t.s / N, u0 = -1 + t.x * t.s, v0 = -1 + t.y * t.s, fine = Math.min(19, t.L + 2), n = S * S + SKIRT, P = new Float32Array(n * 3), Q = new Float32Array(n * 3), U = new Float32Array(n * 2), V = new Float32Array(n * 2), C = new Float32Array(n * 3), D = [], F = new Float32Array(B * B);
    if (this.rough) { const e = height(faceDir(t.f, u0 + t.s / 2, v0 + t.s / 2), fine), k = 1 + e / this.R; t.c = faceDir(t.f, u0 + t.s / 2, v0 + t.s / 2).map(x => x * this.R * k); }
    const at = this.rough && tileHeight(t.f, u0, v0, t.s, t.L, fine);
    for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const d = faceDir(t.f, u0 + (i - 1) * h, v0 + (j - 1) * h), r = this.R + (at ? at(d, (i - 1) / N, (j - 1) / N) : 0), o = (j * B + i) * 3; F[j * B + i] = this.rough ? info.fresh : 0; H[o] = d[0] * r - t.c[0]; H[o + 1] = d[1] * r - t.c[1]; H[o + 2] = d[2] * r - t.c[2]; D.push(d); }
    const mid = faceDir(t.f, u0 + t.s / 2, v0 + t.s / 2), lon0 = Math.atan2(-mid[2], mid[0]), rep = 2 ** (this.max - t.L) * 5; let flip = false, tn = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const o = j * S + i, b = (j + 1) * B + i + 1, a = b * 3, l = (b - 1) * 3, r = (b + 1) * 3, d = (b - B) * 3, q = (b + B) * 3, e = D[b];
      const ax = H[r] - H[l], ay = H[r + 1] - H[l + 1], az = H[r + 2] - H[l + 2], bx = H[q] - H[d], by = H[q + 1] - H[d + 1], bz = H[q + 2] - H[d + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, k = 1 / Math.hypot(nx, ny, nz); if (nx * e[0] + ny * e[1] + nz * e[2] < 0) { k = -k; flip = true; }
      P.set([H[a], H[a + 1], H[a + 2]], o * 3); Q.set([nx * k, ny * k, nz * k], o * 3);
      let lon = Math.atan2(-e[2], e[0]); if (lon - lon0 > Math.PI) lon -= 2 * Math.PI; if (lon - lon0 < -Math.PI) lon += 2 * Math.PI; U[o * 2] = lon / (2 * Math.PI) + .5; U[o * 2 + 1] = Math.asin(Math.max(-1, Math.min(1, e[1]))) / Math.PI + .5; V[o * 2] = i / N * rep; V[o * 2 + 1] = j / N * rep;
      const c = this.rough ? Math.min(1.5, .9 + .16 * (t.L < 12 || i % 4 === 0 ? (tn = tint(e)) : tn) + Math.min(F[b], .5) * .8) : 1; C[o * 3] = C[o * 3 + 1] = C[o * 3 + 2] = c;
    }
    const drop = t.size / N * 1.5 + (t.L < 5 ? t.size * .02 : 0);
    for (let s = 0; s < 4; s++) for (let k = 0; k < S; k++) { const a = edge[s](k), o = S * S + s * S + k, d = D[(Math.floor(a / S) + 1) * B + a % S + 1]; for (let q = 0; q < 3; q++) { P[o * 3 + q] = P[a * 3 + q] - d[q] * drop; Q[o * 3 + q] = Q[a * 3 + q]; C[o * 3 + q] = C[a * 3 + q]; } for (let q = 0; q < 2; q++) { U[o * 2 + q] = U[a * 2 + q]; V[o * 2 + q] = V[a * 2 + q]; } }
    const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', P, 3], ['normal', Q, 3], ['uv', U, 2], ['uv1', V, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, z)); g.setIndex(flip ? I1 : I0); g.computeBoundingSphere();
    t.mesh = new THREE.Mesh(g, t.L >= this.max - 5 ? this.close : this.far); t.mesh.visible = false; t.mesh.receiveShadow = t.L > this.max - 4; t.mesh.frustumCulled = true; this.group.add(t.mesh); this.count++;
  }
  drop(t) { if (t.kids) t.kids.forEach(k => this.drop(k)); t.kids = null; if (t.mesh) { this.group.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh = null; this.count--; } }
  // p: ship in this body's own turning frame. ms: how long we may spend making new ground this frame
  update(p, rot, ms, frame) {
    this.group.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot); const want = [], pl = Math.hypot(...p), hz = Math.sqrt(Math.max(0, pl * pl - (this.R - 9000) ** 2)) + (this.rough ? 180000 : 30000);
    const show = t => { const m = t.mesh; m.visible = t.dist < hz + t.size; m.position.set(t.c[0] - p[0], t.c[1] - p[1], t.c[2] - p[2]); };
    const visit = t => {
      t.seen = frame; t.dist = Math.hypot(t.c[0] - p[0], t.c[1] - p[1], t.c[2] - p[2]); t.mesh.visible = false; const split = t.L < this.max && Math.max(t.dist - t.size * .55, pl - this.R - 12000) < t.size * this.near && t.dist < hz + t.size;
      if (split) { t.kids ??= [0, 1, 2, 3].map(k => this.tile(t.f, t.L + 1, t.x * 2 + (k & 1), t.y * 2 + (k >> 1))); let ok = true; for (const k of t.kids) if (!k.mesh) { ok = false; k.dist = Math.hypot(k.c[0] - p[0], k.c[1] - p[1], k.c[2] - p[2]); want.push(k); } if (ok) { t.idle = 0; t.kids.forEach(visit); return; } }
      else if (t.kids && (t.idle = (t.idle || 0) + 1) > 90) { t.kids.forEach(k => this.drop(k)); t.kids = null; t.idle = 0; }
      if (t.kids && !split) t.kids.forEach(k => this.hide(k)); else if (t.kids) t.kids.forEach(k => k.mesh && this.hide(k)); show(t);
    };
    this.roots.forEach(visit); want.sort((a, b) => a.dist / a.size - b.dist / b.size); const t0 = performance.now(); let n = 0; for (const k of want) { if (n && performance.now() - t0 > ms) break; this.build(k); n++; } return want.length;
  }
  hide(t) { if (t.mesh) t.mesh.visible = false; if (t.kids) t.kids.forEach(k => this.hide(k)); }
  settle(p, rot, ms) { const t0 = performance.now(); let k = 0; while (this.update(p, rot, 60, k++) > 0 && performance.now() - t0 < ms); }
}
