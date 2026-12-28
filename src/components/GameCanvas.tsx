import { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { useGame } from '@/hooks/useGame';
import { autoQuality, QUALITY } from '@/game/engine/quality';
import { toneComp, viewH } from '@/game/engine/toolkit';
import { LevelScene, MapScene, TitleScene } from './scenes';

/** Relógio próprio: limita o FPS e reduz a resolução sozinho se o aparelho não acompanhar. */
function Ticker({ base }: { base: number }) {
  const advance = useThree((s) => s.advance), setDpr = useThree((s) => s.setDpr), limit = useGame((s) => s.save.settings.fps);
  useEffect(() => { let id = 0, last = performance.now(), n = 0, t0 = last, dpr = base, low = 0; if (import.meta.env.DEV && (window as any).__manual) { (window as any).__advance = (ms: number) => { last += ms; advance(last / 1000); }; return; }
    const loop = (now: number) => { id = requestAnimationFrame(loop); if (now - last < 1000 / limit - 2.5) return; last = now; n++; if (now - t0 > 1000) { const f = Math.round((n * 1000) / (now - t0)); n = 0; t0 = now; useGame.setState({ fps: f }); const scr = useGame.getState().screen; if (scr === 'play' || scr === 'title') { low = f < limit * 0.72 ? low + 1 : Math.max(0, low - 1); if (low >= 3 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.82); setDpr(dpr); low = 0; } } } advance(now / 1000); /* desenha após redimensionar: sem quadro vazio */ }; id = requestAnimationFrame(loop); return () => cancelAnimationFrame(id); }, [limit, advance, base]); return null;
}
function Lost() { const gl = useThree((s) => s.gl); if (import.meta.env.DEV) (window as any).__gl = gl; useFrame(() => { viewH.value = gl.domElement.height / 2; }); useEffect(() => { const c = gl.domElement, f = (e: Event) => { e.preventDefault(); useGame.setState({ error: 'O aparelho pausou os gráficos. Recarregue a página: seu progresso está guardado.' }); }; c.addEventListener('webglcontextlost', f); return () => c.removeEventListener('webglcontextlost', f); }, [gl]); return null; }
export function GameCanvas() {
  const screen = useGame((s) => s.screen), pref = useGame((s) => s.save.settings.quality); const inLevel = !['title', 'map'].includes(screen); const [q, setQ] = useState(QUALITY[pref === 'auto' ? autoQuality() : pref]);
  useEffect(() => { if (!inLevel) setQ(QUALITY[pref === 'auto' ? autoQuality() : pref]); }, [pref, inLevel]); toneComp.value = q.post ? 1 : 0; const dpr = useMemo(() => Math.min(window.devicePixelRatio || 1, q.dpr), [q]);
  return <Canvas key={q.name} frameloop="never" dpr={dpr} shadows={q.shadow ? { type: THREE.PCFSoftShadowMap } : false} gl={{ antialias: !q.post, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.02 }} camera={{ fov: 36, near: 0.1, far: 420 }} style={{ position: 'fixed', inset: 0 }}>
    <Ticker base={dpr} /><Lost /><Suspense fallback={null}>{screen === 'title' ? <TitleScene q={q} /> : screen === 'map' ? <MapScene q={q} /> : <LevelScene q={q} />}</Suspense>
    {q.post && <EffectComposer multisampling={4}><Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.86} luminanceSmoothing={0.2} radius={0.7} /><Vignette offset={0.32} darkness={0.42} /><ToneMapping mode={ToneMappingMode.NEUTRAL} /></EffectComposer>}
  </Canvas>;
}
