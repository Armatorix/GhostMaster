import type { FxId } from '../data/types.ts';
import type { Path, Put, Synth, Vowel } from './synth.ts';

/** Głos demona: jak każdy dźwięk, a do tego oddech i drżenie. */
type Glos = Put & { breath?: number; vib?: [number, number] };
const rnd = (a: number, b: number) => a + Math.random() * (b - a), razy = (p: Path, k: number): Path => (typeof p === 'number' ? p * k : p.map(([u, v]): [number, number] => [u, v * k]));

// ------------------------------------------------------------ cztery głosy

/** Marzanna: wysoko, prawie bez krtani, z lodowym alikwotem nad głową. */
function zimna(s: Synth, f: Path, w: Vowel[], o: Glos) { s.speak(f, w, { breath: 0.38, vib: [3.7, 6], wet: 0.95, ...o }); s.osc({ ...o, v: o.v * 0.3, f: razy(f, 3.02), vib: [3.7, 14], wet: 1 }); }
/** Bazyliszek: kogucie gardło, które terkocze, i ten sam głos oktawę niżej, z węża. */
function gardlo(s: Synth, f: Path, w: Vowel[], o: Glos) { s.speak(f, w, { breath: 0.3, vib: [14, 16], trem: [29, 0.85], wet: 0.6, ...o }); s.speak(razy(f, 0.5), w, { ...o, v: o.v * 0.7, rough: true, breath: 0.25, trem: [29, 0.6], wet: 0.4 }); }
/** Boruta: szlachecki baryton z chrypą i podgłosem spod ziemi. */
function baryton(s: Synth, f: Path, w: Vowel[], o: Glos) { s.speak(f, w, { rough: true, breath: 0.16, vib: [5, 3], wet: 0.6, ...o }); s.speak(razy(f, 2.01), w, { ...o, v: o.v * 0.5, breath: 0.22, vib: [5, 6], wet: 0.8 }); s.speak(razy(f, 0.5), w, { ...o, v: o.v * 0.6, rough: true, breath: 0.05, wet: 0.5 }); }
/** Leszy: głos z pnia. Nisko, powoli, z trzaskiem włókien. */
function pien(s: Synth, f: Path, w: Vowel[], o: Glos) { s.speak(f, w, { rough: true, breath: 0.1, vib: [2.3, 2], trem: [8.7, 0.45], wet: 0.7, ...o }); s.osc({ ...o, v: o.v * 0.9, type: 'triangle', f: razy(f, 1.005), wet: 0.5 }); }

// ------------------------------------------------------------ rekwizyty

/** Lód na stawie pęka: trzask, a po tafli leci wysoki ton, który spada. k: wielkość tafli. */
function lod(s: Synth, at: number, v: number, pan: Path, k = 1) { s.air({ at, len: 0.05, v: v * 1.5, a: 0.001, type: 'highpass', f: 2200, pan, wet: 0.5 }); for (const m of [1, 1.43]) s.osc({ at: at + 0.004 * m, len: 0.42 * k, v: v / m, a: 0.002, f: [[0, 5200 * m], [0.09, 1650 * m], [0.3, 520 * m], [1, 130 * m]], pan, wet: 1 }); s.sub(140 / k, 44, 0.24 * k, v * 1.3, at, 0.5); }
/** Stado w galopie: każdy koń na swoim torze, z lewej na prawą. Zbliża się, jaśnieje i ucieka. Pierwsze cztery idą równym krokiem, dzięki temu słychać galop, a nie grzmot. */
function stado(s: Synth, at: number, n: number, v: number, len: number) { for (let i = 0; i < n; i++) { const q = i / Math.max(1, n - 1), l = len * rnd(0.92, 1.06), wide = 1 - 0.25 * q; s.air({ at: at + i * 0.13, len: l, v: v * (i > 3 ? 0.35 : i ? 0.62 : 1.3), a: l * 0.4, hold: l * 0.12, tex: 'galop', from: i < 4 ? i * 0.133 + rnd(0, 0.03) : rnd(0, 1.8), rate: [[0, 1.05], [0.42, 1.03], [0.62, 0.95], [1, 0.93]], type: 'lowpass', f: [[0, 260], [0.42, 3400], [0.6, 2800], [1, 380]], pan: [[0, -wide], [0.4, -0.45 + 0.2 * q], [0.58, 0.4], [1, wide]], wet: 0.2 }); } }
/** Kopyto o bruk, osobno. */
function kopyto(s: Synth, at: number, v: number, pan: number, wet = 0.5) { s.sub(104, 46, 0.14, v, at, wet); s.ring([420, 790, 1310], { at, len: 0.07, v: v * 0.5, a: 0.001, pan, wet }); }
/** Klinga: zgrzyt i czysty ton, który rośnie. */
function szabla(s: Synth, at: number, v: number, pan: Path) { s.air({ at, len: 0.34, v: v * 1.2, a: 0.16, f: [[0, 2600], [1, 7200]], q: 4, pan, wet: 0.5 }); for (const m of [1, 1.503, 2.27]) s.osc({ at: at + 0.12, len: 0.95 / m, v: v / m, a: 0.06, f: [[0, 2090 * m], [0.2, 2330 * m], [1, 2320 * m]], pan, wet: 0.7 }); }
/** Dukat o dukat. */
function dukat(s: Synth, at: number, f: number, v: number, pan: Path, len = 0.5) { s.ring([f, f * 1.483, f * 2.21], { at, len, v, a: 0.001, pan, wet: 0.45 }); s.air({ at, len: 0.012, v: v * 0.8, a: 0.001, f: 6400, q: 1.5, pan, wet: 0.2 }); }
/** Pień jęczy: grube włókna trą o siebie i puszczają. */
function pienJeczy(s: Synth, at: number, len: number, v: number, pan: number, f: number) { s.creak(len, v, pan, at, f, 0.42); s.osc({ at, len, v: v * 1.1, a: len * 0.35, type: 'sawtooth', f: [[0, f * 2.4], [0.35, f * 3.1], [0.7, f * 2.6], [1, f * 1.7]], lp: [[0, 160], [0.4, 520], [1, 140]], q: 7, vib: [6.1, 3], pan, wet: 0.8 }); }
/** Gwizd w lesie: dwie nuty, których nikt przy zdrowych zmysłach nie odgwizduje. */
function gwizd(s: Synth, at: number, k: number, v: number, pan: Path, wet: number) { for (const [t, l, a, b] of [[0, 0.3, 930, 1110], [0.34, 0.62, 1110, 784]]) { s.osc({ at: at + t, len: l, v, a: 0.05, hold: l * 0.45, f: [[0, a * k], [0.35, b * k], [1, b * k * 0.97]], vib: [5.2, 9], pan, wet }); s.air({ at: at + t, len: l, v: v * 0.35, a: 0.05, hold: l * 0.4, f: [[0, a * k], [0.35, b * k], [1, b * k]], q: 14, pan, wet }); } }

// ------------------------------------------------------------ szesnaście mocy: zapowiedź, uderzenie, wybrzmienie

export const NOWE: Partial<Record<FxId, (s: Synth) => void>> = {
  // Marzanna
  /** Szron: ktoś wciąga powietrze przez zęby, szyba strzela i zarasta kryształkami od lewej do prawej. */
  frost(s) {
    s.air({ len: 0.3, v: 0.14, rev: true, f: [[0, 1600], [1, 5600]], q: 4, pan: -0.5, wet: 0.4 }); lod(s, 0.29, 0.13, -0.6, 0.55);
    const way: Path = [[0, -0.8], [1, 0.8]]; s.air({ at: 0.3, len: 1.75, v: 0.62, a: 0.1, hold: 0.7, tex: 'grys', rate: [[0, 1.2], [0.6, 2.6], [1, 3.2]], f: [[0, 3000], [0.6, 6200], [1, 8800]], q: 1.4, pan: way, wet: 0.45 });
    [2489, 3322, 2794, 4186].forEach((f, i) => s.ring([f, f * 2.76], { at: 0.55 + i * 0.27, len: 0.6, v: 0.045, a: 0.002, pan: -0.5 + i * 0.35, wet: 1 })); zimna(s, [[0, 415], [0.4, 392], [1, 311]], ['i', 'u'], { at: 0.5, len: 1.6, v: 0.085, a: 0.5, pan: 0.2 });
  },
  /** Słomiane palce: suchy szelest pełznie, skacze, łodygi pękają, a wiązka zaciska się jak powrósło. */
  straw(s) {
    s.air({ len: 0.5, v: 1, rev: true, tex: 'grys', rate: [[0, 0.8], [1, 2]], f: [[0, 1700], [1, 3600]], q: 1, trem: [11, 0.9], pan: [[0, -0.9], [1, -0.05]], wet: 0.15 }); s.air({ at: 0.42, len: 0.2, v: 0.34, a: 0.05, f: [[0, 900], [0.5, 3600], [1, 1100]], q: 1.2, wet: 0.2 });
    s.sub(132, 48, 0.34, 0.6, 0.5); s.crackle(14, 0.42, 0.17, 2300, 0.49); s.air({ at: 0.55, len: 1.3, v: 1.05, a: 0.02, hold: 0.45, tex: 'grys', rate: [[0, 1.6], [1, 0.6]], f: [[0, 3200], [1, 1500]], q: 0.9, trem: [14, 0.75], wet: 0.2 });
    s.creak(0.75, 0.15, 0.1, 0.62, 74, 1.7); s.creak(0.5, 0.11, -0.2, 1.05, 96, 2.1); s.speak(140, ['e', 'i'], { at: 0.6, len: 0.35, v: 0.1, breath: 1, pan: -0.6, wet: 0.4 }); zimna(s, [[0, 262], [0.25, 370], [1, 294]], ['e', 'i', 'u'], { at: 0.72, len: 1.15, v: 0.075, a: 0.2, pan: 0.3 });
  },
  /** Przerębel: tafla jęczy, pęka od ściany do ściany, a pod spodem coś łyka wodę. */
  icehole(s) {
    s.osc({ len: 0.5, v: 0.24, rev: true, f: [[0, 74], [1, 112]], vib: [9, 5], pan: -0.6, wet: 0.7 }); lod(s, 0.12, 0.11, -0.8, 0.7); lod(s, 0.42, 0.34, [[0, -0.6], [1, 0.8]], 1.6); s.sub(82, 27, 1.25, 0.62, 0.42, 0.5); s.crackle(9, 0.3, 0.3, 3100, 0.43);
    lod(s, 0.95, 0.13, 0.5, 0.8); lod(s, 1.12, 0.09, -0.4, 0.6); lod(s, 1.66, 0.16, [[0, 0.7], [1, -0.7]], 1.3); for (const [t, f] of [[0.7, 92], [1.35, 78]]) s.osc({ at: t, len: 0.95, v: 0.18, a: 0.3, type: 'triangle', f: [[0, f], [0.4, f * 1.32], [1, f * 0.7]], vib: [7, 4], pan: t > 1 ? 0.5 : -0.4, wet: 0.9 });
    s.bubbles(7, 0.15, 0.7, 1.35); zimna(s, [[0, 247], [1, 208]], ['u', 'o', 'u'], { at: 0.9, len: 1.5, v: 0.075, a: 0.6, pan: -0.2 });
  },
  /** Zimny ogień: słoma wciąga powietrze, stos wybucha na niebiesko, Marzanna krzyczy, lód pęka od żaru, a na końcu wszystko tonie. */
  pyre(s) {
    s.air({ len: 0.4, v: 0.34, rev: true, f: [[0, 300], [1, 3400]], q: 1.2, wet: 0.5 }); s.air({ len: 0.4, v: 0.5, rev: true, tex: 'grys', rate: [[0, 0.7], [1, 2.2]], f: 2600, q: 0.8, wet: 0.3 });
    s.sub(126, 25, 1.6, 0.85, 0.38, 0.3); s.air({ at: 0.38, len: 2.7, v: 0.6, a: 0.09, hold: 0.8, type: 'lowpass', f: [[0, 260], [0.12, 1900], [0.5, 760], [1, 170]], trem: [8.3, 0.55], pan: [[0, -0.3], [1, 0.3]], wet: 0.4 }); s.air({ at: 0.45, len: 2.3, v: 0.75, a: 0.06, hold: 1, tex: 'grys', rate: [[0, 1.5], [1, 0.6]], f: [[0, 2400], [1, 1300]], q: 0.7, wet: 0.35 });
    zimna(s, [[0, 300], [0.14, 740], [0.42, 830], [0.7, 690], [1, 220]], ['u', 'a', 'i', 'a', 'o'], { at: 0.42, len: 2, v: 0.24, a: 0.07, vib: [6.5, 22], trem: [53, 0.4], pan: -0.15 }); zimna(s, [[0, 283], [0.18, 700], [0.45, 787], [1, 208]], ['u', 'e', 'a', 'u'], { at: 0.47, len: 2.1, v: 0.12, a: 0.1, pan: 0.5 });
    lod(s, 0.38, 0.26, 0.2, 1.3); lod(s, 0.98, 0.2, -0.7, 1.2); lod(s, 1.5, 0.2, 0.75, 1.4); [2637, 2794, 3951].forEach((f, i) => s.osc({ at: 0.6 + i * 0.1, len: 2.2, v: 0.05, a: 0.4, f: [[0, f], [1, f * 0.47]], vib: [6 + i, f * 0.006], pan: i - 1, wet: 1 }));
    s.sub(92, 30, 0.9, 0.5, 2.45, 0.5); s.air({ at: 2.42, len: 1.2, v: 0.32, a: 0.02, type: 'highpass', f: [[0, 1700], [1, 5600]], wet: 0.4 }); s.bubbles(12, 0.17, 0.9, 2.55);
  },

  // Bazyliszek
  /** Syk: język próbuje powietrza, potem długie puste „sss” jak z rury, a za meblami suną łuski. */
  hiss(s) {
    for (const t of [0, 0.09]) s.air({ at: t, len: 0.05, v: 0.16, a: 0.012, f: 3400, q: 1.6, trem: [58, 0.9], pan: -0.75, wet: 0.2 }); const way: Path = [[0, -0.8], [0.6, 0.1], [1, 0.75]];
    s.air({ at: 0.2, len: 1.5, v: 0.17, a: 0.1, hold: 0.7, f: [[0, 4300], [0.3, 6500], [1, 3900]], q: 0.9, pan: way, wet: 0.35 }); for (const [f, q, v] of [[560, 22, 0.05], [1190, 26, 0.036], [1830, 24, 0.02]]) s.air({ at: 0.2, len: 1.7, v, a: 0.2, hold: 0.6, f: [[0, f * 1.12], [1, f * 0.9]], q, pan: way, wet: 0.7 });
    s.air({ at: 0.5, len: 1.7, v: 0.5, a: 0.25, hold: 0.85, tex: 'luski', from: 0.2, rate: [[0, 0.75], [1, 0.95]], f: 3300, q: 0.7, pan: way, wet: 0.25 }); gardlo(s, [[0, 150], [0.4, 215], [1, 128]], ['o', 'u'], { at: 1.72, len: 0.2, v: 0.09, a: 0.03, pan: 0.7 });
  },
  /** Oczy w kącie: kamienne powieki odsuwają się po kolei, dwa tony patrzą z dwóch stron i nagle trafiają w jeden punkt. */
  gaze(s) {
    s.air({ len: 0.34, v: 0.8, rev: true, tex: 'grys', rate: 0.45, type: 'lowpass', f: [[0, 500], [1, 1500]], pan: -0.4, wet: 0.35 });
    for (const [t, p, f0, f1] of [[0.32, -0.6, 440, 493], [0.54, 0.6, 554, 494.5]]) { s.osc({ at: t, len: 0.07, v: 0.3, a: 0.003, f: [[0, 260], [1, 920]], pan: p, wet: 0.5 }); s.air({ at: t, len: 0.04, v: 0.2, a: 0.001, f: 2600, q: 2, pan: p, wet: 0.4 }); for (const [m, v] of [[1, 0.17], [3.01, 0.04]]) s.osc({ at: t, len: 2.05 - t, v, a: 0.16, hold: 0.95 - t * 0.4, type: 'triangle', f: [[0, f0 * m], [0.42, f0 * m * 1.01], [0.55, f1 * m], [1, f1 * m]], pan: [[0, p], [0.42, p], [0.6, p * 0.12], [1, 0]], trem: [6.4, 0.4], wet: 0.7 }); }
    s.sub(74, 33, 0.9, 0.62, 1.2, 0.4); s.air({ at: 1.2, len: 1.1, v: 0.17, a: 0.05, f: [[0, 5400], [1, 3200]], q: 1, wet: 0.5 }); s.air({ at: 1.25, len: 0.9, v: 0.05, a: 0.1, f: 610, q: 22, wet: 0.8 }); gardlo(s, [[0, 112], [1, 74]], ['o', 'u'], { at: 1.28, len: 0.85, v: 0.13, a: 0.12 });
  },
  /** Kamień: krótkie gdaknięcie, błysk i skorupa, która wspina się po człowieku i zamyka mu usta. */
  stone(s) {
    s.air({ len: 0.26, v: 0.2, rev: true, f: [[0, 900], [1, 5200]], q: 2.5, pan: -0.4, wet: 0.4 }); gardlo(s, [[0, 390], [0.35, 610], [1, 470]], ['e', 'a'], { at: 0.03, len: 0.24, v: 0.2, a: 0.02, pan: -0.5 }); s.ring([1864, 2637, 4699], { at: 0.27, len: 0.5, v: 0.08, a: 0.002, wet: 0.8 });
    s.krusta(0.3, 0.8); for (const f of [73.4, 77.8, 110]) s.osc({ at: 0.9, len: 1.3, v: 0.1, a: 0.05, type: 'triangle', f: [[0, f], [1, f * 0.97]], wet: 0.6 }); s.air({ at: 1, len: 0.95, v: 0.5, a: 0.03, tex: 'grys', rate: [[0, 0.8], [1, 0.35]], type: 'lowpass', f: [[0, 1900], [1, 500]], pan: 0.2, wet: 0.35 });
  },
  /** Śmiertelny wzrok: łuski grzechoczą coraz szybciej, pianie wykręca się na drugą stronę, spojrzenie wali jak snop światła, a z sufitu leci kamień. */
  basilisk(s) {
    s.air({ len: 0.5, v: 0.85, rev: true, tex: 'luski', from: 0, rate: [[0, 0.9], [1, 1.7]], f: 3800, q: 0.7, pan: [[0, -0.9], [1, 0]], wet: 0.3 }); gardlo(s, [[0, 240], [1, 720]], ['o', 'u', 'a'], { len: 0.46, v: 0.16, rev: true, pan: -0.3 }); s.air({ len: 0.46, v: 0.6, rev: true, tex: 'grys', rate: 0.4, type: 'lowpass', f: [[0, 400], [1, 1300]], pan: 0.4, wet: 0.3 });
    s.sub(118, 24, 1.8, 0.85, 0.47, 0.35); gardlo(s, [[0, 430], [0.1, 760], [0.24, 700], [0.34, 1010], [0.68, 930], [1, 170]], ['o', 'u', 'e', 'i', 'a', 'o'], { at: 0.47, len: 1.95, v: 0.24, a: 0.03, hold: 0.7, vib: [15, 30], pan: -0.1, wet: 0.7 });
    [116.5, 117.7, 174.9, 247].forEach((f, i) => s.osc({ at: 0.47, len: 1.75, v: 0.13, a: 0.02, hold: 0.75, type: 'sawtooth', f: [[0, f * 1.06], [0.1, f], [1, f * 0.94]], lp: [[0, 700], [0.2, 3100], [0.6, 1500], [1, 220]], q: 9, pan: -0.75 + i * 0.5, wet: 0.5 })); s.shards(9, 0.1, 0.5, 0.5, 2300, 6400);
    for (const p of [-0.85, 0.85]) s.air({ at: 0.62, len: 0.95, v: 0.17, a: 0.12, hold: 0.45, f: [[0, 5000 + p * 400], [0.4, 6700], [1, 3600]], q: 0.8, pan: p, wet: 0.15 }); s.air({ at: 0.85, len: 1.9, v: 0.06, a: 0.3, hold: 0.5, f: [[0, 640], [1, 470]], q: 22, wet: 0.9 });
    s.air({ at: 1.55, len: 1.5, v: 0.42, a: 0.1, hold: 0.2, tex: 'grys', rate: [[0, 0.75], [1, 0.35]], type: 'lowpass', f: [[0, 2100], [1, 480]], wet: 0.4 }); for (let i = 0; i < 6; i++) s.knock(1.6 + i * 0.17 + rnd(0, 0.07), 0.24 - i * 0.03, rnd(-0.8, 0.8)); s.air({ at: 1.75, len: 1.5, v: 0.55, a: 0.12, hold: 0.4, tex: 'luski', from: 1.1, rate: 0.8, f: 3400, q: 0.7, pan: [[0, 0.1], [1, 1]], wet: 0.4 });
  },

  // Boruta
  /** Brzęk dukatów: moneta leci w górę i wiruje, sakiewka sypie, ostatni dukat kręci się po blacie coraz bardziej z boku. Na końcu ktoś zadowolony. */
  coins(s) {
    s.air({ len: 0.03, v: 0.12, a: 0.001, f: 2900, q: 3, pan: -0.7, wet: 0.2 }); s.ring([4180, 6200], { len: 0.62, v: 0.12, a: 0.001, trem: [27, 0.85], pan: [[0, -0.75], [1, -0.2]], wet: 0.4 }); [0.4, 0.49, 0.55, 0.63, 0.68, 0.76, 0.87].forEach((t, i) => dukat(s, t, rnd(3100, 5300), 0.11 - i * 0.007, -0.25 + i * 0.09));
    let t = 1.02, g = 0.15; for (let i = 0; i < 13; i++) { s.ring([2960 + (i % 2) * 190, 4730], { at: t, len: 0.075, v: 0.075 - i * 0.0025, a: 0.001, pan: 0.35 + i * 0.045, wet: 0.35 }); t += g; g = Math.max(0.03, g * 0.83); } s.ring([2210, 3890], { at: t + 0.02, len: 0.1, v: 0.09, a: 0.001, pan: 0.95, wet: 0.4 });
    [118, 104, 92].forEach((f, i) => baryton(s, [[0, f * 1.15], [1, f * 0.82]], [i > 1 ? 'o' : 'e'], { at: 1.5 + i * 0.19, len: i > 1 ? 0.42 : 0.16, v: 0.06, a: 0.02, pan: 0.75 }));
  },
  /** Cyrograf: pióro podpisuje się samo, sześć pociągnięć i zawijas, pieczęć siada w gorącym laku, a baryton czyta to, co było drobnym drukiem. */
  pact(s) {
    s.osc({ len: 0.06, v: 0.13, a: 0.003, f: [[0, 520], [1, 1300]], pan: -0.4, wet: 0.5 }); [[0.14, 0.09], [0.25, 0.07], [0.35, 0.12], [0.49, 0.06], [0.57, 0.1], [0.7, 0.32]].forEach(([t, l], i) => { const p = -0.45 + i * 0.12, up = i % 2 === 0; s.air({ at: t, len: l, v: 0.19, a: l * 0.3, hold: l * 0.3, f: up ? [[0, 2300], [1, 3900]] : [[0, 3700], [1, 2100]], q: 3.2, trem: [73, 0.6], pan: i === 5 ? [[0, p], [1, 0.45]] : p, wet: 0.2 }); s.air({ at: t, len: l, v: 0.3, a: l * 0.2, tex: 'grys', rate: 2.2, f: 2600, q: 0.8, pan: p, wet: 0.2 }); });
    s.sub(116, 43, 0.36, 0.62, 1.08, 0.4); s.ring([334, 791], { at: 1.08, len: 0.16, v: 0.12, a: 0.001, wet: 0.5 }); s.air({ at: 1.12, len: 0.85, v: 0.11, a: 0.03, type: 'highpass', f: [[0, 3400], [1, 6800]], pan: 0.2, wet: 0.3 }); s.toll(110, 0.045, 2.6, 0, 1.1);
    baryton(s, [[0, 104], [0.3, 116], [0.6, 98], [1, 69]], ['a', 'o', 'e', 'u'], { at: 1.15, len: 1.25, v: 0.085, a: 0.12, pan: 0.3 });
  },
  /** Nie pozwalam! Pięść w stół, cztery sylaby na całą salę, a potem krzesła i buty w trzy strony. */
  veto(s) {
    s.speak(120, ['o', 'e'], { len: 0.2, v: 0.12, rev: true, breath: 1, wet: 0.3 }); s.knock(0.2, 0.62); s.sub(125, 42, 0.32, 0.6, 0.2); s.shards(5, 0.07, 0.21, 0.16, 2100, 4200);
    const krzyk: [number, number, Path, Vowel[], number][] = [[0.22, 0.24, [[0, 150], [0.3, 196], [1, 175]], ['i', 'e'], 0.3], [0.46, 0.15, [[0, 165], [1, 172]], ['o'], 0.26], [0.61, 0.24, [[0, 208], [0.4, 247], [1, 233]], ['a'], 0.36], [0.86, 0.85, [[0, 247], [0.2, 262], [0.6, 226], [1, 104]], ['a', 'a', 'o'], 0.4]]; for (const [at, len, f, w, v] of krzyk) baryton(s, f, w, { at, len, v, a: 0.02, hold: len * 0.4, breath: 0.2, vib: [7, 6] });
    [[1, -0.75, 58], [1.17, 0.7, 71], [1.36, 0.05, 49]].forEach(([t, p, f]) => { s.creak(0.32, 0.17, p, t, f, 1.15); s.knock(t + 0.32, 0.26, p); }); for (let i = 0; i < 9; i++) { const d = i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : -0.4; s.knock(1.35 + i * 0.105, 0.2 - i * 0.014, d * Math.min(1, 0.35 + i * 0.09)); }
    baryton(s, [[0, 233], [1, 98]], ['a', 'o'], { at: 1.62, len: 0.95, v: 0.05, a: 0.1, pan: 0.5, wet: 1 });
  },
  /** Zajazd: róg za wzgórzem, ziemia drży, konnica przelatuje z lewej na prawą, klingi, rżenie i jeden spóźniony koń. */
  raid(s) {
    for (const [m, v] of [[1, 0.15], [1.007, 0.1], [0.5, 0.08]]) s.osc({ len: 1, v, a: 0.1, hold: 0.4, type: 'sawtooth', f: [[0, 139 * m], [0.16, 147 * m], [0.34, 147 * m], [0.42, 220 * m], [1, 214 * m]], lp: [[0, 380], [0.45, 1500], [1, 420]], q: 2.5, pan: -0.85, wet: 1 });
    stado(s, 0.12, 6, 0.98, 2.6); s.air({ at: 0.1, len: 2.8, v: 0.4, a: 1.05, hold: 0.25, type: 'lowpass', f: [[0, 70], [0.4, 210], [1, 60]], trem: [6.5, 0.6], pan: [[0, -0.7], [1, 0.7]], wet: 0.4 }); s.sub(96, 25, 1.1, 0.55, 1.05, 0.35); s.sub(70, 34, 0.7, 0.3, 0.3);
    s.air({ at: 0.55, len: 1.5, v: 0.22, a: 0.6, f: [[0, 380], [0.42, 2100], [1, 300]], q: 0.9, pan: [[0, -1], [0.4, -0.1], [1, 1]], wet: 0.4 }); s.air({ at: 0.3, len: 2.3, v: 0.09, a: 0.85, hold: 0.2, type: 'highpass', f: 5600, trem: [6.7, 0.95], pan: [[0, -0.9], [0.45, 0], [1, 0.9]], wet: 0.3 });
    szabla(s, 0.72, 0.12, [[0, -0.5], [1, 0.2]]); szabla(s, 1.12, 0.1, [[0, 0.1], [1, 0.8]]); baryton(s, [[0, 170], [0.12, 262], [0.6, 247], [1, 120]], ['e', 'a', 'a', 'o'], { at: 0.92, len: 1.15, v: 0.17, a: 0.04, hold: 0.4, wet: 0.35, pan: [[0, -0.2], [1, 0.6]] });
    s.speak([[0, 620], [0.14, 1130], [0.45, 940], [1, 330]], ['i', 'e', 'a'], { at: 1.22, len: 1.05, v: 0.2, a: 0.03, hold: 0.25, breath: 0.35, vib: [15, 70], trem: [21, 0.85], pan: [[0, 0], [1, 0.9]], wet: 0.7 });
    [2.5, 2.62, 2.71, 2.97, 3.09, 3.18].forEach((t, i) => kopyto(s, t, 0.3 - i * 0.035, 0.6 + i * 0.07, 1)); s.air({ at: 2.1, len: 1.2, v: 0.3, a: 0.1, tex: 'grys', rate: 0.6, type: 'lowpass', f: [[0, 1600], [1, 500]], pan: 0.3, wet: 0.4 });
  },

  // Leszy
  /** Szum lasu: korony kołyszą się na dwie strony, blisko pęka gałązka i ktoś mruczy pod nosem, choć nie ma nosa. */
  rustle(s) {
    s.crackle(4, 0.14, 0.2, 4200); s.air({ at: 0.05, len: 2.4, v: 0.2, a: 0.85, hold: 0.35, f: [[0, 1900], [0.45, 3600], [1, 1700]], q: 0.5, trem: [3.3, 0.5], pan: [[0, -0.8], [1, 0.3]], wet: 0.4 }); s.air({ at: 0.25, len: 2.3, v: 0.13, a: 1, hold: 0.2, f: [[0, 3600], [0.5, 6100], [1, 2900]], q: 0.6, trem: [5.1, 0.65], pan: [[0, 0.8], [1, -0.3]], wet: 0.4 }); s.air({ at: 0.15, len: 2.1, v: 0.38, a: 0.7, hold: 0.4, tex: 'grys', rate: [[0, 0.7], [0.5, 1.5], [1, 0.7]], f: 3900, q: 0.8, wet: 0.35 });
    s.crackle(3, 0.42, 0.035, 1500, 0.92); s.ring([870, 1460, 2230], { at: 0.93, len: 0.06, v: 0.2, a: 0.001, pan: 0.6, wet: 0.35 }); s.crackle(2, 0.25, 0.03, 2100, 1.12); pien(s, [[0, 58], [0.4, 69], [1, 52]], ['u', 'o', 'u'], { at: 0.95, len: 1.45, v: 0.085, a: 0.35, hold: 0.3, pan: 0.45 });
  },
  /** Korzenie: coś idzie pod podłogą, deski pękają trzy razy, a drewno owija się i zaciska. */
  roots(s) {
    s.osc({ len: 0.36, v: 0.6, rev: true, f: [[0, 34], [1, 62]], vib: [11, 5], wet: 0.2 }); s.air({ len: 0.36, v: 0.6, rev: true, tex: 'grys', rate: 0.5, type: 'lowpass', f: [[0, 300], [1, 1100]], pan: [[0, -0.7], [1, 0]], wet: 0.2 });
    [[0.34, -0.5, 0.6], [0.53, 0.55, 0.46], [0.8, 0, 0.5]].forEach(([t, p, v]) => { s.crackle(5, v * 0.85, 0.05, 1500, t); s.knock(t, v, p, 0.4); s.sub(112, 40, 0.28, v * 0.8, t); s.air({ at: t + 0.02, len: 0.34, v: 0.17, a: 0.2, f: [[0, 260], [1, 1900]], q: 2.6, pan: p, wet: 0.35 }); });
    s.creak(1.25, 0.2, -0.35, 0.62, 21, 0.6); s.creak(1, 0.19, 0.4, 0.98, 33, 0.75); s.creak(0.55, 0.13, 0, 1.6, 62, 1.1); pien(s, [[0, 66], [0.35, 57], [1, 41]], ['o', 'a', 'u'], { at: 0.5, len: 1.5, v: 0.19, a: 0.2, hold: 0.35 }); s.air({ at: 0.9, len: 1.1, v: 0.42, a: 0.1, tex: 'grys', rate: 0.45, type: 'lowpass', f: 900, wet: 0.3 });
  },
  /** Wodzenie: klamka, gwizd z lewej, ten sam gwizd z prawej, choć nie powinien, drzwi trzaskają nie tam, gdzie były, i wszystko się kręci. */
  astray(s) {
    s.ring([1520, 2380], { len: 0.07, v: 0.1, a: 0.001, pan: -0.6, wet: 0.4 }); s.creak(0.42, 0.12, -0.6, 0.05, 52); gwizd(s, 0.22, 1, 0.17, -0.85, 0.5); gwizd(s, 0.78, 0.943, 0.15, 0.85, 0.7); gwizd(s, 1.42, 0.707, 0.1, [[0, -0.3], [1, 0.3]], 1);
    s.air({ at: 0.15, len: 2.1, v: 0.15, a: 0.5, hold: 0.7, f: [[0, 420], [0.25, 1050], [0.5, 480], [0.75, 1150], [1, 380]], q: 5, pan: [[0, -1], [0.22, 1], [0.44, -1], [0.66, 1], [1, -0.6]], wet: 0.45 }); s.osc({ at: 0.15, len: 2, v: 0.16, a: 0.5, hold: 0.5, type: 'triangle', f: [[0, 82], [0.5, 97], [1, 73]], trem: [2.9, 0.6], pan: [[0, 1], [0.22, -1], [0.44, 1], [0.66, -1], [1, 0.6]], wet: 0.5 });
    [[0.56, -0.8, 0.42], [0.98, 0.8, 0.5], [1.2, 0, 0.6]].forEach(([t, p, v]) => { s.air({ at: t, len: 0.17, v, a: 0.002, type: 'lowpass', f: [[0, 1500], [1, 130]], pan: p, wet: 0.6 }); s.sub(104, 44, 0.26, v, t, 0.4); s.ring([1410, 2230], { at: t + 0.03, len: 0.06, v: 0.05, a: 0.001, pan: p, wet: 0.5 }); }); [78, 70, 60].forEach((f, i) => pien(s, [[0, f * 1.12], [1, f * 0.85]], ['o', 'u'], { at: 1.62 + i * 0.21, len: 0.24 + (i > 1 ? 0.25 : 0), v: 0.15, a: 0.03, pan: -0.5 + i * 0.5 }));
  },
  /** Puszcza wraca: ziemia bierze wdech, strzela pierwszy pień, potem jęczą wszystkie, korony huczą nad dachem, wyją wilki, a na końcu cicho pęka jedna gałązka. */
  forest(s) {
    pien(s, [[0, 36], [1, 74]], ['u', 'o'], { len: 0.46, v: 0.26, rev: true }); s.air({ len: 0.46, v: 0.55, rev: true, tex: 'grys', rate: [[0, 0.5], [1, 1.8]], f: [[0, 700], [1, 3000]], q: 0.7, wet: 0.3 });
    s.crackle(12, 0.62, 0.12, 1300, 0.45); s.knock(0.45, 0.75, -0.2, 0.7); s.sub(104, 23, 2, 0.9, 0.45, 0.35); pienJeczy(s, 0.5, 2.1, 0.3, -0.65, 23); pienJeczy(s, 0.95, 1.9, 0.28, 0.65, 32); pienJeczy(s, 1.6, 1.8, 0.26, 0, 27); [[0.88, 0.7], [1.3, -0.8], [1.85, 0.3]].forEach(([t, p]) => { s.crackle(4, 0.4, 0.05, 1700, t); s.knock(t, 0.36, p); });
    pien(s, [[0, 62], [0.25, 92], [0.6, 80], [1, 37]], ['a', 'o', 'a', 'u'], { at: 0.5, len: 2.5, v: 0.3, a: 0.3, hold: 0.9 }); s.air({ at: 0.6, len: 3.3, v: 0.3, a: 1.6, hold: 0.6, f: [[0, 1300], [0.4, 3100], [1, 1100]], q: 0.45, trem: [2.9, 0.5], pan: [[0, -0.7], [0.5, 0.5], [1, -0.2]], wet: 0.4 }); s.air({ at: 0.8, len: 3, v: 0.6, a: 1.4, hold: 0.5, tex: 'grys', rate: [[0, 0.8], [0.5, 1.7], [1, 0.7]], f: 3300, q: 0.7, wet: 0.35 });
    for (const [t, k, p] of [[0.95, 1, -0.75], [1.4, 1.19, 0.75], [1.75, 0.89, 0.2]]) { s.speak([[0, 220 * k], [0.28, 415 * k], [0.7, 400 * k], [1, 240 * k]], ['u', 'o', 'u'], { at: t, len: 1.9, v: 0.12, a: 0.3, hold: 0.6, breath: 0.15, vib: [4.6, 6], pan: p, wet: 1 }); }
    s.crackle(2, 0.34, 0.03, 1700, 3.45); s.ring([930, 1570], { at: 3.46, len: 0.05, v: 0.13, a: 0.001, pan: 0.5, wet: 0.5 });
  },
};
