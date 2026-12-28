import type { RealmId } from '@/types/game';
export interface Theme {
  sky: number; top: string; mid: string; low: string; fog: string; fogNear: number; fogFar: number;
  sun: string; sunI: number; sunPos: [number, number, number]; hemiS: string; hemiG: string; hemiI: number; env: number;
  cap: string; cap2: string; cliff: string; cliff2: string; water: string; water2: string;
  gem: string; gemGlow: string; accent: string; hill: string; hill2: string; peak: string; peak2: string;
  wall: string; wall2: string; roof: string; trim: string; glass: string; ui: string; uiInk: string; uiSoft: string;
}
export const THEMES: Record<RealmId, Theme> = {
  cristal: { sky: 0, top: '#22307e', mid: '#6f86d6', low: '#f0b9d6', fog: '#8fa2e4', fogNear: 24, fogFar: 120, sun: '#ffe9f4', sunI: 2.0, sunPos: [-8, 11, 6], hemiS: '#b9d0ff', hemiG: '#5f78cc', hemiI: 0.85, env: 0.75,
    cap: '#eaf2ff', cap2: '#9fc2f8', cliff: '#4fb7e6', cliff2: '#4056b8', water: '#1d4f9a', water2: '#8fe0ff', gem: '#35b6ff', gemGlow: '#5fd0ff', accent: '#b9f3ff', hill: '#c3d5fa', hill2: '#6c8fdb', peak: '#efeaff', peak2: '#4657a8',
    wall: '#a9dcf7', wall2: '#5f9fdd', roof: '#5aa6ee', trim: '#eefaff', glass: '#e6fbff', ui: '#24539e', uiInk: '#ffffff', uiSoft: '#d7ecff' },
  sol: { sky: 1, top: '#f2b45c', mid: '#ffd98e', low: '#fff2c9', fog: '#ffdc98', fogNear: 30, fogFar: 150, sun: '#ffe2a6', sunI: 2.7, sunPos: [8, 12, 8], hemiS: '#fff0cc', hemiG: '#c98a45', hemiI: 1.05, env: 0.7,
    cap: '#e8b545', cap2: '#c98a2c', cliff: '#d9b98a', cliff2: '#8d6641', water: '#d99a3e', water2: '#fff0b8', gem: '#ff9500', gemGlow: '#ffb52e', accent: '#ff9d3c', hill: '#e6a440', hill2: '#b8742c', peak: '#f6cf92', peak2: '#c08a55',
    wall: '#fbe9c4', wall2: '#e2bd80', roof: '#e8a72e', trim: '#fff6da', glass: '#ffb347', ui: '#8a5414', uiInk: '#fffaf0', uiSoft: '#ffeec6' },
  rosas: { sky: 2, top: '#8fa8f0', mid: '#f3b9dc', low: '#ffe7bd', fog: '#fbd3df', fogNear: 26, fogFar: 125, sun: '#fff0d8', sunI: 2.4, sunPos: [6, 13, 9], hemiS: '#ffe6f4', hemiG: '#9cc07c', hemiI: 1.15, env: 0.7,
    cap: '#86c455', cap2: '#5a9c3e', cliff: '#c9a99a', cliff2: '#8a6a72', water: '#3f9fb4', water2: '#ffe1ee', gem: '#ff4fa3', gemGlow: '#ff86c2', accent: '#ff7fb0', hill: '#8fcf6a', hill2: '#5fa35a', peak: '#d9c0ea', peak2: '#a995d6',
    wall: '#ffd9e2', wall2: '#e8a4bd', roof: '#c65a96', trim: '#fff1e6', glass: '#ffe08a', ui: '#a83c72', uiInk: '#fff8fb', uiSoft: '#ffe3ee' },
  esmeralda: { sky: 3, top: '#2f7a5e', mid: '#8fd2a4', low: '#e6f7c4', fog: '#8cc9a6', fogNear: 18, fogFar: 85, sun: '#f6ffcf', sunI: 2.3, sunPos: [5, 14, 7], hemiS: '#d7ffe0', hemiG: '#2c5a3c', hemiI: 1.05, env: 0.6,
    cap: '#79b34c', cap2: '#3f7f3f', cliff: '#8d8a72', cliff2: '#4c5a48', water: '#1c7f7c', water2: '#c4fff0', gem: '#2be05f', gemGlow: '#6dff8f', accent: '#5ff5d2', hill: '#5a9f58', hill2: '#2a6a52', peak: '#79b796', peak2: '#3b7d66',
    wall: '#e8e6cf', wall2: '#a9b295', roof: '#1f9a68', trim: '#f2d58a', glass: '#ffd36b', ui: '#17583a', uiInk: '#f6fff4', uiSoft: '#d9f5dc' },
  castelo: { sky: 4, top: '#1a1250', mid: '#5b3fa8', low: '#f29ac0', fog: '#8a68c4', fogNear: 24, fogFar: 120, sun: '#ffe3f6', sunI: 2.0, sunPos: [-6, 13, 9], hemiS: '#e2d2ff', hemiG: '#6a55b0', hemiI: 1.25, env: 0.85,
    cap: '#f1e6ff', cap2: '#c7aef0', cliff: '#9d86dc', cliff2: '#4d3a96', water: '#7e63c8', water2: '#ffd9f2', gem: '#ff9df2', gemGlow: '#ffc4f8', accent: '#ffe08a', hill: '#e6d6ff', hill2: '#a98be0', peak: '#d9c4ff', peak2: '#6c54b4',
    wall: '#fff3ff', wall2: '#cdb2f0', roof: '#7a4fd0', trim: '#ffd986', glass: '#ffe28f', ui: '#4a2f92', uiInk: '#fffaff', uiSoft: '#ece0ff' },
};
