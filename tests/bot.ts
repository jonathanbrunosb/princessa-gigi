import { Sim } from '../src/game/physics/Sim';
import type { Input, LevelDef } from '../src/types/game';
/** Robô de busca em feixe: joga a fase com a MESMA física do jogo e prova que ela pode ser vencida. */
type Act = [number, boolean, boolean]; // direção, correr, pular
const ACTS: Act[] = [[1, false, false], [1, false, true], [1, true, false], [1, true, true], [0, false, false], [0, false, true], [-1, false, false], [-1, false, true]];
function clone(s: Sim): Sim {
  const c: Sim = Object.create(Sim.prototype); const { L, opt, ...rest } = s as any;
  Object.assign(c, structuredClone(rest)); c.L = L; c.opt = opt; c.plats.forEach((q, i) => (q.def = L.plats[i])); c.events = []; return c;
}
export function solve(L: LevelDef, doubleJump: boolean, seed = 1, beam = 90, maxSeg = 1500) {
  let pop: { s: Sim; f: number }[] = [{ s: new Sim(L, { doubleJump, maxHp: 5, easy: false }), f: 0 }]; let best = 0, maxC = 0; let a = seed; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let n = 0; n < maxSeg; n++) {
    const next: { s: Sim; f: number; key: string }[] = [];
    for (const { s } of pop) for (const [x, run, jump] of ACTS) {
      const c = clone(s);
      for (let k = 0; k < 20 && !c.over && !c.won; k++) c.step(1 / 120, { x, run, jump: jump && k === 0, held: jump || s.p.vy > 0, act: k === 0 } as Input);
      if (c.won) return { won: true, time: c.t, crystals: c.crystals, hp: c.hp, specials: c.specials, score: c.score };
      if (c.over) continue;
      best = Math.max(best, c.p.x); maxC = Math.max(maxC, c.crystals);
      // só avança além da "cota" de cristais: obriga o robô a coletar pelo caminho
      const quota = L.goal ? Math.min(L.goal, L.crystals.filter((q) => q.x < c.p.x - 3).length * (L.goal / L.crystals.length)) : 0;
      const bossF = c.boss ? (3 - c.boss.hp) * 25 : 0;
      const pedLag = (L.pedestals ?? []).filter((q, i) => q.x < c.p.x - 1.5 && !c.peds[i]).length;
      const f = Math.min(c.p.x, L.portal.x + 1) + c.crystals * 2.2 - Math.max(0, quota - c.crystals) * 6 - c.lost * 7 + bossF - pedLag * 60 + (c.p.ground ? 0.6 : 0) + rnd() * 1.2;
      next.push({ s: c, f, key: `${Math.round(c.p.x * 1.5)}|${Math.round(c.p.y * 1.5)}|${Math.sign(Math.round(c.p.vy / 5))}|${c.crystals}|${c.boss?.hp}` });
    }
    next.sort((a, b) => b.f - a.f); const seen = new Set<string>(); pop = [];
    for (const q of next) { if (seen.has(q.key)) continue; seen.add(q.key); pop.push(q); if (pop.length >= beam) break; }
    if (!pop.length) break;
  }
  return { won: false, best, maxC };
}
