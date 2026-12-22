import type { FxId } from '../data/types.ts';

/** Cały dźwięk powstaje w przeglądarce: bez próbek i bez plików. */
export class Audio {
  private ac: AudioContext | null = null;
  private out!: GainNode; private music!: GainNode; private verb!: ConvolverNode; private noise!: AudioBuffer;
  private timer = 0; private next = 0; private beat = 0; private motif: number[] = [];
  muted = false; tension = 0;

  /** Wołać z obsługi kliknięcia. */
  start() {
    if (this.ac) { void this.ac.resume(); return; }
    try {
      const ac = this.ac = new AudioContext();
      this.out = ac.createGain(); this.out.gain.value = this.muted ? 0 : 0.8;
      const comp = ac.createDynamicsCompressor(); this.out.connect(comp).connect(ac.destination);
      this.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ir = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; }
      this.verb = ac.createConvolver(); this.verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.32; this.verb.connect(vg).connect(this.out);
      this.music = ac.createGain(); this.music.gain.value = 0.34; this.music.connect(this.out); this.music.connect(this.verb);
      this.next = ac.currentTime + 0.2;
      this.timer = window.setInterval(() => this.schedule(), 90);
    } catch { this.ac = null; }
  }
  setMuted(m: boolean) { this.muted = m; if (this.ac) this.out.gain.setTargetAtTime(m ? 0 : 0.8, this.ac.currentTime, 0.05); }
  sleep(hidden: boolean) { if (this.ac) void (hidden ? this.ac.suspend() : this.ac.resume()); }
  stop() { clearInterval(this.timer); }

  // ------------------------------------------------------------ muzyka

  /** Skala z podwyższonym czwartym stopniem, krok oberkowy na trzy. Motyw losuje się co osiem taktów. */
  private schedule() {
    const ac = this.ac!; if (ac.state !== 'running') { this.next = ac.currentTime + 0.1; return; }
    const S = [0, 2, 3, 6, 7, 9, 10, 12, 14, 15];
    while (this.next < ac.currentTime + 0.3) {
      const eighth = 0.27 - this.tension * 0.07, i = this.beat, bar = Math.floor(i / 6), pos = i % 6;
      if (i % 48 === 0) { let k = 3 + Math.floor(Math.random() * 3); this.motif = Array.from({ length: 12 }, () => { k = Math.max(0, Math.min(9, k + Math.floor(Math.random() * 5) - 2)); return Math.random() < 0.3 ? -1 : k; }); }
      const root = [50, 50, 48, 50, 55, 50, 48, 45][bar % 8];
      if (pos === 0) this.pluck(root - 12, this.next, 0.5, 1.6, 'triangle');
      if (pos === 2 || pos === 4) this.pluck(root + (pos === 2 ? 7 : 12), this.next, 0.13, 0.5, 'triangle');
      const n = this.motif[i % 12];
      if (n >= 0 && bar % 8 > 1) this.pluck(62 + S[n], this.next + (Math.random() * 0.012), 0.2, 0.9, 'sawtooth');
      if (bar % 4 === 0 && pos === 0) this.drone(root, this.next, eighth * 24);
      if (this.tension > 0.45 && pos % 2 === 0) this.thud(this.next, 0.16 * this.tension);
      this.next += eighth * (pos % 2 ? 0.94 : 1.06); this.beat++;
    }
  }
  private hz(m: number) { return 440 * 2 ** ((m - 69) / 12); }
  private pluck(m: number, t: number, v: number, len: number, type: OscillatorType) {
    const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = type; o.frequency.value = this.hz(m); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(this.hz(m) * 6, t); f.frequency.exponentialRampToValueAtTime(this.hz(m) * 1.2, t + len * 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(f).connect(g).connect(this.music); o.start(t); o.stop(t + len + 0.05);
  }
  private drone(m: number, t: number, len: number) {
    const ac = this.ac!, g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420 + this.tension * 700;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + len * 0.3); g.gain.linearRampToValueAtTime(0, t + len * 1.1);
    for (const [k, det] of [[0, -6], [0, 7], [7, 3]]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.hz(m + k); o.detune.value = det; o.connect(f); o.start(t); o.stop(t + len * 1.15); }
    f.connect(g).connect(this.music);
  }
  private thud(t: number, v: number) { this.sweep(110, 42, 0.16, v, 'sine', t); }

  // ------------------------------------------------------------ efekty

  private sweep(a: number, b: number, len: number, v: number, type: OscillatorType = 'sine', at?: number, vib = 0) {
    const ac = this.ac!, t = at ?? ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + len);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 7; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + len); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, len * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(g); g.connect(this.out); g.connect(this.verb); o.start(t); o.stop(t + len + 0.03);
  }
  private hiss(len: number, v: number, f0: number, f1: number, q = 1, type: BiquadFilterType = 'bandpass', delay = 0) {
    const ac = this.ac!, t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.04, len * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(f).connect(g); g.connect(this.out); g.connect(this.verb); s.start(t, Math.random()); s.stop(t + len + 0.03);
  }
  private voice(f: number, len: number, v: number, vowel: [number, number], delay = 0, drop = 0.7) {
    const ac = this.ac!, t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.9, t); o.frequency.linearRampToValueAtTime(f, t + len * 0.15); o.frequency.exponentialRampToValueAtTime(f * drop, t + len);
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 8; lg.gain.value = f * 0.03; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    for (const fr of vowel) { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = 7; o.connect(b).connect(g); }
    g.connect(this.out); g.connect(this.verb); o.start(t); o.stop(t + len + 0.03);
  }
  private at(d: number) { return this.ac!.currentTime + d; }

  click() { if (this.ac) this.sweep(620, 440, 0.06, 0.1, 'triangle'); }
  nope() { if (this.ac) { this.sweep(170, 120, 0.12, 0.16, 'square'); } }
  place() { if (this.ac) { this.hiss(0.35, 0.16, 500, 2400); this.sweep(200, 520, 0.28, 0.16, 'triangle'); } }
  scream(seed: number) { if (this.ac) this.voice(330 + (seed % 7) * 62, 0.75, 0.5, seed % 2 ? [850, 1300] : [680, 1150], 0, 0.62); }
  gasp() { if (this.ac) this.hiss(0.16, 0.09, 900, 2100, 3); }
  door() { if (this.ac) { this.hiss(0.14, 0.3, 300, 90, 1, 'lowpass'); this.sweep(130, 60, 0.18, 0.3); } }
  light() { if (this.ac) this.sweep(1500, 900, 0.04, 0.07, 'square'); }
  chime() { if (this.ac) [74, 77, 81, 86, 89].forEach((m, i) => this.sweep(this.hz(m), this.hz(m), 0.9, 0.15, 'triangle', this.at(i * 0.09))); }
  banish() { if (this.ac) { this.hiss(1.1, 0.24, 3200, 300); this.sweep(700, 90, 0.9, 0.2, 'triangle'); } }
  bell() { if (this.ac) for (const [k, v] of [[1, 0.2], [2.76, 0.09], [5.4, 0.05]]) this.sweep(196 * k, 195 * k, 2.2, v); }
  rooster() { if (this.ac) { this.voice(520, 0.2, 0.5, [900, 1700], 0, 1.1); this.voice(640, 0.2, 0.5, [900, 1700], 0.24, 1.1); this.voice(760, 0.26, 0.55, [950, 1800], 0.48, 1.1); this.voice(880, 1.1, 0.6, [900, 1700], 0.78, 0.6); } }

  fx(id: FxId) {
    if (!this.ac) return;
    const r = Math.random();
    switch (id) {
      case 'giggle': for (let i = 0; i < 6; i++) this.voice(620 + r * 80 - i * 22, 0.1, 0.32, [950, 1900], i * 0.12, 0.85); break;
      case 'grab': this.hiss(0.12, 0.4, 700, 160, 1, 'lowpass'); this.sweep(150, 60, 0.2, 0.4); break;
      case 'sack': for (let i = 0; i < 5; i++) this.sweep(2300 + Math.random() * 1500, 2000, 0.12, 0.06, 'triangle', this.at(i * 0.07)); break;
      case 'boo': this.voice(190, 0.9, 0.9, [420, 800], 0, 0.6); this.sweep(90, 34, 0.7, 0.6); break;
      case 'drip': for (let i = 0; i < 4; i++) this.sweep(720 + Math.random() * 300, 1500, 0.07, 0.2, 'sine', this.at(i * 0.34)); break;
      case 'steps': for (let i = 0; i < 6; i++) this.hiss(0.12, 0.26, 900, 260, 1, 'lowpass', i * 0.22); break;
      case 'hand': this.hiss(0.6, 0.35, 1600, 200); this.sweep(240, 70, 0.5, 0.3, 'sawtooth'); break;
      case 'flood': this.hiss(2.6, 0.5, 300, 1500, 0.6, 'lowpass'); this.sweep(70, 44, 1.6, 0.4); break;
      case 'flicker': for (let i = 0; i < 4; i++) this.hiss(0.05, 0.22, 5200, 3800, 4, 'bandpass', i * 0.13); break;
      case 'wisp': [81, 84, 88, 91].forEach((m, i) => this.sweep(this.hz(m), this.hz(m + 1), 0.35, 0.1, 'sine', this.at(i * 0.1), 12)); break;
      case 'spark': case 'blackout': this.hiss(0.4, 0.5, 6500, 1200, 2); this.sweep(110, 30, 0.8, 0.4, 'sawtooth'); break;
      case 'scratch': for (let i = 0; i < 5; i++) this.hiss(0.13, 0.22, 2400, 1300, 6, 'bandpass', i * 0.15); break;
      case 'plates': for (let i = 0; i < 7; i++) { const f = 1700 + Math.random() * 2600; this.sweep(f, f * 0.96, 0.24, 0.13, 'triangle', this.at(i * 0.08 + Math.random() * 0.05)); this.hiss(0.09, 0.14, 5000, 3000, 2, 'bandpass', i * 0.09); } break;
      case 'shift': this.hiss(0.9, 0.42, 190, 330, 5); this.sweep(80, 58, 0.8, 0.4, 'sawtooth'); break;
      case 'feathers': for (let i = 0; i < 9; i++) this.hiss(0.09, 0.26, 1300, 500, 1, 'bandpass', i * 0.09); for (let i = 0; i < 4; i++) this.voice(480 + r * 90, 0.12, 0.5, [1000, 1900], i * 0.2, 1.3); break;
      case 'heavy': this.sweep(74, 50, 1.4, 0.5, 'sine'); this.hiss(1.3, 0.12, 260, 130, 1, 'lowpass'); break;
      case 'dream': [76, 82, 79, 85].forEach((m, i) => this.sweep(this.hz(m), this.hz(m), 1.2, 0.08, 'sine', this.at(i * 0.15), 6)); break;
      case 'face': this.sweep(1200, 1180, 0.9, 0.1, 'sine'); this.sweep(1273, 1290, 0.9, 0.1, 'sine'); break;
      case 'nightmare': this.voice(150, 1.5, 0.8, [500, 900], 0, 0.5); this.sweep(420, 60, 1.3, 0.24, 'sawtooth'); this.sweep(446, 64, 1.3, 0.2, 'sawtooth'); break;
      case 'voice': this.voice(300, 0.4, 0.5, [700, 1150], 0, 1.1); this.voice(350, 0.6, 0.5, [450, 850], 0.45, 0.8); break;
      case 'lullaby': [69, 72, 75, 72, 68, 69].forEach((m, i) => this.voice(this.hz(m), 0.36, 0.36, [480, 900], i * 0.3, 1)); break;
      case 'swap': this.sweep(300, 1300, 0.25, 0.2, 'triangle'); this.sweep(1300, 280, 0.3, 0.2, 'triangle', this.at(0.24)); break;
      case 'shriek': this.voice(760, 1.2, 0.95, [1100, 2400], 0, 0.75); this.voice(803, 1.2, 0.6, [1200, 2600], 0.02, 0.7); break;
      case 'knock': for (let i = 0; i < 3; i++) { this.sweep(170, 80, 0.12, 0.6, 'sine', this.at(i * 0.32)); this.hiss(0.05, 0.25, 700, 300, 1, 'lowpass', i * 0.32); } break;
      case 'slam': this.hiss(0.24, 0.7, 600, 90, 1, 'lowpass'); this.sweep(120, 36, 0.4, 0.7); this.sweep(1500, 1380, 0.09, 0.14, 'square', this.at(0.2)); break;
      case 'cold': this.hiss(1.6, 0.2, 5200, 8200, 5); this.sweep(520, 380, 1.3, 0.08, 'sine', undefined, 9); break;
      case 'quake': this.hiss(1.9, 0.8, 130, 60, 1, 'lowpass'); this.sweep(48, 28, 1.9, 0.8); break;
      case 'draft': this.hiss(1.2, 0.3, 380, 1300, 4); break;
      case 'fog': this.hiss(2, 0.16, 500, 260, 2); this.sweep(98, 92, 1.8, 0.2, 'triangle'); break;
      case 'thunder': case 'storm': this.hiss(0.14, 0.8, 7000, 1500, 0.6, 'lowpass'); this.hiss(2.3, 0.8, 420, 60, 0.8, 'lowpass', 0.08); if (id === 'storm') this.hiss(2.8, 0.26, 3000, 1800, 0.5); break;
      case 'wings': for (let i = 0; i < 5; i++) this.hiss(0.14, 0.34, 700, 240, 1, 'bandpass', i * 0.16); break;
      case 'screech': this.voice(1050, 0.7, 0.8, [1800, 3100], 0, 0.6); this.hiss(0.6, 0.2, 3600, 1700, 3); break;
      case 'shadow': this.sweep(62, 48, 1.2, 0.5, 'sawtooth'); this.hiss(0.9, 0.14, 1800, 500, 3); break;
      case 'soul': this.voice(120, 1.9, 0.9, [600, 1050], 0, 0.55); this.voice(840, 1.7, 0.6, [1500, 2800], 0.12, 0.5); this.sweep(50, 25, 1.8, 0.7); break;
    }
  }
}
