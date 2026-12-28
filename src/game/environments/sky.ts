import * as THREE from 'three';
import type { Theme } from './themes';
import { clock } from '../engine/toolkit';
/** Céu procedural animado de cada reino (aurora, raios de sol, nuvens, névoa da mata, noite estrelada). */
export function makeSky(T: Theme) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { t: clock, a: { value: new THREE.Color(T.top) }, b: { value: new THREE.Color(T.mid) }, c: { value: new THREE.Color(T.low) } }, defines: { KIND: T.sky },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;uniform vec3 a,b,c;varying vec3 d;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.15+n(p*8.7)*.1;}
    void main(){vec3 q=normalize(d);float y=q.y;vec2 s=vec2(q.x/(abs(q.z)+.25),y);
      vec3 k=mix(c,b,smoothstep(.0,.2,y));k=mix(k,a,smoothstep(.16,.62,y));
      #if KIND==0
        float st=step(.9975,h(floor(s*vec2(260.))))*smoothstep(.15,.4,y);k+=st*(.6+.4*sin(t*3.+s.x*90.));
        for(int i=0;i<3;i++){float f=float(i);float w=s.x*(1.6+f*.5)+fb(vec2(s.x*2.+f*7.,t*.05))*1.6;float base=.2+.07*f+.07*sin(w*2.+t*.15+f*2.);float e=(y-base);
          float ray=.55+.45*n(vec2(w*14.,t*.35+f));float I=smoothstep(0.,.025,e)*exp(-e*8.)*ray*(.6+.4*sin(w+f));k+=mix(vec3(.2,1.,.65),vec3(.65,.3,1.),clamp(e*4.5,0.,1.))*max(I,0.)*.62;}
      #elif KIND==1
        vec2 su=s-vec2(.32,.27);float r=length(su);float an=atan(su.y,su.x);k+=vec3(1.,.86,.5)*(.10/(r+.09));k+=vec3(1.,.9,.6)*(.5+.5*sin(an*14.+t*.1))*(.5+.5*sin(an*23.-t*.07))*.3*exp(-r*1.5);
        float cl=smoothstep(.5,.8,fb(vec2(s.x*2.2+t*.012,y*8.)));k=mix(k,vec3(1.,.97,.86),cl*.6*smoothstep(.02,.15,y));
      #elif KIND==2
        float cl=smoothstep(.46,.76,fb(vec2(s.x*1.8+t*.012,y*6.)));float l=fb(vec2(s.x*1.8+t*.012,y*6.+.5));k=mix(k,mix(vec3(1.,.72,.78),vec3(1.,.96,.9),clamp((cl-l)*1.6+.5,0.,1.)),cl*.85*smoothstep(.02,.12,y));
        k+=vec3(1.,.8,.5)*.12/(length(s-vec2(.5,.08))+.25);
      #elif KIND==3
        float g=fb(s*vec2(3.,5.)+t*.02);k=mix(k,a*.55,smoothstep(.42,.75,g)*smoothstep(.1,.5,y)*.8);
        float an=s.x*3.-y*1.4;k+=vec3(.95,1.,.65)*pow(max(0.,n(vec2(an*2.4,t*.06))*n(vec2(an*5.+3.,2.))),1.6)*1.3*smoothstep(-.1,.4,y);
      #else
        float st=step(.996,h(floor(s*vec2(240.))));k+=st*(.7+.3*sin(t*2.+s.x*70.))*smoothstep(.05,.3,y);
        float nb=fb(s*2.6+t*.008);k+=mix(vec3(.9,.3,.8),vec3(.3,.5,1.),n(s*2.))*smoothstep(.45,.8,nb)*.45;
        vec2 mo=s-vec2(-.34,.36);float r=length(mo);k=mix(k,vec3(1.,.97,.9)*(.9+.1*fb(mo*30.)),smoothstep(.062,.058,r));k+=vec3(1.,.8,.95)*.03/(r+.05);
      #endif
      gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), m); s.renderOrder = -10; s.frustumCulled = false; return s;
}
