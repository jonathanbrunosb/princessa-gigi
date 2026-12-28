import * as THREE from 'three';
/** Câmera lateral 2.5D: antecipa o movimento, suaviza a altura e se afasta em telas estreitas. */
export class FollowCamera {
  private pos = new THREE.Vector3(); private look = new THREE.Vector3(); private ahead = 0; private gy = 0; private ready = false; shake = 0;
  constructor(private cam: THREE.PerspectiveCamera) { cam.fov = 36; cam.near = 0.1; cam.far = 420; }
  dist() { const h = 2 * Math.tan(THREE.MathUtils.degToRad(18)); return Math.max(11.4, 7.4 / (h * this.cam.aspect)); }
  snap(x: number, y: number) { this.gy = y; this.ahead = 0; this.ready = false; this.follow(x, y, 0, true, 1, 1); }
  follow(x: number, y: number, vx: number, ground: boolean, face: number, dt: number) {
    const k = (r: number) => 1 - Math.exp(-r * dt); this.ahead += ((Math.abs(vx) > 0.5 ? face * 1.5 + vx * 0.16 : face * 0.7) - this.ahead) * k(1.8);
    const dy = y - this.gy; if (ground) this.gy += dy * k(4); else if (dy > 2.4) this.gy += (dy - 2.4) * k(7); else if (dy < -0.4) this.gy += (dy + 0.4) * k(8); this.gy = Math.max(-1.5, this.gy);
    const d = this.dist(), tall = this.cam.aspect < 1 ? 0.6 : 0; const tx = x + this.ahead; this.apply(tx, this.gy + 4.05 + tall + d * 0.045, d, tx, this.gy + 2.6 - tall * 1.6, 0, this.ready ? k(7) : 1); this.ready = true;
  }
  apply(x: number, y: number, z: number, lx: number, ly: number, lz: number, k: number) { const s = this.shake; this.shake *= 0.9; this.pos.lerp(new THREE.Vector3(x, y, z), k); this.look.lerp(new THREE.Vector3(lx, ly, lz), k); this.cam.position.copy(this.pos); if (s > 0.01) this.cam.position.add(new THREE.Vector3((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, 0)); this.cam.lookAt(this.look); this.cam.updateProjectionMatrix(); }
  get x() { return this.look.x; }
}
