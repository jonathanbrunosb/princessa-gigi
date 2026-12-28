import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Aleatório com semente: o cenário é sempre o mesmo. */
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const h3 = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x: number, y: number, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a: number, b: number, t: number) => a + (b - a) * t, c = (i: number, j: number, k: number) => h3(X + i, Y + j, Z + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
export const fbm = (x: number, y: number, z = 0) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;
export const C = (h: THREE.ColorRepresentation) => new THREE.Color(h);
export const mixC = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, THREE.MathUtils.clamp(t, 0, 1));

type Paint = THREE.ColorRepresentation | ((x: number, y: number, z: number, nx: number, ny: number, nz: number) => THREE.Color);
/** Pinta os vértices: base de todo o visual "pintado à mão" dos cenários. */
export function paint(geo: THREE.BufferGeometry, col: Paint) {
  const p = geo.attributes.position, n = geo.attributes.normal, a = new Float32Array(p.count * 3); const fixed = typeof col === 'function' ? null : C(col as any);
  for (let i = 0; i < p.count; i++) { const c = fixed ?? (col as any)(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
export function displace(geo: THREE.BufferGeometry, fn: (v: THREE.Vector3, n: THREE.Vector3) => void) {
  const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i); fn(v, m); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals(); return geo;
}
export function smooth(geo: THREE.BufferGeometry) { const g = geo.clone(); g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g, 1e-3); m.computeVertexNormals(); return m; }
export function flat(geo: THREE.BufferGeometry) { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); return g; }
/** Junta geometrias pintadas em uma só (1 draw call). */
export function merge(list: THREE.BufferGeometry[], keepUv = false) {
  const l = list.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color', ...(keepUv ? ['uv'] : [])].includes(k)) q.deleteAttribute(k); if (!q.attributes.color) paint(q, '#fff'); return q; });
  return mergeGeometries(l, false)!;
}
export const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) {
  const e = document.createElement('canvas'); e.width = w; e.height = h; draw(e.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(e); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let glow: THREE.Texture | null = null;
export const glowTex = () => (glow ??= canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));

/** Relevo fino reutilizado em rochas, neve e troncos. */
let bump: THREE.Texture | null = null;
export const grainTex = () => (bump ??= (() => {
  const t = canvasTex(256, 256, (c) => { const d = c.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const a = (x / 256) * Math.PI * 2, b = (y / 256) * Math.PI * 2; const n = fbm(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + Math.cos(b) * 3, Math.sin(b) * 3) * 0.5 + 0.5 + (h3(x, y, 1) - 0.5) * 0.12; const i = (y * 256 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = n * 255; d.data[i + 3] = 255; } c.putImageData(d, 0, 0); }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})());

export const clock = { value: 0 };
/** Metade da altura do canvas em pixels: mantém o tamanho das partículas igual em qualquer tela. */
export const viewH = { value: 360 };
/** 1 quando há pós-processamento: compensa o mapeamento de tons para a princesa manter as cores da ilustração. */
export const toneComp = { value: 0 };
/** Vento: balança vértices conforme a altura local; usado em folhas, flores e capim. */
export function windy<T extends THREE.Material>(m: T, amp = 0.06, by: 'uv' | 'y' = 'y', freq = 1.6): T {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock;
    s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 wp = transformed;
        #ifdef USE_INSTANCING
        wp = (instanceMatrix * vec4(transformed,1.)).xyz;
        #endif
        float k = ${by === 'uv' ? 'uv.y' : 'max(position.y,0.)'}; float w = sin(uT*${freq.toFixed(2)} + wp.x*.7 + wp.z*.5) + .5*sin(uT*${(freq * 2.3).toFixed(2)} + wp.x*2.1 + wp.y);
        transformed.x += w*k*${amp.toFixed(3)}; transformed.z += w*k*${(amp * 0.5).toFixed(3)}; }`);
  };
  m.customProgramCacheKey = () => `wind${amp}${by}${freq}`; return m;
}
/** Contraluz suave que destaca personagens do fundo. */
export function rim<T extends THREE.Material>(m: T, color: THREE.ColorRepresentation, k = 0.6): T {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey(); const u = { value: C(color).multiplyScalar(k) }; (m as any).userData.rim = u;
  m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.uniforms.uRim = u; s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += uRim * pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => key + 'rim'; return m;
}
export function disposeTree(o: THREE.Object3D) {
  o.traverse((c: any) => { c.geometry?.dispose(); const ms = c.material ? (Array.isArray(c.material) ? c.material : [c.material]) : []; for (const m of ms) { for (const k in m) { const t = m[k]; if (t?.isTexture && !t.userData.keep && t !== glow && t !== bump) t.dispose(); } m.dispose(); } if (c.isInstancedMesh) c.dispose(); });
}
