import * as THREE from 'three'; import { Princess } from '../src/game/characters/Princess'; import { preloadPrincess } from '../src/game/characters/art';
const W=1500,H=900,r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);document.body.append(r.domElement);
const s=new THREE.Scene();s.background=new THREE.Color('#8fa6c8');
(window as any).shot=async(list:any[],cy=1.0,h=2.4)=>{await preloadPrincess();const n=list.length,c=new THREE.OrthographicCamera(-h*W/H/2,h*W/H/2,h/2,-h/2,.1,50);c.position.set(0,cy,10);
 const ps=list.map((o,i)=>{const p=new Princess(o.d??'azul');p.root.position.x=(i-(n-1)/2)*(h*W/H/n);p.root.rotation.y=o.y??1;s.add(p.root);p.play(o.a??'idle');if(o.m)p.setMood(o.m,9);for(let k=0;k<(o.k??20);k++)p.update(1/60,o.vy??0);return p});
 r.render(s,c);const u=r.domElement.toDataURL('image/jpeg',.92);ps.forEach(p=>{s.remove(p.root)});return u};(window as any).ready=1;
