import * as THREE from 'three';
import type { RealmId } from '@/types/game';
import { THEMES } from './themes';
import { at, C, flat, merge, mixC, noise, paint, rng } from '../engine/toolkit';

/** Construtor de castelos originais: a silhueta muda por reino (gelo, sol, rosas, raízes, celestial). */
export function makeCastle(id: RealmId, detail = 1) {
  const T = THEMES[id], S: THREE.BufferGeometry[] = [], L: THREE.BufferGeometry[] = [], r = rng(id.length * 97 + 3), ice = id === 'cristal', seg = ice ? 6 : Math.round(18 * detail);
  const w1 = C(T.wall), w2 = C(T.wall2), rf = C(T.roof), tr = C(T.trim);
  const wall = (g: THREE.BufferGeometry, h: number) => paint(ice ? flat(g) : g, (x, y, z, nx) => mixC(w2, w1, y / h * 0.9 + 0.05 + noise(x * 2, y * 2, z * 2) * 0.3 + nx * -0.25).multiplyScalar(0.92 + 0.08 * Math.sign(Math.sin(y * 13))));
  const roof = (g: THREE.BufferGeometry) => paint(ice ? flat(g) : g, (x, y, z, nx, ny) => mixC(rf, tr, 0.08 + Math.max(0, -nx) * 0.25 + (Math.sin(y * 16) > 0.75 ? 0.12 : 0) + ny * 0.06));
  const win = (x: number, y: number, z: number, ry: number, s: number) => { const g = new THREE.CapsuleGeometry(0.11, 0.22, 3, 8); L.push(at(g, x, y, z, 0, ry, 0, s, s, s * 0.35)); };
  const tower = (x: number, z: number, rad: number, h: number, base = 0) => {
    const body = new THREE.LatheGeometry([[1.16, 0], [1.02, h * 0.06], [0.95, h * 0.5], [0.97, h * 0.82], [1.24, h * 0.9], [1.26, h * 0.985], [1.12, h]].map(([a, b]) => new THREE.Vector2(a * rad, b)), seg); S.push(at(wall(body, h), x, base, z));
    if (!ice) for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; S.push(at(paint(new THREE.BoxGeometry(rad * 0.3, rad * 0.26, rad * 0.16), T.trim), x + Math.sin(a) * rad * 1.2, base + h + rad * 0.1, z + Math.cos(a) * rad * 1.2, 0, a)); }
    else for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; S.push(at(paint(flat(new THREE.ConeGeometry(rad * 0.16, rad * 0.9, 4)), T.trim), x + Math.sin(a) * rad * 1.16, base + h + rad * 0.3, z + Math.cos(a) * rad * 1.16)); }
    const ring = paint(new THREE.TorusGeometry(rad * 1.0, rad * 0.055, 6, seg), T.trim); S.push(at(ring, x, base + h * 0.55, z, Math.PI / 2));
    let rh = rad * (ice ? 4.6 : id === 'sol' ? 2.2 : 3.1); const y = base + h;
    if (id === 'sol') { const p: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const k = i / 14; p.push(new THREE.Vector2(rad * 1.12 * Math.sin(Math.PI * (0.5 + k * 0.5)) ** 0.7 * (1 + Math.sin(k * 3.14) * 0.28), k * rh)); } S.push(at(roof(new THREE.LatheGeometry(p, seg)), x, y, z)); }
    else { const p: THREE.Vector2[] = []; for (let i = 0; i <= 8; i++) { const k = i / 8; p.push(new THREE.Vector2(rad * 1.16 * Math.pow(1 - k, ice ? 1 : 1.22), k * rh)); } S.push(at(roof(new THREE.LatheGeometry(p, seg)), x, y, z)); }
    S.push(at(paint(new THREE.CylinderGeometry(0.02, 0.03, rad * 1.1, 5), T.trim), x, y + rh + rad * 0.4, z)); L.push(at(new THREE.OctahedronGeometry(rad * 0.16), x, y + rh + rad, z));
    if (id === 'rosas' || id === 'castelo') { const f = new THREE.PlaneGeometry(rad * 1.1, rad * 0.5, 6, 1); S.push(at(paint(f, T.accent), x + rad * 0.55, y + rh + rad * 0.7, z)); }
    for (let i = 0; i < 3 * detail; i++) win(x + (i % 2 ? 0.25 : -0.2) * rad, base + h * (0.32 + i * 0.2), z + rad * 0.97, 0, rad * 0.95);
  };
  const block = (x: number, y: number, z: number, w: number, h: number, d: number) => { S.push(at(wall(at(new THREE.BoxGeometry(w, h, d, 4, 4, 1), 0, h / 2, 0), h), x, y, z)); const n = Math.round(w / 0.5); for (let i = 0; i < n; i++) S.push(at(paint(new THREE.BoxGeometry(0.27, 0.28, 0.24), T.trim), x - w / 2 + ((i + 0.5) * w) / n, y + h + 0.12, z + d / 2)); S.push(at(paint(new THREE.BoxGeometry(w + 0.1, 0.1, d + 0.1), T.trim), x, y + h * 0.72, z)); };
  // corpo: leque assimétrico em três patamares
  block(0, 0, 0, 9.4, 2.4, 2.4); block(-0.7, 2.2, -0.5, 6, 2.5, 2); block(0.4, 4.5, -0.9, 3.2, 2.1, 1.8);
  tower(-4.9, 0.9, 0.78, 3.6); tower(4.9, 0.9, 0.86, 4.5); tower(-2.6, 0.7, 0.62, 5.2); tower(2.9, 0.5, 0.7, 6.3);
  tower(0.5, -0.8, 0.98, 9.2); tower(-1.5, -1.0, 0.66, 7.6); tower(2.1, -1.4, 0.5, 8.3); tower(-3.7, -0.9, 0.48, 6.2); tower(4.0, -1.0, 0.46, 6.8); tower(-6.3, 0.2, 0.5, 2.8); tower(6.4, 0.1, 0.52, 3.2);
  // portão
  const gate = new THREE.Shape(); gate.moveTo(-0.95, 0); gate.lineTo(-0.95, 1.4); gate.quadraticCurveTo(-0.9, 2.2, 0, 2.75); gate.quadraticCurveTo(0.9, 2.2, 0.95, 1.4); gate.lineTo(0.95, 0);
  S.push(at(paint(new THREE.ExtrudeGeometry(gate, { depth: 0.3, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }), T.trim), 0, 0, 1.2)); L.push(at(new THREE.ShapeGeometry(gate), 0, 0, 1.6, 0, 0, 0, 0.8, 0.86, 1));
  S.push(at(paint(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 26), T.trim), 0.4, 5.6, 0.1, Math.PI / 2)); L.push(at(new THREE.CircleGeometry(0.5, 26), 0.4, 5.6, 0.19)); for (let i = 0; i < 8; i++) S.push(at(paint(new THREE.BoxGeometry(0.04, 1, 0.04), T.trim), 0.4, 5.6, 0.21, 0, 0, (i * Math.PI) / 8));
  for (let i = 0; i < 9; i++) win(-3.6 + i * 0.9 + (i > 3 ? 0.4 : 0), 1.2, 1.24, 0, 0.85); for (let i = 0; i < 5; i++) win(-2.8 + i * 1.05, 3.4, 0.54, 0, 1);
  for (let i = 0; i < 6; i++) S.push(at(paint(new THREE.BoxGeometry(2.4 + i * 0.22, 0.14, 0.4), T.trim), 0, -0.07 - i * 0.14, 1.7 + i * 0.36));
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: ice ? 0.18 : 0.75, metalness: ice ? 0.1 : 0, side: THREE.DoubleSide, emissive: C(T.wall2), emissiveIntensity: ice ? 0.2 : 0.06 });
  const a = new THREE.Mesh(merge(S), m); g.add(a); g.add(new THREE.Mesh(merge(L), new THREE.MeshBasicMaterial({ color: C(T.glass).multiplyScalar(1.5), side: THREE.DoubleSide })));
  // rochedo sob o castelo
  const rock = new THREE.SphereGeometry(1, 28, 16); { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + noise(x * 3 + 5, y * 3, z * 3) * 0.3; p.setXYZ(i, x * 9 * n, y > 0 ? y * 0.5 : y * 9 * n, z * 4.6 * n); } }
  const rk = flat(rock); S.length = 0; g.add(new THREE.Mesh(paint(rk, (_x, y, _z, _nx, ny) => mixC(C(T.cliff2), C(ny > 0.5 ? T.cap : T.cliff), ny > 0.5 ? 1 : 0.6 + y * 0.06)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }))); g.children[2].position.y = -1; void r; return g;
}
