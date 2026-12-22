import type { ChapterId } from '../data/types.ts';
import type { Faktura } from './faktury.ts';
import { hz, type Path, type Put, type Synth } from './synth.ts';

/** Nuta: półtony od D i długość w miarach. null to pauza. */
type Nuta = [number | null, number];
/**
 * Miejsce rozdziału. Wspólny świat (dron, chór, puls, pozytywka) gra dalej, a miejsce dokłada stałe tło, własną melodię i dalekie odgłosy.
 * Każda melodia jest nasza i chowa w sobie motyw pozytywki: 7 3 6 1 0.
 */
export interface Miejsce {
  /** Mnożniki wspólnego podkładu. */ base: { low: number; choir: number; wind: number; whistle: number };
  /** Stałe źródła, które grają cały czas. */ bed(k: Kit): void;
  /** Reakcja na strach w domu, x: 0..1. */ mood(k: Kit, x: number, t: number): void;
  tune: Nuta[][]; /** Długość miary w s. */ beat: number; /** Chwiejność rytmu. */ sway: number;
  /** Początek frazy, która potrwa len s. */ phrase?(s: Synth, k: Kit, len: number, bar: number): void;
  play(s: Synth, k: Kit, semi: number, len: number, i: number, bar: number): void;
  far: ((s: Synth, k: Kit, pan: number) => void)[];
}
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Węzły jednego miejsca. Wchodzą powoli, a po zmianie miejsca gasną i znikają. */
export class Kit {
  readonly s: Synth; readonly ac: BaseAudioContext; readonly out: GainNode; readonly wet: GainNode; /** Tor instrumentu: radio albo echo. */ bus: AudioNode; /** Głośności, którymi steruje strach. */ readonly k: Record<string, GainNode> = {}; private src: AudioScheduledSourceNode[] = []; private far: AudioNode[] = [];
  constructor(s: Synth) { this.s = s; this.ac = s.ac; this.out = this.g(0); this.wet = this.g(1); this.bus = this.out; const t = s.ac.currentTime; this.out.gain.setValueAtTime(0, t); this.out.gain.setTargetAtTime(1, t, 0.9); this.out.connect(s.amb); this.out.connect(this.wet).connect(s.verb); this.wet.gain.value = 0.25; }
  g(v: number) { const n = this.ac.createGain(); n.gain.value = v; return n; }
  /** Nazwana głośność podpięta do wyjścia. */
  part(name: string, v: number, to: AudioNode = this.out) { const n = this.g(v); n.connect(to); this.k[name] = n; return n; }
  osc(type: OscillatorType, f: number, v: number, to: AudioNode) { const o = this.ac.createOscillator(), k = this.g(v); o.type = type; o.frequency.value = f; o.connect(k).connect(to); o.start(); this.src.push(o); return o; }
  /** Wolna fala na parametrze. */
  lfo(f: number, v: number, to: AudioParam) { const o = this.ac.createOscillator(), k = this.g(v); o.frequency.value = f; o.connect(k).connect(to); o.start(); this.src.push(o); }
  fil(type: BiquadFilterType, f: number, q: number, to: AudioNode, db = 0) { const n = this.ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = db; n.connect(to); return n; }
  noise(to: AudioNode, tex?: Faktura) { const n = this.ac.createBufferSource(); n.buffer = tex ? this.s.faktura(tex) : this.s.hush; n.loop = true; n.connect(to); n.start(0, tex ? 0 : Math.random() * 2.5); this.src.push(n); return n; }
  pan(v: number, to: AudioNode) { const p = this.ac.createStereoPanner(); p.pan.value = v; p.connect(to); return p; }
  /** Zapamiętuje węzły, które trzeba odłączyć ręcznie (pętla echa). */
  keep(...n: AudioNode[]) { this.far.push(...n); }
  to(name: string, v: number, t: number, tau = 1.4) { this.k[name].gain.setTargetAtTime(v, t, tau); }
  close() { const t = this.ac.currentTime; this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, 0.7); let left = this.src.length; for (const n of this.src) { n.onended = () => { n.disconnect(); if (!--left) for (const q of [this.out, this.wet, ...this.far]) q.disconnect(); }; n.stop(t + 6); } }
}

// ------------------------------------------------------------ instrumenty

/** Lira korbowa: dwie struny przez drewniane pudło, koło kręci się nierówno. slide: nuta, z której palec zjeżdża. */
function lira(s: Synth, k: Kit, m: number, o: Put, slide = m) {
  const ac = s.ac, t = s.now + (o.at ?? 0), a = ac.createOscillator(), b = ac.createOscillator(), lp = ac.createBiquadFilter(), p1 = ac.createBiquadFilter(), p2 = ac.createBiquadFilter(), hp = ac.createBiquadFilter();
  for (const [n, c] of [[a, -4], [b, 5]] as const) { n.type = 'sawtooth'; n.detune.value = c; n.frequency.setValueAtTime(hz(slide), t); n.frequency.setValueAtTime(hz(slide), t + 0.055); n.frequency.linearRampToValueAtTime(hz(m), t + 0.085); n.connect(hp); }
  hp.type = 'highpass'; hp.frequency.value = 260; p1.type = 'peaking'; p1.frequency.value = 940; p1.Q.value = 1.8; p1.gain.value = 9; p2.type = 'peaking'; p2.frequency.value = 2650; p2.Q.value = 2.6; p2.gain.value = 10; lp.type = 'lowpass'; lp.frequency.value = 4600; hp.connect(p1).connect(p2).connect(lp).connect(s.strip({ wet: 0.5, ...o, trem: [2.3, 0.28], to: k.out }, [a, b]));
}
const RADIO: Path = [[0, 1500], [1, 1200]];

// ------------------------------------------------------------ dalekie odgłosy

/** Pies za polem: dwa do czterech szczeknięć, czasem odpowiada mu drugi, jeszcze dalej. */
function pies(s: Synth, k: Kit, pan: number) {
  const bark = (at: number, f: number, v: number, p: number) => { s.speak([[0, f * 0.7], [0.18, f * 1.25], [1, f * 0.55]], ['a', 'o', 'u'], { at, len: 0.19, v, a: 0.012, breath: 0.4, pan: p, wet: 1, to: k.out }); s.speak([[0, f * 0.5], [1, f * 0.3]], ['o'], { at: at + 0.01, len: 0.15, v: v * 0.6, a: 0.012, breath: 0.3, pan: p, wet: 1, to: k.out }); };
  let t = 0; const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { bark(t, rnd(300, 330), 0.25, pan); t += i % 2 ? rnd(0.5, 0.8) : rnd(0.26, 0.32); } if (Math.random() < 0.6) for (let i = 0; i < 2; i++) bark(t + 0.7 + i * 0.36, rnd(440, 470), 0.12, -pan);
}
/** Puszczyk, którego nikt nie widział. */
function sowa(s: Synth, k: Kit, pan: number) { for (const [t, l, f] of [[0, 0.5, 392], [1.35, 0.16, 370], [1.6, 0.9, 398]]) s.osc({ at: t, len: l, v: 0.032, a: l * 0.3, hold: l * 0.3, f: [[0, f * 0.93], [0.3, f], [1, f * 0.9]], vib: [l > 0.6 ? 9 : 5, f * 0.02], pan, wet: 1, to: k.out }); }
/** Żuraw przy studni: drąg skrzypi, łańcuch dzwoni, wiadro uderza o cembrowinę. */
function studnia(s: Synth, k: Kit, pan: number) { s.creak(1.6, 0.075, pan, 0, 24, 0.75); for (let i = 0; i < 7; i++) s.ring([rnd(1500, 1900), rnd(2900, 3400)], { at: 0.5 + i * 0.19 + rnd(0, 0.06), len: 0.09, v: 0.024, a: 0.001, pan, wet: 1, to: k.out }); s.ring([212, 487, 871], { at: 2.1, len: 0.5, v: 0.07, a: 0.002, pan, wet: 1, to: k.out }); }

/** Winda, której nikt nie wzywał: stycznik, silnik, przystanek, drzwi. */
function winda(s: Synth, k: Kit, pan: number) {
  const up = Math.random() < 0.5 ? 1 : 0.8; s.ring([890, 1620], { len: 0.06, v: 0.04, a: 0.001, pan, wet: 0.8, to: k.out }); for (const [m, v] of [[1, 0.048], [2.01, 0.028], [5.97, 0.014]]) s.osc({ at: 0.1, len: 4.6, v, a: 0.5, hold: 3, type: 'sawtooth', f: [[0, 38 * m], [0.16, 74 * m * up], [0.85, 76 * m * up], [1, 30 * m]], lp: 620, pan, wet: 0.7, to: k.out });
  s.air({ at: 0.2, len: 4.3, v: 0.02, a: 0.8, hold: 2.6, f: [[0, 500], [0.2, 900], [1, 450]], q: 3, trem: [11, 0.5], pan, wet: 0.7, to: k.out }); s.knock(4.65, 0.09, pan, 1); s.ring([1180, 1790], { at: 5, len: 0.9, v: 0.022, a: 0.002, pan, wet: 1, to: k.out }); s.air({ at: 5.2, len: 0.9, v: 0.03, a: 0.2, f: [[0, 700], [1, 1500]], q: 2, trem: [31, 0.5], pan, wet: 0.7, to: k.out }); s.knock(6.1, 0.07, pan, 1);
}
/** Rury: ktoś spuszcza wodę, a na końcu pion uderza w ścianę. */
function rury(s: Synth, k: Kit, pan: number) { for (const [f, q, v] of [[330, 7, 0.026], [790, 9, 0.016], [1650, 6, 0.01]]) s.air({ len: 4.2, v, a: 0.35, hold: 2.1, f: [[0, f * 0.8], [0.15, f * 1.1], [1, f * 0.7]], q, trem: [7.3, 0.35], pan, wet: 0.6, to: k.out }); s.bubbles(9, 0.02, 2.2, 1.6); for (const [t, v] of [[3.9, 0.07], [4.06, 0.045], [4.25, 0.025]]) s.ring([174, 431, 912], { at: t, len: 0.5, v, a: 0.002, pan, wet: 0.9, to: k.out }); }
/** Pukanie w kaloryfer. Po chwili ktoś odpukuje, piętro niżej. */
function kaloryfer(s: Synth, k: Kit, pan: number) { const hit = (t: number, f: number, v: number, p: number) => s.ring([f, f * 2.41, f * 4.17], { at: t, len: 0.62, v, a: 0.001, pan: p, wet: 1, to: k.out }); for (const t of [0, 0.24, 0.72]) hit(t, 263, 0.05, pan); for (const t of [2, 2.24, 2.72]) hit(t, 197, 0.03, -pan); }
/** Sąsiad z góry upuszcza kulkę. Zawsze sąsiad, zawsze kulkę. */
function kulka(s: Synth, k: Kit, pan: number) { let t = 0, gap = 0.42, v = 0.17; for (let i = 0; i < 12; i++) { s.ring([540, 1130], { at: t, len: 0.07, v, a: 0.001, pan: pan + i * 0.03, wet: 0.7, to: k.out }); s.sub(130, 90, 0.05, v * 0.8, t); t += gap; gap *= 0.76; v *= 0.86; } s.air({ at: t, len: 1.1, v: 0.018, a: 0.1, f: [[0, 420], [1, 260]], q: 4, trem: [19, 0.7], pan: [[0, pan], [1, pan > 0 ? 1 : -1]], wet: 0.6, to: k.out }); }
/** Świetlówka gaśnie, stuka starterem i wraca. */
function starter(s: Synth, k: Kit, pan: number) { const g = k.k.lampa.gain, t = s.now; let q = t; for (const [off, on] of [[0.12, 0.07], [0.3, 0.05], [0.55, 9]]) { g.setTargetAtTime(0, q, 0.006); q += off; g.setTargetAtTime(1, q, 0.004); s.ring([2380, 3710], { at: q - t, len: 0.08, v: 0.07, a: 0.001, pan, wet: 0.7, to: k.out }); q += on; } }

/** Samochód na obwodnicy: przejeżdża z boku na bok i nikogo nie pozdrawia. */
function auto(s: Synth, k: Kit, pan: number) { const d = pan > 0 ? -1 : 1, big = Math.random() < 0.35, len = big ? 5.2 : 3.6, way: Path = [[0, -0.95 * d], [0.5, 0], [1, 0.95 * d]]; s.air({ len, v: big ? 0.12 : 0.092, a: len * 0.4, hold: len * 0.22, f: [[0, 420], [0.47, big ? 760 : 1050], [1, 300]], q: 0.7, pan: way, wet: 0.4, to: k.out }); for (const m of big ? [1, 1.51] : [1.6]) s.osc({ len, v: 0.05, a: len * 0.4, hold: len * 0.22, type: 'sawtooth', f: [[0, 71 * m], [0.42, 70 * m], [0.6, 62 * m], [1, 60 * m]], lp: 380, trem: [big ? 13 : 21, 0.3], pan: way, wet: 0.4, to: k.out }); }
/** Szlaban: trzy piknięcia i silniczek. Nikt nie wjechał. */
function szlaban(s: Synth, k: Kit, pan: number) { for (let i = 0; i < 3; i++) s.osc({ at: i * 0.42, len: 0.2, v: 0.02, a: 0.004, hold: 0.12, type: 'square', f: 1244, lp: 2200, pan, wet: 0.9, to: k.out }); s.osc({ at: 1.4, len: 2, v: 0.035, a: 0.15, hold: 1.4, type: 'sawtooth', f: [[0, 118], [0.12, 164], [0.9, 160], [1, 92]], lp: 900, q: 5, pan, wet: 0.8, to: k.out }); s.knock(3.4, 0.06, pan, 1); }
/** Alarm w aucie trzy ulice dalej. Milknie sam, bo wszyscy śpią. */
function alarm(s: Synth, k: Kit, pan: number) { for (let i = 0; i < 9; i++) s.osc({ at: i * 0.31, len: 0.3, v: 0.022, a: 0.02, hold: 0.2, type: 'triangle', f: i % 2 ? 698 : 932, pan, wet: 1, to: k.out }); }
/** Pompa ciepła wstaje: przekaźnik, rozruch, buczenie. */
function pompa(s: Synth, k: Kit, pan: number) { s.ring([1430, 2610], { len: 0.05, v: 0.045, a: 0.001, pan, wet: 0.6, to: k.out }); for (const m of [1, 2.02, 3]) s.osc({ at: 0.08, len: 5.5, v: 0.05 / m, a: 1.2, hold: 2.4, type: 'triangle', f: [[0, 41 * m], [0.25, 87 * m], [0.8, 88 * m], [1, 36 * m]], pan, trem: [6.7, 0.25], wet: 0.4, to: k.out }); s.air({ at: 0.3, len: 5, v: 0.028, a: 1.4, hold: 2, f: 520, q: 1, pan, wet: 0.4, to: k.out }); }

// ------------------------------------------------------------ trzy miejsca

export const MIEJSCA: Record<ChapterId, Miejsce> = {
  /** Wieś: lira korbowa, chłodny wiatr nad polem, świerszcze, które milkną ze strachu, i daleki pies. */
  wies: {
    base: { low: 0.8, choir: 1, wind: 1.25, whistle: 1.25 }, beat: 0.3, sway: 0.05,
    bed(k) {
      k.noise(k.fil('highpass', 3200, 0.7, k.part('swierszcze', 0.085)), 'swierszcze');
      const pole = k.part('pole', 0.055), low = k.fil('bandpass', 210, 0.6, pole), trawa = k.g(0.12), hi = k.fil('bandpass', 2900, 0.7, trawa); trawa.connect(k.pan(0.4, pole)); k.noise(low); k.noise(hi); k.lfo(0.071, 90, low.frequency); k.lfo(0.113, 0.09, trawa.gain); k.lfo(0.052, 700, hi.frequency);
    },
    mood(k, x, t) { k.to('swierszcze', 0.085 * Math.max(0, 1 - x * 1.7) ** 1.5, t, x > 0.3 ? 0.4 : 3); k.to('pole', 0.055 + 0.035 * x, t); },
    tune: [
      [[7, 3], [8, 1], [7, 1], [6, 1], [3, 4], [1, 1], [3, 1]],
      [[0, 2], [1, 1], [3, 3], [6, 1], [8, 2], [7, 4]],
      [[11, 3], [8, 1], [7, 2], [6, 1], [8, 1], [7, 1], [3, 4]],
      [[7, 1], [3, 2], [6, 2], [1, 2], [0, 5]],
    ],
    // burdon: kwinta, która kręci się przez całą frazę i zachodzi na następną
    phrase(s, k, len, bar) { for (const [m, v] of [[38, 0.019], [45, 0.015], [50, 0.011]]) lira(s, k, m, { len: len + 1.6, v: v * (bar % 4 === 0 ? 0.8 : 1), a: 0.7, hold: len - 0.6, pan: -0.15, wet: 0.3 }); },
    play(s, k, semi, len, i, bar) {
      const m = 62 + semi - (s.tension > 0.6 && bar % 4 > 1 ? 12 : 0), long = len > 0.55; lira(s, k, m, { len: len + 0.12, v: 0.03, a: 0.035, hold: len * 0.7, pan: 0.12, wet: 0.5 }, long && Math.random() < 0.6 ? m + (semi === 0 || semi === 7 ? 1 : 2) : m);
      if (!i || (long && Math.random() < 0.5)) for (const t of [0, 0.09]) s.osc({ at: t, len: 0.1, v: 0.02, a: 0.004, type: 'sawtooth', f: hz(50), lp: 2400, q: 8, pan: -0.1, wet: 0.3, to: k.out }); // warkot mostka przy szarpnięciu korbą
    },
    far: [pies, pies, sowa, studnia],
  },
  /** Wielka płyta: jarzeniówka, piony, winda i radio za ścianą, które ledwo trzyma stację. */
  plyta: {
    base: { low: 0.95, choir: 1, wind: 0.35, whistle: 0.35 }, beat: 0.4, sway: 0.015,
    bed(k) {
      const lampa = k.part('lampa', 1, k.part('brzek', 0.06)), buzz = k.fil('bandpass', 1500, 0.6, lampa); k.osc('sawtooth', 100, 0.5, buzz); k.osc('sawtooth', 100.13, 0.35, buzz); k.osc('sine', 100, 0.32, lampa); k.osc('sine', 50, 0.3, lampa); const syk = k.g(0.1); syk.connect(lampa); k.noise(k.fil('bandpass', 6800, 1.6, syk)); k.lfo(100, 0.1, syk.gain); k.lfo(0.19, 0.12, lampa.gain);
      const pion = k.part('pion', 0.05), a = k.fil('bandpass', 240, 9, k.pan(-0.6, pion)), b = k.fil('bandpass', 610, 14, k.pan(-0.4, pion)); k.noise(a); k.noise(b); k.lfo(0.047, 30, a.frequency); k.lfo(0.063, 0.035, pion.gain);
      // radio: przester, mały głośnik i ściana
      const inp = k.g(1), sat = k.ac.createWaveShaper(), c = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; c[i] = Math.tanh(x * 7 + 0.4) - Math.tanh(0.4); } sat.curve = c; const wall = k.fil('lowpass', 1250, 0.8, k.pan(0.55, k.part('radio', 0.045))); inp.connect(sat); sat.connect(k.fil('bandpass', 640, 0.7, wall)); k.bus = inp; k.keep(inp, sat);
    },
    mood(k, x, t) { k.to('brzek', 0.06 + 0.035 * x, t); k.to('radio', 0.045 * (1 - 0.55 * x), t); k.to('pion', 0.05 + 0.05 * x, t); },
    tune: [
      [[3, 1], [6, 1], [7, 2], [8, 1], [7, 1], [3, 2]],
      [[1, 1], [3, 1], [1, 1], [-1, 1], [0, 3], [null, 1]],
      [[12, 2], [11, 1], [8, 1], [6, 1], [8, 1], [7, 2]],
      [[7, 1.5], [3, 0.5], [6, 1], [1, 1], [0, 3], [null, 1]],
    ],
    // szum stacji, bas na raz i akord na dwa, a na początku audycji ktoś kręci gałką
    phrase(s, k, len, bar) {
      s.air({ len: len + 0.3, v: 0.05, a: 0.2, hold: len - 0.3, f: 900, q: 0.4, wet: 0, to: k.bus }); if (bar % 4 === 0) { s.osc({ len: 0.75, v: 0.12, a: 0.05, hold: 0.4, f: [[0, 2100], [0.5, 340], [0.8, 900], [1, 240]], wet: 0, to: k.bus }); s.air({ len: 0.7, v: 0.2, a: 0.02, hold: 0.3, f: [[0, 600], [1, 1800]], q: 1, wet: 0, to: k.bus }); }
      const b = len / 8, root = [38, 37, 43, 38][bar % 4]; for (let i = 0; i < 8; i++) if (i % 2 === 0) s.osc({ at: i * b, len: b * 0.9, v: 0.16, a: 0.01, type: 'triangle', f: hz(root + 12 + (i % 4 ? 7 : 0)), wet: 0, to: k.bus }); else for (const q of [15, 18]) s.osc({ at: i * b, len: b * 0.5, v: 0.05, a: 0.01, type: 'square', f: hz(root + 12 + q), lp: 1400, wet: 0, to: k.bus });
      if (bar % 4 === 3) s.air({ at: len - 0.1, len: 0.5, v: 0.3, rev: true, f: [[0, 700], [1, 2200]], q: 0.8, wet: 0, to: k.bus });
    },
    play(s, k, semi, len) { const f = hz(74 + semi) * 2 ** (rnd(-14, 6) / 1200); s.osc({ len: len * 1.02, v: 0.15, a: 0.03, hold: len * 0.6, type: 'square', f: [[0, f * 0.985], [0.12, f], [1, f * 0.995]], lp: RADIO, vib: [5.7, f * 0.007], wet: 0, to: k.bus }); s.osc({ len: len, v: 0.07, a: 0.04, hold: len * 0.5, type: 'sawtooth', f: f / 2, lp: 900, wet: 0, to: k.bus }); },
    far: [winda, winda, rury, kaloryfer, kulka, starter, starter],
  },
  /** Ziemia obiecana: transformator, obwodnica, wentylacja i syntezator równy jak rata. */
  ziemia: {
    base: { low: 0.7, choir: 0.9, wind: 0.4, whistle: 0.2 }, beat: 0.23, sway: 0,
    bed(k) {
      const trafo = k.part('trafo', 0.05), cut = k.fil('lowpass', 430, 0.7, k.pan(-0.35, trafo)); k.osc('sawtooth', 100, 0.42, cut); k.osc('sawtooth', 100.21, 0.36, cut); k.osc('triangle', 200.3, 0.2, cut); k.osc('sine', 50, 0.5, cut);
      const droga = k.part('droga', 0.05), low = k.fil('bandpass', 170, 0.5, droga), hi = k.fil('bandpass', 760, 0.6, k.g(0.35)); hi.connect(k.pan(0.3, droga)); k.noise(low); k.noise(hi); k.lfo(0.087, 0.02, droga.gain); k.lfo(0.039, 180, hi.frequency);
      const went = k.part('went', 0.03), lop = k.g(0.6); lop.connect(k.pan(0.6, went)); k.noise(k.fil('bandpass', 520, 1.3, lop)); k.osc('triangle', 117.4, 0.22, lop); k.lfo(5.1, 0.32, lop.gain);
      // zimny akord, który się nie rozwiązuje: D, A, es
      const pad = k.part('pad', 0.02), f = k.fil('lowpass', 620, 5, pad); for (const [m, v] of [[50, 0.4], [57, 0.3], [63, 0.14]]) { k.osc('sawtooth', hz(m) * 1.002, v, f); k.osc('sawtooth', hz(m) * 0.997, v, f); } k.lfo(0.033, 330, f.frequency); k.lfo(0.058, 0.014, pad.gain);
      // echo między pustymi blokami: raz z lewej, raz z prawej
      const inp = k.g(1), l = k.ac.createDelay(1), r = k.ac.createDelay(1), back = k.g(0.42), tone = k.fil('lowpass', 1500, 0.5, l), pl = k.pan(-0.7, k.out), pr = k.pan(0.7, k.out), e = k.g(0.5); l.delayTime.value = 0.345; r.delayTime.value = 0.345; inp.connect(k.out); inp.connect(e).connect(tone); l.connect(pl); l.connect(r); r.connect(pr); r.connect(back).connect(tone); k.bus = inp; k.keep(inp, e, tone, l, r, back, pl, pr);
    },
    mood(k, x, t) { k.to('trafo', 0.05 + 0.04 * x, t); k.to('pad', 0.02 + 0.035 * x, t); k.to('went', 0.03 + 0.02 * x, t); k.to('droga', 0.05 * (1 - 0.4 * x), t); },
    tune: [
      [[0, 1], [7, 1], [6, 1], [3, 1], [12, 1], [7, 1], [6, 1], [1, 1]],
      [[0, 1], [8, 1], [7, 1], [3, 1], [11, 1], [8, 1], [3, 1], [1, 1]],
      [[0, 1], [7, 1], [6, 1], [3, 1], [13, 1], [7, 1], [6, 1], [1, 1]],
      [[-1, 1], [6, 1], [3, 1], [8, 1], [6, 1], [11, 1], [3, 1], [6, 1]],
      [[0, 1], [7, 1], [6, 1], [3, 1], [12, 1], [7, 1], [6, 1], [1, 1]],
      [[-4, 1], [3, 1], [7, 1], [8, 1], [11, 1], [8, 1], [7, 1], [3, 1]],
      [[-1, 1], [6, 1], [3, 1], [8, 1], [6, 1], [1, 1], [3, 1], [-1, 1]],
      [[0, 1], [7, 1], [3, 1], [6, 1], [1, 1], [0, 1], [null, 2]],
    ],
    // wysoki, szklany głos: po jednej nucie na takt, najpierw motyw, potem jego cień
    phrase(s, k, len, bar) { const m = 74 + [7, 3, 6, 1, 8, 7, 3, 0][bar % 8]; s.osc({ at: len * 0.02, len: len * 1.2, v: 0.02, a: len * 0.35, hold: len * 0.25, f: [[0, hz(m) * 0.997], [0.4, hz(m)], [1, hz(m) * 0.985]], vib: [4.1, 3], pan: -0.2, wet: 1, to: k.bus }); s.osc({ len: len * 0.9, v: 0.05, a: 0.02, hold: len * 0.2, type: 'triangle', f: hz(38 + [0, 0, 0, -1, 0, -4, -1, 0][bar % 8]), wet: 0.1, to: k.out }); },
    play(s, k, semi, _len, i) { const f = hz(62 + semi); s.osc({ len: 0.5, v: i % 4 ? 0.036 : 0.052, a: 0.003, type: 'sawtooth', f, lp: [[0, 2400 + 1500 * s.tension], [0.22, 950], [1, 260]], q: 8, pan: i % 2 ? 0.2 : -0.2, wet: 0.2, to: k.bus }); s.osc({ len: 0.35, v: 0.02, a: 0.003, type: 'square', f: f * 2.004, lp: [[0, 2400], [1, 300]], q: 4, wet: 0.2, to: k.bus }); },
    far: [auto, auto, auto, szlaban, alarm, pompa],
  },
};
