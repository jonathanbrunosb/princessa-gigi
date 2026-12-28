import { create } from 'zustand';
import type { LevelResult, PowerId, RealmId, DressId } from '@/types/game';
import { LEVELS } from '@/game/levels/levels';
import { DEFAULT, localRepository, repository, type Save, type Settings } from '@/services/progress';
import { audio } from '@/game/audio/AudioEngine';

export type Screen = 'title' | 'map' | 'loading' | 'intro' | 'play' | 'pause' | 'win' | 'gameover' | 'ending';
export interface Hud { hp: number; maxHp: number; crystals: number; score: number; progress: number; powers: Partial<Record<PowerId, number>>; near: 'chest' | 'pedestal' | null; peds: boolean[] }
interface State {
  screen: Screen; level: RealmId; run: number; save: Save; hud: Hud; toast: { text: string; id: number } | null; result: (LevelResult & { best: boolean }) | null; fps: number; dress: DressId | null; modal: 'settings' | 'credits' | 'reset' | null; error: string | null;
  set: (p: Partial<State>) => void; go: (s: Screen) => void; play: (l: RealmId) => void; say: (t: string) => void; settings: (p: Partial<Settings>) => void; finish: (r: LevelResult) => void; reset: () => void;
}
const first = (localRepository.load() as Save | null) ?? DEFAULT; let tid = 0;
export const useGame = create<State>((set, get) => ({
  screen: 'title', level: 'cristal', run: 0, save: first, toast: null, result: null, fps: 0, dress: null, modal: null, error: null, hud: { hp: 5, maxHp: 5, crystals: 0, score: 0, progress: 0, powers: {}, near: null, peds: [] },
  set: (p) => set(p), go: (screen) => set({ screen }),
  play: (level) => set((s) => ({ level, run: s.run + 1, screen: 'loading', result: null, toast: null })),
  say: (text) => { const id = ++tid; set({ toast: { text, id } }); setTimeout(() => get().toast?.id === id && set({ toast: null }), 3200); },
  settings: (p) => { const save = { ...get().save, settings: { ...get().save.settings, ...p } }; set({ save }); repository.save(save); audio.volumes(save.settings.music, save.settings.sfx); },
  finish: (r) => { const s = get(), old = s.save.levels[s.level]; const best = !old || r.score > old.score; const merged: LevelResult = old ? { score: Math.max(old.score, r.score), stars: Math.max(old.stars, r.stars), crystals: Math.max(old.crystals, r.crystals), specials: Math.max(old.specials, r.specials), secrets: Math.max(old.secrets, r.secrets), noDamage: old.noDamage || r.noDamage } : r; const save = { ...s.save, levels: { ...s.save.levels, [s.level]: merged } }; repository.save(save); set({ save, result: { ...r, best } }); },
  reset: () => { const save = { ...DEFAULT, settings: get().save.settings }; repository.save(save); set({ save, modal: null, level: 'cristal', dress: null }); },
}));
if (import.meta.env.DEV) (globalThis as any).__game = useGame;
export const isUnlocked = (save: Save, id: RealmId) => { const i = LEVELS.findIndex((l) => l.id === id); return i === 0 || !!save.levels[LEVELS[i - 1].id]; };
export const totalScore = (save: Save) => Object.values(save.levels).reduce((a, l) => a + (l?.score ?? 0), 0);
/** Recompensa especial de cada reino, com efeito real na aventura. */
export const REWARDS: Record<RealmId, { title: string; text: string }> = {
  cristal: { title: 'Pulo duplo', text: 'Toque em pular de novo no ar para voar mais alto.' }, sol: { title: 'Coração dourado', text: 'Agora a princesa começa cada fase com 6 corações.' },
  rosas: { title: 'Escudo das rosas', text: 'Toda fase começa com um escudo mágico.' }, esmeralda: { title: 'Chave dos Quatro Reinos', text: 'O último castelo está aberto no mapa.' }, castelo: { title: 'Guarda-roupa real', text: 'Escolha qualquer vestido no mapa para jogar de novo.' },
};
