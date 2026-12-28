import type { LevelDef } from '@/types/game';
export const POINTS = { crystal: 100, special: 500, secret: 300, finish: 1000, noDamage: 1000, creature: 50 };

/** 1 estrela: concluiu. 2: boa exploração (70%). 3: excelente (92% dos achados). */
export function starsFor(l: LevelDef, c: number, s: number, k: number) {
  const total = l.crystals.length + l.specials.length * 2 + l.secrets.length * 2;
  const r = (c + s * 2 + k * 2) / total;
  return r >= 0.92 ? 3 : r >= 0.7 ? 2 : 1;
}
