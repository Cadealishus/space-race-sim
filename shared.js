// What every ship shares: the picture on the screen, the file loader and which game is awake
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const $ = id => document.getElementById(id);
export const phone = matchMedia('(pointer:coarse)').matches;
export const gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
gl.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;

// ---------------------------------------------------------------- files
const SIZE = { 'lm.glb': 9211592, 'cockpit.glb': 7907208, 'moon.jpg': 1495387, 'moonheight.png': 1843082, 'earth.jpg': 772883, 'clouds.jpg': 122225, 'mercury_in.glb': 4489424, 'mercury_out.glb': 1455188, 'gemini_in.glb': 6768984, 'gemini_out.glb': 2575084 };
let got = 0, total = 0;
const show = () => { $('prog').value = total ? got / total : 0; $('loadT').textContent = `${(got / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB`; };
export function begin(title) { got = total = 0; $('loadH').textContent = title; $('loadT').textContent = 'Starting'; $('prog').value = 0; $('load').hidden = false; }
export async function file(name) {
  total += SIZE[name] || 0; const r = await fetch('./' + name); if (!r.ok) throw Error(name + ' ' + r.status); const rd = r.body.getReader(), parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; show(); } return new Blob(parts);
}
// Both games use the same Earth and clouds, so a picture is fetched and sent to the graphics card once
const pictures = {};
export const picture = (name, srgb = true) => pictures[name] ??= (async () => { const t = new THREE.Texture(await bitmap(await file(name), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; return t; })().catch(e => { delete pictures[name]; throw e; });
// The model loader has to do without createImageBitmap. Models can load side by side, so it only comes back when the last one is done
export const bitmap = window.createImageBitmap.bind(window); const native = window.createImageBitmap; let models = 0;
export const model = async name => { const buf = await (await file(name)).arrayBuffer(); models++; window.createImageBitmap = undefined; try { return (await new GLTFLoader().parseAsync(buf, '')).scene; } finally { if (!--models) window.createImageBitmap = native; } };
