import { useEffect, useState } from 'react';
import { isUnlocked, REWARDS, totalScore, useGame } from '@/hooks/useGame';
import { LEVELS, levelById } from '@/game/levels/levels';
import { ELEMENT } from '@/game/entities/Entities';
import { audio } from '@/game/audio/AudioEngine';
import type { DressId } from '@/types/game';
import { Gear, Gem, Heart, Lock, Star } from './icons';

const tap = (f: () => void) => () => { audio.unlock(); audio.fx('click'); f(); };
const Stars = ({ n, c = 'h-6 w-6' }: { n: number; c?: string }) => <span className="inline-flex gap-0.5" aria-label={`${n} de 3 estrelas`}>{[1, 2, 3].map((i) => <Star key={i} on={i <= n} className={c} />)}</span>;

export function Title() {
  const { save, go, play, set } = useGame(); const has = !!save.levels.cristal;
  return (
    <div className="safe pointer-events-none fixed inset-0 z-20 flex flex-col justify-between landscape:justify-center">
      <div className="landscape:pl-[5vw]">
        <h1 aria-label="A Princesa Gigi e os Quatro Reinos" className="marca rise m-0 text-center text-[12.2vw] font-normal tall:mt-3 landscape:text-left landscape:text-[clamp(38px,min(6.6vw,16vh),112px)]"><span className="marca-nome" data-t="A Princesa Gigi" aria-hidden="true">A Princesa Gigi</span><br /><span className="marca-sub" data-t="e os Quatro Reinos" aria-hidden="true">e os Quatro Reinos</span></h1>
      </div>
      <div className="pointer-events-auto mx-auto flex w-full max-w-[340px] flex-col gap-3 pb-2 landscape:mx-0 landscape:mt-[3vh] landscape:pl-[5vw] low:max-w-[430px] low:gap-2.5">
        {has ? <button className="btn text-xl" onClick={tap(() => go('map'))}>Continuar</button> : <button className="btn text-xl" onClick={tap(() => play('cristal'))}>Começar a aventura</button>}
        <div className="flex gap-3">
          {has && <button className="btn2 flex-1" onClick={tap(() => set({ modal: 'reset' }))}>Começar de novo</button>}
          {!has && <button className="btn2 flex-1" onClick={tap(() => go('map'))}>Escolher fase</button>}
        </div>
        <div className="flex gap-3"><button className="btn2 flex-1" onClick={tap(() => set({ modal: 'settings' }))}><Gear className="h-5 w-5" />Ajustes</button><button className="btn2 flex-1" onClick={tap(() => set({ modal: 'credits' }))}>Créditos</button></div>
      </div>
    </div>
  );
}
export function MapUi() {
  const { save, level, set, play, go, dress } = useGame(); const i = LEVELS.findIndex((l) => l.id === level), L = LEVELS[i], open = isUnlocked(save, L.id), r = save.levels[L.id];
  const mv = (d: number) => set({ level: LEVELS[Math.max(0, Math.min(4, i + d))].id });
  useEffect(() => { const k = (e: KeyboardEvent) => { if (useGame.getState().modal) return; if (e.code === 'ArrowRight') mv(1); if (e.code === 'ArrowLeft') mv(-1); if (e.code === 'Enter' && open && (e.target as HTMLElement).tagName !== 'BUTTON') play(L.id); if (e.code === 'Escape') go('title'); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  return (
    <div className="safe pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-2"><button className="btn2 pointer-events-auto" onClick={tap(() => go('title'))}>Início</button><div className="plate rounded-full px-4 py-1.5 text-lg font-extrabold tabular-nums">{totalScore(save).toLocaleString('pt-BR')} pontos</div><button aria-label="Ajustes" className="btn2 pointer-events-auto !px-3" onClick={tap(() => set({ modal: 'settings' }))}><Gear className="h-6 w-6" /></button></div>
      <div key={L.id} className="panel rise pointer-events-auto mx-auto w-full max-w-[560px] px-5 py-4 low:max-w-[640px] low:py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="m-0 font-title text-[26px] font-normal leading-tight text-[#6b2f7a] low:text-[22px]">{L.name}</h2><Stars n={r?.stars ?? 0} /></div>
          {open ? <button className="btn shrink-0" onClick={tap(() => play(L.id))}>{r ? 'Jogar de novo' : 'Jogar'}</button> : <span className="flex shrink-0 items-center gap-2 rounded-full bg-[#ead9c0] px-4 py-2 font-extrabold text-[#7a5a3a]"><Lock className="h-5 w-5" />Trancado</span>}
        </div>
        <p className="mb-0 mt-1.5 leading-snug text-[#5a3c4f] low:mt-1 low:text-[15px]">{open ? (L.goal ? `Reúna ${L.goal} cristais e chegue ao portal. ` : 'Leve os quatro cristais aos pedestais. ') + (r ? `Seu recorde: ${r.score.toLocaleString('pt-BR')} pontos.` : `Recompensa: ${REWARDS[L.id].title.toLowerCase()}.`) : `Conclua ${LEVELS[i - 1].name} para entrar.`}</p>
        {save.levels.castelo && L.id !== 'castelo' && <div className="mt-2 flex items-center gap-2 text-sm font-extrabold">Vestido {(['azul', 'amarelo', 'rosa', 'verde'] as DressId[]).map((d) => <button key={d} aria-label={`Vestido ${d}`} onClick={tap(() => set({ dress: d }))} className="h-11 w-11 rounded-full border-[3px]" style={{ background: ELEMENT[d], borderColor: (dress ?? L.dress) === d ? '#6b2f7a' : '#fff' }} />)}</div>}
      </div>
    </div>
  );
}
export function Intro() {
  const { level } = useGame(); const L = levelById(level); const [i, setI] = useState(0); useEffect(() => { const t = setTimeout(() => setI(1), 3000); return () => clearTimeout(t); }, []);
  const skip = tap(() => (window as any).__skipIntro?.());
  return <div className="fixed inset-0 z-20 flex flex-col justify-between" onClick={skip}><div className="h-[9vh] bg-[#120828]/90" /><div className="px-6 text-center"><h2 className="logo pop m-0 font-title text-[clamp(38px,9vw,88px)] font-normal">{L.name}</h2></div><div className="flex min-h-[19vh] flex-col items-center justify-center gap-2 bg-[#120828]/90 px-5 py-3 text-center"><p key={i} className="rise m-0 max-w-[680px] text-[clamp(17px,2.4vw,24px)] leading-snug text-[#fff3d4]">{L.intro[i]}</p><button className="min-h-[44px] rounded-full px-5 text-base font-extrabold text-[#ffd978]" onClick={skip}>Pular introdução</button></div></div>;
}
export function PauseMenu() {
  const { go, play, level, set, modal } = useGame(); if (modal) return null;
  return <div className="safe fixed inset-0 z-30 grid place-items-center bg-[#1a0c3a]/55"><div className="panel pop flex w-full max-w-[340px] flex-col gap-3 p-6 low:max-w-[560px] low:p-4"><h2 className="m-0 text-center font-title text-4xl font-normal text-[#6b2f7a] low:text-2xl">Pausa mágica</h2><div className="flex flex-col gap-3 low:grid low:grid-cols-2"><button autoFocus className="btn" onClick={tap(() => go('play'))}>Continuar</button><button className="btn2" onClick={tap(() => play(level))}>Reiniciar fase</button><button className="btn2" onClick={tap(() => go('map'))}>Voltar ao mapa</button><button className="btn2" onClick={tap(() => set({ modal: 'settings' }))}><Gear className="h-5 w-5" />Ajustes</button></div></div></div>;
}
export function Win() {
  const { result: r, level, go, play, set } = useGame(); const [n, setN] = useState(0); useEffect(() => { const t = [1, 2, 3].map((i) => setTimeout(() => { if (i <= (r?.stars ?? 0)) { setN(i); audio.fx('crystal'); } }, 350 + i * 380)); return () => t.forEach(clearTimeout); }, [r]); if (!r) return null; const i = LEVELS.findIndex((l) => l.id === level), L = LEVELS[i], nx = LEVELS[i + 1];
  const Row = ({ a, b }: { a: string; b: string }) => <div className="flex justify-between border-b border-dashed border-[#e4c997] py-0.5"><span>{a}</span><b className="tabular-nums">{b}</b></div>;
  return <div className="safe pointer-events-none fixed inset-0 z-30 flex items-end justify-center landscape:items-center landscape:justify-end landscape:pr-[5vw]"><div className="panel rise pointer-events-auto max-h-full w-full max-w-[400px] overflow-auto p-5 low:max-w-[430px] low:p-3.5">
    <h2 className="m-0 text-center font-title text-[30px] font-normal leading-tight text-[#6b2f7a] low:text-[22px]">Castelo conquistado!</h2><div className="my-2 flex justify-center gap-1 low:my-0.5">{[1, 2, 3].map((k) => <span key={k + '-' + (k <= n)} className={k <= n ? 'pop' : ''}><Star on={k <= n} className="h-14 w-14 low:h-9 low:w-9" /></span>)}</div>
    <div className="text-[15px] leading-relaxed low:text-[13.5px] low:leading-snug"><Row a="Cristais" b={`${r.crystals} de ${L.crystals.length}`} /><Row a="Cristais especiais" b={`${r.specials} de ${L.specials.length}`} /><Row a="Segredos" b={`${r.secrets} de ${L.secrets.length}`} />{r.noDamage && <Row a="Sem perder vidas" b="+1.000" />}<Row a={r.best ? 'Novo recorde' : 'Pontuação'} b={r.score.toLocaleString('pt-BR')} /></div>
    <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#fbe2ef] px-3 py-2 low:mt-1.5 low:py-1"><Gem realm={level} className="h-9 w-9 shrink-0" /><div className="text-sm leading-snug"><b>Recompensa: {REWARDS[level].title}</b><br />{REWARDS[level].text}</div></div>
    <div className="mt-4 flex flex-col gap-2.5 low:mt-2 low:gap-2">{nx && <button className="btn" onClick={tap(() => play(nx.id))}>Próxima: {nx.name}</button>}<div className="flex gap-2.5"><button className="btn2 flex-1" onClick={tap(() => { if (nx) set({ level: nx.id }); go('map'); })}>Mapa</button><button className="btn2 flex-1" onClick={tap(() => play(level))}>Repetir</button></div></div></div></div>;
}
export function GameOver() {
  const { play, level, go, settings, save } = useGame();
  return <div className="safe fixed inset-0 z-30 grid place-items-center bg-[#1a0c3a]/60"><div className="panel pop flex w-full max-w-[380px] flex-col gap-3 p-6 text-center low:p-4"><h2 className="m-0 font-title text-3xl font-normal text-[#6b2f7a]">A magia descansou</h2><p className="m-0 leading-snug">Toda princesa tenta outra vez. Respire fundo e vamos de novo!</p><button autoFocus className="btn" onClick={tap(() => play(level))}><Heart className="h-6 w-6" />Tentar de novo</button>{!save.settings.easy && <button className="btn2" onClick={tap(() => { settings({ easy: true }); play(level); })}>Jogar com vidas infinitas</button>}<button className="btn2" onClick={tap(() => go('map'))}>Voltar ao mapa</button></div></div>;
}
export function Ending() {
  const { result: r, save, go, set } = useGame(); const [s, setS] = useState(0); const lines = ['Os quatro cristais voltaram ao coração do castelo.', 'O gelo brilhou, o sol cantou, as rosas dançaram e a floresta sorriu.', 'E a princesa descobriu: a maior magia era a coragem dela.'];
  useEffect(() => { if (s < 3) { const t = setTimeout(() => setS(s + 1), 4200); return () => clearTimeout(t); } }, [s]);
  return <div className="safe fixed inset-0 z-30 flex flex-col justify-between text-center" onClick={() => s < 3 && setS(s + 1)}><h2 className="logo pop m-0 mt-2 font-title text-[clamp(32px,7vw,72px)] font-normal">{s < 3 ? 'Os reinos despertaram' : 'Fim da aventura'}</h2>
    {s < 3 ? <p key={s} className="rise plate mx-auto mb-6 max-w-[640px] rounded-3xl px-6 py-4 text-xl leading-snug">{lines[s]}</p> : <div className="panel rise mx-auto mb-2 w-full max-w-[460px] p-5 low:p-3"><div className="mb-2 flex justify-center gap-3">{LEVELS.map((l) => <div key={l.id} className="flex flex-col items-center"><Gem realm={l.id} className="h-9 w-9" /><Stars n={save.levels[l.id]?.stars ?? 0} c="h-4 w-4" /></div>)}</div><p className="m-0 text-lg">Total da aventura: <b className="tabular-nums">{totalScore(save).toLocaleString('pt-BR')} pontos</b></p>{r && <p className="m-0 text-sm">Recompensa: {REWARDS.castelo.title}. {REWARDS.castelo.text}</p>}<div className="mt-3 flex gap-3"><button className="btn flex-1" onClick={tap(() => { set({ level: 'cristal' }); go('map'); })}>Ver o mapa</button><button className="btn2" onClick={tap(() => set({ modal: 'credits' }))}>Créditos</button></div></div>}</div>;
}
export function Modal() {
  const { modal, set, save, settings, reset, play } = useGame(); if (!modal) return null; const s = save.settings, close = tap(() => set({ modal: null }));
  const Seg = <T extends string | number>({ label, val, opts, on }: { label: string; val: T; opts: [T, string][]; on: (v: T) => void }) => <div className="flex flex-wrap items-center justify-between gap-2"><span>{label}</span><span className="flex overflow-hidden rounded-full border-2 border-goldd">{opts.map(([v, t]) => <button key={String(v)} aria-pressed={v === val} className="min-h-[44px] px-3 text-sm font-extrabold" style={v === val ? { background: '#7a3f8f', color: '#fff' } : { background: '#fff8e8' }} onClick={tap(() => on(v))}>{t}</button>)}</span></div>;
  return <div className="safe fixed inset-0 z-50 grid place-items-center bg-[#1a0c3a]/65"><div className="panel pop max-h-full w-full max-w-[440px] overflow-auto p-6 low:p-4" style={{ touchAction: 'pan-y' }}>
    {modal === 'settings' && <><h2 className="m-0 mb-2 text-center font-title text-3xl font-normal text-[#6b2f7a]">Ajustes</h2><div className="flex flex-col gap-2.5"><label>Música<input type="range" min={0} max={1} step={0.05} value={s.music} onChange={(e) => { audio.unlock(); settings({ music: +e.target.value }); }} /></label><label>Efeitos sonoros<input type="range" min={0} max={1} step={0.05} value={s.sfx} onChange={(e) => { audio.unlock(); settings({ sfx: +e.target.value }); }} onPointerUp={() => audio.fx('crystal')} /></label>
      <Seg label="Vidas infinitas" val={s.easy ? 1 : 0} opts={[[0, 'Não'], [1, 'Sim']]} on={(v) => settings({ easy: !!v })} /><Seg label="Gráficos" val={s.quality} opts={[['auto', 'Auto'], ['baixa', 'Leve'], ['media', 'Médio'], ['alta', 'Alto']]} on={(v) => settings({ quality: v })} /><Seg label="Quadros por segundo" val={s.fps} opts={[[30, '30'], [60, '60']]} on={(v) => settings({ fps: v as 30 | 60 })} /><Seg label="Mostrar FPS" val={s.showFps ? 1 : 0} opts={[[0, 'Não'], [1, 'Sim']]} on={(v) => settings({ showFps: !!v })} /><p className="m-0 text-sm text-[#7a5a6a]">Vidas infinitas e gráficos valem a partir da próxima fase iniciada.</p></div><button className="btn mt-4 w-full" onClick={close}>Pronto</button></>}
    {modal === 'credits' && <><h2 className="m-0 mb-2 text-center font-title text-3xl font-normal text-[#6b2f7a]">Créditos</h2><p>Idealização, direção e ilustrações: a família da princesa.</p><p>Programação, modelos 3D, fases, músicas e efeitos sonoros: criados com Claude para este jogo.</p><p className="text-sm">Feito com React, Three.js, React Three Fiber e Drei. Fontes Baloo 2 e Berkshire Swash (licença SIL OFL).</p><button className="btn w-full" onClick={close}>Fechar</button></>}
    {modal === 'reset' && <><h2 className="m-0 mb-2 text-center font-title text-3xl font-normal text-[#6b2f7a]">Começar de novo?</h2><p className="text-center">Isso apaga fases, estrelas e recordes guardados neste aparelho.</p><div className="flex flex-col gap-3"><button className="btn" onClick={close}>Manter meu progresso</button><button className="btn2" onClick={tap(() => { reset(); play('cristal'); })}>Apagar e começar</button></div></>}
  </div></div>;
}
