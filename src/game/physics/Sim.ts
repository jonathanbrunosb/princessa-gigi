import type { LevelDef, Input, GameEvent, PowerId, Plat, Solid } from '@/types/game';
import { PHY, POWER_TIME } from './constants';
import { POINTS } from '../progression/scoring';

/**
 * Simulação determinística da fase (sem Three.js): roda em passo fixo de 120 Hz,
 * igual no navegador e nos testes automatizados.
 */
export interface PlatState { def: Plat; x: number; y: number; dx: number; dy: number; solid: boolean; shake: number; timer: number; fall: number; hit: number }
export interface EnemyState { x: number; y: number; dir: number; alive: boolean; t: number; dead: number }
export interface Options { doubleJump: boolean; maxHp: number; easy: boolean }

const approach = (a: number, b: number, d: number) => (a < b ? Math.min(b, a + d) : Math.max(b, a - d));

export class Sim {
  t = 0; score = 0; crystals = 0; specials = 0; secrets = 0; lost = 0;
  over = false; won = false; events: GameEvent[] = [];
  p = { x: 0, y: 0, vx: 0, vy: 0, face: 1, ground: false, ice: false, coyote: 0, buffer: 0, jumps: 0, inv: 0, stun: 0, cut: false, plat: -1, land: 0 };
  hp: number; power: Record<PowerId, number> = { escudo: 0, superpulo: 0, ima: 0, invisivel: 0 };
  plats: PlatState[]; enemies: EnemyState[];
  crys: { x: number; y: number; got: boolean }[]; spec: { x: number; y: number; got: boolean }[]; secr: boolean[];
  fall: { y: number; state: 0 | 1 | 2 | 3; t: number }[];
  rocks: { x: number; y: number; vy: number; r: number; to: number; a: number }[] = []; rollT: number[];
  chests: boolean[]; check = -1; portalOpen = false; lockedMsg = 0;
  peds: boolean[]; near: 'chest' | 'pedestal' | null = null;
  boss: null | { x: number; y: number; vy: number; hp: number; stun: number; dir: number; t: number; awake: boolean; down: number } = null;
  constructor(public L: LevelDef, public opt: Options) {
    this.hp = opt.maxHp; this.p.x = L.start.x; this.p.y = L.start.y;
    this.plats = L.plats.map((d) => ({ def: d, x: d.x, y: d.y, dx: 0, dy: 0, solid: true, shake: 0, timer: 0, fall: 0, hit: 0 }));
    this.enemies = L.enemies.map((e) => ({ x: e.x, y: e.y, dir: -1, alive: true, t: e.x, dead: 0 }));
    this.crys = L.crystals.map((c) => ({ ...c, got: false })); this.spec = L.specials.map((c) => ({ ...c, got: false }));
    this.secr = L.secrets.map(() => false); this.fall = L.fallers.map((f) => ({ y: f.y, state: 0, t: 0 }));
    this.rollT = L.rollers.map((_, i) => 1 + i); this.chests = L.chests.map(() => false); this.peds = (L.pedestals ?? []).map(() => false);
    if (L.boss) this.boss = { x: (L.boss.x0 + L.boss.x1) / 2 + 3, y: L.boss.y, vy: 0, hp: 3, stun: 0, dir: -1, t: 0, awake: false, down: 0 };
  }
  private emit(e: GameEvent) { this.events.push(e); }
  solidActive(s: Solid) { return !s.gate || !!(this.boss && this.boss.hp > 0); }
  topAt(x: number, y = 99) { let r = -99; for (const s of this.L.solids) if (!s.gate && x >= s.x0 && x <= s.x1 && s.top <= y + 0.3) r = Math.max(r, s.top); return r; }
  get progress() { return Math.max(0, Math.min(1, (this.p.x - this.L.start.x) / (this.L.portal.x - this.L.start.x))); }

  step(dt: number, inp: Input) {
    if (this.over || this.won) return;
    this.t += dt; const { p, L } = this;
    this.updatePlats(dt);
    p.inv = Math.max(0, p.inv - dt); p.stun = Math.max(0, p.stun - dt); this.lockedMsg = Math.max(0, this.lockedMsg - dt);
    for (const k in this.power) this.power[k as PowerId] = Math.max(0, this.power[k as PowerId] - dt);

    // ---- movimento horizontal
    if (p.plat >= 0) { const q = this.plats[p.plat]; p.x += q.dx + (q.def.kind === 'log' ? -0.9 * dt : 0); p.y = q.y; }
    const want = p.stun > 0 ? 0 : inp.x * (inp.run ? PHY.RUN : PHY.WALK);
    if (p.stun <= 0) {
      const acc = p.ground ? (p.ice ? (want ? PHY.ICE_ACC : PHY.ICE_FRICTION) : want ? PHY.ACC : PHY.FRICTION) : PHY.AIR;
      p.vx = approach(p.vx, want, acc * dt); if (Math.abs(inp.x) > 0.1) p.face = Math.sign(inp.x);
    }
    let nx = p.x + p.vx * dt;
    for (const s of L.solids) {
      if (!this.solidActive(s) || p.y >= s.top - 0.02) continue;
      if (nx + PHY.HALF > s.x0 && nx - PHY.HALF < s.x1) {
        if (p.x <= (s.x0 + s.x1) / 2) nx = Math.min(nx, s.x0 - PHY.HALF); else nx = Math.max(nx, s.x1 + PHY.HALF);
        p.vx = 0;
      }
    }
    p.x = Math.max(L.xMin, Math.min(L.xMax, nx));

    // ---- pulo (com tolerância de borda e memória do botão)
    p.buffer = inp.jump ? PHY.BUFFER : Math.max(0, p.buffer - dt); p.coyote = p.ground ? PHY.COYOTE : Math.max(0, p.coyote - dt);
    const sup = this.power.superpulo > 0 ? PHY.SUPER : 1;
    if (p.buffer > 0 && p.stun <= 0) {
      if (p.coyote > 0) { p.vy = PHY.JUMP * sup; p.buffer = p.coyote = 0; p.ground = false; p.plat = -1; p.jumps = 1; p.cut = true; this.emit({ t: 'jump', x: p.x, y: p.y }); }
      else if (this.opt.doubleJump && p.jumps < 2) { p.vy = PHY.DOUBLE * sup; p.buffer = 0; p.jumps = 2; p.cut = true; this.emit({ t: 'double', x: p.x, y: p.y }); }
    }
    if (p.cut && !inp.held && p.vy > 5) { p.vy *= 0.55; p.cut = false; }
    if (p.vy <= 0) p.cut = false;

    // ---- queda e aterrissagem
    const was = p.ground, y0 = p.y;
    if (!was || p.vy > 0) p.vy = Math.max(-PHY.MAX_FALL, p.vy - (p.vy > 0 ? PHY.GRAV_UP : PHY.GRAV_DOWN) * dt);
    else p.vy = -1;
    const vyIn = p.vy; p.y += p.vy * dt; p.ground = false; p.ice = false; p.plat = -1;
    if (p.vy <= 0) {
      let best = -99, bi = -1, ice = false;
      for (const s of L.solids) if (this.solidActive(s) && p.x + PHY.HALF * 0.8 > s.x0 && p.x - PHY.HALF * 0.8 < s.x1 && y0 >= s.top - 0.06 && p.y <= s.top + (was ? 0.04 : 0) && s.top > best) { best = s.top; bi = -1; ice = !!s.ice; }
      this.plats.forEach((q, i) => {
        if (!q.solid || Math.abs(p.x - q.x) > q.def.w / 2 + 0.18) return;
        if (y0 >= q.y - 0.12 - Math.abs(q.dy) && p.y <= q.y + (was ? 0.08 : 0) && q.y > best) { best = q.y; bi = i; ice = q.def.kind === 'ice'; }
      });
      if (best > -99) {
        p.y = best; p.plat = bi; const q = bi >= 0 ? this.plats[bi] : null;
        if (q?.def.kind === 'bounce') { p.vy = PHY.BOUNCE * (this.power.superpulo > 0 ? 1.12 : 1); p.plat = -1; p.jumps = 1; p.cut = false; q.hit = 1; this.emit({ t: 'bounce', x: p.x, y: p.y }); }
        else {
          p.ground = true; p.ice = ice; p.jumps = 0; p.vy = 0;
          if (!was && vyIn < -3) { p.land = 0.22; this.emit({ t: 'land', x: p.x, y: p.y }); }
          if (q?.def.kind === 'crumble' && !q.shake) q.shake = 0.001;
        }
      } else if (p.jumps === 0 && p.coyote <= 0) p.jumps = 1;
    }
    p.land = Math.max(0, p.land - dt);
    if (p.y < PHY.KILL_Y) return this.fell();

    this.collect(dt); this.creatures(dt); this.hazards(dt); this.interact(inp);
    if (this.boss) this.updateBoss(dt);
    this.checkPortal();
  }

  private updatePlats(dt: number) {
    for (const q of this.plats) {
      const d = q.def, T = d.T ?? 4, a = (this.t / T + (d.ph ?? 0)) * Math.PI * 2, ox = q.x, oy = q.y;
      q.x = d.x + (d.kind === 'blink' ? 0 : (d.ax ?? 0) * Math.sin(a)); q.y = d.y + (d.ay ?? 0) * Math.sin(a) - q.fall; q.hit = Math.max(0, q.hit - dt * 2.5);
      if (d.kind === 'blink') { const f = (this.t / T + (d.ph ?? 0)) % 1; q.solid = f < 0.66; q.shake = f > 0.5 && f < 0.66 ? 1 : 0; }
      if (d.kind === 'crumble') {
        if (q.shake > 0) { q.shake += dt; if (q.shake > 0.65) { q.solid = false; q.fall += dt * 9; } if (q.shake > 3.2) { q.shake = 0; q.fall = 0; q.solid = true; } }
      }
      q.dx = q.x - ox; q.dy = q.y - oy;
    }
  }
  private collect(dt: number) {
    const { p } = this, cy = p.y + 0.8, mag = this.power.ima > 0;
    this.crys.forEach((c, i) => {
      if (c.got) return; const dx = p.x - c.x, dy = cy - c.y, d = Math.hypot(dx, dy);
      if (mag && d < 6) { const k = Math.min(1, dt * 14 / Math.max(d, 0.1)); c.x += dx * k; c.y += dy * k; }
      if (Math.abs(dx) < 0.75 && Math.abs(dy) < 1.15) { c.got = true; this.crystals++; this.score += POINTS.crystal; this.emit({ t: 'crystal', x: c.x, y: c.y, i }); }
    });
    this.spec.forEach((c, i) => { if (!c.got && Math.abs(p.x - c.x) < 0.9 && Math.abs(cy - c.y) < 1.3) { c.got = true; this.specials++; this.score += POINTS.special; this.emit({ t: 'special', x: c.x, y: c.y, i }); } });
    this.L.secrets.forEach((s, i) => { if (!this.secr[i] && Math.abs(p.x - s.x) < 1.6 && Math.abs(cy - s.y) < 1.8) { this.secr[i] = true; this.secrets++; this.score += POINTS.secret; this.emit({ t: 'secret', x: s.x, y: s.y, i }); } });
    this.L.checkpoints.forEach((c, i) => { if (i > this.check && p.ground && p.x > c.x - 0.6 && Math.abs(p.y - c.y) < 2.5) { this.check = i; this.emit({ t: 'checkpoint', x: c.x, y: c.y, i }); } });
  }
  private creatures(dt: number) {
    const { p } = this;
    this.enemies.forEach((e, i) => {
      const d = this.L.enemies[i]; if (!e.alive) { e.dead += dt; return; }
      e.t += dt;
      if (d.fly) { e.x = d.x + Math.sin(e.t * 0.8) * d.range; e.y = d.y + Math.sin(e.t * 2.1) * 0.45; e.dir = Math.cos(e.t * 0.8) > 0 ? 1 : -1; }
      else { e.x += e.dir * (d.speed ?? 1.5) * dt; if (e.x < d.x - d.range) e.dir = 1; if (e.x > d.x + d.range) e.dir = -1; }
      if (Math.abs(p.x - e.x) < 0.72 && p.y < e.y + 0.95 && p.y + PHY.HEIGHT > e.y) {
        if (p.vy < -0.5 && !p.ground && p.y > e.y + 0.3) { e.alive = false; p.vy = 10.5; p.jumps = 1; p.cut = false; this.score += POINTS.creature; this.emit({ t: 'stomp', x: e.x, y: e.y, i }); }
        else if (this.power.invisivel <= 0) this.hurt(Math.sign(p.x - e.x) || 1);
      }
    });
  }
  private hazards(dt: number) {
    const { p, L } = this;
    for (const s of L.spikes) if (Math.abs(p.x - s.x) < s.w / 2 + 0.12 && p.y < s.y + 0.42 && p.y >= s.y - 0.1) this.hurt(p.vx > 0 ? -1 : 1);
    this.fall.forEach((f, i) => {
      const d = L.fallers[i]; f.t += dt;
      if (f.state === 0 && Math.abs(p.x - d.x) < 2.4 && p.y < d.y) { f.state = 1; f.t = 0; }
      else if (f.state === 1 && f.t > 0.55) { f.state = 2; f.t = 0; }
      else if (f.state === 2) {
        f.y -= Math.min(15, 3 + f.t * 26) * dt;
        if (Math.abs(p.x - d.x) < 0.62 && f.y < p.y + PHY.HEIGHT && f.y > p.y - 0.3) this.hurt(Math.sign(p.x - d.x) || 1);
        if (f.y <= this.topAt(d.x)) { f.state = 3; f.t = 0; this.emit({ t: 'shatter', x: d.x, y: f.y }); }
      } else if (f.state === 3 && f.t > 4) { f.state = 0; f.y = d.y; f.t = 0; }
    });
    L.rollers.forEach((r, i) => {
      if (Math.abs(p.x - r.x) > 30) return; this.rollT[i] -= dt;
      if (this.rollT[i] <= 0) { this.rollT[i] = r.T; this.rocks.push({ x: r.x, y: r.y + 4, vy: 0, r: 0.6, to: r.to, a: 0 }); }
    });
    for (const k of this.rocks) {
      k.vy -= 30 * dt; k.y += k.vy * dt; const top = this.topAt(k.x, k.y); if (k.y < top) { k.y = top; k.vy = k.vy < -6 ? -k.vy * 0.25 : 0; }
      if (k.vy === 0 || k.y - top < 0.4) { k.x -= 3.9 * dt; k.a += (3.9 / k.r) * dt; }
      if (Math.abs(p.x - k.x) < k.r + 0.2 && p.y < k.y + k.r * 1.8 && p.y + PHY.HEIGHT > k.y) this.hurt(-1);
    }
    this.rocks = this.rocks.filter((k) => k.y > -8 && k.x > k.to - 1.5);
  }
  private interact(inp: Input) {
    const { p, L } = this; this.near = null;
    L.chests.forEach((c, i) => {
      if (this.chests[i] || Math.abs(p.x - c.x) > 1.3 || Math.abs(p.y - c.y) > 1) return; this.near = 'chest';
      if (inp.act) { this.chests[i] = true; this.power[c.power] = POWER_TIME[c.power]; this.emit({ t: 'power', x: c.x, y: c.y + 1, power: c.power }); }
    });
    L.pedestals?.forEach((c, i) => {
      if (this.peds[i] || Math.abs(p.x - c.x) > 1.4 || Math.abs(p.y - c.y) > 1) return; this.near = 'pedestal';
      if (inp.act) { this.peds[i] = true; this.emit({ t: 'pedestal', x: c.x, y: c.y + 1.6, dress: c.dress }); if (this.peds.every(Boolean)) this.emit({ t: 'doorOpen', x: L.portal.x, y: L.portal.y }); }
    });
  }
  private updateBoss(dt: number) {
    const b = this.boss!, a = this.L.boss!, { p } = this; b.t += dt;
    if (b.hp <= 0) { b.down += dt; return; }
    if (!b.awake) { if (p.x > a.x0 + 0.5) b.awake = true; else return; }
    b.vy -= 34 * dt; b.y += b.vy * dt; if (b.y <= a.y) { b.y = a.y; b.vy = 0; }
    b.stun = Math.max(0, b.stun - dt);
    if (b.stun <= 0) {
      if (this.power.invisivel <= 0 && b.y === a.y) b.dir = p.x > b.x ? 1 : -1;
      b.x = Math.max(a.x0 + 1.5, Math.min(a.x1 - 1.4, b.x + b.dir * (1.7 + (3 - b.hp) * 0.6) * dt));
      if (b.t > 2.6 && b.y === a.y) { b.t = 0; b.vy = 11; }
    }
    if (Math.abs(p.x - b.x) < 1.35 && p.y < b.y + 2.1 && p.y + PHY.HEIGHT > b.y) {
      if (p.vy < 0 && p.y > b.y + 1.1) {
        p.vy = 13; p.jumps = 1; p.cut = false; p.vx = (p.x < b.x ? -1 : 1) * 5;
        if (b.stun <= 0) {
          b.hp--; b.stun = 1.5; p.inv = Math.max(p.inv, 1);
          if (b.hp > 0) this.emit({ t: 'bossHit', x: b.x, y: b.y + 2 }); else { this.score += 500; this.emit({ t: 'bossDown', x: b.x, y: b.y + 1.5 }); }
        }
      } else if (b.stun <= 0 && this.power.invisivel <= 0) this.hurt(Math.sign(p.x - b.x) || -1);
    }
  }
  private hurt(dir: number) {
    const { p } = this; if (p.inv > 0) return;
    if (this.power.escudo > 0) { this.power.escudo = 0; p.inv = 1.3; p.vy = 7; this.emit({ t: 'shieldBreak', x: p.x, y: p.y + 1 }); return; }
    p.inv = 1.7; p.stun = 0.32; p.vx = dir * 5; p.vy = 7.5; p.ground = false; p.plat = -1; this.loseHeart();
    this.emit({ t: 'hurt', x: p.x, y: p.y + 1 });
  }
  private loseHeart() { this.lost++; if (!this.opt.easy) this.hp--; if (this.hp <= 0) { this.over = true; this.emit({ t: 'gameover', x: this.p.x, y: this.p.y }); } }
  private fell() {
    this.loseHeart(); if (this.over) return; const { p } = this;
    const c = this.check >= 0 ? this.L.checkpoints[this.check] : this.L.start;
    Object.assign(p, { x: c.x, y: c.y + 0.6, vx: 0, vy: 0, inv: 2, jumps: 1, ground: false, plat: -1, stun: 0 }); this.emit({ t: 'respawn', x: p.x, y: p.y });
  }
  private checkPortal() {
    const { p, L } = this;
    const open = L.pedestals ? this.peds.every(Boolean) : this.crystals >= L.goal && (!this.boss || this.boss.hp <= 0);
    if (open && !this.portalOpen) { this.portalOpen = true; this.emit({ t: 'portalOpen', x: L.portal.x, y: L.portal.y }); }
    if (Math.abs(p.x - L.portal.x) < 0.8 && Math.abs(p.y - L.portal.y) < 1.5) {
      if (open) { this.won = true; this.score += POINTS.finish + (this.lost === 0 ? POINTS.noDamage : 0); this.emit({ t: 'win', x: p.x, y: p.y }); }
      else if (this.lockedMsg <= 0) { this.lockedMsg = 3; this.emit({ t: 'locked', x: p.x, y: p.y }); }
    }
  }
}
