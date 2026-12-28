import * as THREE from 'three';
import type { DressId } from '@/types/game';
import { art, RIG, type Rect } from './art';
import { DUR, LOOP, poseAt, type ClipName, type Pose } from '../animations/princessPoses';
import { glowTex, disposeTree, toneComp } from '../engine/toolkit';

/* A princesa é a própria ilustração: recortada em camadas, com malha deformável (cabeça, cabelo, saia)
   e membros articulados. Fica sempre de frente para a câmera dentro do cenário 3D. */
const CX = 450, SOLE = 1006, U = 2.36 / 970; // pixels da arte -> unidades do jogo
export type Mood = 'open' | 'blink' | 'joy' | 'hurt';
const REST: Record<DressId, number> = { azul: 0.72, rosa: 0.78, amarelo: -0.62, verde: -0.36 }; // ângulo do antebraço em cada desenho

type Uni = Record<string, THREE.IUniform>;
/** Inverso do mapeamento "Neutral", para as cores saírem iguais às da arte. */
export const COMP = 'uniform float uComp; vec3 keep(vec3 c){ float m=min(c.r,min(c.g,c.b)); return c+uComp*(m>=.04?.04:sqrt(m/6.25)-m); }\n';
const VERT = `
uniform vec2 uNeck; uniform float uHead,uTail,uFlare,uHair,uHairUp,uT,uFront; varying vec2 vUv;
vec2 warp(vec2 q){ // q em pixels da arte, y para cima a partir da sola
  float py=1006.-q.y, px=q.x+450.;
  // saia: a barra atrasa, abre e ondula
  float s=clamp((py-520.)/420.,0.,1.), e=s*s;
  q.x+=uTail*e+sin(uT*2.1+s*4.+px*.012)*3.*e; q.x+=(q.x-10.)*uFlare*e; q.y+=uFlare*e*(60.+abs(q.x)*.62);
  // cabelo solto abaixo do rosto
  float hl=(1.-smoothstep(300.,372.,px))*smoothstep(170.,340.,py)*(1.-smoothstep(415.,470.,py));
  float hr=smoothstep(548.,592.,px)*smoothstep(200.,340.,py)*(1.-smoothstep(400.,440.,py));
  float h=mix(max(hl,hr*.7),max(1.-smoothstep(300.,345.,px),smoothstep(555.,600.,px))*smoothstep(200.,340.,py)*(1.-smoothstep(400.,470.,py))*.6,uFront);
  q.x+=h*(uHair+sin(uT*2.6+py*.03)*3.5); q.y+=h*uHairUp;
  // cabeça gira no pescoço
  float w=1.-smoothstep(312.,384.,py); w=max(w,h*.55); vec2 d=q-uNeck; float a=uHead*w, c=cos(a), n=sin(a); return uNeck+vec2(c*d.x+n*d.y,-n*d.x+c*d.y);
}
void main(){ vUv=uv; vec2 q=warp(position.xy); gl_Position=projectionMatrix*modelViewMatrix*vec4(q,position.z,1.); }`;
const FRAG = COMP + `
uniform sampler2D map,face; uniform vec4 uRect; uniform float uMood,uO; uniform vec3 uTint; varying vec2 vUv;
void main(){ vec4 c=texture2D(map,vUv);
  if(uMood>.5){ vec2 p=vec2(vUv.x*900.,(1.-vUv.y)*1024.); vec2 f=(p-uRect.xy)/uRect.zw; if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.){ vec2 e=smoothstep(vec2(0.),vec2(.05),f)*smoothstep(vec2(1.),vec2(.95),f); vec3 k=texture2D(face,vec2(f.x,1.-(f.y+uMood-1.)/3.)).rgb; c.rgb=mix(c.rgb,k,e.x*e.y);} }
  if(c.a<.01) discard; gl_FragColor=vec4(keep(c.rgb*uTint),c.a*uO);
  #include <colorspace_fragment>
}`;
export const PART_V = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
export const PART_F = COMP + 'uniform sampler2D map; uniform float uO; uniform vec3 uTint; varying vec2 vUv; void main(){ vec4 c=texture2D(map,vUv); if(c.a<.01) discard; gl_FragColor=vec4(keep(c.rgb*uTint),c.a*uO);\n#include <colorspace_fragment>\n}';

/** Retângulo da arte como malha, com origem no pivô informado. */
export function sheet(r: Rect, pivot: [number, number], nx = 1, ny = 1) {
  const g = new THREE.PlaneGeometry(r[2], r[3], nx, ny); g.translate(r[0] + r[2] / 2 - pivot[0], pivot[1] - (r[1] + r[3] / 2), 0); return g;
}
interface Set1 { g: THREE.Group; arm: THREE.Mesh; fa: THREE.Mesh; fb: THREE.Mesh; baseA: THREE.Vector2; baseB: THREE.Vector2; drop: number; side: THREE.Group; pose: THREE.Mesh; mats: THREE.ShaderMaterial[] }

export class Princess {
  root = new THREE.Group(); bones = { turn: new THREE.Object3D() }; shield: THREE.Mesh; aura: THREE.Sprite;
  private card = new THREE.Group(); private sets: Partial<Record<DressId, Set1>> = {}; private dress!: DressId; private on!: Set1;
  private u: Uni; private uSide: Uni; private uPose: Uni; private o = { value: 1 }; private oS = { value: 1 }; private oP = { value: 0 };
  private cur: ClipName = 'idle'; private k = 0; private ts = 1; private p: Pose = poseAt('idle', 0); private still = 0; private mix = 0; private face = 1; private flip = 1;
  private mood: Mood = 'open'; private moodT = 0; private blinkT = 2; private blob: THREE.Mesh; private air = 0; private snap = true; private cast: THREE.Mesh;
  constructor(dress: DressId = 'azul') {
    this.u = { uHead: { value: 0 }, uTail: { value: 0 }, uFlare: { value: 0 }, uHair: { value: 0 }, uHairUp: { value: 0 }, uT: { value: 0 }, uMood: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uComp: toneComp };
    this.uSide = { uNeck: { value: new THREE.Vector2(22, 652) }, uFront: { value: 0 }, uO: this.oS }; this.uPose = { uNeck: { value: new THREE.Vector2(0, 672) }, uFront: { value: 1 }, uO: this.oP };
    this.card.scale.setScalar(U); this.root.add(this.card);
    // sombra projetada: silhueta recortada, invisível para a câmera
    this.cast = new THREE.Mesh(sheet([0, 0, 900, 1024], [CX, SOLE]), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.cast.castShadow = true; this.card.add(this.cast);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#1a1036', transparent: true, depthWrite: false, opacity: 0.5, fog: false })); this.blob.rotation.x = -Math.PI / 2; this.blob.position.set(0, 0.025, 0.02); this.blob.scale.set(1.5, 0.7, 1); this.blob.renderOrder = 2; this.root.add(this.blob);
    this.shield = new THREE.Mesh(new THREE.SphereGeometry(1.42, 40, 28), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: this.u.uT }, vertexShader: 'varying vec3 n,v,p;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v,p;uniform float t;void main(){/* max evita NaN, que o Bloom espalharia pela tela */ float f=pow(max(0.,1.-abs(dot(normalize(n),normalize(v)))),2.4);float s=.5+.5*sin(p.y*9.-t*4.+sin(p.x*6.+t));gl_FragColor=vec4(mix(vec3(.45,.8,1.),vec3(1.,.75,1.),s),1.)*(f*.95+.05*s);}' })); this.shield.position.y = 1.18; this.shield.visible = false; this.shield.renderOrder = 5; this.root.add(this.shield);
    this.aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.4 })); this.aura.position.set(0, 1, -0.3); this.aura.scale.setScalar(3.4); this.aura.visible = false; this.aura.renderOrder = 1; this.root.add(this.aura);
    this.setDress(dress);
  }
  private build(d: DressId): Set1 {
    const R = RIG[d], g = new THREE.Group(), side = new THREE.Group(), mats: THREE.ShaderMaterial[] = []; g.add(side);
    const mesh = (geo: THREE.BufferGeometry, m: THREE.ShaderMaterial, parent: THREE.Object3D, order: number) => { mats.push(m); const q = new THREE.Mesh(geo, m); q.renderOrder = order; q.frustumCulled = false; parent.add(q); return q; };
    const part = (l: 'arm' | 'footback' | 'footfront') => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: PART_V, fragmentShader: PART_F, uniforms: { map: { value: art(l, d) }, uO: this.oS, uTint: this.u.uTint, uComp: toneComp } });
    const full = (l: 'body' | 'pose', f: 'face' | 'facef', x: Uni) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...this.u, ...x, map: { value: art(l, d) }, face: { value: art(f, d) }, uRect: { value: new THREE.Vector4(...R[f]) } } });
    const fb = mesh(sheet(R.back.r, R.back.p), part('footback'), side, 3), fa = mesh(sheet(R.front.r, R.front.p), part('footfront'), side, 3.1), arm = mesh(sheet(R.arm.r, R.arm.p), part('arm'), side, 3.2);
    const at = (p: [number, number]) => new THREE.Vector2(p[0] - CX, SOLE - p[1]); arm.position.set(...at(R.arm.p).toArray(), 0);
    mesh(sheet([0, 0, 900, 1024], [CX, SOLE], 36, 44), full('body', 'face', this.uSide), side, 3.3); const pose = mesh(sheet([0, 0, 900, 1024], [CX, SOLE], 36, 44), full('pose', 'facef', this.uPose), g, 3.4);
    return { g, arm, fa, fb, baseA: at(R.front.p), baseB: at(R.back.p), drop: SOLE - R.back.sole, side, pose, mats };
  }
  setDress(d: DressId) {
    if (d === this.dress) return; this.dress = d; const s = (this.sets[d] ??= this.build(d)); if (!s.g.parent) this.card.add(s.g); for (const k in this.sets) this.sets[k as DressId]!.g.visible = k === d; this.on = s;
    const old = this.cast.customDepthMaterial as THREE.Material | undefined; old?.dispose(); this.cast.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: art('body', d), alphaTest: 0.5, side: THREE.DoubleSide });
  }
  setMood(m: Mood, secs = 0.8) { this.mood = m; this.moodT = secs; }
  play(n: ClipName, _fade = 0.12) { if (n === this.cur) return; const keep = (n === 'walk' && this.cur === 'run') || (n === 'run' && this.cur === 'walk'); this.cur = n; if (!keep) this.k = 0; }
  speed(s: number) { this.ts = s; }
  setOpacity(o: number) { this.o.value = o; }
  update(dt: number, vy = 0) {
    dt = Math.min(dt, 0.05); this.u.uT.value += dt; this.k += (dt / DUR[this.cur]) * this.ts; this.k = LOOP[this.cur] ? this.k % 1 : Math.min(1, this.k);
    // pose alvo suavizada: as transições nunca dão tranco
    const t = poseAt(this.cur, this.k), p = this.p, fast = this.cur === 'hurt' || this.cur === 'jump' || this.cur === 'land', a = this.snap ? 1 : 1 - Math.exp(-(fast ? 24 : this.cur === 'walk' || this.cur === 'run' ? 30 : 16) * dt), slow = this.snap ? 1 : 1 - Math.exp(-9 * dt);
    for (const k in p) { const q = k as keyof Pose, r = q === 'tail' || q === 'hair' || q === 'hairUp' || q === 'flare' ? slow : a; p[q] += (t[q] - p[q]) * r; } this.snap = false;
    // rosto
    this.blinkT -= dt; if (this.blinkT < -0.13) this.blinkT = 1.8 + Math.random() * 3; this.moodT -= dt; const mood = this.moodT > 0 ? this.mood : this.blinkT < 0 ? 'blink' : 'open'; this.u.uMood.value = { open: 0, blink: 1, joy: 2, hurt: 3 }[mood];
    // parada: vira para a câmera (ilustração de frente)
    this.still = this.cur === 'idle' ? this.still + dt : 0; const front = this.still > 0.7 ? 1 : 0; this.mix += Math.sign(front - this.mix) * Math.min(Math.abs(front - this.mix), dt * (front ? 5 : 12));
    const m = this.mix; this.oP.value = this.o.value * Math.min(1, m * 2); this.oS.value = this.o.value * Math.min(1, (1 - m) * 2); const s = this.on; s.pose.visible = m > 0.01; s.side.visible = m < 0.99;
    // direção: a arte olha para a direita; espelha ao virar
    const yaw = this.root.rotation.y; if (Math.abs(yaw) > 0.3) this.face = Math.sign(yaw); if (this.face !== Math.sign(this.flip) || Math.abs(this.flip) < 1) this.flip = THREE.MathUtils.clamp(this.flip + this.face * dt * 16, -1, 1); const f = this.flip === 0 ? 0.05 : Math.sign(this.flip) * Math.max(0.12, Math.abs(this.flip)), fx = f + (Math.sign(this.flip) * 1 - f) * (m > 0.5 ? 1 : 0);
    this.card.rotation.y = -yaw; this.card.scale.set(U * fx * (2 - p.sq), U * p.sq, U); this.card.position.y = p.y * U; s.g.rotation.z = -p.lean * (1 - m * 0.5);
    this.u.uHead.value = p.head; this.u.uTail.value = p.tail * (1 - m * 0.6); this.u.uFlare.value = p.flare; this.u.uHair.value = p.hair; this.u.uHairUp.value = p.hairUp - THREE.MathUtils.clamp(vy, -14, 6) * 0.8;
    s.arm.rotation.z = p.arm - REST[this.dress]; const gy = p.y; // pés compensam a subida do corpo para firmar no chão
    s.fa.position.set(s.baseA.x + p.ax * 0.95 - 8, s.baseA.y + p.ay - gy, 0); s.fa.rotation.z = p.ar; s.fb.position.set(s.baseB.x + p.bx * 0.95 + 14, s.baseB.y + p.by - gy - s.drop * 0.85, 0); s.fb.rotation.z = p.br;
    if (this.cur === 'celebrate' || this.cur === 'collect') { s.fa.position.y += gy; s.fb.position.y += gy; }
    const fly = this.cur === 'jump' || this.cur === 'fall' || this.cur === 'hurt' ? 1 : 0; this.air += (fly - this.air) * Math.min(1, dt * 14); (this.blob.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - this.air) * this.o.value; this.blob.scale.x = 1.5 - p.y * 0.004;
  }
  dispose() { (this.cast.customDepthMaterial as THREE.Material | undefined)?.dispose(); disposeTree(this.root); }
}
