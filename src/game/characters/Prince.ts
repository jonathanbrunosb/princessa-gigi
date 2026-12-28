import * as THREE from 'three';
import rig from '@/assets/prince/rig.json';
import { glowTex, disposeTree, toneComp } from '../engine/toolkit';
import { COMP, PART_F, PART_V, sheet } from './Princess';
import type { Rect } from './art';

/* O principezinho é a própria ilustração em camadas: corpo com malha deformável e braços articulados
   (ombro e cotovelo). Só aparece na comemoração do portal, sempre de frente para a câmera. */
type Part = 'body' | 'joy' | 'upperL' | 'upperR' | 'foreL' | 'foreR' | 'epaul';
const files = import.meta.glob('@/assets/prince/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const PARTS: Part[] = ['body', 'joy', 'upperL', 'upperR', 'foreL', 'foreR', 'epaul'], tex = new Map<Part, THREE.Texture>();
let loading: Promise<void> | null = null;
/** Carrega em segundo plano; se a rede falhar, a fase termina normalmente só com a princesa. */
export function preloadPrince() {
  const L = new THREE.TextureLoader();
  return (loading ??= Promise.all(PARTS.map(async (n) => { const t = await L.loadAsync(Object.entries(files).find(([k]) => k.endsWith(`/${n}.webp`))![1]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.keep = true; tex.set(n, t); })).then(() => undefined).catch((e) => { loading = null; console.warn('Príncipe não carregou', e); }));
}
export const princeReady = () => tex.size === PARTS.length;

const CX = 450, SOLE = 1006, U = 2.02 / 970, RAD = Math.PI / 180;
const VERT = `
uniform float uT,uHead,uKickL,uKickR,uCape; varying vec2 vUv;
void main(){ vUv=uv; vec2 q=position.xy; float py=1006.-q.y, px=q.x+450.;
  // capa: as abas de fora abrem e ondulam
  float side=sign(px-450.), c=smoothstep(95.,175.,abs(px-450.))*smoothstep(480.,800.,py)*(1.-smoothstep(835.,850.,py));
  q.x+=side*c*(uCape*34.+sin(uT*7.+py*.02)*5.); q.y+=c*uCape*46.;
  // pés: sobem alternados no pulo
  float f=smoothstep(800.,900.,py); q.y+=f*(px<450.?uKickL:uKickR); q.x+=f*side*(px<450.?uKickL:uKickR)*.3;
  // cabeça gira no pescoço
  float w=1.-smoothstep(385.,425.,py), a=uHead*w; vec2 n=vec2(0.,600.), d=q-n; q=n+vec2(cos(a)*d.x+sin(a)*d.y,-sin(a)*d.x+cos(a)*d.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(q,position.z,1.); }`;
const FRAG = COMP + `
uniform sampler2D map,face; uniform vec4 uRect; uniform float uJoy,uO; varying vec2 vUv;
void main(){ vec4 c=texture2D(map,vUv);
  if(uJoy>.5){ vec2 f=(vec2(vUv.x*900.,(1.-vUv.y)*1024.)-uRect.xy)/uRect.zw; if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.){ vec2 e=smoothstep(vec2(0.),vec2(.06),f)*smoothstep(vec2(1.),vec2(.94),f); c.rgb=mix(c.rgb,texture2D(face,vec2(f.x,1.-f.y)).rgb,e.x*e.y);} }
  if(c.a<.01) discard; gl_FragColor=vec4(keep(c.rgb),c.a*uO);
  #include <colorspace_fragment>
}`;

export class Prince {
  root = new THREE.Group(); private card = new THREE.Group(); private blob: THREE.Mesh; private arms: { up: THREE.Group; fore: THREE.Mesh; s: number }[] = []; private t = 0;
  private o = { value: 1 }; private u = { uT: { value: 0 }, uHead: { value: 0 }, uKickL: { value: 0 }, uKickR: { value: 0 }, uCape: { value: 0 }, uJoy: { value: 0 } };
  constructor() {
    this.card.scale.setScalar(U); this.root.add(this.card);
    const base = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, add = (g: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D, order: number) => { const q = new THREE.Mesh(g, m); q.renderOrder = order; q.frustumCulled = false; to.add(q); return q; };
    const part = (n: Part) => new THREE.ShaderMaterial({ ...base, vertexShader: PART_V, fragmentShader: PART_F, uniforms: { map: { value: tex.get(n)! }, uO: this.o, uTint: { value: new THREE.Color(1, 1, 1) }, uComp: toneComp } });
    add(sheet([0, 0, 900, 1024], [CX, SOLE], 36, 44), new THREE.ShaderMaterial({ ...base, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...this.u, uO: this.o, uComp: toneComp, map: { value: tex.get('body')! }, face: { value: tex.get('joy')! }, uRect: { value: new THREE.Vector4(...(rig.face as Rect)) } } }), this.card, 2.5);
    for (const [s, a, b] of [[-1, 'upperL', 'foreL'], [1, 'upperR', 'foreR']] as [number, 'upperL' | 'upperR', 'foreL' | 'foreR'][]) {
      const A = rig[a], B = rig[b], up = new THREE.Group(); up.position.set(A.p[0] - CX, SOLE - A.p[1], 0); this.card.add(up); add(sheet(A.r as Rect, A.p as [number, number]), part(a), up, 2.6);
      const fore = add(sheet(B.r as Rect, B.p as [number, number]), part(b), up, 2.7); fore.position.set(B.p[0] - A.p[0], A.p[1] - B.p[1], 0); this.arms.push({ up, fore, s });
    }
    add(sheet(rig.epaul.r as Rect, [CX, SOLE]), part('epaul'), this.card, 2.8);
    this.blob = add(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#1a1036', transparent: true, depthWrite: false, opacity: 0.5, fog: false }), this.root, 2); this.blob.rotation.x = -Math.PI / 2; this.blob.position.set(0, 0.025, 0.02);
    this.update(0);
  }
  /** Pulinhos com os braços para cima, capa voando e olhinhos fechados de alegria. */
  update(dt: number) {
    this.t += Math.min(dt, 0.05); const t = this.t, w = (t / 0.44) * Math.PI, hop = Math.abs(Math.sin(w)), beat = Math.floor(t / 0.44) % 2 ? 1 : -1, u = this.u;
    const sq = 1 - Math.pow(1 - hop, 5) * 0.07 + hop * 0.02; this.card.position.y = hop * 72 * U; this.card.scale.set(U * (2 - sq), U * sq, U); this.card.rotation.z = Math.sin(w) * 0.05;
    u.uT.value = t; u.uHead.value = Math.sin(w + 0.5) * 0.07; u.uKickL.value = hop * (beat > 0 ? 34 : 8); u.uKickR.value = hop * (beat > 0 ? 8 : 34); u.uCape.value = 0.25 + Math.cos(w * 2 + 0.6) * -0.35; u.uJoy.value = t % 3 < 2 ? 1 : 0;
    for (const { up, fore, s } of this.arms) { up.rotation.z = s * (66 + Math.sin(w * 2 + 0.4) * 12) * RAD; fore.rotation.z = -s * (184 + Math.sin(w * 2 + (s > 0 ? 1.2 : 1.8)) * 17) * RAD; }
    this.blob.scale.set(1.25 - hop * 0.3, 0.55, 1); (this.blob.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - hop * 0.35) * this.o.value;
  }
  setOpacity(o: number) { this.o.value = o; }
  dispose() { disposeTree(this.root); }
}
