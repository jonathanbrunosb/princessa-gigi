import * as THREE from 'three';
import type { LevelDef } from '@/types/game';
import type { Quality } from '../engine/quality';
import { THEMES } from './themes';
import { makeSky } from './sky';
import { makeCastle } from './castle';
import { flora, type Prop } from './flora';
import { makeFallCliff, makeGround, makePlatform, makeRidge, makeWater, makeWaterfall, pathTexture } from './terrain';
import { clock, disposeTree, rng, C, glowTex } from '../engine/toolkit';
import { Ambient } from './particles';

type Spot = { x: number; y: number; z: number; s: number; ry: number };
/** Monta o reino inteiro em planos: primeiro plano, trilha, bosque, colinas, castelo, montanhas e céu. */
export class World {
  group = new THREE.Group(); sky: THREE.Mesh; plats: THREE.Group[] = []; gate: THREE.Object3D | null = null; castle: THREE.Group; sun: THREE.DirectionalLight; ambient: Ambient;
  private floats: { o: THREE.Object3D; y: number; p: number }[] = []; private env: THREE.WebGLRenderTarget | null = null;
  constructor(public L: LevelDef, scene: THREE.Scene, gl: THREE.WebGLRenderer, private q: Quality) {
    const T = THEMES[L.id], G = this.group, F = flora(L.id), r = rng(L.name.length * 13), len = L.xMax; this.sky = makeSky(T); G.add(this.sky);
    // luz ambiente e reflexos vindos do próprio céu do reino
    const es = new THREE.Scene(); const s2 = makeSky(T); es.add(s2); const pm = new THREE.PMREMGenerator(gl); this.env = pm.fromScene(es, 0.03, 1, 500); pm.dispose(); s2.geometry.dispose(); (s2.material as THREE.Material).dispose();
    scene.environment = this.env.texture; scene.environmentIntensity = T.env; scene.fog = new THREE.Fog(T.fog, T.fogNear, T.fogFar); scene.background = null;
    G.add(new THREE.HemisphereLight(T.hemiS, T.hemiG, T.hemiI)); const sun = (this.sun = new THREE.DirectionalLight(T.sun, T.sunI)); sun.castShadow = q.shadow > 0; if (q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); const c = sun.shadow.camera; c.left = -15; c.right = 15; c.top = 12; c.bottom = -10; c.near = 1; c.far = 50; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; } G.add(sun, sun.target);

    const path = pathTexture(L.id); for (const s of L.solids) if (!s.gate) G.add(makeGround(L.id, s, path)); for (const d of L.plats) { const p = makePlatform(L.id, d); this.plats.push(p); G.add(p); }
    G.add(makeWater(L.id, len));
    const near = makeRidge(L.id, -50, len + 60, -11, 2.6, -3.1, false, 2), far = makeRidge(L.id, -80, len + 90, -26, 6, -3, false, 7); G.add(near.mesh, far.mesh, makeRidge(L.id, -130, len + 140, -62, L.id === 'esmeralda' ? 15 : 17, -4, true, 3).mesh);

    // ---- vegetação e objetos instanciados
    const put = (kit: Prop[], spots: Spot[], shadow: boolean) => { if (!spots.length) return; const m = new THREE.Matrix4(), e = new THREE.Euler(), qt = new THREE.Quaternion(); // blocos por trecho para descarte fora da câmera
      const chunks = new Map<number, Spot[]>(); for (const s of spots) { const k = Math.floor(s.x / 42); (chunks.get(k) ?? chunks.set(k, []).get(k)!).push(s); }
      for (const list of chunks.values()) for (const k of kit) { const im = new THREE.InstancedMesh(k.geo, k.mat, list.length); list.forEach((s, i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(s.x, s.y, s.z), qt.setFromEuler(e.set(0, s.ry, 0)), new THREE.Vector3(s.s, s.s, s.s)))); im.castShadow = shadow && q.shadow > 0; im.receiveShadow = false; im.computeBoundingSphere(); G.add(im); } };
    const grounds = L.solids.filter((s) => !s.gate), dens = q.density, esm = L.id === 'esmeralda', cas = L.id === 'castelo';
    const tr: Spot[][] = F.trees.map(() => []), lamps: Spot[] = [];
    for (const s of grounds) { let x = s.x0 + 1.2 + r() * 2; let i = (r() * 9) | 0; while (x < s.x1 - 1) { const k = i++ % F.trees.length; const giant = esm && k !== 1; tr[k].push({ x, y: s.top - 0.05, z: giant ? -5.6 - r() * 1.2 : cas ? -3.9 : -3.9 - r() * 2.2, s: cas ? 1.05 : giant ? 0.8 + r() * 0.25 : 0.85 + r() * 0.45, ry: r() * 6.28 }); x += giant ? 9 + r() * 4 : cas ? 5.5 : 5 + r() * 3.5; } for (let l = s.x0 + 2.2; l < s.x1 - 1; l += 9 + r() * 3) lamps.push({ x: l, y: s.top, z: -1.95, s: 1.05, ry: r() }); }
    F.trees.forEach((k, i) => put(k, tr[i], true)); put(F.lamp, lamps, false);
    if (q.glow) for (const l of lamps) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: C(T.gemGlow), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 })); s.position.set(l.x, l.y + 0.95, l.z + 0.2); s.scale.setScalar(2.1); G.add(s); }
    for (const { kit, n } of F.small) { const sp: Spot[] = []; for (const s of grounds) for (let i = 0; i < (s.x1 - s.x0) * n * dens; i++) { const back = r() < 0.55; sp.push({ x: s.x0 + 0.5 + r() * (s.x1 - s.x0 - 1), y: s.top - 0.02, z: back ? -1.6 - r() * 2.6 : 1.75 + r() * 0.6, s: (back ? 0.9 : 0.5) * (0.7 + r() * 0.6), ry: r() * 6.28 }); } put(kit, sp, false); }
    for (const { kit, every, z, s: sc } of F.big) { const sp: Spot[] = []; for (let x = 6 + every * 0.35; x < len; x += every * (0.85 + r() * 0.3)) { const s = grounds.find((q2) => x > q2.x0 + 2.4 && x < q2.x1 - 2.4); if (s) sp.push({ x, y: s.top, z, s: sc, ry: every > 30 ? 0 : (r() - 0.5) * 0.7 }); } put(kit, sp, true); }
    const fs: Spot[] = [], f2: Spot[] = []; for (let x = -45; x < len + 50; x += (cas ? 5.5 : 3.1) / dens) { const z = -14 - r() * 8; fs.push({ x: x + r(), y: near.H(x, z) - 0.15, z, s: 0.55 + r() * 0.4, ry: r() * 6 }); } for (let x = -70; x < len + 80; x += (cas ? 7 : 3.6) / dens) { const z = -31 - r() * 7; f2.push({ x: x + r(), y: far.H(x, z) - 0.2, z, s: 0.85 + r() * 0.55, ry: r() * 6 }); } put(F.far[0], fs, false); put(F.far[0], f2, false);
    // primeiro plano emoldurando a cena, abaixo da linha de jogo
    F.front.forEach((k, i) => { const sp: Spot[] = []; for (const s of grounds) for (let x = s.x0 + 3 + i * 4; x < s.x1 - 1; x += 8.5) sp.push({ x: x + r() * 2, y: s.top - 1.75, z: 3.2 + r() * 0.5, s: 1.15 + r() * 0.5, ry: r() * 6 }); put(k, sp, false); });
    // quedas-d'água (congeladas no Reino de Cristal)
    if (L.id === 'esmeralda' || L.id === 'cristal') for (let x = 14; x < len; x += 27) { const w = makeWaterfall(5.4, 2.3, L.id === 'cristal' ? '#a5e4ff' : '#7fd8e6'); w.position.set(x + 6, -0.2, -9.7); const cl = makeFallCliff(L.id, 6, 3.6); cl.position.set(x + 6, -0.6, -11.7); G.add(cl); if (L.id === 'cristal') (w.material as THREE.ShaderMaterial).uniforms.t = { value: 3 }; G.add(w); const rk = F.small[F.small.length - 1].kit; void rk; }
    if (L.id === 'rosas') for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.5, 10), new THREE.MeshBasicMaterial({ color: C('#ffc46b').multiplyScalar(1.25) })); m.position.set(i * 12 + r() * 6, 5 + r() * 5, -12 - r() * 14); G.add(m); this.floats.push({ o: m, y: m.position.y, p: r() * 6 }); }

    this.castle = makeCastle(L.id, q.density > 0.7 ? 1 : 0.6); this.castle.scale.setScalar(cas ? 1.0 : 1.12); G.add(this.castle);
    if (L.boss) { const g = L.solids.find((s) => s.gate)!; const grp = new THREE.Group(); for (let i = 0; i < 5; i++) { const v = new THREE.Mesh(new THREE.TorusKnotGeometry(0.42, 0.11, 70, 8, 2, 3), new THREE.MeshStandardMaterial({ color: i % 2 ? '#3f8f3a' : '#5a3d26', roughness: 0.8 })); v.position.set((g.x0 + g.x1) / 2, 1.6 + i * 1.05, 0); v.rotation.y = i; grp.add(v); } this.gate = grp; G.add(grp); }
    this.ambient = new Ambient(L.id, q); G.add(this.ambient.points); scene.add(G); this.update(L.start.x, 0, 0);
  }
  update(cx: number, cy: number, dt: number) {
    clock.value += dt; this.sky.position.set(cx, 0, 0); const T = THEMES[this.L.id], P = this.L.portal, cas = this.L.id === 'castelo';
    this.sun.position.set(cx + T.sunPos[0], cy + T.sunPos[1], T.sunPos[2]); this.sun.target.position.set(cx, cy, -1);
    const k = Math.min(1, Math.max(0, (cx - this.L.start.x) / (P.x - this.L.start.x))); if (cas) this.castle.position.set(P.x + 3, P.y + 0.2, -10); else { this.castle.position.set(cx + 13 * (1 - k * 0.75), ({ esmeralda: 2.2, cristal: 1.6 } as Record<string, number>)[this.L.id] ?? 2.6, (this.L.id === 'esmeralda' ? -34 : -42) + k * 8); }
    for (const f of this.floats) f.o.position.y = f.y + Math.sin(clock.value * 0.5 + f.p) * 0.6; this.ambient.update(cx, cy);
  }
  dispose(scene: THREE.Scene) { scene.remove(this.group); disposeTree(this.group); scene.environment = null; this.env?.dispose(); }
}
