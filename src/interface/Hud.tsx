import { useEffect, useRef, useState } from 'react';
import { useGame } from '@/hooks/useGame';
import { levelById } from '@/game/levels/levels';
import { Gem, Hand, Heart, Jump, Pause, Power, Run } from './icons';
import { pressAct, pressJump, releaseJump, touch } from '@/game/controls/input';
import { isTouch } from '@/game/engine/quality';
import type { PowerId } from '@/types/game';

const NAMES: Record<PowerId, string> = { escudo: 'Escudo', superpulo: 'Superpulo', ima: 'Ímã', invisivel: 'Invisível' };
const PED = ['#3aa8ff', '#ffc21a', '#ff5fa8', '#2be05f'];
export function Hud() {
  const { hud: h, level, toast, fps, save, go } = useGame(); const L = levelById(level); const tch = isTouch();
  return (
    <div className="safe pointer-events-none fixed inset-0 z-20 flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div className="plate flex items-center gap-[2px] rounded-full py-1.5 pl-2 pr-3 low:py-1" aria-label={`${h.hp} vidas`}>{Array.from({ length: h.maxHp }, (_, i) => <Heart key={i} on={i < h.hp} className="h-6 w-6 tall:h-[19px] tall:w-[19px] low:h-5 low:w-5" />)}</div>
        <div className="flex flex-col items-center tall:absolute tall:left-1/2 tall:top-[calc(max(10px,env(safe-area-inset-top))+84px)] tall:-translate-x-1/2">
          <div className="plate whitespace-nowrap rounded-xl px-5 py-1 text-xl font-extrabold tall:text-base low:py-0 low:text-base">{L.name}</div>
          <div className="mt-2 h-3 w-56 overflow-hidden rounded-full border-2 border-gold bg-black/35 low:mt-1 low:h-2.5 low:w-44" role="progressbar" aria-valuenow={h.progress * 100}><div className="h-full rounded-full bg-gradient-to-r from-[#fff0b0] to-[#ffb52e]" style={{ width: `${h.progress * 100}%` }} /></div>
        </div>
        <div className="flex items-start gap-2">
          <div className="flex flex-col items-end gap-1">
            <div className="plate flex items-center gap-1.5 rounded-full py-1 pl-1.5 pr-4 text-xl font-extrabold tabular-nums low:text-lg">
              {L.pedestals ? <span className="flex gap-1 py-1 pl-1">{h.peds.map((on, i) => <span key={i} className="h-5 w-5 rounded-full border-2 border-white/80" style={{ background: on ? PED[i] : 'rgba(0,0,0,.3)' }} />)}</span> : <><Gem realm={level} className="h-8 w-8 low:h-6 low:w-6" /><span>{h.crystals}<span className="text-sm opacity-80">/{L.goal}</span></span></>}
            </div>
            <div className="rounded-full bg-black/40 px-3 text-sm font-extrabold tabular-nums text-white">{h.score.toLocaleString('pt-BR')} pontos</div>
          </div>
          <button aria-label="Pausar" onClick={() => go('pause')} className="plate pointer-events-auto grid h-12 w-12 place-items-center rounded-full"><Pause className="h-6 w-6" /></button>
        </div>
      </div>
      <div className="mt-3 flex gap-2 tall:mt-[70px]">{(Object.entries(h.powers) as [PowerId, number][]).map(([k, s]) => <div key={k} className="plate pop flex items-center gap-1.5 rounded-full py-0.5 pl-2 pr-3 text-sm font-extrabold tabular-nums"><Power id={k} className="h-5 w-5" />{NAMES[k]} {s}s</div>)}</div>
      {save.settings.showFps && <div className="mt-1 self-start rounded bg-black/50 px-2 text-xs tabular-nums text-white">{fps} FPS</div>}
      {toast && <div key={toast.id} className="pop plate mx-auto mt-3 max-w-[88vw] rounded-2xl px-5 py-2 text-center text-lg font-extrabold leading-tight tall:mt-2 low:mt-0 low:text-base">{toast.text}</div>}
      {h.near && !tch && <div className="pulse plate mx-auto mb-10 mt-auto rounded-full px-5 py-2 text-lg font-extrabold">Aperte E para {h.near === 'chest' ? 'abrir o baú' : 'acender o pedestal'}</div>}
      {tch && <TouchPad near={!!h.near} />}
    </div>
  );
}
function TouchPad({ near }: { near: boolean }) {
  const [run, setRun] = useState(false); const [k, setK] = useState<{ x: number; y: number } | null>(null); const id = useRef<number | null>(null), base = useRef({ x: 0, y: 0 }); const pad = useRef<HTMLDivElement>(null);
  useEffect(() => { touch.run = run; }, [run]); useEffect(() => () => { touch.x = 0; touch.run = false; touch.held = false; }, []);
  const mv = (e: React.PointerEvent) => { if (e.pointerId !== id.current) return; const dx = Math.max(-46, Math.min(46, e.clientX - base.current.x)), dy = Math.max(-30, Math.min(30, e.clientY - base.current.y)); setK({ x: dx, y: dy }); touch.x = Math.abs(dx) < 9 ? 0 : Math.sign(dx) * Math.min(1, Math.abs(dx) / 30); };
  const end = (e: React.PointerEvent) => { if (e.pointerId !== id.current) return; id.current = null; touch.x = 0; setK(null); };
  const dn = (e: React.PointerEvent) => { if (id.current !== null) return; id.current = e.pointerId; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); const r = pad.current!.getBoundingClientRect(); base.current = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; mv(e); };
  return (
    <div className="mt-auto flex items-end justify-between pb-3 low:pb-0">
      <div className="pointer-events-auto -ml-3 touch-none p-5 pt-14" onPointerDown={dn} onPointerMove={mv} onPointerUp={end} onPointerCancel={end} role="slider" aria-label="Direcional" aria-valuenow={0}>
        <div ref={pad} className="relative grid h-[126px] w-[126px] place-items-center rounded-full border-[3px] border-gold/90 bg-white/20 shadow-lg low:h-[112px] low:w-[112px]"><Run className="absolute right-1.5 h-6 w-6 text-white/90" /><Run className="absolute left-1.5 h-6 w-6 rotate-180 text-white/90" /><div className="plate h-14 w-14 rounded-full" style={{ transform: `translate(${k?.x ?? 0}px,${k?.y ?? 0}px)` }} /></div>
      </div>
      <div className="flex items-end gap-3">
        <div className="flex flex-col items-center gap-3">
          {near && <button onPointerDown={pressAct} className="pulse pointer-events-auto grid h-[72px] w-[72px] touch-none place-items-center rounded-full border-[3px] border-white bg-gradient-to-b from-[#fff3b8] to-[#ffb52e] text-[#6b3c08] shadow-xl" aria-label="Interagir"><Hand className="h-10 w-10" /></button>}
          <button onPointerDown={() => setRun(!run)} aria-pressed={run} aria-label="Correr" className={`pointer-events-auto grid h-[70px] w-[70px] touch-none place-items-center rounded-full ${run ? 'border-[3px] border-white bg-gradient-to-b from-[#fff3b8] to-[#ffb52e] text-[#6b3c08] shadow-xl' : 'plate'}`}><span className="flex flex-col items-center leading-none"><Run className="h-7 w-7" /><span className="text-[13px] font-extrabold">Correr</span></span></button>
        </div>
        <button onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); pressJump(); }} onPointerUp={releaseJump} onPointerCancel={releaseJump} aria-label="Pular" className="plate pointer-events-auto mb-8 grid h-[96px] w-[96px] touch-none place-items-center rounded-full active:scale-95 low:mb-4"><span className="flex flex-col items-center leading-none"><Jump className="h-11 w-11" /><span className="text-base font-extrabold">Pular</span></span></button>
      </div>
    </div>
  );
}
