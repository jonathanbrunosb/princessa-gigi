import { describe, it, expect } from 'vitest';
import { LEVELS } from '../src/game/levels/levels';
import { Sim } from '../src/game/physics/Sim';
import { starsFor } from '../src/game/progression/scoring';
import { solve } from './bot';

const none = { x: 0, run: false, jump: false, held: false, act: false };
describe('física e regras', () => {
  const mk = (o = {}) => new Sim(LEVELS[0], { doubleJump: false, maxHp: 5, easy: false, ...o });
  it('anda, corre e pula', () => {
    const s = mk(); for (let i = 0; i < 60; i++) s.step(1 / 120, { ...none, x: 1 }); const walk = s.p.vx;
    for (let i = 0; i < 60; i++) s.step(1 / 120, { ...none, x: 1, run: true }); expect(s.p.vx).toBeGreaterThan(walk);
    s.step(1 / 120, { ...none, jump: true, held: true }); let top = 0; for (let i = 0; i < 200; i++) { s.step(1 / 120, { ...none, held: true }); top = Math.max(top, s.p.y); }
    expect(top).toBeGreaterThan(2.7); expect(s.p.ground).toBe(true);
  });
  it('coleta soma 100 pontos', () => { const s = mk(); s.p.x = 5; s.step(1 / 120, none); expect(s.score).toBe(100); expect(s.crystals).toBe(1); });
  it('buraco tira uma vida e volta ao ponto seguro', () => { const s = mk(); s.p.x = 16.5; s.p.y = -3; for (let i = 0; i < 120; i++) s.step(1 / 120, none); expect(s.hp).toBe(4); expect(s.p.x).toBeCloseTo(0, 0); });
  it('zerar vidas encerra a partida; modo pequeninos não', () => {
    const s = mk({ maxHp: 1 }); s.p.x = 16.5; s.p.y = -5.9; for (let i = 0; i < 30; i++) s.step(1 / 120, none); expect(s.over).toBe(true);
    const e = mk({ maxHp: 1, easy: true }); e.p.x = 16.5; e.p.y = -5.9; for (let i = 0; i < 30; i++) e.step(1 / 120, none); expect(e.over).toBe(false);
  });
  it('portal fica trancado sem os cristais e abre com eles', () => {
    const s = mk(); s.p.x = 155; s.p.y = 1; s.step(1 / 120, none); expect(s.won).toBe(false); expect(s.events.some((e) => e.t === 'locked')).toBe(true);
    s.crystals = 20; s.step(1 / 120, none); expect(s.won).toBe(true);
  });
  it('ninguém passa por cima do portão do Guardião', () => { const L = LEVELS[3], s = new Sim(L, { doubleJump: true, maxHp: 5, easy: true }); s.p.x = 179; s.p.y = 20; for (let i = 0; i < 240; i++) s.step(1 / 120, { ...none, x: 1 }); expect(s.p.x).toBeLessThan(180); });
  it('estrelas', () => { const L = LEVELS[0]; expect(starsFor(L, 20, 0, 0)).toBe(1); expect(starsFor(L, L.crystals.length, 3, 2)).toBe(3); });
});
describe('fases', () => {
  for (const L of LEVELS) {
    it(`${L.name}: todo item tem apoio alcançável`, () => {
      const spots = [...L.solids.filter((s) => !s.gate).map((s) => ({ x0: s.x0, x1: s.x1, y: s.top, j: 2.9 })), ...L.plats.map((q) => ({ x0: q.x - q.w / 2 - (q.ax ?? 0), x1: q.x + q.w / 2 + (q.ax ?? 0), y: q.y + (q.ay ?? 0), j: q.kind === 'bounce' ? 5 : 2.9 }))];
      for (const c of [...L.crystals, ...L.specials, ...L.secrets]) expect(spots.some((s) => c.x > s.x0 - 1.8 && c.x < s.x1 + 1.8 && c.y > s.y && c.y < s.y + s.j + 1.9), JSON.stringify(c)).toBe(true);
      if (L.goal) expect(L.crystals.length).toBeGreaterThanOrEqual(L.goal);
    });
    it(`${L.name}: o robô vence a fase`, () => {
      const r = solve(L, L.id !== 'cristal'); console.log(L.name, L.crystals.length, 'cristais |', JSON.stringify(r)); expect(r.won).toBe(true);
    }, 400000);
  }
});
