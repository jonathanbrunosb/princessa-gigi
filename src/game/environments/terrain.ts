import * as THREE from 'three';
import type { Plat, RealmId, Solid } from '@/types/game';
import { THEMES } from './themes';
import { at, C, canvasTex, clock, displace, flat, fbm, grainTex, merge, mixC, noise, paint, rng } from '../engine/toolkit';
import { canopy, leafMat, roseGeo } from './flora';

const std = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });

/** Piso ilustrado por reino: gelo com flocos gravados, lajes, pedras com pétalas, pedra musgosa, mármore. */
export function pathTexture(id: RealmId) {
  const T = THEMES[id]; const t = canvasTex(1024, 512, (c, W, H) => {
    const r = rng(id.length * 31); const wrap = (fn: (ox: number) => void) => { fn(0); fn(-W); fn(W); };
    if (id === 'cristal') {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f6faff'); g.addColorStop(0.3, '#a9defa'); g.addColorStop(0.7, '#8fd0f6'); g.addColorStop(1, '#eef6ff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { let x = r() * W, y = r() * H; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1 + r() * 2.4; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 150; y += (r() - 0.4) * 60; c.lineTo(x, y); } c.stroke(); }
      for (let i = 0; i < 9; i++) { const x = 60 + r() * (W - 120), y = 120 + r() * (H - 240), s = 30 + r() * 38; c.save(); c.translate(x, y); c.scale(1, 0.95); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4.5; c.lineCap = 'round'; for (let k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, s); for (const f of [0.45, 0.72]) { c.moveTo(0, s * f); c.lineTo(s * 0.2, s * (f + 0.2)); c.moveTo(0, s * f); c.lineTo(-s * 0.2, s * (f + 0.2)); } c.stroke(); } c.restore(); }
    } else {
      const pal: Record<string, [string, string[]]> = { sol: ['#a8763a', ['#f0d9ab', '#e6c78f', '#f6e4bd', '#dcb87a']], rosas: ['#7fae52', ['#d9c9bd', '#c9b5ac', '#e6d8cc', '#cdbcc0']], esmeralda: ['#66743f', ['#a5a28a', '#8f9079', '#b7b397', '#97a184']], castelo: ['#b79ae0', ['#fff4ff', '#efe0ff', '#fbeaff', '#e4d2fb']] };
      const [bg, st] = pal[id]; c.fillStyle = bg; c.fillRect(0, 0, W, H); const rows = 6, rh = H / rows;
      for (let j = 0; j < rows; j++) { let x = (j % 2) * 60; const x0 = x; while (x < W + x0 - 30) { const w = Math.min(W + x0 - x, 95 + r() * 85), col = st[(r() * 4) | 0], pad = id === 'sol' || id === 'castelo' ? 5 : 10, rad = id === 'sol' || id === 'castelo' ? 12 : 34; const X = x, jit = r() * 6; wrap((o) => { c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.roundRect(X + o + pad, j * rh + pad + 4, w - pad * 2, rh - pad * 2 - jit, rad); c.fill(); c.fillStyle = col; c.beginPath(); c.roundRect(X + o + pad, j * rh + pad, w - pad * 2, rh - pad * 2 - jit, rad); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.roundRect(X + o + pad + 4, j * rh + pad + 3, w - pad * 2 - 8, rh * 0.45, rad * 0.8); c.stroke(); }); x += w; } }
      const dots = id === 'rosas' ? ['#ff9fc4', '#ffd0e0', '#ff7fae'] : id === 'sol' ? ['#ffb52e', '#d9761e', '#ffd866'] : id === 'esmeralda' ? ['#6fbf4a', '#4d9a3c', '#8fdc5e'] : ['#ffd986', '#ffffff', '#ffc4f8'];
      for (let i = 0; i < 90; i++) { const x = r() * W, y = r() * H, s = 5 + r() * 11; c.fillStyle = dots[(r() * 3) | 0]; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x, y, s, s * 0.6, r() * 3.14, 0, 6.3); c.fill(); } c.globalAlpha = 1;
    }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Bloco de terreno: topo caminhável, borda escorrida (neve/grama) e penhasco esculpido. */
export function makeGround(id: RealmId, s: Solid, path: THREE.Texture) {
  const T = THEMES[id], g = new THREE.Group(), W = s.x1 - s.x0, ice = id === 'cristal', nx = Math.max(8, Math.round(W / 0.35)), zF = 2.35, zB = -7;
  // --- topo + borda
  const prof: [number, number][] = [[zB - 3, -1.3], [zB, 0.1], [-5, 0.04], [-3.2, 0], [-1.3, 0], [0, 0], [1.2, 0], [1.9, -0.01], [2.3, -0.07], [2.52, -0.2], [2.58, -0.38], [2.5, -0.55]]; const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = []; const a = C(T.cap), b = C(T.cap2);
  for (let i = 0; i <= nx; i++) { const x = (i / nx) * W, X = s.x0 + x, e = Math.min(x, W - x), pinch = e < 0.35 ? 1 - Math.sqrt(1 - ((0.35 - e) / 0.35) ** 2) : 0; prof.forEach(([z, y], j) => {
    const drip = j >= 10 ? -(0.22 + 0.4 * Math.max(0, fbm(X * 0.9, 3.1)) + 0.22 * Math.abs(Math.sin(X * 2.3 + noise(X, 1) * 2))) * (j - 9) * 0.6 : 0; pos.push(X, s.top + y + drip - pinch * 0.22 + (j < 3 ? fbm(X * 0.4, z * 0.4) * 0.5 : 0), z + (j > 7 ? noise(X * 0.8, 7) * 0.12 : 0) - pinch * 0.1); uv.push(X / 7.5, 0.5 + z / 3.2);
    const k = mixC(b, a, 0.55 + fbm(X * 0.7, z * 1.3) * 1.1 - (j > 9 ? 0.35 : 0)); col.push(k.r, k.g, k.b); }); }
  const m = prof.length; for (let i = 0; i < nx; i++) for (let j = 0; j < m - 1; j++) { const q = i * m + j; idx.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
  const cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cap.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cap.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cap.setIndex(idx); cap.computeVertexNormals();
  const mat = std({ map: path, roughness: ice ? 0.35 : 0.8, bumpMap: grainTex(), bumpScale: ice ? 0.6 : 2.2, emissive: C(T.cap2), emissiveIntensity: ice ? 0.12 : 0.05 });
  mat.onBeforeCompile = (sh) => { sh.vertexShader = 'varying float vZ;varying float vX;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ=position.z;vX=position.x;'); sh.fragmentShader = 'varying float vZ;varying float vX;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 pt=texture2D(map,vMapUv);float ed=sin(vX*1.9)*.12+sin(vX*4.3)*.08;float pk=smoothstep(-1.75,-1.45,vZ+ed)*(1.-smoothstep(1.4,1.62,vZ+ed*.7));diffuseColor.rgb*=mix(vec3(1.),pt.rgb,pk);').replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vColor.rgb,vec3(1.),pk);'); }; mat.customProgramCacheKey = () => 'ground' + id;
  const cm = new THREE.Mesh(cap, mat); cm.receiveShadow = true; g.add(cm);
  // --- penhasco: frente e laterais
  const D = 9, ny = ice ? 9 : 20, cx = ice ? Math.max(4, Math.round(W / 0.95)) : nx, A = C(T.cliff), B = C(T.cliff2), L: THREE.BufferGeometry[] = [];
  const face = (w: number, n: number, map: (u: number, v: number, d: number) => [number, number, number]) => { let q: THREE.BufferGeometry = new THREE.PlaneGeometry(1, 1, n, ny); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), X = u * w, Y = v * D; const d = ice ? (noise(X * 1.7 + s.x0, Y * 1.1, 4) * 0.62 + (u > 0 && u < 1 ? 0.1 : 0)) : (fbm(X * 0.8 + s.x0, Y * 1.1) * 0.7 + (Math.floor(Y / 0.75 + noise(X * 0.5, 2) * 0.8) % 2 ? 0.12 : 0)); p.setXYZ(i, ...map(u, v, d)); } if (ice) q = flat(q); else q.computeVertexNormals();
    const r = rng(9); let c0 = A; paint(q, (x, y, z, X, Y) => { const t = (s.top - y) / D; if (ice) { const i = Math.floor(noise(x * 3.1 + X * 5, y * 2.7 + Y * 5, z) * 50); c0 = mixC(mixC(A, B, t * 1.2), C(i % 3 ? '#8fe6f5' : '#a48bf0'), 0.25 + 0.25 * Math.sin(i)); return c0; } return mixC(mixC(A, B, t * 1.1 + 0.05), C('#ffffff'), Math.max(0, fbm(x * 2, y * 3) * 0.3)); }); void r; L.push(q); };
  face(W, cx, (u, v, d) => [s.x0 + u * W, s.top - 0.2 - v * D, zF - 0.15 + d * 0.55 - v * 0.8]); const dz = zF + 5;
  for (const sd of [0, 1]) face(dz, ice ? 7 : 16, (u, v, d) => { const k = sd ? 1 - u : u; return [(sd ? s.x1 : s.x0) + (sd ? 1 : -1) * (d * 0.3 - 0.12) * (u > 0.02 && u < 0.98 ? 1 : 0.3) * 1, s.top - 0.2 - v * D, zF - 0.15 - (1 - k) * dz - v * 0.8]; });
  const cliff = new THREE.Mesh(merge(L), std({ roughness: ice ? 0.14 : 0.9, metalness: ice ? 0.08 : 0, emissive: C(T.cliff2), emissiveIntensity: ice ? 0.42 : 0.1, side: THREE.DoubleSide, bumpMap: ice ? null : grainTex(), bumpScale: 2 })); cliff.receiveShadow = !ice; g.add(cliff);
  if (ice) { const I: THREE.BufferGeometry[] = [], r = rng(s.x0 + 50); for (let x = s.x0 + 0.4; x < s.x1 - 0.3; x += 0.35 + r() * 0.6) { const h = 0.3 + r() * 0.8; I.push(at(paint(flat(new THREE.ConeGeometry(0.09, h, 5)), (_x, y) => mixC(C('#ffffff'), C('#7fd4ff'), 0.5 - y)), x, s.top - 0.72 - h / 2, 2.48, Math.PI)); } g.add(new THREE.Mesh(merge(I), std({ roughness: 0.08, emissive: C('#7fc8ff'), emissiveIntensity: 0.45 }))); }
  if (id === 'castelo') { const G: THREE.BufferGeometry[] = []; for (let x = s.x0 + 0.5; x < s.x1; x += 1) G.push(at(paint(new THREE.TorusGeometry(0.34, 0.035, 6, 16, Math.PI), T.trim), x, s.top - 0.62, 2.62, 0, 0, Math.PI)); G.push(at(paint(new THREE.BoxGeometry(W - 0.4, 0.07, 0.1), T.trim), (s.x0 + s.x1) / 2, s.top - 0.6, 2.62)); g.add(new THREE.Mesh(merge(G), std({ metalness: 0.7, roughness: 0.3, emissive: C(T.trim), emissiveIntensity: 0.25 }))); }
  return g;
}

/** Plataformas flutuantes: forma própria por reino e por comportamento. */
export function makePlatform(id: RealmId, d: Plat) {
  const T = THEMES[id], g = new THREE.Group(), w = d.w, S: THREE.BufferGeometry[] = [], r = rng(d.x * 7 + 1), hz = 1.05; let mat = std(); let extra: THREE.Mesh | null = null;
  const oval = (pts: number[][], seg = 28, kx = w / 2, kz = hz) => { const q = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); q.scale(kx, 1, kz); q.computeVertexNormals(); return q; };
  if (d.kind === 'bounce') {
    const mush = id === 'esmeralda', O = mush ? ['#38d6b8', '#d5fff2'] : id === 'castelo' ? ['#a36bf0', '#ffe0ff'] : ['#ff5f97', '#ffd9e6'];
    if (mush) { S.push(at(paint(oval([[0.12, -0.3], [0.96, -0.24], [1.06, -0.12], [0.9, 0.04], [0.5, 0.1], [0, 0.1]], 32), (x, y, z) => (noise(x * 3, z * 3 + 9) > 0.35 ? C('#ffffff') : mixC(C(O[0]), C(O[1]), y * 2 + 0.3))), 0, -0.1, 0)); S.push(at(paint(new THREE.CylinderGeometry(0.24, 0.34, 0.5, 14), '#eafff6'), 0, -0.5, 0)); }
    else { for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + ring * 0.35, q = new THREE.SphereGeometry(1, 12, 8), rad = 0.68 - ring * 0.22; S.push(at(paint(q, (x, y) => mixC(C(O[0]), C(O[1]), 0.5 + x * 0.6 + y * 0.2 + ring * 0.12)), Math.cos(a) * rad * w * 0.5, -0.16 + ring * 0.07, Math.sin(a) * rad, 0, -a, 0.28, w * 0.24, 0.055, 0.32)); } S.push(at(paint(new THREE.SphereGeometry(1, 18, 10), (x, y, z) => mixC(C('#f3a01c'), C('#ffe46a'), 0.5 + noise(x * 9, y * 9, z * 9))), 0, -0.1, 0, 0, 0, 0, 0.36, 0.13, 0.36)); S.push(at(paint(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 8), '#4f9440'), 0, -0.42, 0)); for (const s of [-1, 1]) S.push(at(paint(new THREE.SphereGeometry(1, 10, 6), '#62b04a'), s * 0.32, -0.42, 0.05, 0, 0, s * 0.5, 0.32, 0.03, 0.13)); }
    mat = std({ roughness: 0.5, emissive: C(O[0]), emissiveIntensity: 0.28 });
  } else if (d.kind === 'log') {
    const q = new THREE.CylinderGeometry(0.42, 0.42, w, 26, 12, false); at(q, 0, 0, 0, 0, 0, Math.PI / 2); displace(q, (v) => { if (Math.abs(v.x) < w / 2 - 0.02) { const a = Math.atan2(v.z, v.y), k = 1 + Math.sin(a * 9) * 0.035 + noise(v.x * 2, a * 2) * 0.05; v.y *= k; v.z *= k; } }); paint(q, (x, y, z, nx) => { if (Math.abs(nx) > 0.8) { const R = Math.hypot(y, z); return mixC(C('#e9c48c'), C('#a8713c'), Math.sin(R * 60) * 0.5 + 0.5); } const a = Math.atan2(z, y); return noise(x * 1.5, a * 2, 3) > 0.12 ? mixC(C('#4f9a3a'), C('#9bd65e'), noise(x * 5, a * 5) + 0.5) : mixC(C('#4a3220'), C('#94683c'), Math.sin(a * 9) * 0.5 + 0.5); });
    const lg = new THREE.Mesh(merge([q]), std()); lg.name = 'log'; lg.position.y = -0.42; lg.castShadow = lg.receiveShadow = true; g.add(lg); return g;
  } else if (d.kind === 'bridge') {
    const n = Math.round(w / 0.42); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); S.push(at(paint(flat(new THREE.BoxGeometry(w / n - 0.04, 0.14, 2.3)), (_x, _y, z) => mixC(C('#d8f4ff'), C('#6fbdf0'), Math.abs(z) * 0.4 + (i % 3) * 0.12)), x, -0.08, 0)); }
    const rope = (z: number, h: number) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(-w / 2 + (i / 8) * w, h - Math.sin((i / 8) * Math.PI) * 0.3, z))); S.push(paint(new THREE.TubeGeometry(c, 40, 0.035, 6), '#eafaff')); }; for (const z of [-1.1, 1.1]) { rope(z, z > 0 ? 0.42 : 1); for (let i = 0; i <= 4; i++) { const x = -w / 2 + (i / 4) * w, hh = z > 0 ? 0.6 : 1.2; S.push(at(paint(flat(new THREE.CylinderGeometry(0.06, 0.09, hh, 6)), '#9fdcff'), x, hh / 2 - 0.15, z)); S.push(at(paint(flat(new THREE.OctahedronGeometry(0.12)), '#ffffff'), x, hh - 0.08, z)); } }
    mat = std({ roughness: 0.15, emissive: C('#5fb4f0'), emissiveIntensity: 0.3 });
  } else if (d.kind === 'crumble') {
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) S.push(at(paint(displace(new THREE.BoxGeometry(w / 3 - 0.05, 0.36 + r() * 0.12, 0.98, 3, 2, 3), (v) => { v.x += noise(v.x * 5 + i, v.y * 5, v.z * 5) * 0.05; v.z += noise(v.z * 5, v.x * 5 + k, 1) * 0.06; if (v.y < 0) v.y += noise(v.x * 4, v.z * 4, i) * 0.12; }), (x, y, z) => mixC(C(T.wall2), C(T.wall), 0.5 + noise(x * 5, y * 5, z * 5) * 0.8 + y)), -w / 3 + (i * w) / 3, -0.2, -0.5 + k, 0, 0, (r() - 0.5) * 0.05)); mat = std({ bumpMap: grainTex(), bumpScale: 3 });
  } else if (d.kind === 'blink') {
    S.push(paint(oval([[0, -0.5], [0.4, -0.34], [0.9, -0.16], [1.03, -0.08], [1, 0], [0, 0]], 8), (x, y) => mixC(C(T.gem), C('#ffffff'), 0.5 + y + Math.abs(x) * 0.2))); mat = std({ transparent: true, opacity: 0.85, roughness: 0.1, emissive: C(T.gemGlow), emissiveIntensity: 0.6 });
  } else if (id === 'cristal') {
    const q = flat(displace(oval([[0, -1.7], [0.22, -1.25], [0.5, -0.8], [0.86, -0.36], [1.05, -0.14], [1.0, 0], [0, 0]], 9), (v) => { if (v.y < -0.05) { v.x += noise(v.x * 2 + d.x, v.y * 2) * 0.3; v.z += noise(v.z * 2, v.y * 2 + d.x) * 0.25; } })); S.push(paint(q, (x, y, z, nx, ny) => (ny > 0.8 ? C('#eefaff') : mixC(C('#5a63d8'), C('#7ff0f0'), 1.05 + y * 0.6 + nx * 0.4 + noise(x * 2, y * 2, z) * 0.4))));
    S.push(paint(displace(oval([[1.02, -0.16], [1.09, -0.08], [1.02, 0.02], [0.8, 0.03], [0, 0.03]], 34), (v) => { if (v.y < -0.1) v.y -= Math.abs(Math.sin(v.x * 5 + v.z * 4)) * 0.16; }), '#ffffff')); mat = std({ roughness: 0.12, emissive: C('#3f8fe0'), emissiveIntensity: 0.36 });
  } else if (id === 'sol' || id === 'castelo') {
    const q = oval([[0, -1.15], [0.1, -1], [0.16, -0.8], [0.45, -0.56], [0.72, -0.44], [0.8, -0.36], [1, -0.32], [1.02, -0.06], [0.98, 0], [0.86, 0], [0.84, -0.02], [0, -0.02]], 8 * 3); S.push(paint(q, (x, y, z, _n, ny) => { const a = Math.atan2(z, x / (w / 2)); return ny > 0.8 && y > -0.05 ? mixC(C(id === 'sol' ? '#e9b24a' : T.wall), C(id === 'sol' ? '#ffe6a0' : T.trim), 0.5 + Math.sin(Math.hypot(x, z) * 9) * 0.5) : mixC(C(id === 'sol' ? '#a8641c' : T.wall2), C(id === 'sol' ? '#f2b83e' : T.trim), y > -0.34 ? 0.55 + Math.sin(a * 12) * 0.35 : 0.35 + Math.sin(a * 8) * 0.25); }));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; S.push(at(paint(flat(new THREE.OctahedronGeometry(0.085)), i % 2 ? T.gem : T.trim), Math.cos(a) * w * 0.515, -0.18, Math.sin(a) * hz * 1.03)); } for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; S.push(at(paint(new THREE.TorusGeometry(0.22, 0.03, 6, 14, 4), T.trim), Math.cos(a) * w * 0.3, -0.52, Math.sin(a) * hz * 0.62, 0, -a, 1)); } mat = std({ metalness: 0.45, roughness: 0.32, emissive: C(id === 'sol' ? '#c97a14' : T.trim), emissiveIntensity: 0.2 });
  } else if (id === 'rosas') {
    for (let k = 0; k < 2; k++) { const q = oval([[0, -0.5 + k * 0.16], [0.3, -0.42 + k * 0.14], [0.75, -0.2 + k * 0.08], [1.08 - k * 0.14, 0.06 - k * 0.06], [0.98 - k * 0.14, 0 - k * 0.0], [0, -0.03]], 48); displace(q, (v) => { const a = Math.atan2(v.z, v.x / (w / 2)), R = Math.hypot(v.x / (w / 2), v.z / hz); if (R > 0.55) { const s = 1 + (Math.abs(Math.cos(a * 2.5 + k)) - 0.55) * 0.14 * R; v.x *= s; v.z *= s; } }); S.push(paint(q, (x, y, z) => mixC(C('#f0629c'), C('#ffe3ee'), Math.hypot(x / (w / 2), z / hz) * 0.75 + 0.05 + noise(x * 3, z * 3) * 0.2))); }
    S.push(at(roseGeo('#ff9dbb', '#d83c74', 1.1), -w * 0.4, -0.1, 0.85, 0.7), at(roseGeo('#ffe3ea', '#ffa9c2', 0.9), w * 0.38, -0.12, 0.88, 0.8)); mat = std({ roughness: 0.45, side: THREE.DoubleSide, emissive: C('#ff6fa8'), emissiveIntensity: 0.22 });
  } else {
    const q = displace(oval([[0, -1.35], [0.25, -1.1], [0.6, -0.7], [0.88, -0.34], [0.98, -0.12], [0.9, -0.06], [0, -0.06]], 30), (v) => { if (v.y < -0.1) { const n = fbm(v.x * 1.7 + d.x, v.y * 1.7, v.z * 1.7) * 0.42; v.x *= 1 + n; v.z *= 1 + n; } }); S.push(paint(q, (x, y, z) => mixC(C('#4a3b2c'), C('#a08a68'), 0.8 + y * 0.5 + noise(x * 4, y * 4, z * 4) * 0.4)));
    S.push(paint(displace(oval([[0.98, -0.24], [1.07, -0.14], [1.03, -0.02], [0.86, 0.02], [0, 0.03]], 44), (v) => { if (v.y < -0.1) v.y -= Math.abs(Math.sin(Math.atan2(v.z, v.x) * 11)) * 0.18; }), (x, _y, z) => mixC(C('#3f9238'), C('#9be25c'), 0.5 + fbm(x * 2, z * 2) + z * 0.2))); mat = std({ emissive: C('#3f9238'), emissiveIntensity: 0.08 });
    const vb: number[][] = []; for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * w * 0.9; for (let k = 0; k < 2 + r() * 3; k++) vb.push([x, -0.25 - k * 0.22, 0.95, 0.12]); } extra = new THREE.Mesh(canopy(vb, 6, 0.15, '#2c7a34', '#a5ea6a', r), leafMat());
  }
  const m = new THREE.Mesh(merge(S), mat); m.castShadow = true; m.receiveShadow = true; m.name = 'body'; g.add(m); if (extra) g.add(extra); return g;
}

export function makeWater(id: RealmId, len: number) {
  const T = THEMES[id]; const m = new THREE.ShaderMaterial({ transparent: id !== 'castelo', uniforms: { t: clock, a: { value: C(T.water) }, b: { value: C(T.water2) }, f: { value: C(T.low).lerp(C(T.fog), id === 'castelo' ? 0 : 0.5) }, s: { value: C(T.low) } }, defines: { CLOUD: id === 'castelo' ? 1 : 0 },
    vertexShader: 'varying vec3 w;varying float d;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 e=viewMatrix*q;d=-e.z;gl_Position=projectionMatrix*e;}',
    fragmentShader: `uniform float t;uniform vec3 a,b,f,s;varying vec3 w;varying float d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),k=fract(p);k=k*k*(3.-2.*k);return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y);}
    void main(){vec2 p=w.xz*vec2(.5,1.1);
      #if CLOUD==1
      float c=n(p*.5+t*.08)*.6+n(p*1.3-t*.1)*.4;vec3 k=mix(a,b,smoothstep(.3,.8,c));
      #else
      float r=n(p+vec2(t*.3,t*.12))+n(p*2.2-vec2(t*.4,0.));float l=smoothstep(.08,.0,abs(r-1.));vec3 k=mix(a,mix(a,s,.55),smoothstep(6.,-16.,w.z));k+=b*l*.42;k+=b*step(.985,n(p*7.+t*.7))*.8;
      #endif
      k=mix(k,f,smoothstep(20.,95.,d));gl_FragColor=vec4(k,.95);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(len + 160, 90), m); q.rotation.x = -Math.PI / 2; q.position.set(len / 2, -2.7, -32); return q;
}
export function makeWaterfall(h: number, w: number, tint: string) {
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { t: clock, c: { value: C(tint) } }, vertexShader: 'varying vec2 u;void main(){u=uv;vec3 p=position;p.z+=(1.-uv.y)*(1.-uv.y)*.4+sin(uv.x*20.)*.05;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `uniform float t;uniform vec3 c;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),k=fract(p);k=k*k*(3.-2.*k);return mix(mix(h(i),h(i+vec2(1,0)),k.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),k.x),k.y);}void main(){float s=n(vec2(u.x*16.,u.y*3.+t*2.2))*.6+n(vec2(u.x*34.,u.y*6.+t*3.4))*.4;float foam=smoothstep(.22,0.,u.y);vec3 k=mix(c,vec3(1.),smoothstep(.45,.75,s)+foam);float e=smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x);gl_FragColor=vec4(k,e*(.72+.28*s));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h, 16, 12), m);
}
/** Paredão de rocha por onde a queda-d'água desce. */
export function makeFallCliff(id: RealmId, h: number, w: number) {
  const T = THEMES[id], g = new THREE.IcosahedronGeometry(1, 5); displace(g, (v) => { const k = 1 + fbm(v.x * 2.2, v.y * 2.2, v.z * 2.2) * 0.45; v.set(v.x * k * w * 0.95, v.y * k * h * 0.62, v.z * k * 1.9); }); const q = id === 'cristal' ? flat(g) : g;
  return new THREE.Mesh(paint(q, (x, y, z, _n, ny) => (ny > 0.55 ? C(T.cap) : mixC(C(T.cliff2), C(T.cliff), 0.5 + y / h + noise(x * 2, y * 2, z * 2) * 0.4))), std({ emissive: C(T.cliff2), emissiveIntensity: 0.12 }));
}
/** Faixas de relevo distante, com profundidade real (paralaxe natural da câmera). */
export function makeRidge(id: RealmId, x0: number, x1: number, z: number, h: number, base: number, peaks: boolean, seed: number) {
  const T = THEMES[id], W = x1 - x0, nx = Math.round(W / (peaks ? 1.6 : 1)), nz = peaks ? 12 : 9, dz = peaks ? 34 : 13; let g: THREE.BufferGeometry = new THREE.PlaneGeometry(W, dz, nx, nz); g.rotateX(-Math.PI / 2); g.translate(x0 + W / 2, 0, z - dz / 2);
  const H = (x: number, q: number) => { const k = Math.min(1, Math.max(0, (z - q) / (dz * (peaks ? 0.55 : 0.6)))); return peaks ? base + k * (Math.pow(Math.abs(1 - Math.abs(noise(x * 0.045 + seed, q * 0.05, seed)) * 1.7), 2) * h * 1.25 + Math.abs(noise(x * 0.16, q * 0.16, seed)) * h * 0.4) * (k > 0.98 ? 0.8 : 1) : base + Math.sin(k * Math.PI * 0.5) * (h * (0.55 + fbm(x * 0.07 + seed, q * 0.08) * 0.9)) + noise(x * 0.5, q * 0.5) * 0.18; };
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); if (peaks) g = flat(g); else g.computeVertexNormals(); const a = C(peaks ? T.peak : T.hill), b = C(peaks ? T.peak2 : T.hill2);
  paint(g, (x, y, q, nxx, ny) => peaks ? mixC(b, a, THREE.MathUtils.smoothstep((y - base) / h + noise(x * 0.3, q * 0.3) * 0.25 - nxx * 0.25, 0.25, 0.75)) : mixC(b, a, 0.35 + ny * 0.3 + fbm(x * 0.3, q * 0.3) * 0.7)); const m = new THREE.Mesh(g, std({ emissive: b, emissiveIntensity: 0.12 })); return { mesh: m, H };
}
