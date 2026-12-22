/** Faktury: ziarniste dźwięki, których nie da się tanio złożyć z węzłów. Liczone w kodzie przy pierwszym użyciu, potem gra je jedno źródło. */
export type Faktura = 'grys' | 'luski' | 'galop' | 'swierszcze';
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Krótkie uderzenie: kilka gasnących tonów i odrobina szumu. tau w sekundach. */
function hit(d: Float32Array, sr: number, t: number, fs: number[], tau: number, v: number, noise = 0) {
  const i0 = Math.round(t * sr), n = Math.min(d.length - i0, Math.round(tau * sr * 7)), k = fs.map(f => (2 * Math.PI * f) / sr);
  for (let i = 0; i < n; i++) { let x = noise * (Math.random() * 2 - 1); for (const w of k) x += Math.sin(w * i) / k.length; d[i0 + i] += x * v * Math.exp(-i / (tau * sr)) * Math.min(1, i / 8); }
}

export const FAKTURY: Record<Faktura, { sec: number; fill(d: Float32Array, sr: number): void }> = {
  /** Żwir, słoma, szron, trzask ognia: rzadkie ziarna różnej wielkości. Tempo i barwę ustawia prędkość odtwarzania i filtr. */
  grys: { sec: 3, fill(d, sr) { for (let i = 0; i < 760; i++) { const p = Math.floor(Math.random() * (d.length - 400)), v = Math.random() ** 2.6, tau = rnd(6, 60) * (sr / 48000); for (let j = 0; j < tau * 6; j++) d[p + j] += (Math.random() * 2 - 1) * v * Math.exp(-j / tau); } for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 2.6); } },
  /** Suche łuski: tik-tak, który przyspiesza i zwalnia, jak grzechotka na ogonie. */
  luski: { sec: 2.4, fill(d, sr) { let t = 0.004, i = 0; while (t < 2.36) { const u = t / 2.4, k = rnd(0.93, 1.07); hit(d, sr, t, [2900 * k, 4700 * k, 7300 * k], 0.0032, (i++ % 2 ? 0.55 : 0.95) * rnd(0.7, 1), 0.5); t += (1 / (12 + 36 * Math.sin(Math.PI * u) ** 1.4)) * rnd(0.88, 1.12); } } },
  /** Jeden koń w galopie: trzy uderzenia i zawieszenie. Cztery kroki w pętli. */
  galop: { sec: 1.84, fill(d, sr) { for (let s = 0; s < 4; s++) for (const [o, v] of [[0.012, 0.62], [0.125, 0.8], [0.215, 1]]) { const t = s * 0.46 + o + rnd(-0.006, 0.006), a = v * rnd(0.85, 1), i0 = Math.round(t * sr); let ph = 0; for (let i = 0; i < 0.13 * sr; i++) { const q = i / sr; ph += (2 * Math.PI * (46 + 70 * Math.exp(-q / 0.018))) / sr; d[i0 + i] += Math.sin(ph) * a * 0.38 * Math.exp(-q / 0.03) * Math.min(1, i / 40); } const k = rnd(0.9, 1.12); hit(d, sr, t, [410 * k, 760 * k, 1290 * k], 0.0085, a * 0.95, 0.5); } } },
  /** Dwa świerszcze, każdy w swoim tempie. Na brzegach cisza, więc pętli nie słychać. */
  swierszcze: { sec: 9, fill(d, sr) { const sing = (from: number, to: number, f: number, gap: number, v: number) => { for (let t = from; t < to; t += gap * rnd(0.94, 1.07)) for (let p = 0; p < 3; p++) { const i0 = Math.round((t + p * 0.027) * sr), n = Math.round(0.017 * sr), g = v * [0.6, 1, 0.8][p]; for (let i = 0; i < n; i++) d[i0 + i] += Math.sin((2 * Math.PI * f * i) / sr) * Math.sin((Math.PI * i) / n) ** 2 * g; } }; sing(0.2, 3.9, 4120, 0.43, 0.9); sing(5.1, 8.7, 4135, 0.41, 0.8); sing(1.7, 7.2, 4710, 0.335, 0.4); } },
};
