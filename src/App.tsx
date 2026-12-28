import { Component, useEffect, useState, type ReactNode } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { Hud } from './interface/Hud';
import { Ending, GameOver, Intro, MapUi, Modal, PauseMenu, Title, Win } from './interface/Menus';
import { useGame } from './hooks/useGame';
import { preloadPrincess } from './game/characters/art';
import { preloadPrince } from './game/characters/Prince';
import { bindKeyboard } from './game/controls/input';
import { audio } from './game/audio/AudioEngine';
import { THEMES } from './game/environments/themes';
import { levelById } from './game/levels/levels';

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } componentDidCatch(e: Error) { console.error(e); } render() { return this.state.bad ? <Fail text="Este navegador não conseguiu abrir os gráficos 3D. Tente o Chrome ou o Safari atualizados." /> : this.props.children; } }
const Fail = ({ text }: { text: string }) => <div className="fixed inset-0 z-[60] grid place-items-center bg-[#2b1a63] p-6"><div className="panel max-w-[420px] p-6 text-center"><p className="mt-0 text-lg">{text}</p><button className="btn" onClick={() => location.reload()}>Recarregar</button></div></div>;
const Wait = ({ text, brand }: { text: string; brand?: boolean }) => <div className="fixed inset-0 z-40 grid place-items-center" style={{ background: 'radial-gradient(circle at 50% 40%, color-mix(in srgb, var(--ui) 60%, white 40%), var(--ui))' }}><div className="text-center">{brand ? <div className="marca pulse text-[clamp(38px,9vw,72px)]"><span className="marca-nome" data-t={text}>{text}</span></div> : <div className="logo pulse font-title text-[clamp(34px,8vw,64px)]">{text}</div>}<p className="text-lg text-white">Preparando a magia...</p></div></div>;
export default function App() {
  const { screen, level, error } = useGame(); const [ready, setReady] = useState(false), [fail, setFail] = useState<string | null>(null);
  useEffect(() => { preloadPrincess().then(() => { setReady(true); void preloadPrince(); }).catch((e) => setFail(e.message)); const off = bindKeyboard(() => { const g = useGame.getState(); if (g.modal) g.set({ modal: null }); else if (g.screen === 'play') g.go('pause'); else if (g.screen === 'pause') g.go('play'); else if (g.screen === 'intro') (window as any).__skipIntro?.(); }); const un = () => audio.unlock(); addEventListener('pointerdown', un); addEventListener('keydown', un); const s = useGame.getState().save.settings; audio.volumes(s.music, s.sfx); const vis = () => document.hidden && useGame.getState().screen === 'play' && useGame.getState().go('pause'); document.addEventListener('visibilitychange', vis); const cm = (e: Event) => e.preventDefault(); addEventListener('contextmenu', cm); return () => { off(); removeEventListener('pointerdown', un); removeEventListener('keydown', un); document.removeEventListener('visibilitychange', vis); removeEventListener('contextmenu', cm); }; }, []);
  useEffect(() => { audio.setDuck(screen === 'pause' ? 0.4 : 1); document.documentElement.style.setProperty('--ui', screen === 'title' ? '#4a2f92' : THEMES[level].ui); }, [screen, level]);
  if (fail || error) return <Fail text={fail ?? error!} />; if (!ready) return <Wait text="A Princesa Gigi" brand />;
  return <Guard><GameCanvas />{screen === 'title' && <Title />}{screen === 'map' && <MapUi />}{screen === 'loading' && <Wait text={levelById(level).name} />}{screen === 'intro' && <Intro />}{(screen === 'play' || screen === 'pause') && <Hud />}{screen === 'pause' && <PauseMenu />}{screen === 'win' && <Win />}{screen === 'gameover' && <GameOver />}{screen === 'ending' && <Ending />}<Modal /></Guard>;
}
