import * as THREE from 'three';
import type { Input, DressId, GameEvent, LevelDef, PowerId } from '@/types/game';
import { Sim } from '../physics/Sim';
import { PHY } from '../physics/constants';
import { World } from '../environments/World';
import { Entities, ELEMENT } from '../entities/Entities';
import { Sparks } from '../environments/particles';
import { Princess } from '../characters/Princess';
import { Prince, princeReady } from '../characters/Prince';
import { FollowCamera } from '../camera/FollowCamera';
import { THEMES } from '../environments/themes';
import { audio } from '../audio/AudioEngine';
import { clearInput, readInput } from '../controls/input';
import { starsFor } from '../progression/scoring';
import type { Quality } from './quality';
import { isUnlocked, useGame } from '@/hooks/useGame';

const POWER_NAME: Record<PowerId, string> = { escudo: 'Escudo mágico: protege de um golpe', superpulo: 'Superpulo: salte muito mais alto', ima: 'Ímã de cristais: eles voam até você', invisivel: 'Invisibilidade: criaturas não enxergam você' };
/** Orquestra uma partida: simulação, cenário, personagem, câmera, áudio e HUD. */
export class Runner {
  sim: Sim; world: World; ents: Entities; hero: Princess; cam: FollowCamera; sparks = new Sparks(); private acc = 0; private yaw = 0.9; private idle = 0; private collectT = 0; private introT = 0; private endT = -1; private stepT = 0; private hudKey = ''; private fw = 0; private finished = false; private prince: Prince | null = null; private from = { x: 0, y: 0 };
  constructor(public L: LevelDef, private scene: THREE.Scene, camera: THREE.PerspectiveCamera, gl: THREE.WebGLRenderer, q: Quality) {
    const S = useGame.getState(), save = S.save; this.sim = new Sim(L, { doubleJump: !!save.levels.cristal, maxHp: save.levels.sol ? 6 : 5, easy: save.settings.easy }); if (save.levels.rosas) this.sim.power.escudo = 30;
    this.world = new World(L, scene, gl, q); this.ents = new Entities(this.sim, this.world, q); this.hero = new Princess(L.id !== 'castelo' && save.levels.castelo && S.dress ? S.dress : L.dress); this.world.group.add(this.ents.group, this.hero.root, this.sparks.points); this.cam = new FollowCamera(camera); this.hero.root.position.set(this.sim.p.x, this.sim.p.y, 0); clearInput(); this.hud(true); audio.play(L.id);
    this.intro(0); this.ents.update(0, camera, this.sim.p.x); void isUnlocked;
  }
  private intro(dt: number) { // cinemática: do castelo de chegada até a princesa
    this.introT += dt; const D = 6.2, k = Math.min(1, this.introT / D), e = k * k * (3 - 2 * k), P = this.L.portal, s = this.L.start, x = P.x + (s.x + 0.7 - P.x) * e, d = this.cam.dist(), up = Math.sin(k * Math.PI); this.cam.apply(x, P.y + 3 + (s.y - P.y) * e + up * 5.5 + d * 0.045 + 0.7 * e, d * (0.8 + up * 0.55 + e * 0.2), x + 1.5 * (1 - e), P.y + 2.6 + (s.y + 2.6 - P.y - 2.6) * e + up * 1.5, -4 * (1 - e), 1);
    if (k >= 1) this.startPlay();
  }
  startPlay() { if (useGame.getState().screen !== 'intro') return; this.cam.snap(this.sim.p.x, this.sim.p.y); clearInput(); useGame.getState().go('play'); }
  update(dt: number, camera: THREE.Camera) {
    dt = Math.min(dt, 0.1); const S = useGame.getState(), scr = S.screen, { sim, hero } = this, p = sim.p;
    if (scr === 'pause' || (S.modal && scr === 'play')) return; let inp: Input | null = null;
    if (scr === 'intro') this.intro(dt);
    else if (scr === 'play' && !sim.won && !sim.over) { const i0 = (inp = readInput()); this.acc += dt; let first = true; while (this.acc >= PHY.STEP) { sim.step(PHY.STEP, first ? i0 : { ...i0, jump: false, act: false }); first = false; this.acc -= PHY.STEP; } if (first && (i0.jump || i0.act)) { sim.step(PHY.STEP, i0); this.acc -= PHY.STEP; } for (const e of sim.events) this.on(e); sim.events.length = 0; this.hud(); }
    this.world.update(this.cam.x, p.y, dt); this.ents.update(dt, camera, p.x); this.sparks.update(dt); this.animate(dt, inp?.x ?? 0);
    if (scr === 'play' && !sim.won) this.cam.follow(p.x, p.y, p.vx, p.ground, p.face, dt);
    else if (sim.won) { this.endT += dt; const asp = (camera as THREE.PerspectiveCamera).aspect, up = this.finished && this.L.id !== 'castelo', port = asp < 1, d = this.cam.dist() * (port ? (up ? 0.54 : 0.48) : 0.55), P = this.L.portal, cx = P.x + (port ? 0 : asp > 1.9 ? 2 : 1.7); /* os dois ficam livres do painel de resultado */ this.cam.apply(cx + (port ? 0 : 0.1), P.y + (port ? (up ? -0.4 : 0.9) : 1.5), d, cx, P.y + (port ? (up ? -1.1 : 0.5) : 1.15), 0, 1 - Math.exp(-2.4 * dt)); this.fw -= dt; if (this.fw < 0) { this.fw = 0.32; const c = Object.values(ELEMENT)[(Math.random() * 4) | 0]; this.sparks.burst(P.x + (Math.random() - 0.5) * 9, P.y + 3 + Math.random() * 3, -3, c, 26, 4.5, 0.42, 3, 1.3); } if (this.endT > 3 && !this.finished) this.finish(); }
  }
  /** Comemoração: a princesa abre espaço e o príncipe salta do portal para vibrar com ela. */
  private party(dt: number) {
    const P = this.L.portal, ease = (a: number, b: number) => { const k = THREE.MathUtils.clamp((this.endT - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    const duo = princeReady(), k = ease(0, 0.5); this.hero.root.position.set(this.from.x + (P.x - (duo ? 0.72 : 0) - this.from.x) * k, this.from.y + (P.y - this.from.y) * k, 0); if (!duo) return;
    if (!this.prince && this.endT > 0.35) { this.prince = new Prince(); this.world.group.add(this.prince.root); audio.fx('portal'); this.sparks.burst(P.x, P.y + 1.3, 0.1, '#fff3b0', 60, 5, 0.45, 1, 1.2); this.hero.setMood('joy', 2.2); }
    const b = this.prince; if (!b) return; const q = ease(0.35, 1.05); b.setOpacity(Math.min(1, q * 3)); b.root.scale.setScalar(0.45 + 0.55 * q); b.root.position.set(P.x + 0.74 * q, P.y + Math.sin(q * Math.PI) * 0.7, -0.4 * (1 - q)); b.update(dt);
  }
  private finish() { this.finished = true; const { sim, L } = this, G = useGame.getState(); G.finish({ score: sim.score, stars: starsFor(L, sim.crystals, sim.specials, sim.secrets), crystals: sim.crystals, specials: sim.specials, secrets: sim.secrets, noDamage: sim.lost === 0 }); G.go(L.id === 'castelo' ? 'ending' : 'win'); }
  private animate(dt: number, ix: number) {
    const { sim, hero } = this, p = sim.p, v = Math.abs(p.vx); this.collectT -= dt; this.idle = v < 0.3 && p.ground ? this.idle + dt : 0;
    let c: Parameters<Princess['play']>[0] = 'idle'; if (sim.won) c = this.endT % 4.6 > 3.4 ? 'victory' : 'celebrate'; else if (p.stun > 0) c = 'hurt'; else if (!p.ground && useGame.getState().screen !== 'intro') c = p.vy > 0.5 ? 'jump' : 'fall'; else if (p.land > 0 && v < 1) c = 'land'; else if (this.collectT > 0 && v < 4) c = 'collect'; else if (v > 6.2) c = 'run'; else if (v > 0.35 || Math.abs(ix) > 0.2) c = 'walk'; hero.play(c, c === 'hurt' || c === 'jump' ? 0.06 : 0.13); hero.speed(c === 'run' ? v / 8.2 : c === 'walk' ? Math.max(0.6, v / 4.2) : 1);
    if ((c === 'walk' || c === 'run') && (this.stepT -= dt) < 0) { this.stepT = c === 'run' ? 0.25 : 0.36; audio.fx('step'); if (c === 'run') this.sparks.burst(p.x - p.face * 0.2, p.y + 0.08, 0.1, '#ffffff', 3, 0.9, 0.18, 1, 0.4); }
    const to = sim.won ? 0 : p.face * (this.idle > 1.1 ? 0.35 : v > 0.4 || !p.ground ? 1.08 : 0.8); this.yaw += (to - this.yaw) * Math.min(1, dt * 11); hero.root.rotation.y = this.yaw; if (sim.won) this.party(dt); else hero.root.position.set(p.x, p.y, 0); hero.update(dt, sim.won ? 0 : p.vy);
    hero.bones.turn.rotation.y = -this.yaw * 0.36; const sq = p.land > 0 ? 1 - Math.sin((p.land / 0.22) * Math.PI) * 0.09 : THREE.MathUtils.clamp(1 + p.vy * 0.006, 0.94, 1.08); hero.root.scale.set(2 - sq, sq, 2 - sq).multiplyScalar(1);
    hero.root.visible = !(p.inv > 0 && p.stun <= 0 && !sim.won && Math.sin(p.inv * 34) > 0.35); const iv = sim.power.invisivel; hero.setOpacity(iv > 0 ? (iv < 2 && Math.sin(iv * 14) > 0 ? 0.8 : 0.38) : 1); hero.shield.visible = !sim.won && sim.power.escudo > 0 && !(sim.power.escudo < 3 && Math.sin(sim.power.escudo * 16) > 0.2);
    const col = sim.power.ima > 0 ? '#ff6b8f' : sim.power.superpulo > 0 ? '#ffd23a' : null; hero.aura.visible = !!col; if (col) { hero.aura.material.color.set(col); if (Math.random() < dt * 14) this.sparks.burst(p.x + (Math.random() - 0.5) * 0.8, p.y + Math.random() * 1.4, 0.2, col, 1, 0.7, 0.24, -1.5, 0.7); }
  }
  private on(e: GameEvent) {
    const T = THEMES[this.L.id], b = (c: string, n = 22, s = 4, z = 0.3, g = 5, l = 0.8) => this.sparks.burst(e.x, e.y, 0.3, c, n, s, z, g, l), say = useGame.getState().say, h = this.hero;
    switch (e.t) {
      case 'jump': audio.fx('jump'); b('#ffffff', 6, 1.5, 0.2, 1, 0.4); break; case 'double': audio.fx('double'); b(T.accent, 18, 2.6, 0.3, 2, 0.6); break; case 'land': audio.fx('land'); b('#ffffff', 5, 1.4, 0.18, 0.5, 0.4); break;
      case 'crystal': audio.fx('crystal'); b(T.gemGlow, 16, 3.6, 0.22, 3, 0.6); this.collectT = 0.4; h.setMood('joy', 0.7); break; case 'special': audio.fx('special'); b(T.gemGlow, 48, 5.4, 0.5, 3, 1.2); b('#fff3b0', 20, 3, 0.4, 2, 1); this.collectT = 0.5; h.setMood('joy', 1.5); say('Cristal especial! +500'); break;
      case 'secret': audio.fx('secret'); b('#fff3b0', 40, 4.5, 0.4, -1, 1.2); h.setMood('joy', 1.2); say('Segredo encontrado! +300'); break; case 'checkpoint': audio.fx('checkpoint'); this.sparks.burst(e.x, e.y + 1.3, -0.8, '#ffe39a', 26, 3, 0.35, 1, 1); break;
      case 'hurt': audio.fx('hurt'); h.setMood('hurt', 0.7); this.cam.shake = 0.35; b('#ff8f9f', 14); break; case 'respawn': audio.fx('hurt'); h.setMood('blink', 0.5); b(T.accent, 30, 3, 0.35, 0, 0.9); break; case 'shieldBreak': audio.fx('shield'); b('#9fdcff', 46, 6, 0.4, 2, 0.9); say('O escudo protegeu você!'); break;
      case 'stomp': audio.fx('stomp'); b(T.accent, 22, 4, 0.36, 3, 0.8); break; case 'bounce': audio.fx('bounce'); b('#ffd6e6', 18, 3, 0.3, 2); break; case 'shatter': if (Math.abs(e.x - this.sim.p.x) < 14) audio.fx('shatter'); b(T.gemGlow, 20, 4, 0.3, 9, 0.6); break;
      case 'power': audio.fx('power'); b('#fff3b0', 44, 5, 0.42, 0, 1.1); h.setMood('joy', 1.2); say(POWER_NAME[e.power]); break; case 'pedestal': audio.fx('pedestal'); h.setDress(e.dress); h.setMood('joy', 1.6); this.sparks.burst(this.sim.p.x, this.sim.p.y + 0.9, 0.4, ELEMENT[e.dress], 60, 4, 0.5, -0.5, 1.4); b(ELEMENT[e.dress], 40, 5, 0.5, 1, 1.4); break;
      case 'portalOpen': audio.fx('portal'); say(this.L.id === 'castelo' ? 'O castelo se abriu!' : 'O portal do castelo acordou!'); break; case 'doorOpen': break;
      case 'locked': { audio.fx('locked'); const s = this.sim, f = this.L.goal - s.crystals; say(this.L.pedestals ? 'Ainda falta acender um pedestal!' : f > 0 ? `Faltam ${f} ${f === 1 ? 'cristal' : 'cristais'}. Volte e procure mais!` : 'Primeiro acalme o Guardião!'); break; }
      case 'bossHit': audio.fx('boss'); this.cam.shake = 0.4; b('#ffe08a', 34, 5, 0.45); break; case 'bossDown': audio.fx('special'); b('#ff9fc8', 70, 6, 0.5, 1, 1.6); say('O Guardião floresceu! O caminho está livre.'); h.setMood('joy', 2); break;
      case 'win': audio.fx('win'); audio.play('vitoria'); this.endT = 0; this.from = { x: this.sim.p.x, y: this.sim.p.y }; this.yaw = 0.9; /* olha para o portal, de onde vem o príncipe */ h.setMood('joy', 1.8); break; case 'gameover': audio.fx('over'); h.setMood('hurt', 2); setTimeout(() => useGame.getState().screen === 'play' && useGame.getState().go('gameover'), 700); break;
    }
  }
  private hud(force = false) {
    const s = this.sim, pw: Partial<Record<PowerId, number>> = {}; for (const k in s.power) if (s.power[k as PowerId] > 0) pw[k as PowerId] = Math.ceil(s.power[k as PowerId]); const hud = { hp: s.hp, maxHp: s.opt.maxHp, crystals: s.crystals, score: s.score, progress: Math.round(s.progress * 100) / 100, powers: pw, near: s.near, peds: s.peds }, key = JSON.stringify(hud); if (force || key !== this.hudKey) { this.hudKey = key; useGame.setState({ hud: { ...hud, peds: [...s.peds] } }); }
  }
  dispose() { this.world.group.remove(this.ents.group, this.hero.root, this.sparks.points); this.ents.dispose(); this.hero.dispose(); if (this.prince) { this.world.group.remove(this.prince.root); this.prince.dispose(); } this.world.dispose(this.scene); this.sparks.points.geometry.dispose(); (this.sparks.points.material as THREE.Material).dispose(); }
}
export type { DressId };
