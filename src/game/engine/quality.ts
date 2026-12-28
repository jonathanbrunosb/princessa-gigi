export interface Quality { name: 'baixa' | 'media' | 'alta'; dpr: number; shadow: number; density: number; particles: number; post: boolean; glow: boolean }
export const QUALITY: Record<string, Quality> = {
  baixa: { name: 'baixa', dpr: 1, shadow: 0, density: 0.45, particles: 90, post: false, glow: false },
  media: { name: 'media', dpr: 1.5, shadow: 1024, density: 0.75, particles: 180, post: false, glow: true },
  alta: { name: 'alta', dpr: 2, shadow: 2048, density: 1.15, particles: 340, post: true, glow: true },
};
export const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
export function autoQuality() { const mem = (navigator as any).deviceMemory ?? 8; if (mem <= 2) return 'baixa'; return isTouch() ? 'media' : 'alta'; }
