import * as THREE from 'three';
import type { DressId } from '@/types/game';
import rig from '@/assets/princess/rig.json';

/** Camadas recortadas das ilustrações originais da princesa. Um conjunto por vestido. */
export type Layer = 'body' | 'arm' | 'footback' | 'footfront' | 'face' | 'pose' | 'facef';
const files = import.meta.glob('@/assets/princess/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const url = (l: Layer, d: DressId) => Object.entries(files).find(([k]) => k.endsWith(`/${l}_${d}.webp`))![1];
export type Rect = [number, number, number, number];
export interface Rig { arm: { r: Rect; p: [number, number] }; back: { r: Rect; p: [number, number]; sole: number }; front: { r: Rect; p: [number, number]; sole: number }; face: Rect; facef: Rect }
export const RIG = rig as unknown as Record<DressId, Rig>;
const LAYERS: Layer[] = ['body', 'arm', 'footback', 'footfront', 'face', 'pose', 'facef'], DRESSES: DressId[] = ['azul', 'amarelo', 'rosa', 'verde'];
const cache = new Map<string, THREE.Texture>();
export const art = (l: Layer, d: DressId) => cache.get(l + d)!;
export function preloadPrincess() {
  const L = new THREE.TextureLoader();
  return Promise.all(DRESSES.flatMap((d) => LAYERS.map((l) => new Promise<void>((ok, no) => { if (cache.has(l + d)) return ok(); L.load(url(l, d), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.keep = true; cache.set(l + d, t); ok(); }, undefined, () => no(new Error('Falha ao carregar a princesa'))); }))));
}
