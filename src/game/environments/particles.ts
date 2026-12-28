import * as THREE from 'three';
import type { RealmId } from '@/types/game';
import type { Quality } from '../engine/quality';
import { C, clock, glowTex, rng, viewH } from '../engine/toolkit';
const KIND: Record<RealmId, { c: string[]; size: number; fall: number; drift: number; petal: number; add: boolean }> = {
  cristal: { c: ['#ffffff', '#d8efff', '#bfe4ff'], size: 0.13, fall: 0.8, drift: 0.7, petal: 0, add: false }, sol: { c: ['#ffb43a', '#ff8a2a', '#ffe08a'], size: 0.26, fall: 0.7, drift: 1.2, petal: 1, add: false },
  rosas: { c: ['#ffb3cf', '#ff8ab6', '#ffe1ec'], size: 0.25, fall: 0.55, drift: 1, petal: 1, add: false }, esmeralda: { c: ['#8fff9a', '#d8ff8a', '#6bffdf'], size: 0.24, fall: -0.12, drift: 0.9, petal: 0, add: true }, castelo: { c: ['#ffe28f', '#ffc4f8', '#c4d6ff'], size: 0.22, fall: -0.3, drift: 0.6, petal: 0, add: true },
};
/** Partículas ambientais (neve, folhas, pétalas, vaga-lumes) que se repetem ao redor da câmera. */
export class Ambient {
  points: THREE.Points; private u = { t: clock, vh: viewH, c: { value: new THREE.Vector3() } };
  constructor(id: RealmId, q: Quality) {
    const K = KIND[id], n = q.particles, r = rng(3), p = new Float32Array(n * 3), col = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([r() * 34, r() * 18, r() * 20], i * 3); const c = C(K.c[(r() * 3) | 0]); col.set([c.r, c.g, c.b], i * 3); s[i] = r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('col', new THREE.BufferAttribute(col, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: K.add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: this.u,
      vertexShader: `uniform float t;uniform vec3 c;uniform float vh;attribute vec3 col;attribute float s;varying vec3 vc;varying float a,ro;void main(){vec3 b=vec3(34.,18.,20.);vec3 p=position;p.y-=t*${K.fall.toFixed(2)}*(.6+s*.8);p.x+=sin(t*.6+s*30.)*${K.drift.toFixed(2)}-t*.25;p.z+=cos(t*.5+s*20.)*.5;vec3 o=c+vec3(0.,2.,-5.)-b*.5;p=mod(p-o,b)+o;vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=${K.size.toFixed(2)}*(.5+s)*projectionMatrix[1][1]*vh/-e.z;vc=col;ro=t*(1.+s*2.)+s*40.;a=${K.add ? '.35+.65*pow(max(0.,.5+.5*sin(t*1.6+s*60.)),2.)' : '.92'};}`,
      fragmentShader: `varying vec3 vc;varying float a,ro;void main(){vec2 q=gl_PointCoord-.5;${K.petal ? 'float c1=cos(ro),s1=sin(ro);q=mat2(c1,s1,-s1,c1)*q;q.y*=1.6+sin(ro*1.7);float d=length(q)*2.;float k=smoothstep(1.,.82,d);' : 'float d=length(q)*2.;float k=pow(max(0.,1.-d),1.6);'}if(k<.02)discard;gl_FragColor=vec4(vc,k*a);
      #include <colorspace_fragment>
      }` })); this.points.frustumCulled = false; this.points.renderOrder = 5;
  }
  update(x: number, y: number) { this.u.c.value.set(x, y, 0); }
}
/** Brilhos de coleta, pulo, magia e fogos: um único conjunto reaproveitado, sem alocar durante o jogo. */
export class Sparks {
  points: THREE.Points; private n = 420; private i = 0; private v = new Float32Array(420 * 3); private life = new Float32Array(420); private max = new Float32Array(420); private grav = new Float32Array(420);
  constructor() { const g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['col', 3], ['sz', 1]] as [string, number][]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(this.n * s), s));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { m: { value: glowTex() }, vh: viewH }, vertexShader: 'uniform float vh;attribute vec3 col;attribute float sz;varying vec3 c;void main(){c=col;vec4 e=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*e;gl_PointSize=sz*projectionMatrix[1][1]*vh/-e.z;}', fragmentShader: 'uniform sampler2D m;varying vec3 c;void main(){vec2 q=abs(gl_PointCoord-.5)*2.;float st=max(0.,1.-q.x*9.*q.y-max(q.x,q.y));float k=texture2D(m,gl_PointCoord).r*.8+st*.6;gl_FragColor=vec4(c*k,k);}' })); this.points.frustumCulled = false; this.points.renderOrder = 6; }
  burst(x: number, y: number, z: number, color: string, n = 22, sp = 4, size = 0.3, grav = 5, life = 0.8) { const g = this.points.geometry.attributes, c = C(color); for (let k = 0; k < n; k++) { const i = (this.i = (this.i + 1) % this.n), a = Math.random() * 6.283, e = Math.random() * 2 - 1, s = Math.sqrt(1 - e * e), f = sp * (0.4 + Math.random() * 0.7); g.position.setXYZ(i, x, y, z); this.v.set([Math.cos(a) * s * f, e * f + sp * 0.25, Math.sin(a) * s * f * 0.6], i * 3); const w = Math.random() * 0.5; g.col.setXYZ(i, c.r + (1 - c.r) * w, c.g + (1 - c.g) * w, c.b + (1 - c.b) * w); this.life[i] = this.max[i] = life * (0.6 + Math.random() * 0.6); this.grav[i] = grav; (g.sz as any).userData ??= {}; this.size[i] = size * (0.5 + Math.random()); } g.col.needsUpdate = true; }
  private size = new Float32Array(420);
  update(dt: number) { const g = this.points.geometry.attributes; for (let i = 0; i < this.n; i++) { if (this.life[i] <= 0) { g.sz.setX(i, 0); continue; } this.life[i] -= dt; this.v[i * 3 + 1] -= this.grav[i] * dt; g.position.setXYZ(i, g.position.getX(i) + this.v[i * 3] * dt, g.position.getY(i) + this.v[i * 3 + 1] * dt, g.position.getZ(i) + this.v[i * 3 + 2] * dt); g.sz.setX(i, this.size[i] * Math.max(0, this.life[i] / this.max[i])); } g.position.needsUpdate = g.sz.needsUpdate = true; }
}
