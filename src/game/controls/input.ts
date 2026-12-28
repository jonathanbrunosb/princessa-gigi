import type { Input } from '@/types/game';
/** Entrada única: teclado, toque e gamepad alimentam o mesmo estado. */
const keys = new Set<string>(); export const touch = { x: 0, run: false, held: false }; let jumpEdge = false, actEdge = false;
export const pressJump = () => { jumpEdge = true; touch.held = true; }; export const releaseJump = () => (touch.held = false); export const pressAct = () => (actEdge = true);
export function clearInput() { keys.clear(); touch.x = 0; touch.held = false; jumpEdge = actEdge = false; }
let gpJ = false, gpA = false;
export function bindKeyboard(onPause: () => void) {
  const dn = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.tagName === 'INPUT') return; const k = e.code; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k) && (e.target as HTMLElement)?.tagName !== 'BUTTON') e.preventDefault(); if (e.repeat) return; keys.add(k); if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW') jumpEdge = true; if (k === 'KeyE') actEdge = true; if (k === 'Escape' || k === 'KeyP') onPause(); }, up = (e: KeyboardEvent) => keys.delete(e.code), bl = () => clearInput();
  addEventListener('keydown', dn); addEventListener('keyup', up); addEventListener('blur', bl); return () => { removeEventListener('keydown', dn); removeEventListener('keyup', up); removeEventListener('blur', bl); };
}
export function readInput(): Input {
  const h = (...k: string[]) => k.some((q) => keys.has(q)); let x = (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA') ? 1 : 0) || touch.x, run = h('ShiftLeft', 'ShiftRight') || touch.run, held = h('Space', 'ArrowUp', 'KeyW') || touch.held;
  let g: Gamepad | null | undefined = null; try { g = navigator.getGamepads?.()[0]; } catch { /* sem permissão no quadro */ } if (g) { if (Math.abs(g.axes[0]) > 0.25) x = g.axes[0]; const j = !!g.buttons[0]?.pressed, a = !!g.buttons[2]?.pressed; if (j && !gpJ) jumpEdge = true; if (a && !gpA) actEdge = true; gpJ = j; gpA = a; held ||= j; run ||= !!g.buttons[7]?.pressed || !!g.buttons[1]?.pressed; }
  const r = { x: Math.max(-1, Math.min(1, x)), run, jump: jumpEdge, held, act: actEdge }; jumpEdge = actEdge = false; return r;
}
