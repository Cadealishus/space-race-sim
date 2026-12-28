// Flight physics. No drawing in here. Metres, seconds, kilograms, all in 64-bit numbers so real distances work.
// Frame: x and z lie in the Moon's orbital plane, +y is north. Origin is the Earth-Moon centre of mass.
export const GE = 3.986004418e14, GM = 4.9048695e12, RE = 6371000, RM = 1737400, D = 384400000;
export const W = Math.sqrt((GE + GM) / D ** 3), WE = 7.2921159e-5, G0 = 9.80665, MU = GM / (GE + GM);

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const spinY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
// quaternions are [x, y, z, w]
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qconj = q => [-q[0], -q[1], -q[2], q[3]];
export const qrot = (q, v) => { const u = [q[0], q[1], q[2]], t = mul(cross(u, v), 2); return add(add(v, t, q[3]), cross(u, t)); };
export const qnorm = q => { const l = Math.hypot(...q); return q.map(x => x / l); };
export const qaxis = (a, t) => { const s = Math.sin(t / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; };
export function basis(up, fwd) {                    // attitude with the thrust axis along up and the windows towards fwd
  const y = unit(up); let x = cross(fwd, y); if (len(x) < 1e-6) x = cross(Math.abs(y[1]) < .9 ? [0, 1, 0] : [1, 0, 0], y);
  x = unit(x); const z = cross(x, y), m = [x, y, z], t = x[0] + y[1] + z[2];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  const i = x[0] > y[1] && x[0] > z[2] ? 0 : y[1] > z[2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2, q = [0, 0, 0, 0];
  q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[k] = (m[k][i] + m[i][k]) / s; q[3] = (m[j][k] - m[k][j]) / s; return q;
}
export const dirOf = (lat, lon) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return [Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o)]; };
export const latLon = d => [Math.asin(clamp(d[1] / len(d), -1, 1)) * 180 / Math.PI, Math.atan2(-d[2], d[0]) * 180 / Math.PI];

export function bodyAt(t, which) {
  const a = W * t, c = Math.cos(a), s = Math.sin(a), k = which === 'moon' ? D * (1 - MU) : -D * MU;
  return { name: which, p: [c * k, 0, -s * k], v: [-s * k * W, 0, -c * k * W], rot: which === 'moon' ? a + Math.PI : WE * t + .35, w: which === 'moon' ? W : WE, R: which === 'moon' ? RM : RE, mu: which === 'moon' ? GM : GE };
}
function pull(p, t) {
  const a = W * t, c = Math.cos(a), s = Math.sin(a), e = -D * MU, m = D * (1 - MU);
  const ex = p[0] - c * e, ez = p[2] + s * e, mx = p[0] - c * m, mz = p[2] + s * m, y = p[1];
  const re = ex * ex + y * y + ez * ez, rm = mx * mx + y * y + mz * mz, ke = -GE / (re * Math.sqrt(re)), km = -GM / (rm * Math.sqrt(rm));
  return [ex * ke + mx * km, y * (ke + km), ez * ke + mz * km];
}
export function rk4(p, v, t, h, a0 = [0, 0, 0], g = 1) {
  const f = (p, t) => add(a0, pull(p, t), g), k1 = f(p, t), v2 = add(v, k1, h / 2), k2 = f(add(p, v, h / 2), t + h / 2), v3 = add(v, k2, h / 2), k3 = f(add(p, v2, h / 2), t + h / 2), v4 = add(v, k3, h), k4 = f(add(p, v3, h), t + h);
  return [[0, 1, 2].map(i => p[i] + h / 6 * (v[i] + 2 * v2[i] + 2 * v3[i] + v4[i])), [0, 1, 2].map(i => v[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))];
}
export function coastStep(p, t) {
  const e = len(sub(p, bodyAt(t, 'earth').p)), m = len(sub(p, bodyAt(t, 'moon').p));
  return .02 * Math.min(Math.sqrt(e ** 3 / GE), Math.sqrt(m ** 3 / GM));
}

// The Lunar Module, about Apollo 15-17 weights
const LM = { descDry: 2700, descFuel: 8840, ascDry: 2150, ascFuel: 2353, descThrust: 45040, ascThrust: 15600, isp: 311 };
const pads = [[4.2, 0, 0], [-4.2, 0, 0], [0, 0, 4.2], [0, 0, -4.2]].map(p => ({ p, pad: 1 }));
const hull = [[0, 7, 0], [2, 4.2, 0], [-2.4, 4.2, 0], [0, 4.2, 2.1], [0, 4.2, -2], [1.5, 6, .5], [-1.5, 6, .5]].map(p => ({ p }));
const skids = [[1.3, 3.3, .9], [-1.3, 3.3, .9], [1.3, 3.3, -1], [-1.3, 3.3, -1]].map(p => ({ p, pad: 1 }));
export const SITE = { lat: .674, lon: 23.473 }, PAD = { lat: 28.608, lon: -80.604 };

export class Ship {
  constructor(height) {
    this.height = height; this.t = 0; this.sas = 'hold'; this.warp = 1; this.events = [];
    this.eng = 1; this.jets = 1; this.shove = 1; this.stab = true; this.axis = [0, 0, 0]; this.band = 0; this.jetT = 0; this.rcsExtra = 0; this.err = [0, 0, 0];   // set by the cockpit systems
    this.cheat = { fuel: false, god: false, thrust: 1, nograv: false }; this.site = dirOf(SITE.lat, SITE.lon); this.reset();
  }
  reset() {
    this.q = [0, 0, 0, 1]; this.w = [0, 0, 0]; this.throttle = 0; this.stage = 'full'; this.fuelD = LM.descFuel; this.fuelA = LM.ascFuel; this.landed = null; this.dead = null;
    this.auto = false; this.hover = null; this.hold = null; this.input = [0, 0, 0]; this.rcs = [0, 0, 0]; this.calm = 0; this.touched = false; this.probe = false; this.left = null; this.accel = 0; this.warp = 1; this.plan = null;
  }
  get com() { return this.stage === 'full' ? 3.2 : 4.7; }
  get mass() { return LM.ascDry + this.fuelA + (this.stage === 'full' ? LM.descDry + this.fuelD : 0); }
  get maxThrust() { return (this.stage === 'full' ? LM.descThrust : LM.ascThrust) * this.cheat.thrust * Math.max(this.eng, .001); }
  get burning() { return this.throttle > 0 && this.fuel > 0 && this.eng > 0 && !this.dead; }
  get fuel() { return this.stage === 'full' ? this.fuelD : this.fuelA; }
  get fuelFrac() { return this.stage === 'full' ? this.fuelD / LM.descFuel : this.fuelA / LM.ascFuel; }
  get dv() { return LM.isp * G0 * Math.log(this.mass / (this.mass - this.fuel)); }
  say(type, data) { this.events.push({ type, data }); }
  main() { const m = bodyAt(this.t, 'moon'); return len(sub(this.p, m.p)) < 6.6e7 ? m : bodyAt(this.t, 'earth'); }
  ground(b, dir) { return b.name === 'moon' ? this.height(spinY(dir, -b.rot)) : 0; }
  // everything the instruments need, measured against the nearer body
  look() {
    const b = this.main(), r = sub(this.p, b.p), R = len(r), up = mul(r, 1 / R), gnd = this.ground(b, up), vO = sub(this.v, b.v), vS = sub(vO, cross([0, b.w, 0], r)), vs = dot(vS, up), hv = add(vS, up, -vs);
    const h = cross(r, vO), en = dot(vO, vO) / 2 - b.mu / R, e = len(sub(mul(cross(vO, h), 1 / b.mu), up)), a = -b.mu / (2 * en), rp = dot(h, h) / b.mu / (1 + e);
    const feet = this.stage === 'full' ? this.com : this.com - 3.3, body = spinY(up, -b.rot), east = unit(cross([0, 1, 0], up)), north = cross(up, east);
    return { b, r, R, up, vO, vS, vs, hv, hs: len(hv), alt: R - b.R - gnd - feet, sea: R - b.R, pe: rp - b.R, ap: e < 1 ? a * (1 + e) - b.R : Infinity, period: e < 1 ? 2 * Math.PI * Math.sqrt(a ** 3 / b.mu) : Infinity, body, east, north, g: b.mu / R / R };
  }
  stageOff() {
    if (this.stage !== 'full' || this.dead) return;
    const b = this.main(); this.left = { b: b.name, p: spinY(sub(this.p, b.p), -b.rot), q: qmul(qaxis([0, 1, 0], -b.rot), this.q), com: this.com, v: this.landed ? null : [...this.v], w: [...this.p] };
    const up = qrot(this.q, [0, 1, 0]); this.p = add(this.p, up, 1.5); this.stage = 'ascent'; this.landed = null; this.v = add(this.v, up, 1.2); this.auto = false; this.hover = null; this.throttle = 1; this.say('stage');
  }
  want(L) {                                       // attitude the autopilot is asking for, or null
    const s = L.sea < 45000 && L.b.name === 'moon' ? L.vS : L.vO;
    if (this.sas === 'prograde') return basis(s, L.up); if (this.sas === 'retrograde') return basis(mul(s, -1), L.up); if (this.sas === 'up') return basis(L.up, this.level(L));
    if (this.sas === 'moon') return basis(sub(bodyAt(this.t, 'moon').p, this.p), L.north); return null;
  }
  level(L) { const f = qrot(this.q, [0, 0, -1]), h = add(f, L.up, -dot(f, L.up)); return len(h) > .1 ? unit(h) : L.north; }
  steer(h, L) {                                   // attitude controller: thrusters chase a wanted turn rate
    const max = (this.stage === 'full' ? .5 : .9) * this.jets, i = this.input, busy = i.some(x => Math.abs(x) > .02); let want = null, rate; this.puff = [0, 0, 0]; this.err = [0, 0, 0]; if (max <= 0) return;
    if (this.auto) want = this.guide(L); else if (!busy && this.stab) want = this.want(L) || (this.sas === 'hold' ? this.hold : null);
    if (want) {
      let e = qmul(qconj(this.q), want); if (e[3] < 0) e = e.map(x => -x);
      const a = 2 * Math.acos(clamp(e[3], -1, 1)), s = Math.sin(a / 2); if (s > 1e-6) this.err = mul([e[0], e[1], e[2]], a / s); if (a < this.band && !this.auto) { rate = len(this.w) > .006 ? [0, 0, 0] : null; } else rate = s > 1e-6 ? mul([e[0], e[1], e[2]], Math.min(a * 1.6, Math.sqrt(a * max) * .8, .45) / s) : [0, 0, 0];
    } else if (busy) { rate = mul(i, .4); this.hold = null; } else if (this.sas === 'off') rate = null; else rate = [0, 0, 0];
    if (!rate && !this.axis.some(x => x) && this.stab) return;
    this.w = this.w.map((x, k) => { const m = this.stab ? this.axis[k] : 2; if (m && !this.auto) { const go = Math.abs(i[k]) > .02 ? Math.sign(i[k]) : 0, kick = m === 2 ? go : go && !this.kicked?.[k] ? go : 0; (this.kicked ??= [0, 0, 0])[k] = go; this.puff[k] = kick; return x + kick * (m === 2 ? max * h * .35 : .0035 * this.jets); } if (!rate) return x; const d = clamp(rate[k] - x, -max * h, max * h); this.puff[k] = Math.abs(d) > max * h * .5 ? Math.sign(d) : 0; this.jetT += .32 * Math.abs(d) / max; return x + d; });
    if (this.sas === 'hold' && !busy && !this.auto && !this.hold && len(this.w) < .004) this.hold = [...this.q];
  }
  // Landing guidance: brake along the ground track, slide down a height profile, then drop straight down onto the target
  guide(L) {
    const up = L.up, g = L.g - L.hs * L.hs / L.R * 1, m = this.mass, amax = this.maxThrust / m;
    if (!this.plan) this.plan = this.pick(L, amax);
    const P = this.plan, s = spinY(P.dir, L.b.rot), ang = Math.atan2(len(cross(up, s)), dot(up, s)), d = ang * L.b.R, to = d > .5 ? unit(add(s, up, -dot(s, up))) : [0, 0, 0], feet = this.stage === 'full' ? this.com : this.com - 3.3, h = Math.min(L.sea - feet - P.h, d < 400 ? 1e9 : L.alt + 200);
    let ah, vWant, vv;
    if (d > 60) {
      const sp = Math.min(Math.sqrt(2 * P.a * d), Math.max(d / 9, 4)); vWant = mul(to, sp); ah = add(mul(sub(vWant, L.hv), 1 / 6), to, sp < d / 9 ? -P.a : -sp / 9);
      const x = clamp((d - 250) / P.d, 0, 1.2), lo = Math.min(P.h0 - 160, 15000), hi = P.h0 - 160 - lo, hw = 160 + lo * Math.sqrt(x) + hi * x ** 1.4, slope = (.5 * lo / Math.sqrt(Math.max(x, .0004)) + 1.4 * hi * x ** .4) / P.d; vv = clamp((x > 0 ? -slope * dot(L.hv, to) : 0) + (hw - h) / 14, -260, 30);
    } else { vWant = mul(to, Math.min(d / 5, 6)); ah = mul(sub(vWant, L.hv), 1 / 2.5); vv = d > 12 || L.hs > 3 ? clamp((40 - h) / 6, -8, 3) : -clamp(h * .16, .9, 16); }
    let av = (vv - L.vs) / 2 + g; av = clamp(av, .15 * L.g, amax * .97); const room = Math.sqrt(Math.max(0, (amax * .99) ** 2 - av * av)), most = Math.min(room, d > 60 && L.hs > 40 ? 99 : av * .55), l = len(ah); if (l > most) ah = mul(ah, most / l);
    const a = add(mul(up, av), ah), n = unit(a), aim = dot(n, qrot(this.q, [0, 1, 0])); this.throttle = clamp(len(a) / amax, 0, 1) * (aim > .5 ? 1 : .0);
    if (this.touched && L.alt < .8) { this.throttle = 0; this.auto = false; this.sas = 'off'; this.say('note', 'Auto-land done. Engine off'); return basis(up, this.level(L)); }
    return basis(n, L.hs > 3 ? L.hv : this.level(L));
  }
  pick(L, amax) {
    let s = this.site, sw = spinY(s, L.b.rot), hd = L.hs > 5 ? unit(L.hv) : null; const d = Math.acos(clamp(dot(L.up, sw), -1, 1)) * L.b.R, need = L.hs * L.hs / 2 / Math.max(d - 200, 1), ok = d < 9000 && L.hs < 200 || hd && dot(unit(add(sw, L.up, -dot(sw, L.up))), hd) > .97 && need < amax * .97 && need > amax * .3;
    let dir = s;
    if (!ok) { const a = amax * .85, dist = L.hs * L.hs / 2 / a + 300 + L.sea * .15, k = dist / L.b.R; dir = spinY(hd ? unit(add(mul(L.up, Math.cos(k)), hd, Math.sin(k))) : L.up, -L.b.rot); this.say('note', 'Too far from the target, so I picked a flat spot ahead'); }
    const e = unit(cross([0, 1, 0], dir)), n = cross(dir, e); let best = 1e9, out = dir;
    for (let i = 0; i < 160; i++) {                 // flattest ground within 240 m
      const r = 240 * Math.sqrt(i / 160), t = i * 2.39996, c = unit(add(add(dir, e, r * Math.cos(t) / RM), n, r * Math.sin(t) / RM)), hs = [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [2.5, 2.5], [-2.5, -2.5]].map(o => this.height(unit(add(add(c, e, o[0] / RM), n, o[1] / RM)))), f = Math.max(...hs) - Math.min(...hs) + r * .0006;
      if (f < best) { best = f; out = c; }
    }
    const hh = this.height(out), dd = Math.max(1, Math.acos(clamp(dot(L.up, spinY(out, L.b.rot)), -1, 1)) * L.b.R);
    return { dir: out, h: hh, d: dd, h0: Math.max(L.sea - hh, 161), a: Math.max(L.hs * L.hs / 2 / Math.max(dd - 100, 1) * 1.01, 1.0) };
  }
  fixed() {                                       // sitting on the ground: carried round by the body's spin
    const b = bodyAt(this.t, this.landed.b), r = spinY(this.landed.p, b.rot); this.p = add(b.p, r); this.v = add(b.v, cross([0, b.w, 0], r)); this.q = qmul(qaxis([0, 1, 0], b.rot), this.landed.q); this.w = [0, 0, 0];
  }
  maxWarp(L) {
    if (this.landed || this.dead) return 100000; if (this.throttle > 0 || this.auto) return 10; if (L.b.name === 'earth' && L.sea < 1.3e5) return 10;
    if (L.alt < 60) return 4; const tti = L.vs < 0 ? L.alt / -L.vs : 1e9; return Math.max(1, Math.min(tti / 1.5, L.alt < 3000 ? 10 : 1e5));
  }
  step(real) {
    if (this.dead) { this.t += real; this.realWarp = 1; this.fixed(); return; }
    let L = this.look(), left = real * Math.min(this.warp, this.maxWarp(L)), n = 0; this.realWarp = left / real;
    if (this.landed) {
      this.t += left; if (this.burning && this.maxThrust * this.throttle / this.mass > L.g * .3 || this.rcs.some(x => x) && this.shove > 0) { this.fixed(); this.landed = null; this.calm = 0; L = this.look(); } else { this.fixed(); return; }
    }
    while (left > 1e-9 && n++ < 1500 && !this.dead && !this.landed) {
      const near = L.alt < 25, burn = this.burning, h = Math.min(left, near ? 1 / 120 : burn || this.auto || this.rcs.some(x => x) || this.rcsExtra || this.input.some(x => x) ? 1 / 30 : L.b.name === 'earth' && L.sea < 1.4e5 ? .1 : Math.max(1 / 30, Math.min(coastStep(this.p, this.t), L.vs < 0 ? Math.max(L.alt / -L.vs / 20, .03) : 1e9)));
      this.tick(h, L, burn, near); left -= h; L = this.look();
    }
  }
  tick(h, L, burn, near) {
    if (h > .2) { const can = this.stab && this.jets > 0, w = can && this.want(L); if (w) this.q = w; else if (can && this.sas !== 'off') this.w = [0, 0, 0]; else this.q = qnorm(qmul(this.q, qaxis(unit(this.w), len(this.w) * h))); if (can && this.hold) this.q = [...this.hold]; } else this.steer(h, L);
    if (this.hover !== null && !this.auto) {       // throttle holds the chosen climb or sink rate, like the real LM's P66
      const c = Math.max(dot(qrot(this.q, [0, 1, 0]), L.up), .35); this.throttle = clamp((L.g - L.hs * L.hs / L.R + (this.hover - L.vs) / .9) / c * this.mass / this.maxThrust, 0, 1); if (this.touched && L.alt < .6 && this.hover <= 0) { this.throttle = 0; this.hover = null; this.sas = 'off'; this.say('note', 'Engine off'); }
      burn = this.burning;
    }
    const m = this.mass, F = burn ? this.maxThrust * this.throttle : 0; let a = mul(qrot(this.q, [0, 1, 0]), F / m); this.accel = F / m;
    if (this.rcsExtra) a = add(a, qrot(this.q, [0, this.rcsExtra * (this.quads8 ?? 1), 0]), 1780 / m); if (this.rcs.some(x => x) && this.shove > 0) this.jetT += .63 * h * this.shove; if (this.rcs.some(x => x)) a = add(a, qrot(this.q, this.rcs), this.shove * 1780 * Math.max(1, this.cheat.thrust / 4) / m);
    if (burn) { const use = F / this.cheat.thrust / (LM.isp * G0) * h, k = this.cheat.fuel ? .25 : 0; if (this.stage === 'full') this.fuelD = Math.max(Math.min(this.fuelD, LM.descFuel * k), this.fuelD - use); else this.fuelA = Math.max(Math.min(this.fuelA, LM.ascFuel * k), this.fuelA - use); if (this.fuel <= 0) this.say('empty'); }
    if (L.b.name === 'earth' && L.sea < 1.4e5) {
      const rho = 1.225 * Math.exp(-Math.max(0, L.sea) / 8000), s = len(L.vS), q = rho * s * s / 2; this.dyn = q; a = add(a, L.vS, -Math.min(rho * s * 16 / 2 / m, .5 / h)); if (q > 60000 && !this.cheat.god) { this.die('Torn apart by the atmosphere', L); return; }
    } else this.dyn = 0;
    let tq = [0, 0, 0];
    if (near) { const c = this.contact(L, m, h); a = add(a, c.a); tq = c.t; if (this.dead) return; }
    [this.p, this.v] = rk4(this.p, this.v, this.t, h, a, this.cheat.nograv ? 0 : 1); this.t += h;
    if (h <= .2) { this.w = add(this.w, tq, h); const s = len(this.w); if (s > 1e-7) this.q = qnorm(qmul(this.q, qaxis(mul(this.w, 1 / s), s * h))); }
    if (near && this.touched && !burn && !this.auto) { this.calm = L.hs < .12 && Math.abs(L.vs) < .08 && len(this.w) < .03 ? this.calm + h : 0; if (this.calm > .6) { const b = bodyAt(this.t, L.b.name); this.landed = { b: b.name, p: spinY(sub(this.p, b.p), -b.rot), q: qmul(qaxis([0, 1, 0], -b.rot), this.q) }; this.hold = null; this.say('landed', { v: this.hit || 0, tilt: Math.acos(clamp(dot(qrot(this.q, [0, 1, 0]), L.up), -1, 1)) * 57.3 }); } }
    if (!near && this.touched && L.alt > 25) { this.touched = false; this.probe = false; }
  }
  contact(L, m, h) {
    const F = [0, 0, 0], T = [0, 0, 0], b = L.b; let any = false; const pts = (this.stage === 'full' ? pads : skids).concat(hull), Ls = this.stage === 'full' ? 1.7 : .1;
    for (const c of pts) {
      const r = qrot(this.q, [c.p[0], c.p[1] - this.com, c.p[2]]), P = add(L.r, r), R = len(P), u = mul(P, 1 / R), e = 2 / R, x = unit(cross([0, 1, 0], u)), z = cross(u, x), h0 = this.ground(b, u), d = R - b.R - h0;
      if (c.pad && d < Ls && !this.probe && this.stage === 'full') { this.probe = true; this.say('contact'); }
      if (d > 0) continue;
      const hx = this.ground(b, unit(add(u, x, e))), hz = this.ground(b, unit(add(u, z, e))), nn = unit(add(add(u, x, -(hx - h0) / 2), z, -(hz - h0) / 2));
      const v = add(L.vS, cross(qrot(this.q, this.w), r)), vn = dot(v, nn), vt = add(v, nn, -vn);
      if (!this.touched || vn < -1) { const hit = Math.max(-vn, len(vt) * .6); if (!any) this.hit = Math.max(this.touched ? this.hit : 0, hit); if (!this.cheat.god) { if (-vn > (c.pad ? 5 : 2.2)) { this.die(c.pad ? `Hit the ground at ${(-vn).toFixed(1)} m/s. The legs give out above 5` : 'The cabin hit the ground', L); return { a: F, t: T }; } } }
      any = true; let fn = Math.max(0, m * (-d * 60 - vn * 6.5)); const s = len(vt), ft = Math.min(fn * .75, m * 5 * s), f = add(mul(nn, fn), vt, s > 1e-6 ? -ft / s : 0), t = cross(r, f);
      for (let k = 0; k < 3; k++) { F[k] += f[k]; T[k] += t[k]; }
    }
    if (any) this.touched = true; if (L.alt < -30) { this.p = add(this.p, L.up, -L.alt + 1); }
    return { a: mul(F, 1 / m), t: mul(qrot(qconj(this.q), T), 1 / (m * 3.2)) };
  }
  die(why, L) { this.dead = why; this.throttle = 0; this.auto = false; this.hover = null; const b = L.b; this.landed = { b: b.name, p: spinY(sub(this.p, b.p), -b.rot), q: qmul(qaxis([0, 1, 0], -b.rot), this.q) }; this.say('crash', { why, v: L.vS, b: b.name }); }
  predict(focus) {                                // the path ahead with engines off, drawn around one body
    let p = this.p, v = this.v, t = this.t; const out = [], b0 = this.main().name; let pe = null, last = Infinity, was = 0, turned = 0, a0 = null, end = '';
    for (let i = 0; i < 2600; i++) {
      const b = bodyAt(t, focus), r = sub(p, b.p); if (i % 2 === 0) out.push([...r]);
      const m = len(sub(p, bodyAt(t, 'moon').p)), e = len(sub(p, bodyAt(t, 'earth').p)); if (m > last && was < 0 && m < 1.2e8 && !pe) pe = { alt: last - RM, t: t - this.t, p: r }; was = m - last; last = m;
      if (m < RM - 2000 || e < RE) { out.push([...r]); end = m < RM ? 'moon' : 'earth'; break; }
      const u = unit(sub(p, bodyAt(t, b0).p)); if (a0) turned += Math.acos(clamp(dot(u, a0), -1, 1)); a0 = u; if (turned > 6.3 && b0 === focus || t - this.t > 12 * 86400) break;
      const h = coastStep(p, t) * 1.6;[p, v] = rk4(p, v, t, h); t += h;
    }
    return { pts: out, pe, end };
  }
  // ---------------------------------------------------------------- cheats
  place(b, dir, alt, vel, up, fwd) { const r = mul(dir, b.R + alt); this.p = add(b.p, r); this.v = add(b.v, vel); this.q = basis(up, fwd); this.w = [0, 0, 0]; this.landed = null; this.hold = null; }
  land() {                                        // the autopilot flies from braking height down; from anywhere else, jump there first
    if (this.dead || this.landed) { this.jump('pdi'); } else { const L = this.look(); if (L.b.name !== 'moon' || L.sea > 30000) { this.jump('pdi'); this.say('note', 'Skipped to the start of the descent. Sit back'); } }
    if (this.stage !== 'full') { this.say('note', 'Auto-land needs the descent stage'); return; } this.plan = null; this.hover = null; this.auto = true;
  }
  sit(which, ll) {
    const b = bodyAt(this.t, which), d = which === 'moon' ? this.flat() : dirOf(ll.lat, ll.lon), u = spinY(d, b.rot), g = this.ground(b, u), west = mul(unit(cross([0, 1, 0], u)), -1); this.place(b, u, g + this.com, [0, 0, 0], u, west);
    this.landed = { b: which, p: spinY(sub(this.p, b.p), -b.rot), q: qmul(qaxis([0, 1, 0], -b.rot), this.q) }; this.touched = this.probe = true; this.fixed();
  }
  flat() { const b = bodyAt(this.t, 'moon'), u = spinY(this.site, b.rot); return this.pick({ b, up: u, hs: 0, hv: [0, 0, 0], R: RM, sea: 500, alt: 500 }, 3).dir; }
  jump(where) {
    const k = this.cheat; this.t = 0; this.reset(); this.sas = 'hold'; const e = bodyAt(0, 'earth'), m = bodyAt(0, 'moon'), s = spinY(this.site, m.rot), west = mul(unit(cross([0, 1, 0], s)), -1);
    const along = (km, alt, speed, down, hs) => { const a = -km * 1000 / RM, u = unit(add(mul(s, Math.cos(a)), west, Math.sin(a))), f = unit(add(mul(west, Math.cos(a)), s, -Math.sin(a))), vel = add(add(mul(f, speed), u, -down), cross([0, W, 0], u), speed < 1000 ? RM + alt : 0); this.place(m, u, alt, vel, hs === 'brake' ? mul(f, -1) : unit(add(u, f, -hs)), hs === 'brake' ? u : f); };
    const g = this.height(this.site) + this.com;
    if (this.loan && where !== 'pad') { k.thrust = this.loan[0]; k.fuel = this.loan[1]; this.loan = null; }
    if (where === 'pad') { this.loan ??= [k.thrust, k.fuel]; k.thrust = Math.max(k.thrust, 10); k.fuel = true; this.sit('earth', PAD); this.sas = 'up'; }
    if (where === 'leo') { const u = spinY([1, 0, 0], -1.9), f = cross([0, 1, 0], u); this.place(e, u, 185000, mul(f, Math.sqrt(GE / (RE + 185000))), f, u); this.sas = 'prograde'; }
    if (where === 'tli' || where === 'arrive') {
      const u = [Math.cos(TLI.a), 0, -Math.sin(TLI.a)], f = cross([0, 1, 0], u); this.place(e, u, 185000, mul(f, TLI.v), f, u); this.sas = 'moon';
      if (where === 'arrive') while (len(sub(this.p, bodyAt(this.t, 'moon').p)) > 1.5e7) { const h = coastStep(this.p, this.t);[this.p, this.v] = rk4(this.p, this.v, this.t, h); this.t += h; }
    }
    if (where === 'llo') { along(1500, 110000, Math.sqrt(GM / (RM + 110000)), 0, 'brake'); this.sas = 'retrograde'; }
    if (where === 'pdi') { along(535, 15200, 1693, 0, 'brake'); this.sas = 'retrograde'; }
    if (where === 'gate') { along(6.2, g + 2100, 105, 32, .7); this.fuelD = 1750; this.throttle = .45; }
    if (where === 'final') { along(.12, g + 150, 9, 3, .08); this.fuelD = 900; this.hover = -3; this.sas = 'up'; }
    if (where === 'moon') { this.sit('moon'); this.fuelD = 600; }
    this.say('jump', where);
  }
  circularize() { if (this.landed || this.dead) return; const L = this.look(), h = add(L.vO, L.up, -dot(L.vO, L.up)), f = len(h) > 20 ? unit(h) : mul(L.east, L.b.name === 'moon' ? -1 : 1); this.v = add(L.b.v, f, Math.sqrt(L.b.mu / L.R)); this.say('note', 'Orbit made round'); }
  freeze() { if (this.landed || this.dead) return; const L = this.look(); this.v = sub(this.v, L.vS); this.w = [0, 0, 0]; this.say('note', 'Stopped dead. Gravity still works'); }
  refuel() { this.fuelD = LM.descFuel; this.fuelA = LM.ascFuel; this.say('note', 'Tanks full'); }
  skip() {                                        // coast to the next low point without waiting for it
    if (this.landed || this.dead) return; let was = null, moon = this.main().name === 'moon', tEnd = this.t + 12 * 86400; this.throttle = 0; this.hover = null; this.auto = false;
    for (let i = 0; i < 60000 && this.t < tEnd; i++) {
      const L = this.look(), towards = bodyAt(this.t, 'moon'), r = moon || L.b.name === 'moon' ? L.r : sub(this.p, towards.p), v = moon || L.b.name === 'moon' ? L.vO : sub(this.v, towards.v), rd = dot(r, v); if (L.vs < 0 && L.alt < 9000) { this.say('note', 'Stopped early: ground coming up'); return; }
      if (was !== null && was < 0 && rd >= 0) { this.say('note', `Lowest point: ${Math.round(L.sea / 1000).toLocaleString('en-US')} km up`); return; } was = rd; const h = coastStep(this.p, this.t) * .4;[this.p, this.v] = rk4(this.p, this.v, this.t, h); this.t += h;
    }
    this.say('note', 'No close approach ahead');
  }
}
export const TLI = { a: 4.014968919754032, v: 10950 };   // solveTLI(10950): angle ahead of the Moon, and the speed, for a pass 110 km above it
export function solveTLI(v = 10935, alt = 110000) {
  const pass = a => { let t = 0; const e = bodyAt(0, 'earth'), u = [Math.cos(a), 0, -Math.sin(a)]; let p = add(e.p, u, RE + 185000), w = add(e.v, cross([0, 1, 0], u), v), last = 1e12; for (let i = 0; i < 20000; i++) { const m = bodyAt(t, 'moon'), r = sub(p, m.p), d = len(r); if (d > last && d < 2e8) { const s = sub(w, m.v); return { d: last, side: Math.sign(cross(r, s)[1]) }; } last = d; const h = coastStep(p, t) * .5;[p, w] = rk4(p, w, t, h); t += h; if (t > 9e5) break; } return { d: 1e12, side: 0 }; };
  let best = [1e12, 0]; const sc = a => { const r = pass(a); return r.side < 0 ? Math.abs(r.d - RM - alt) : Math.abs(r.d) + 1e7; };
  for (let a = 0; a < 6.283; a += .02) { const s = sc(a); if (s < best[0]) best = [s, a]; } for (let k = .02; k > 1e-9; k *= .5) for (const a of [best[1] - k, best[1] + k]) { const s = sc(a); if (s < best[0]) best = [s, a]; } return best;
}
