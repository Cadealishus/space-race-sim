// One game, three ships. Each game (capsules.js, lander.js) sleeps while the other one flies
import { begin } from './shared.js';

const $ = id => document.getElementById(id);
const SHIPS = { mercury: ['Mercury', 'Freedom 7', './capsules.js'], gemini: ['Gemini', 'Gemini 3', './capsules.js'], lander: ['Lunar Module', 'Lunar Module', './lander.js'] };
const games = {}; let now = null, game = null, busy = false, saved = window.claude?.hot?.data?.state;

async function pick(k) {
  if (busy || k === now) { if (k === now) $('menu').hidden = true; return; } busy = true; const [, title, src] = SHIPS[k];
  try {
    $('menu').hidden = true; $('help').hidden = true; if (game) await game.sleep(); game = null; now = null; document.body.dataset.game = ''; begin(title); mark(k);
    const g = games[src] ??= await import(src); if (k === 'lander' && saved?.lander) { g.restore(saved.lander); } if (k === 'lander') saved = null;
    await g.load(k); document.body.dataset.game = k === 'lander' ? 'lander' : 'capsule'; $('title').textContent = title; $('yaw').children[0].textContent = k === 'lander' ? 'Turn left' : 'Roll left'; $('yaw').children[1].textContent = k === 'lander' ? 'Turn right' : 'Roll right'; g.wake(); game = g; now = k; $('load').hidden = true; $('view').focus({ preventScroll: true });
    try { history.replaceState(null, '', '#' + k); } catch { }
  } catch (e) { console.error(e); mark(null); $('load').hidden = true; $('menuErr').textContent = `${title} didn’t load (${e.message}). Pick it again to retry.`; $('menu').hidden = false; } finally { busy = false; }
}
const mark = k => { for (const b of document.querySelectorAll('[data-ship]')) b.setAttribute('aria-pressed', b.dataset.ship === k); };
for (const b of document.querySelectorAll('[data-ship]')) b.addEventListener('click', () => { pick(b.dataset.ship); b.blur(); });

// the top bar and bottom panel change height with the ship and the screen, and everything else sits between them
const fit = new ResizeObserver(() => { const s = document.documentElement.style; s.setProperty('--bar', $('bar').offsetHeight + 'px'); s.setProperty('--foot', Math.max($('panelC').offsetHeight, $('panelL').offsetHeight) + 'px'); });
for (const id of ['bar', 'panelC', 'panelL']) fit.observe($(id));

window.claude?.hot?.snapshot?.(() => ({ state: { ship: now, lander: games['./lander.js']?.save() ?? saved?.lander } }));
Object.assign(window, { simShip: pick, simNow: () => busy ? null : now });
const first = saved?.ship || location.hash.slice(1); if (SHIPS[first]) pick(first); else $('menu').hidden = false;
