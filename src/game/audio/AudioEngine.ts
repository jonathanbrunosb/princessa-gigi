import type { RealmId } from '@/types/game';
/** Trilha e efeitos 100% originais, sintetizados com Web Audio (sem arquivos nem licenças de terceiros). */
type SongId = RealmId | 'menu' | 'vitoria';
interface Song { bpm: number; root: number; chords: number[][]; mel: (number | null)[]; mel2: (number | null)[]; lead: 'box' | 'flute' | 'harp' | 'bell'; beat: number; swing: number; wind: number; birds: number }
const _ = null; // melodias em graus da escala maior (0 = tônica), 8 por compasso
const SONGS: Record<SongId, Song> = {
  menu: { bpm: 84, root: 60, chords: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]], mel: [4, _, 7, _, 9, 8, 7, _, 5, _, 7, _, 4, _, _, _, 3, _, 5, _, 7, 5, 4, _, 6, _, 4, _, 8, _, _, _], mel2: [7, _, 9, 11, 9, _, 7, _, 9, _, 7, 5, 4, _, _, _, 5, 7, 9, _, 7, _, 5, 3, 4, _, 6, _, 7, _, _, _], lead: 'box', beat: 0, swing: 0, wind: 0.012, birds: 0 },
  cristal: { bpm: 96, root: 62, chords: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [4, 6, 8]], mel: [7, _, 4, 7, 9, _, 7, _, 10, 9, 7, _, 5, _, _, 7, 9, _, 7, 4, 5, _, 4, _, 6, _, 8, 6, 4, _, _, _], mel2: [11, _, 9, 7, 9, _, 4, _, 7, 9, 10, _, 9, _, 7, _, 5, 7, 9, 12, 11, _, 9, _, 8, _, 6, 8, 11, _, _, _], lead: 'box', beat: 0.25, swing: 0, wind: 0.05, birds: 0 },
  sol: { bpm: 112, root: 55, chords: [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]], mel: [4, 5, 7, _, 9, _, 7, 5, 6, _, 8, _, 11, _, 8, _, 9, 7, 5, _, 7, _, 9, _, 10, 9, 7, 5, 7, _, _, _], mel2: [11, _, 9, 11, 12, _, 11, 9, 8, _, 6, 8, 11, _, _, _, 12, 11, 9, _, 7, _, 5, 7, 5, _, 7, 9, 7, _, _, _], lead: 'flute', beat: 0.7, swing: 0.12, wind: 0.02, birds: 0.35 },
  rosas: { bpm: 100, root: 65, chords: [[0, 2, 4], [5, 7, 9], [1, 3, 5], [4, 6, 8]], mel: [7, _, 9, 7, 4, _, 7, _, 9, _, 12, 11, 9, _, _, 7, 8, _, 10, 8, 5, _, 8, _, 6, 7, 8, _, 11, _, _, _], mel2: [4, _, 7, 9, 11, _, 9, 7, 9, _, 7, _, 5, _, 7, _, 8, _, 5, 8, 10, _, 12, _, 11, _, 8, 6, 7, _, _, _], lead: 'harp', beat: 0.45, swing: 0.1, wind: 0.015, birds: 0.5 },
  esmeralda: { bpm: 104, root: 57, chords: [[5, 7, 9], [3, 5, 7], [0, 2, 4], [4, 6, 8]], mel: [9, _, 7, 5, 7, _, 4, _, 5, _, 3, 5, 7, _, _, _, 7, 9, 11, _, 9, _, 7, _, 8, _, 6, 4, 6, _, _, _], mel2: [12, _, 11, 9, 11, _, 7, _, 10, _, 9, 7, 5, _, 7, _, 4, 7, 9, _, 11, _, 14, _, 13, _, 11, 8, 11, _, _, _], lead: 'flute', beat: 0.8, swing: 0.06, wind: 0.03, birds: 0.6 },
  castelo: { bpm: 108, root: 60, chords: [[5, 7, 9], [3, 5, 7], [0, 2, 4], [4, 6, 8]], mel: [9, _, 12, _, 11, 9, 7, _, 10, _, 9, 7, 9, _, _, _, 11, _, 14, _, 12, 11, 9, _, 13, _, 11, 8, 11, _, _, _], mel2: [16, _, 14, 12, 14, _, 11, _, 12, _, 10, _, 9, _, 7, _, 9, 11, 12, _, 14, _, 11, _, 13, 11, 13, _, 15, _, _, _], lead: 'bell', beat: 0.75, swing: 0, wind: 0.02, birds: 0 },
  vitoria: { bpm: 118, root: 60, chords: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]], mel: [7, 7, 9, _, 11, _, 14, _, 12, _, 10, 12, 14, _, _, _, 13, _, 11, 13, 15, _, 13, _, 14, _, 11, 9, 7, _, _, _], mel2: [14, _, 11, 14, 16, _, 14, _, 17, _, 14, 12, 10, _, 12, _, 11, 13, 15, _, 18, _, 15, _, 14, _, _, 11, 14, _, _, _], lead: 'bell', beat: 0.8, swing: 0, wind: 0, birds: 0 },
};
const SC = [0, 2, 4, 5, 7, 9, 11]; const deg = (root: number, d: number) => root + SC[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7); const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
class AudioEngine {
  private c: AudioContext | null = null; private mus!: GainNode; private sfx!: GainNode; private rev!: ConvolverNode; private noise!: AudioBuffer; private amb!: GainNode; private mv = 0.6; private sv = 0.8; private song: SongId = 'menu'; private step = 0; private next = 0; private timer: any; private duck = 1; private combo = 0; private comboT = 0;
  /** Só pode ser chamado a partir de um gesto do usuário (regra dos navegadores). */
  unlock() {
    if (this.c) { if (this.c.state === 'suspended' && !document.hidden) this.c.resume().catch(() => {}); return; }
    const AC = window.AudioContext ?? (window as any).webkitAudioContext; if (!AC) return;
    try {
      const c = (this.c = new AC()), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(c.destination); this.mus = c.createGain(); this.sfx = c.createGain(); this.amb = c.createGain(); this.mus.connect(comp); this.sfx.connect(comp); this.amb.connect(this.mus);
      const len = c.sampleRate * 2.2, b = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } this.rev = c.createConvolver(); this.rev.buffer = b; const rg = c.createGain(); rg.gain.value = 0.32; this.rev.connect(rg); rg.connect(comp);
      const n = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), nd = n.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const w = c.createBufferSource(); w.buffer = n; w.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 0.6; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 220; lfo.connect(lg); lg.connect(f.frequency); lfo.start(); w.connect(f); f.connect(this.amb); w.start(); this.amb.gain.value = SONGS[this.song].wind; this.volumes(this.mv, this.sv); this.next = c.currentTime + 0.1; this.timer = setInterval(() => this.sched(), 60);
      document.addEventListener('visibilitychange', () => (document.hidden ? c.suspend() : c.resume()).catch(() => {}));
    } catch { this.c = null; }
  }
  volumes(m: number, s: number) { this.mv = m; this.sv = s; if (!this.c) return; const t = this.c.currentTime; this.mus.gain.setTargetAtTime(m * 0.55 * this.duck, t, 0.08); this.sfx.gain.setTargetAtTime(s * 0.8, t, 0.02); }
  setDuck(d: number) { this.duck = d; this.volumes(this.mv, this.sv); }
  play(s: SongId) { if (this.song === s) return; this.song = s; this.step = 0; if (this.c) { this.next = this.c.currentTime + 0.25; this.amb.gain.setTargetAtTime(SONGS[s].wind, this.c.currentTime, 0.6); } }
  private tone(o: { f: number; t: number; d: number; v: number; type?: OscillatorType; to?: number; bus?: GainNode; a?: number; rev?: boolean; lp?: number; det?: number }) {
    const c = this.c!, os = c.createOscillator(), g = c.createGain(); os.type = o.type ?? 'sine'; os.frequency.setValueAtTime(o.f, o.t); if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, o.t + o.d); if (o.det) os.detune.value = o.det; g.gain.setValueAtTime(0.0001, o.t); g.gain.linearRampToValueAtTime(o.v, o.t + (o.a ?? 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.d);
    let n: AudioNode = os; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; os.connect(f); n = f; } n.connect(g); g.connect(o.bus ?? this.sfx); if (o.rev) { const s = c.createGain(); s.gain.value = o.bus === this.mus ? this.mv * 0.5 : this.sv * 0.5; g.connect(s); s.connect(this.rev); } os.start(o.t); os.stop(o.t + o.d + 0.05);
  }
  private hiss(t: number, d: number, v: number, f0: number, bus = this.sfx, type: BiquadFilterType = 'highpass', to?: number) { const c = this.c!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(f0, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + d); }
  private lead(k: Song['lead'], m: number, t: number, d: number) { const f = hz(m), b = this.mus; if (k === 'box') { this.tone({ f, t, d: 1.3, v: 0.16, bus: b, rev: true }); this.tone({ f: f * 4, t, d: 0.35, v: 0.035, bus: b }); } else if (k === 'bell') { this.tone({ f, t, d: 1.5, v: 0.13, bus: b, rev: true }); this.tone({ f: f * 2.76, t, d: 0.5, v: 0.03, bus: b }); this.tone({ f: f * 2, t, d: 0.8, v: 0.045, bus: b }); } else if (k === 'harp') { this.tone({ f, t, d: 1.0, v: 0.17, type: 'triangle', bus: b, rev: true }); } else { this.tone({ f, t, d: d * 1.5, v: 0.11, type: 'triangle', a: 0.05, bus: b, rev: true, lp: 2400 }); this.tone({ f: f * 1.003, t, d: d * 1.4, v: 0.05, a: 0.06, bus: b }); } }
  private sched() {
    const c = this.c; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.25) {
      const S = SONGS[this.song], e = 60 / S.bpm / 2, s = this.step % 128, bar = Math.floor(s / 8) % 4, b8 = s % 8, sec = Math.floor(s / 32), t = this.next + (s % 2 ? e * S.swing : 0), ch = S.chords[bar], B = this.mus;
      const n = (sec % 2 ? S.mel2 : S.mel)[s % 32]; if (n !== null && !(sec === 3 && s % 4 === 3)) this.lead(S.lead, deg(S.root + (S.root < 58 ? 12 : 0), n), t, e * 1.6);
      if (b8 === 0) { this.tone({ f: hz(deg(S.root - 24, ch[0])), t, d: e * 5, v: 0.2, type: 'triangle', a: 0.02, bus: B }); for (const q of ch) for (const dt of [-7, 7]) this.tone({ f: hz(deg(S.root - 12, q)), t, d: e * 8.6, v: 0.022, type: 'sawtooth', a: e * 1.6, bus: B, lp: 850, det: dt }); }
      if (b8 === 5 && S.beat) this.tone({ f: hz(deg(S.root - 24, ch[2])), t, d: e * 2.5, v: 0.13, type: 'triangle', bus: B });
      if (sec > 0 || this.song !== 'menu') this.tone({ f: hz(deg(S.root, ch[[0, 1, 2, 1][s % 4]] + (b8 > 3 ? 7 : 0))), t, d: 0.5, v: 0.035, bus: B, type: 'triangle', rev: true });
      if (S.beat) { if (b8 % 4 === 0) this.tone({ f: 120, to: 48, t, d: 0.16, v: 0.17 * S.beat, bus: B }); if (b8 % 4 === 2) this.hiss(t, 0.09, 0.05 * S.beat, 1900, B, 'bandpass'); this.hiss(t, 0.03, 0.018 * S.beat, 7000, B); }
      if (S.birds && Math.random() < S.birds * 0.045) { const f = 2300 + Math.random() * 1500; for (let i = 0; i < 3; i++) this.tone({ f: f * (1 + i * 0.05), to: f * 1.25, t: t + i * 0.11, d: 0.08, v: 0.012, bus: B, rev: true }); }
      this.next += e; this.step++;
    }
  }
  fx(k: 'jump' | 'double' | 'land' | 'crystal' | 'special' | 'secret' | 'hurt' | 'power' | 'bounce' | 'stomp' | 'checkpoint' | 'portal' | 'locked' | 'win' | 'over' | 'click' | 'shatter' | 'shield' | 'boss' | 'pedestal' | 'step') {
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime + 0.005, arp = (ns: number[], gap: number, v = 0.16, d = 0.5, type: OscillatorType = 'sine') => ns.forEach((n, i) => { this.tone({ f: hz(n), t: t + i * gap, d, v, type, rev: true }); this.tone({ f: hz(n + 12), t: t + i * gap, d: d * 0.5, v: v * 0.3, rev: true }); });
    switch (k) {
      case 'jump': this.tone({ f: 330, to: 720, t, d: 0.17, v: 0.13, type: 'triangle' }); break; case 'double': this.tone({ f: 520, to: 1150, t, d: 0.2, v: 0.12, type: 'triangle', rev: true }); this.hiss(t, 0.2, 0.05, 3000); break;
      case 'land': this.tone({ f: 170, to: 70, t, d: 0.11, v: 0.16 }); this.hiss(t, 0.07, 0.05, 900, this.sfx, 'lowpass'); break; case 'step': this.hiss(t, 0.035, 0.03, 1400, this.sfx, 'bandpass'); break;
      case 'crystal': { this.combo = t - this.comboT < 1.6 ? Math.min(9, this.combo + 1) : 0; this.comboT = t; arp([deg(76, this.combo), deg(76, this.combo + 2)], 0.06, 0.13, 0.55); break; }
      case 'special': arp([76, 80, 83, 88, 92, 95], 0.07, 0.15, 0.9); break; case 'secret': arp([79, 78, 75, 69, 68, 76, 80, 84], 0.085, 0.11, 0.6, 'triangle'); break;
      case 'power': arp([64, 68, 71, 76, 80], 0.06, 0.14, 0.7, 'triangle'); this.hiss(t, 0.6, 0.05, 900, this.sfx, 'bandpass', 6000); break; case 'pedestal': arp([60, 67, 72, 76, 79, 84], 0.1, 0.17, 1.4); break;
      case 'bounce': this.tone({ f: 190, to: 780, t, d: 0.32, v: 0.2 }); this.tone({ f: 380, to: 1500, t: t + 0.03, d: 0.26, v: 0.05 }); break; case 'stomp': this.tone({ f: 520, to: 130, t, d: 0.16, v: 0.18, type: 'triangle' }); arp([84, 88], 0.06, 0.08, 0.3); break;
      case 'hurt': this.tone({ f: 460, to: 190, t, d: 0.3, v: 0.16, type: 'triangle' }); this.tone({ f: 330, to: 140, t: t + 0.07, d: 0.3, v: 0.1, type: 'triangle' }); break; case 'shield': this.hiss(t, 0.35, 0.12, 3500); arp([91, 86, 79], 0.05, 0.1, 0.5); break;
      case 'checkpoint': arp([72, 76, 79], 0.09, 0.13, 0.8); break; case 'portal': arp([67, 72, 76, 79, 84, 88], 0.08, 0.15, 1.2); this.hiss(t, 1.1, 0.07, 500, this.sfx, 'bandpass', 5000); break; case 'locked': arp([67, 63], 0.14, 0.12, 0.35, 'triangle'); break;
      case 'win': arp([72, 76, 79, 84, 79, 84, 88], 0.12, 0.18, 1.1); break; case 'over': arp([67, 64, 60, 55], 0.22, 0.14, 0.9, 'triangle'); break; case 'click': arp([84], 0, 0.09, 0.2); break;
      case 'shatter': this.hiss(t, 0.28, 0.13, 2600); arp([96, 91, 98], 0.03, 0.05, 0.25); break; case 'boss': this.tone({ f: 130, to: 60, t, d: 0.5, v: 0.3, type: 'triangle' }); arp([72, 79], 0.08, 0.12, 0.5); break;
    }
  }
}
export const audio = new AudioEngine();
