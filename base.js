// Shared by both capsules: where every switch is, how it moves, and who is told. No graphics.
export const LIVE = new Set(['toggle', 'rotary', 'button', 'tele', 'pull', 'fuse', 'lever', 'wheel', 'hinge', 'hatch', 'ring']);
export class Panel {
  constructor(flight, LIST, prefix) {
    this.f = flight; this.info = {}; this.list = LIST; this.prefix = prefix; this.sw = {}; this.bad = {}; this.out = []; this.lamp = {}; this.g = {}; this.dig = {}; this.stick = [0, 0, 0]; this.trans = [0, 0, 0]; this.gnd = {};
    for (const [id, node, kind, d] of LIST) this.info[id] = { id, node, kind, ...d };
  }
  say(text, kind = 'crew') { this.out.push({ text, kind }); }
  s(id) { return this.sw[id]; }
  on(id) { return this.sw[id] === 1; }
  zero() { for (const id in this.info) { const c = this.info[id]; this.sw[id] = c.kind === 'toggle' || c.kind === 'rotary' ? c.start : c.kind === 'fuse' ? 1 : c.kind === 'wheel' ? .6 : 0; } }
  value(id) {
    const c = this.info[id], v = this.sw[id]; if (c.kind === 'toggle') return c.pos.find(p => p[0] === v)?.[1] || ''; if (c.kind === 'rotary') return c.pos[v]?.[1] || ''; if (c.kind === 'fuse') return v === 1 ? 'Fuse 1' : v ? 'Fuse 2' : 'Off'; if (c.kind === 'wheel') return Math.round(v * 100) + '%';
    if (c.kind === 'lever') return this.levers?.[id]?.[Math.round(v * (this.levers[id].length - 1))] || Math.round(v * 100) + '%'; if (c.kind === 'pull') return v ? 'Pulled' : 'In'; if (c.kind === 'hinge') return v ? 'Open' : 'Shut'; if (c.kind === 'gauge' || c.kind === 'pointer') return this.reading(id); if (c.kind === 'light' || c.kind === 'tele') { const l = this.lamp[id]; return l ? (typeof l === 'string' ? l[0].toUpperCase() + l.slice(1) : 'Lit') : 'Dark'; } return '';
  }
  reading(id) { const c = this.info[id], v = this.g[id]; if (v === undefined) return ''; if (c.kind === 'pointer' && c.labels && c.labels.every(x => x !== '')) return String(Math.round(this.raw?.[id] ?? 0)); return c.cal ? String(Math.round(v * 10) / 10) : ''; }
  // set a control to a value, exactly as a hand would
  set(id, v) {
    const c = this.info[id]; if (!c || !LIVE.has(c.kind) || this.f.dead) return false; const was = this.sw[id]; if (c.kind === 'button' || c.kind === 'tele' || c.kind === 'ring' || c.kind === 'hatch') { this.act(id, v); this.sw[id] = v; return true; } if (was === v) return false; this.sw[id] = v; this.act(id, v, was); return true;
  }
  // one click: the next position up or down
  click(id, dir = 1) {
    const c = this.info[id], v = this.sw[id]; if (!c) return; if (c.kind === 'toggle') { const p = c.pos.map(x => x[0]).sort((a, b) => a - b); let i = p.indexOf(v) + dir; if (p.length === 2) i = 1 - p.indexOf(v); else if (i < 0 || i >= p.length) i = dir > 0 ? 0 : p.length - 1; return this.set(id, p[i]); }
    if (c.kind === 'rotary') return this.set(id, (v + dir + c.pos.length) % c.pos.length); if (c.kind === 'fuse') return this.set(id, v === 1 ? 0 : v === 0 ? -1 : 1); if (c.kind === 'pull' || c.kind === 'hinge') return this.set(id, v ? 0 : 1); if (c.kind === 'wheel' || c.kind === 'lever') { const n = c.kind === 'lever' && this.levers?.[id] ? this.levers[id].length - 1 : 4, w = Math.round(v * n) + dir; return this.set(id, (w < 0 ? n : w > n ? 0 : w) / n); }
  }
  act() { }
}
export const LB = 4.4482;
