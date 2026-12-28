/** Animações da princesa como funções de pose sobre as camadas ilustradas. Distâncias em pixels da arte (970 px = altura). */
export type ClipName = 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'land' | 'celebrate' | 'collect' | 'hurt' | 'victory';
export interface Pose {
  y: number; lean: number; head: number; /** inclinações em radianos; positivo = para a frente */
  arm: number; /** 0 = braço aberto na horizontal, + sobe */
  ax: number; ay: number; ar: number; bx: number; by: number; br: number; /** pé da frente (a) e de trás (b): passo, altura e giro */
  tail: number; flare: number; hair: number; hairUp: number; sq: number;
}
const Z: Pose = { y: 0, lean: 0, head: 0, arm: 0.1, ax: 0, ay: 0, ar: 0, bx: 0, by: 0, br: 0, tail: 0, flare: 0, hair: 0, hairUp: 0, sq: 1 };
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, up = (v: number) => Math.max(0, v);
/** Passada: cada pé avança no ar e recua no chão, em fases opostas. */
const gait = (k: number, stride: number, lift: number) => { const w = k * TAU; return { ax: C(w) * stride, ay: up(-S(w)) * lift, ar: S(w) * -0.24 * (lift / 45), bx: -C(w) * stride, by: up(S(w)) * lift, br: S(w) * 0.24 * (lift / 45) }; };
const P: Record<ClipName, [number, (k: number) => Partial<Pose>]> = {
  idle: [3.4, (k) => ({ y: S(k * TAU) * 1.5, head: S(k * TAU + 0.6) * 0.022, arm: 0.12 + S(k * TAU) * 0.05, ax: 4, bx: 10, tail: S(k * TAU) * 5, hair: S(k * TAU + 1) * 4 })],
  walk: [0.66, (k) => ({ ...gait(k, 40, 30), y: Math.abs(S(k * TAU)) * 13, lean: 0.035 + S(k * TAU) * 0.018, head: -0.02 + S(k * TAU + 0.7) * 0.03, arm: 0.12 + S(k * TAU) * 0.2, tail: -16 + S(k * TAU + 0.8) * 15, hair: -12 + S(k * 2 * TAU) * 6, hairUp: Math.abs(S(k * TAU + 0.6)) * 7 })],
  run: [0.46, (k) => ({ ...gait(k, 78, 62), y: 8 + Math.abs(S(k * TAU)) * 28, lean: 0.13 + S(k * TAU) * 0.015, head: -0.07 + S(k * TAU + 0.7) * 0.03, arm: 0.35 + S(k * TAU) * 0.35, tail: -52 + S(k * TAU + 0.8) * 20, flare: 0.05 + 0.03 * S(k * 2 * TAU), hair: -44 + S(k * 2 * TAU) * 10, hairUp: 12 + Math.abs(S(k * TAU + 0.6)) * 14 })],
  jump: [0.5, () => ({ lean: 0.05, head: -0.07, arm: 1.0, ax: 26, ay: 26, ar: 0.12, bx: -34, by: 6, br: -0.35, tail: -14, flare: -0.05, hair: -10, hairUp: -14, sq: 1.035 })],
  fall: [0.5, (k) => ({ lean: 0.01, head: 0.05, arm: 0.75 + S(k * TAU) * 0.22, ax: 12, ay: 8 + S(k * TAU) * 6, ar: 0.2, bx: 0, by: 12 - S(k * TAU) * 6, br: -0.12, tail: 0, flare: 0.17 + S(k * TAU) * 0.02, hair: -4, hairUp: 38 + S(k * TAU) * 6, sq: 1.01 })],
  land: [0.24, () => ({ arm: 0.45, head: 0.05, lean: 0.03, flare: 0.1, hairUp: -8, sq: 0.92 })],
  celebrate: [0.62, (k) => ({ y: Math.abs(S(k * TAU)) * 50, arm: 1.05 + S(k * 2 * TAU) * 0.22, head: S(k * TAU) * 0.07, lean: S(k * TAU) * 0.035, ay: Math.abs(S(k * TAU)) * -14, by: Math.abs(S(k * TAU)) * -10, br: -Math.abs(S(k * TAU)) * 0.3, tail: S(k * TAU) * 14, flare: 0.04 + 0.06 * S(k * 2 * TAU), hairUp: C(k * 2 * TAU) * 14 })],
  collect: [0.42, (k) => ({ y: S(k * Math.PI) * 14, arm: 0.2 + S(k * Math.PI) * 0.95, head: -S(k * Math.PI) * 0.07, br: -S(k * Math.PI) * 0.2 })],
  hurt: [0.4, () => ({ lean: -0.16, head: -0.1, arm: 0.9, ax: 34, ay: 24, ar: 0.35, bx: 6, by: 8, br: 0.1, tail: 34, flare: 0.09, hair: 26, hairUp: 16 })],
  victory: [1.5, (k) => ({ y: Math.abs(S(k * TAU)) * 12, arm: 1.0 + S(k * 3 * TAU) * 0.26, head: S(k * TAU) * 0.055, lean: S(k * TAU) * 0.03, tail: S(k * TAU + 0.6) * 26, flare: 0.03, bx: 10, hair: S(k * TAU + 1) * 9 })],
};
export const DUR = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v[0]])) as Record<ClipName, number>;
export const LOOP: Record<ClipName, boolean> = { idle: true, walk: true, run: true, jump: false, fall: true, land: false, celebrate: true, collect: false, hurt: false, victory: true };
export const poseAt = (n: ClipName, k: number): Pose => ({ ...Z, ...P[n][1](k) });
