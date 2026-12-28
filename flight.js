// Flight physics for Mercury-Redstone and Gemini-Titan. No drawing, no switches. Metres, seconds, kilograms.
// Frame: Earth's centre, not turning, +y north. Body: x right, y towards the crew's heads, z towards the blunt end.
import * as V from './vec.js';
const { add, sub, mul, dot, cross, len, unit, clamp, qmul, qconj, qnorm, qrot, qaxis, aim } = V;
export const MU = 3.986004418e14, RE = 6371000, WE = 7.2921159e-5, G0 = 9.80665, FT = 3.28084, PAD = { lat: 28.4, lon: -80.55 };
export const dirOf = (lat, lon) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return [Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o)]; };
export const latLon = d => [Math.asin(clamp(d[1] / len(d), -1, 1)) * 57.29578, Math.atan2(-d[2], d[0]) * 57.29578];
export const spinY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
// 1962 standard atmosphere, coarse: [height, density]
const AIR = [[0, 1.225], [5e3, .7364], [11e3, .3639], [15e3, .1948], [20e3, .0889], [25e3, .0401], [30e3, .0184], [40e3, .004], [50e3, 1.03e-3], [60e3, 3.1e-4], [70e3, 8.3e-5], [80e3, 1.85e-5], [90e3, 3.4e-6], [100e3, 5.6e-7], [120e3, 2.2e-8], [150e3, 2.1e-9], [200e3, 2.5e-10], [300e3, 1.9e-11]];
export function rho(h) { if (h <= 0) return 1.225; for (let i = 1; i < AIR.length; i++) if (h < AIR[i][0]) { const [a, x] = AIR[i - 1], [b, y] = AIR[i]; return x * Math.exp(Math.log(y / x) * (h - a) / (b - a)); } return 0; }
export const psi = h => 14.7 * (h < 11e3 ? (1 - 2.25577e-5 * Math.max(h, 0)) ** 5.25588 : .2234 * Math.exp(-(h - 11e3) / 6341.6));

export const CRAFT = {
  mercury: {
    name: 'Mercury', capsule: 1100, parts: { retro: 190, tower: 540 }, nose: 45, area: 2.81, cd: 1.5, inertia: [400, 400, 280], com: .55, lift: 0,
    stages: [{ dry: 3950, fuel: 23600, sl: 336e3, vac: 362e3, flow: 164.5, area: 2.5 }], chute: { drogue: 2.6, main: 290, mainV: 9.1 }, az: 105, pad: 21.2
  },
  gemini: {
    name: 'Gemini', capsule: 2150, parts: { equip: 640, retro: 560 }, nose: 145, area: 4.2, cd: 1.5, inertia: [1700, 1700, 900], com: .9, lift: .19,
    stages: [{ dry: 4700, fuel: 114700, sl: 1913e3, vac: 2110e3, flow: 745, area: 7.3 }, { dry: 2700, fuel: 26200, sl: 0, vac: 445e3, flow: 143.5, area: 7.3 }], chute: { drogue: 4.4, main: 515, mainV: 9.1 }, az: 72, pad: 33.7
  }
};
export class Flight {
  constructor(kind) { this.kind = kind; this.C = CRAFT[kind]; this.cheat = { fuel: false, god: false }; this.reset(); }
  get turn() { return WE * this.t + 1.2; }                                      // how far Earth has turned
  reset() {
    const C = this.C; this.t = -30; this.events = []; this.on = new Set(['tower', 'retro', 'equip', 'nose', 'fairing'].filter(k => C.parts[k] || k === 'nose' || (k === 'fairing' && this.kind === 'gemini')));
    this.stage = 0; this.fuel = C.stages.map(s => s.fuel); this.engine = false; this.held = true; this.hold = true; this.landed = 'pad'; this.dead = null; this.w = [0, 0, 0]; this.acc = 0; this.gvec = [0, 0, 0]; this.q = [0, 0, 0, 1];
    this.chute = { drogue: 0, main: 0, reserve: 0, cut: false, tilt: 0 }; this.push = [0, 0, 0]; this.torque = [0, 0, 0]; this.bag = false; this.shut = false; this.heat = 0; this.burnt = 0; this.maxG = 0; this.agena = null; this.docked = false; this.extra = 0; this.insert = null; this.escape = 0; this.onPad();
  }
  onPad() { const up = spinY(dirOf(PAD.lat, PAD.lon), this.turn); this.p = mul(up, RE + this.C.pad); this.v = cross([0, WE, 0], this.p); const e = unit(cross([0, 1, 0], up)), n = cross(up, e), a = this.C.az / 57.29578; this.down = add(mul(e, Math.sin(a)), n, Math.cos(a)); this.q = aim(up, mul(this.down, -1)); }
  say(type, data) { this.events.push({ type, data }); }
  get boosting() { return this.stage < this.C.stages.length; }
  get mass() { const C = this.C; let m = C.capsule + (this.on.has('nose') ? C.nose : 0) + this.extra; for (const k in C.parts) if (this.on.has(k)) m += C.parts[k]; for (let i = this.stage; i < C.stages.length; i++) m += C.stages[i].dry + this.fuel[i]; return m; }
  look() {
    const r = this.p, R = len(r), up = mul(r, 1 / R), vR = sub(this.v, cross([0, WE, 0], r)), vs = dot(this.v, up), hv = add(this.v, up, -vs), h = cross(r, this.v), en = dot(this.v, this.v) / 2 - MU / R, e = len(sub(mul(cross(this.v, h), 1 / MU), up)), a = -MU / 2 / en, rp = dot(h, h) / MU / (1 + e);
    const alt = R - RE, fw = len(hv) > 60 ? unit(hv) : this.down, gs = add(vR, up, -dot(vR, up)); return { R, up, alt, vR, vs, hv, fw, side: cross(fw, up), speed: len(this.v), air: len(vR), ground: len(gs), pe: rp - RE, ap: a * (1 + e) - RE, period: a > 0 ? 2 * Math.PI * Math.sqrt(a ** 3 / MU) : Infinity, dens: rho(alt), at: spinY(up, -this.turn) };
  }
  // pitch, yaw, roll in degrees against a frame that looks along `fw` with `up` overhead
  angles(fw, up, q = this.q) { const n = qrot(q, [0, 0, -1]), y = qrot(q, [0, 1, 0]), s = cross(fw, up), p = Math.asin(clamp(dot(n, up), -1, 1)), yaw = Math.atan2(dot(n, s), dot(n, fw)), r0 = unit(cross(n, up)); return [p * 57.29578, yaw * 57.29578, Math.atan2(-dot(y, r0), dot(y, cross(r0, n))) * 57.29578]; }
  fall(p, v, h) {
    const f = p => mul(p, -MU / Math.pow(dot(p, p), 1.5)), k1 = f(p), v2 = add(v, k1, h / 2), k2 = f(add(p, v, h / 2)), v3 = add(v, k2, h / 2), k3 = f(add(p, v2, h / 2)), v4 = add(v, k3, h), k4 = f(add(p, v3, h));
    return [[0, 1, 2].map(i => p[i] + h / 6 * (v[i] + 2 * v2[i] + 2 * v3[i] + v4[i])), [0, 1, 2].map(i => v[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))];
  }
  ignite() { this.engine = true; this.shut = false; this.say('ignition'); }
  cutoff(why) { if (!this.engine) return; this.engine = false; this.say('cutoff', { stage: this.stage, why }); }
  drop(k) { if (!this.on.delete(k)) return false; this.say('drop', k); return true; }
  dropStage() { if (!this.boosting) return; const s = this.stage++; this.say('stage', s); }
  leaveBooster() { if (!this.boosting) return; this.cutoff('separation'); const s = this.stage; this.stage = this.C.stages.length; this.say('separate', s); }
  // the pitch plan: Redstone flies a fixed one, Titan's second stage steers for a height and a flat path
  guide(L, dt) {
    const T = this.t, merc = this.kind === 'mercury'; let pitch;
    if (merc) pitch = T < 16 ? 90 : 90 - 47 * V.clamp((T - 16) / 105, 0, 1) ** .8;
    else if (this.stage === 0) pitch = T < 20 ? 90 : 90 - 68 * V.clamp((T - 20) / 128, 0, 1) ** .72;
    else { const ac = this.thrust(L) / this.mass, g = MU / L.R ** 2 - dot(L.hv, L.hv) / L.R, tgo = Math.max(8, (7830 - len(L.hv)) / ac), want = 161e3 - L.alt, a = 6 * want / tgo ** 2 - 4 * L.vs / tgo; pitch = Math.asin(clamp((g + a) / ac, -.45, .75)) * 57.3; }
    const c = Math.cos(pitch / 57.29578), n = add(mul(this.down2(L), c), L.up, Math.sin(pitch / 57.29578)), t = aim(n, merc || T < 30 ? mul(this.down2(L), -1) : mul(L.up, -1)); let e = qmul(qconj(this.q), t); if (e[3] < 0) e = e.map(x => -x); const a = 2 * Math.acos(clamp(e[3], -1, 1)), s = Math.sin(a / 2) || 1, w = clamp(a * 1.2, 0, .06); this.w = a > 1e-5 ? [e[0], e[1], e[2]].map(x => x / s * w) : [0, 0, 0];
  }
  down2(L) { return unit(add(this.down, L.up, -dot(this.down, L.up))); }
  thrust(L) { const s = this.C.stages[this.stage]; return s && this.engine ? s.vac - (s.vac - s.sl) * L.dens / 1.225 : 0; }
  step(dt) {
    if (this.dead) return; const C = this.C; let L = this.look();
    if (this.landed) { if (this.landed === 'pad') { if (!this.hold) this.t += dt; this.onPad(); if (this.engine && this.t >= 0) { this.landed = null; this.say('liftoff'); } this.acc = 1; this.gvec = [0, 0, 1]; } else { this.t += dt; const up = L.up; this.p = mul(spinY(up, WE * dt), RE + .6 + .3 * Math.sin(this.t * 1.1)); this.v = cross([0, WE, 0], this.p); const f = aim(add(up, unit(add(this.down, up, -dot(this.down, up))), .22 * Math.sin(this.t * .8) + (this.chute.tilt ? 1.2 : .1)), this.down); this.q = qnorm(this.q.map((x, i) => x * .97 + f[i] * .03 * Math.sign(this.q.reduce((s, y, j) => s + y * f[j], 0) || 1))); this.acc = 1; } this.moveAgena(dt); return; }
    const m = this.mass, nose = qrot(this.q, [0, 0, -1]), air = L.dens * dot(L.vR, L.vR) / 2, vh = unit(L.vR); let F = [0, 0, 0], tq = [...this.torque];
    if (this.engine) { const s = C.stages[this.stage]; F = add(F, nose, this.thrust(L)); this.fuel[this.stage] -= this.cheat.fuel && this.kind !== 'mercury' ? s.flow * dt * .999 : s.flow * dt; if (this.fuel[this.stage] <= 0) { this.fuel[this.stage] = 0; this.cutoff('empty'); } }
    if (this.escape > 0) { F = add(F, nose, 231e3); F = add(F, qrot(this.q, [0, 1, 0]), 9e3); this.escape -= dt; }
    F = add(F, qrot(this.q, this.push));
    let drag = 0;
    if (air > 1e-4) {
      if (this.boosting) { const mach = L.air / 310, cd = mach < .8 ? .35 : mach < 1.4 ? .65 : .4; drag = air * cd * C.stages[this.stage].area; }
      else { const c = this.chute, d = -dot(nose, vh); drag = air * C.area * (C.cd * (.55 + .45 * Math.max(d, 0))); if (!c.cut) { drag += air * (c.drogue * C.chute.drogue + (c.main + c.reserve) * C.chute.main * (m / (this.kind === 'mercury' ? 1140 : 2150))); }
        const hang = c.main + c.reserve > .02 && !c.cut, up = L.up, z = qrot(this.q, [0, 0, 1]), to = hang ? (c.tilt ? unit(add(mul(up, -1), this.down2(L), -.7 * c.tilt)) : mul(up, -1)) : vh, k = Math.min(hang ? 900 * C.inertia[0] / 400 : air * C.area * .11 + (c.drogue && !c.cut ? air * C.chute.drogue * 1.1 : 0), C.inertia[0] * 60), ax = qrot(qconj(this.q), cross(z, to));
        tq = add(tq, ax, k); const dm = clamp(air * .0025 + (hang ? 1.2 : 0) + c.drogue * .8, 0, 3); tq = add(tq, [this.w[0] * C.inertia[0], this.w[1] * C.inertia[1], this.w[2] * C.inertia[2] * (hang ? .5 : .05)], -dm);
        if (C.lift && !hang) F = add(F, unit(add(qrot(this.q, [0, -1, 0]), vh, dot(qrot(this.q, [0, 1, 0]), vh))), air * C.area * C.cd * C.lift * Math.max(d, 0)); }
      F = add(F, vh, -Math.min(drag, m * L.air / dt * .5));
    }
    const a = mul(F, 1 / m); this.gvec = mul(qrot(qconj(this.q), a), 1 / G0); this.acc = len(a) / G0 * (dot(a, nose) < 0 ? -1 : 1); this.maxG = Math.max(this.maxG, Math.abs(this.acc));
    // heating, in rough MW per square metre
    this.heat = 1.83e-4 * Math.sqrt(L.dens / 1.2) * L.air ** 3 / 1e6; const wrong = !this.boosting && this.heat > .12 && -dot(nose, vh) < .3; this.burnt = wrong ? this.burnt + dt : Math.max(0, this.burnt - dt); if (this.burnt > 8 && !this.cheat.god) return this.die('The heat shield was facing the wrong way and the capsule burned up');
    const c = this.chute; for (const k of ['drogue', 'main', 'reserve']) if (c[k + 'Go'] && c[k] < 1) { c[k] = Math.min(1, c[k] + dt / (k === 'drogue' ? 1 : 5)); if (k !== 'drogue' && air > 9000 && c[k] > .1 && !this.cheat.god) { c[k] = 0; c[k + 'Go'] = false; c[k + 'Torn'] = true; this.say('torn', k); } }
    if (this.boosting && !this.shut) this.guide(L, dt); else { const I = this.boosting ? C.inertia.map(x => x * 900) : C.inertia; this.w = this.w.map((x, i) => x + tq[i] / I[i] * dt); }
    this.q = qnorm(qmul(this.q, qnorm([this.w[0] * dt / 2, this.w[1] * dt / 2, this.w[2] * dt / 2, 1])));
    this.v = add(this.v, a, dt); [this.p, this.v] = this.fall(this.p, this.v, dt); this.t += dt; this.moveAgena(dt); L = this.look();
    if (this.boosting && this.engine && this.stage === 1 && L.ap > 224e3 && L.pe > 1e5) { this.insert = Math.round((7.85e3 - L.speed)); this.cutoff('orbit'); }
    if (L.alt <= 0) { const hit = len(sub(this.v, cross([0, WE, 0], this.p))); this.hit = hit; if (hit > (this.bag ? 13 : 12) && !this.cheat.god) return this.die(`Hit the ocean at ${Math.round(hit)} metres a second`); this.landed = 'sea'; this.w = [0, 0, 0]; this.p = mul(L.up, RE + .6); this.say('splash', { hit, g: this.bag ? 15 : 45 }); }
  }
  die(why) { this.dead = why; this.engine = false; this.say('dead', why); }
  putAgena(ahead, below = 0, side = 0) { const L = this.look(), a = ahead / L.R, f = L.fw; this.agena = { p: add(add(mul(L.up, (L.R - below) * Math.cos(a)), f, (L.R - below) * Math.sin(a)), L.side, side), v: null, q: null }; const up = unit(this.agena.p), d = unit(cross(cross(L.up, f), up)); this.agena.v = mul(d, Math.sqrt(MU / len(this.agena.p))); }
  moveAgena(dt) {
    const A = this.agena; if (!A) return; if (this.docked) { const n = qrot(this.q, [0, 0, -1]); A.p = add(this.p, n, this.reach); A.v = [...this.v]; A.q = this.dockQ ? qmul(this.q, this.dockQ) : A.q; return; } [A.p, A.v] = this.fall(A.p, A.v, dt); const up = unit(A.p), f = unit(add(A.v, up, -dot(A.v, up))); A.q = aim(mul(f, -1), up);
    // its docking cone points back along the orbit, towards a ship that is chasing it
    const n = qrot(this.q, [0, 0, -1]), d = sub(A.p, this.p), D = len(d), rv = sub(A.v, this.v); this.reach = 4.1; A.range = D; A.rate = dot(rv, unit(d));
    if (D < this.reach + .15 && !this.boosting && !this.on.has('fairing')) { const line = dot(n, unit(d)), face = dot(n, f), s = len(rv); if (line > .985 && face > .97 && s < .8) { this.docked = true; this.v = [...A.v]; this.w = [0, 0, 0]; this.dockQ = qmul(qconj(this.q), A.q); this.say('dock', s); } else if (s > .15) { this.v = add(this.v, unit(d), -(Math.max(0, dot(sub(this.v, A.v), unit(d))) * 1.3)); this.p = add(this.p, unit(d), D - this.reach - .15); if (s > 3 && !this.cheat.god) this.die(`Rammed the Agena at ${s.toFixed(1)} metres a second`); else this.say('bump', s); } }
  }
  // where it would come down from here. up = share of the lift that points up (1 up, 0 rolling, -1 down); kick = slowing at retro-fire, m/s
  predict(up = 0, kick = 0, side = 0) {
    const C = this.C, L0 = this.look(); let p = this.p, v = kick ? add(this.v, unit(this.v), -kick) : this.v, t = 0; const m = C.capsule + C.nose, B = C.area * C.cd / m;
    for (let i = 0; i < 6000; i++) { const R = len(p), h = R - RE; if (h < 3000) { const a = this.turn + WE * t; return { at: spinY(mul(p, 1 / R), -a), t }; } const dt = h > 13e4 ? 10 : h > 7e4 ? 2 : .5, vr = sub(v, cross([0, WE, 0], p)), s = len(vr), D = Math.min(rho(h) * s * s / 2 * B, s / dt * .5), n = unit(vr), u = unit(add(mul(p, 1 / R), n, -dot(n, p) / R)); v = add(v, n, -D * dt); if (C.lift) { v = add(v, u, D * C.lift * up * dt); if (side) v = add(v, cross(n, u), D * C.lift * side * dt); } [p, v] = this.fall(p, v, dt); t += dt; if (t > 9000) break; } return null;
  }
  // big time steps for coasting. The attitude keeps its place against the ground below if `ride` is set
  coast(dt, ride) {
    const L = this.look(), n = Math.max(1, Math.ceil(dt / 2)), h = dt / n; let a = ride ? this.angles(L.fw, L.up) : null; for (let i = 0; i < n; i++) { [this.p, this.v] = this.fall(this.p, this.v, h); this.t += h; this.moveAgena(h); if (len(this.p) - RE < 121e3) break; } if (ride) { const M = this.look(), rel = qmul(qconj(aim(L.fw, L.up)), this.q); this.q = qmul(aim(M.fw, M.up), rel); } else this.q = qnorm(qmul(this.q, qnorm([this.w[0] * dt / 2, this.w[1] * dt / 2, this.w[2] * dt / 2, 1]))); this.acc = 0; this.gvec = [0, 0, 0];
  }
}
