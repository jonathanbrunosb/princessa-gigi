import type { LevelResult, RealmId } from '@/types/game';
export interface Settings { music: number; sfx: number; quality: 'auto' | 'baixa' | 'media' | 'alta'; fps: 30 | 60; showFps: boolean; easy: boolean }
export interface Save { v: 1; levels: Partial<Record<RealmId, LevelResult>>; settings: Settings }
export const DEFAULT: Save = { v: 1, levels: {}, settings: { music: 0.6, sfx: 0.8, quality: 'auto', fps: 60, showFps: false, easy: false } };

/** Contrato de persistência. Para usar Supabase, implemente esta interface e troque `repository`. */
export interface ProgressRepository { load(): Promise<Save | null> | Save | null; save(s: Save): Promise<void> | void }
const KEY = 'princesa-quatro-reinos';
export const localRepository: ProgressRepository = {
  load() { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return s?.v === 1 ? { ...DEFAULT, ...s, settings: { ...DEFAULT.settings, ...s.settings } } : null; } catch { return null; } },
  save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* navegação privada: o jogo segue sem salvar */ } },
};
export const repository: ProgressRepository = localRepository;
