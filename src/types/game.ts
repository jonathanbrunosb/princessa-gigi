export type RealmId = 'cristal' | 'sol' | 'rosas' | 'esmeralda' | 'castelo';
export type DressId = 'azul' | 'amarelo' | 'rosa' | 'verde';
export type PowerId = 'escudo' | 'superpulo' | 'ima' | 'invisivel';

/** Bloco de chão maciço: do topo até o abismo. */
export interface Solid { x0: number; x1: number; top: number; ice?: boolean; gate?: boolean }

export type PlatKind = 'normal' | 'ice' | 'bridge' | 'crumble' | 'blink' | 'bounce' | 'log';
/** Plataforma flutuante atravessável por baixo. x é o centro. */
export interface Plat { x: number; y: number; w: number; kind: PlatKind; ax?: number; ay?: number; T?: number; ph?: number }

export interface EnemyDef { x: number; y: number; range: number; fly?: boolean; speed?: number }
export interface Vec2 { x: number; y: number }

export interface LevelDef {
  id: RealmId; name: string; dress: DressId; goal: number;
  intro: string[];
  start: Vec2; portal: Vec2; xMin: number; xMax: number;
  solids: Solid[]; plats: Plat[];
  crystals: Vec2[]; specials: Vec2[]; secrets: Vec2[];
  enemies: EnemyDef[]; spikes: { x: number; y: number; w: number }[];
  fallers: Vec2[]; rollers: { x: number; y: number; T: number; to: number }[];
  chests: { x: number; y: number; power: PowerId }[];
  checkpoints: Vec2[];
  boss?: { x0: number; x1: number; y: number };
  pedestals?: { x: number; y: number; dress: DressId }[];
}

export interface Input { x: number; run: boolean; jump: boolean; held: boolean; act: boolean }

export type GameEvent =
  | { t: 'jump' | 'double' | 'bounce' | 'land' | 'respawn' | 'gameover' | 'portalOpen' | 'locked' | 'win' | 'shieldBreak' | 'bossHit' | 'bossDown' | 'doorOpen'; x: number; y: number }
  | { t: 'crystal' | 'special' | 'secret' | 'checkpoint' | 'hurt' | 'stomp' | 'shatter'; x: number; y: number; i?: number }
  | { t: 'power'; x: number; y: number; power: PowerId }
  | { t: 'pedestal'; x: number; y: number; dress: DressId };

export interface LevelResult { score: number; stars: number; crystals: number; specials: number; secrets: number; noDamage: boolean }
