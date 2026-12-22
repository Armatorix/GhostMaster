import { N, TAU, at, blots, cracks, dot, kom, komorki, leafP, los, slab, wood, wrap, type C2, type Recipe, type Sheet } from './pedzle.ts';

/**
 * Polskie ściany i podłogi. Ściany: `boazeria`, `wycinanka` (dwa pasy po 256 px), `lowicz`, `falista` (blacha trapezowa), `glazy` (mur z kamieni), `skala` (węgiel).
 * Podłogi: `lastryko`, `gumolit`, `panele` (także na ścianę), `hala`, `jodelka`, `plyty`.
 */
export type Wzor = 'boazeria' | 'wycinanka' | 'lowicz' | 'falista' | 'glazy' | 'skala' | 'lastryko' | 'gumolit' | 'panele' | 'hala' | 'jodelka' | 'plyty';

const mod = (a: number, b: number) => ((a % b) + b) % b;
const gladko = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Zaciek: miękka pionowa smuga, najciemniejsza u góry, zanika ku dołowi. */
const zaciek = (s: Sheet, x: number, y: number, w: number, l: number, c: string, a: number) => { for (let k = 0; k < 3; k++) { const ll = l * (1 - k * 0.24), ww = w * (k ? 0.42 : 0.8), xx = x + (k - 1) * w * 0.3 * (k ? 1 : 0); for (const ox of [-N, 0, N]) for (const oy of [-N, 0]) { if (xx + ox < -w || xx + ox > N + w || y + oy + ll < 0) continue; s.c.save(); s.c.translate(xx + ox, y + oy + ll * 0.42); s.c.scale(ww, ll * 0.58); const g = s.c.createRadialGradient(0, -0.62, 0, 0, 0, 1); g.addColorStop(0, `rgba(${c},${a * 0.8})`); g.addColorStop(0.45, `rgba(${c},${a * 0.42})`); g.addColorStop(1, `rgba(${c},0)`); s.c.fillStyle = g; s.c.fillRect(-1, -1, 2, 2); s.c.restore(); } } };
/** Plama o miękko falującym brzegu. */
const plama = (c: C2, x: number, y: number, r: number, q: () => number, st: string) => { const n = 11, P = Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU, d = r * (0.72 + q() * 0.5); return [Math.cos(a) * d * 1.15, Math.sin(a) * d * 0.85]; }), mid = (k: number) => [(P[k % n][0] + P[(k + 1) % n][0]) / 2, (P[k % n][1] + P[(k + 1) % n][1]) / 2]; c.fillStyle = st; wrap(c, x, y, r * 1.5, () => { c.beginPath(); c.moveTo(mid(0)[0], mid(0)[1]); for (let k = 1; k <= n; k++) c.quadraticCurveTo(P[k % n][0], P[k % n][1], mid(k)[0], mid(k)[1]); c.fill(); }); };

// ------------------------------------------------------------------ wycinanka
const CZERN = '#1d1a1b', KREW = '#7d2622', RDZA = '#a8552a', MIOD = '#b98a35', LISC = '#3c5536', MODRY = '#32475e', WAPNO = '#c9bd9f';
/** Sierp: pióro ogona od (0, 0) w kierunku a. */
const sierp = (c: C2, x: number, y: number, a: number, l: number, w: number, st: string) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = st; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.35, -w * 1.5, l * 0.9, -w * 1.3, l, w * 0.5); c.bezierCurveTo(l * 0.8, -w * 0.35, l * 0.4, -w * 0.1, 0, 0); c.fill(); c.restore(); };
/** Rozeta z warstw papieru; oko: zamiast środka źrenica, która patrzy. */
const rozeta = (c: C2, x: number, y: number, r: number, n: number, st: readonly string[], oko = false) => { c.save(); c.translate(x, y); st.forEach((f, k) => { const q = r * (1 - k * 0.27); c.fillStyle = f; for (let i = 0; i < n; i++) { c.save(); c.rotate(((i + (k % 2) * 0.5) / n) * TAU); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(q * 0.5, -q * 0.62, q * 1.05, -q * 0.34, q, 0); c.bezierCurveTo(q * 1.05, q * 0.34, q * 0.5, q * 0.62, 0, 0); c.fill(); c.restore(); } }); if (oko) { c.fillStyle = WAPNO; c.beginPath(); c.ellipse(0, 0, r * 0.42, r * 0.28, 0, 0, TAU); c.fill(); c.fillStyle = CZERN; c.beginPath(); c.ellipse(0, 0, r * 0.1, r * 0.27, 0, 0, TAU); c.fill(); } else { c.fillStyle = CZERN; dot(c, 0, 0, r * 0.2); c.fillStyle = MIOD; dot(c, 0, 0, r * 0.1); } c.restore(); };
/** Kogut z nożyczek: patrzy w prawo (d = 1) albo w lewo (-1). Wysokość ok. 190 jednostek przy k = 1. */
function kogut(c: C2, x: number, y: number, k: number, d: number, st: readonly string[]) {
  c.save(); c.translate(x, y); c.scale(k * d, k); const [cialo, skrzydlo, szyja] = st;
  // ogon: siedem sierpów od grzbietu do ziemi
  [CZERN, LISC, KREW, MIOD, CZERN, MODRY, RDZA].forEach((f, i) => sierp(c, -26, 2 + i * 3, -2.02 - i * 0.24, 104 - i * 7, 21 - i, f));
  c.strokeStyle = CZERN; c.lineWidth = 5; c.lineCap = 'round'; for (const q of [-2, 16]) { c.beginPath(); c.moveTo(q, 36); c.lineTo(q + 3, 74); c.moveTo(q + 3, 66); c.lineTo(q - 9, 78); c.moveTo(q + 3, 70); c.lineTo(q + 17, 78); c.moveTo(q + 2, 58); c.lineTo(q - 8, 54); c.stroke(); }
  c.fillStyle = cialo; c.beginPath(); c.moveTo(28, -78); c.bezierCurveTo(46, -58, 58, -8, 34, 24); c.bezierCurveTo(16, 48, -26, 44, -40, 14); c.bezierCurveTo(-50, -8, -34, -18, -18, -14); c.bezierCurveTo(2, -10, 6, -44, 10, -66); c.closePath(); c.fill(); c.beginPath(); c.ellipse(22, -76, 15, 14, 0, 0, TAU); c.fill();
  c.fillStyle = KREW; for (const [a, b, r] of [[8, -92, 7], [18, -98, 8], [29, -95, 7]]) dot(c, a, b, r); c.beginPath(); c.ellipse(36, -58, 6, 11, 0.2, 0, TAU); c.fill(); c.fillStyle = MIOD; c.beginPath(); c.moveTo(34, -82); c.lineTo(54, -74); c.lineTo(34, -68); c.fill(); c.fillStyle = WAPNO; dot(c, 26, -79, 4.4); c.fillStyle = CZERN; dot(c, 27, -79, 2);
  c.fillStyle = szyja; for (let i = 0; i < 6; i++) leafP(c, 14 + i * 3, -54 + i * 3, 38, 7, 1.95 - i * 0.24);
  skrzydlo.split('|').forEach((f, i) => { c.fillStyle = f; leafP(c, 26 - i * 7, 0, 66 - i * 15, 27 - i * 8, 2.86); }); c.fillStyle = WAPNO; for (let i = 0; i < 4; i++) dot(c, 8 - i * 10, 4 + i * 2.4, 2.6);
  for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.42; leafP(c, Math.cos(a) * 38 - 2, Math.sin(a) * 32 + 2, -13, 3.6, a); } c.restore();
}
/** Drzewko życia z sercem w korzeniu i okiem w koronie. */
function drzewko(c: C2, x: number, y: number, h: number, oko: boolean) {
  c.save(); c.translate(x, y); c.strokeStyle = LISC; c.lineCap = 'round'; const br = (yy: number, l: number, up: number, f: () => void) => { for (const m of [-1, 1]) { c.save(); c.scale(m, 1); c.lineWidth = 5; c.beginPath(); c.moveTo(0, yy); c.quadraticCurveTo(l * 0.55, yy + 6, l, yy - up); c.stroke(); c.fillStyle = LISC; for (let i = 1; i < 5; i++) { const t = i / 5, px = l * t, py = yy + 9 * t * (1 - t) * 2 - up * t * t; leafP(c, px, py, 19, 6, -1.5 + t * 0.5); leafP(c, px, py, 17, 5, 1.2 - t * 0.4); } c.translate(l, yy - up); f(); c.restore(); } };
  c.lineWidth = 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h + 26); c.stroke();
  br(-h * 0.24, 66, 12, () => rozeta(c, 4, -4, 21, 6, [CZERN, RDZA, MIOD])); br(-h * 0.5, 54, 20, () => rozeta(c, 4, -4, 19, 6, [KREW, MIOD, KREW])); br(-h * 0.72, 34, 20, () => { c.fillStyle = MODRY; c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-16, -6, -13, -22, -10, -28); c.lineTo(-3, -18); c.lineTo(2, -32); c.lineTo(7, -18); c.lineTo(14, -26); c.bezierCurveTo(16, -12, 14, -2, 0, 4); c.fill(); });
  rozeta(c, 0, -h + 22, 34, 8, [CZERN, KREW, MIOD], oko); c.fillStyle = KREW; c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-46, -24, -22, -52, 0, -32); c.bezierCurveTo(22, -52, 46, -24, 0, 6); c.fill(); c.fillStyle = MIOD; c.beginPath(); c.moveTo(0, -4); c.bezierCurveTo(-24, -20, -12, -36, 0, -24); c.bezierCurveTo(12, -36, 24, -20, 0, -4); c.fill(); c.restore();
}
/** Brzeg pasa: ząbki i dwie linie. */
const brzeg = (c: C2, y: number, up: number) => { c.fillStyle = CZERN; c.fillRect(0, y - 3, N, 6); c.fillStyle = KREW; c.fillRect(0, y + up * 7 - 2, N, 4); for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? LISC : RDZA; c.beginPath(); c.moveTo(i * 16, y + up * 11); c.lineTo(i * 16 + 8, y + up * 22); c.lineTo(i * 16 + 16, y + up * 11); c.fill(); } };

// ------------------------------------------------------------------ łowicz
const WELNA: readonly (readonly [number, string])[] = [[46, '#8d4423'], [5, '#1f1b1d'], [10, '#a98436'], [5, '#1f1b1d'], [18, '#3f5838'], [4, '#b7a479'], [9, '#6e2338'], [4, '#b7a479'], [18, '#3f5838'], [5, '#1f1b1d'], [36, '#8d4423'], [6, '#553357'], [14, '#7c2b3c'], [6, '#a98436'], [24, '#2c2330'], [6, '#a98436'], [14, '#7c2b3c'], [6, '#553357'], [20, '#8d4423']];

export const WZORY: Record<Wzor, Recipe> = {
  // 16 deseczek po 32 px: pióro i wpust, lakier, sęki, odciski rąk na wysokości barku nie wracają, bo kafel ma 1.4 m
  boazeria: {
    grain: 0.12, bump: 0.14,
    px: (x, y) => { const b = (x / 32) | 0, q = x % 32, g = wood(y + b * 131, x * 1.15 + b * 60, b), l = los(b, 3), e = q < 2 ? 0.2 : q < 4 ? 0.55 : q < 6 ? 1.2 : q > 30 ? 0.5 : q > 28 ? 0.86 : 1, v = (84 + g * 96) * (0.8 + l * 0.36) * e, w = 1.06 + los(b, 5) * 0.14; return [v * w, v * 0.965, v * (0.8 + los(b, 7) * 0.1), q < 3 ? 0 : q > 29 ? 60 : 150 + g * 60]; },
    paint: s => {
      for (let i = 0; i < 18; i++) { const b = (s.r() * 16) | 0, x = b * 32 + 10 + s.r() * 13, y = s.r() * N, r = 3.5 + s.r() * 4.5; wrap(s.c, x, y, 30, () => { for (let k = 4; k > 0; k--) { s.c.strokeStyle = s.g(40 + k * 12, 0.5, 0.35); s.c.lineWidth = 1.4; s.c.beginPath(); s.c.ellipse(0, 0, r * (0.7 + k * 0.22), r * (0.9 + k * 0.75), 0, 0, TAU); s.c.stroke(); } s.c.fillStyle = s.g(34, 0.95, 0.3); s.c.beginPath(); s.c.ellipse(0, 0, r * 0.75, r, 0, 0, TAU); s.c.fill(); }); wrap(s.h, x, y, 30, () => { s.h.fillStyle = '#400'; s.h.beginPath(); s.h.ellipse(0, 0, r * 0.8, r, 0, 0, TAU); s.h.fill(); }); }
      for (let i = 0; i < 16; i++) zaciek(s, i * 32 + 8 + s.r() * 18, s.r() * N, 5 + s.r() * 9, 90 + s.r() * 200, '30,18,8', 0.3); for (let b = 0; b < 16; b++) { s.c.fillStyle = s.g(28, 0.9); dot(s.c, b * 32 + 17, (los(b, 9) * 40 + 60) | 0, 1.7); dot(s.c, b * 32 + 17, (los(b, 10) * 40 + 320) | 0, 1.7); } blots(s, 14, 40, 76, 30, 110, 0.32, 0.2);
    },
  },
  // góra: koguty przy drzewku; dół: rozety, ptaszki i serca
  wycinanka: {
    grain: 0.16, bump: 0.22, px: (x, y) => { const v = 0.86 + at(x, y) * 0.22, d = at(x * 1.7 + 80, y * 0.6 + 30) > 0.63 ? 0.9 : 1; return [201 * v * d, 189 * v * d, 158 * v * d, 118 + at(x + 9, y + 40) * 40]; },
    paint: s => {
      const c = s.c; for (const o of [0, 256]) { brzeg(c, o + 8, 1); brzeg(c, o + 248, -1); }
      kogut(c, 104, 148, 0.92, 1, [CZERN, `${RDZA}|${MIOD}|${KREW}`, MIOD]); kogut(c, 408, 148, 0.92, -1, [CZERN, `${LISC}|${MIOD}|${KREW}`, RDZA]); drzewko(c, 256, 222, 178, true); for (const x of [10, 502]) { rozeta(c, x, 58, 15, 6, [KREW, MIOD]); }
      c.save(); c.translate(0, 256); for (const [x, m] of [[0, 1], [512, 1], [256, 0]]) { rozeta(c, x, 128, 74, 12, m ? [CZERN, RDZA, MIOD] : [KREW, LISC, MIOD], !m); for (let k = 0; k < 12; k++) { const a = ((k + 0.5) / 12) * TAU; c.fillStyle = k % 2 ? MODRY : CZERN; dot(c, x + Math.cos(a) * 82, 128 + Math.sin(a) * 82, 4.5); } }
      for (const x of [128, 384]) { c.strokeStyle = LISC; c.lineWidth = 6; c.beginPath(); c.moveTo(x, 214); c.lineTo(x, 92); c.stroke(); c.fillStyle = LISC; for (let k = 0; k < 5; k++) for (const m of [-1, 1]) leafP(c, x, 206 - k * 20, 32 - k * 3, 9, -Math.PI / 2 + m * 1.05); rozeta(c, x, 72, 28, 8, [KREW, MIOD, CZERN]); for (const m of [-1, 1]) kogut(c, x + m * 40, 190, 0.3, -m, [KREW, `${MIOD}|${CZERN}`, MIOD]); } c.restore();
      // farba przetarta do wapna, kopeć i zacieki
      for (let i = 0; i < 90; i++) plama(c, s.r() * N, s.r() * N, 1.5 + s.r() * 6, s.r, `rgba(176,164,134,${0.35 + s.r() * 0.5})`); for (let i = 0; i < 12; i++) zaciek(s, s.r() * N, s.r() * N, 8 + s.r() * 16, 60 + s.r() * 150, '52,38,22', 0.34); blots(s, 16, 40, 70, 30, 110, 0.3, 0.3); cracks(s, 6, 16, 46, 1.2);
    },
  },
  // wełniany pasiak: 256 px powtórzone dwa razy, prążek osnowy, kurz i dziury po molach
  lowicz: {
    grain: 0.22, bump: 0.35, paint: s => {
      const sum = WELNA.reduce((a, b) => a + b[0], 0), k = 256 / sum; s.h.fillStyle = '#808080'; s.h.fillRect(0, 0, N, N); for (const o of [0, 256]) { let x = o; for (const [w, f] of WELNA) { s.c.fillStyle = f; s.c.fillRect(x, 0, w * k + 0.6, N); x += w * k; } }
      /* splot rzadki i nierówny: gęsty, równy prążek daje morę na ścianie bocznej */ for (let y = 0; y < N; y += 8) for (let x = 0; x < N; x += 32) { const a = los(x, y, 7), g = (x / 32) % 2 ? 4 : 0; s.c.fillStyle = `rgba(0,0,0,${0.08 + a * 0.16})`; s.c.fillRect(x, y + g, 32, 2 + a); s.h.fillStyle = `rgba(0,0,0,${0.2 + a * 0.25})`; s.h.fillRect(x, y + g, 32, 2 + a); } for (let i = 0; i < 2600; i++) { s.c.fillStyle = s.g(s.r() < 0.5 ? 26 : 190, 0.12 + s.r() * 0.14); s.c.fillRect(s.r() * N, s.r() * N, 1 + s.r() * 2, 3 + s.r() * 12); } s.c.fillStyle = 'rgba(112,102,88,.12)'; s.c.fillRect(0, 0, N, N);
      blots(s, 20, 118, 150, 40, 130, 0.3, 0.2); blots(s, 16, 20, 40, 24, 90, 0.42); for (let i = 0; i < 9; i++) plama(s.c, s.r() * N, s.r() * N, 2 + s.r() * 4, s.r, 'rgba(14,10,8,.85)'); for (let i = 0; i < 8; i++) zaciek(s, s.r() * N, s.r() * N, 14 + s.r() * 22, 120 + s.r() * 220, '20,14,10', 0.36);
    },
  },
  // blacha trapezowa: 8 fal na kafel, zakład arkuszy, wkręty i rdza spod każdego
  falista: {
    grain: 0.2, bump: 0.2,
    px: (x, y) => { const f = (x / 32) * TAU, fala = Math.sin(f), blik = Math.max(0, Math.sin(f + 0.9)) ** 6, dol = Math.max(0, -Math.sin(f + 0.35)) ** 3, r = at(x * 0.8, y * 0.5), jt = mod(y - 150, N), lap = jt < 4 ? 0.34 : jt < 12 ? 1.16 : jt > N - 10 ? 0.8 : 1, rust = gladko(0.56, 0.82, r + 0.3 * Math.max(0, 1 - jt / 120) + 0.17 * gladko(430, 508, jt)), v = (116 + fala * 16 + blik * 62 - dol * 62) * lap * (0.88 + at(x * 2, y * 2) * 0.22); return [v * (1 - rust * 0.1), v * (1 - rust * 0.34), v * (1.04 - rust * 0.54), 128 + fala * 88 - rust * 30]; },
    paint: s => { for (let k = 0; k < 8; k++) for (const y of [164, 420]) { const x = k * 64 + 8, l = 60 + los(k, y) * 170; if (los(k, y, 4) < 0.55) zaciek(s, x, y - 4, 8 + los(k, y, 1) * 9, l, '92,42,18', 0.7); s.c.fillStyle = s.g(40); dot(s.c, x, y, 4); s.c.fillStyle = s.g(120, 0.8, 0.5); dot(s.c, x - 1, y - 1, 2); s.h.fillStyle = '#fff'; dot(s.h, x, y, 4); } for (let i = 0; i < 9; i++) zaciek(s, s.r() * N, 150 + s.r() * 30, 8 + s.r() * 16, 120 + s.r() * 240, '58,38,26', 0.4); for (let i = 0; i < 6; i++) { const x = s.r() * N, y = s.r() * N, r = 16 + s.r() * 26; wrap(s.c, x, y, r, () => { const g = s.c.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.7, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); s.c.fillStyle = g; s.c.fillRect(-r, -r, r * 2, r * 2); }); } blots(s, 14, 30, 60, 30, 100, 0.3); },
  },
  // mur z polnych kamieni: granit różowy, szary i zielonkawy, zaprawa z mchem
  glazy: {
    grain: 0.28, bump: 0.5,
    px: (() => { const k = komorki(5, 8, 0.72, 11); return (x: number, y: number) => { const w = (at(x * 1.4, y * 1.4) - 0.5) * 26, w2 = (at(x * 1.4 + 200, y * 1.4 + 70) - 0.5) * 22; k(mod(x + w, N), mod(y + w2, N)); const d = kom.b - kom.a, l = los(kom.i, kom.j, 5), t = los(kom.i, kom.j, 6), n = at(x * 2.6 + kom.i * 90, y * 2.6 + kom.j * 70), v = (76 + l * 66) * (0.72 + n * 0.5) * (0.62 + 0.42 * gladko(0.06, 0.32, d)), z = gladko(0.07, 0.12, d), m = 62 + at(x * 3, y * 3) * 46, moss = gladko(0.52, 0.72, at(x * 0.8 + 60, y * 0.8)), r = t < 0.3 ? 1.1 : t < 0.55 ? 0.94 : 1, b = t < 0.3 ? 0.86 : t < 0.55 ? 0.9 : 1.0; return [v * r * z + m * (1 - z) * (1 - moss * 0.24), v * (t < 0.3 ? 0.9 : 1) * z + m * 0.96 * (1 - z), v * b * z + m * 0.86 * (1 - z) * (1 - moss * 0.3), z * (110 + 145 * gladko(0.05, 0.45, d)) + n * 20]; }; })(),
    paint: s => { for (let i = 0; i < 12; i++) zaciek(s, s.r() * N, s.r() * N, 12 + s.r() * 30, 110 + s.r() * 230, '18,20,14', 0.4); blots(s, 18, 26, 54, 24, 90, 0.4); blots(s, 8, 150, 180, 8, 30, 0.22); cracks(s, 4, 10, 30, 1.6); },
  },
  // caliza: łupek, tłuste warstwy węgla i żyły, które łapią światło lampy
  skala: {
    grain: 0.3, bump: 0.7,
    px: (() => { const k = komorki(11, 17, 0.95, 31); return (x: number, y: number) => { const w = (at(x * 0.7, y * 0.7) - 0.5) * 90, yy = mod(y + w * 0.6, N); k(mod(x + (at(x * 2, y * 2) - 0.5) * 16, N), yy); const l = los(kom.i, kom.j, 2), f = kom.b - kom.a, seam = Math.min(1, gladko(96, 112, yy) * (1 - gladko(138, 158, yy)) + gladko(352, 366, yy) * (1 - gladko(384, 402, yy))), sp = l > 0.93 ? 1.3 : 1, e = 0.5 + 0.5 * gladko(0, 0.14, f), v = ((22 + l * l * 84) * (1 - seam) * sp + (70 + l * 30) * seam) * e * (0.8 + at(x * 3, y * 3) * 0.4); return [v * (1 + seam * 0.06), v * (1 - seam * 0.02), v * (1.1 - seam * 0.24), 40 + l * 170 * gladko(0, 0.2, f)]; }; })(),
    paint: s => {
      for (let i = 0; i < 11; i++) { let x = s.r() * N, y = s.r() * N, a = (s.r() - 0.5) * 0.9 + (s.r() < 0.3 ? 1.1 : 0); const gold = s.r() < 0.12, n = 6 + ((s.r() * 9) | 0); for (let k = 0; k < n; k++) { a += (s.r() - 0.5) * 0.7; const l = 8 + s.r() * 20, x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l, w = 0.8 + s.r() * 2.6; if (s.r() < 0.78) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { s.c.lineCap = 'round'; s.c.strokeStyle = gold ? 'rgba(150,120,70,.5)' : 'rgba(120,132,150,.5)'; s.c.lineWidth = w * 2.6; s.c.beginPath(); s.c.moveTo(x + ox, y + oy); s.c.lineTo(x2 + ox, y2 + oy); s.c.stroke(); s.c.strokeStyle = gold ? 'rgba(206,182,128,.9)' : 'rgba(198,212,228,.92)'; s.c.lineWidth = w; s.c.stroke(); s.h.strokeStyle = '#f00'; s.h.lineWidth = w * 1.6; s.h.beginPath(); s.h.moveTo(x + ox, y + oy); s.h.lineTo(x2 + ox, y2 + oy); s.h.stroke(); } x = x2; y = y2; } }
      for (let i = 0; i < 300; i++) { const x = s.r() * N, y = s.r() * N, q = 0.5 + s.r() ** 3 * 2.4; s.c.fillStyle = s.r() < 0.25 ? 'rgba(206,186,136,.75)' : 'rgba(186,200,218,.75)'; s.c.save(); s.c.translate(x, y); s.c.rotate(s.r() * 3); s.c.fillRect(-q, -q * 0.5, q * 2, q); s.c.restore(); } blots(s, 16, 8, 24, 30, 110, 0.5);
    },
  },

  // ---------------------------------------------------------------- podłogi
  lastryko: {
    grain: 0.1, bump: 0.12, px: (x, y) => { const v = 96 + at(x, y) * 34; return [v, v * 0.98, v * 0.93, 140]; },
    paint: s => {
      const K = [[196, 0.04], [172, 0.12], [58, 0], [44, 0.05], [112, 0.3], [104, -0.1], [150, 0.02]]; for (let i = 0; i < 3400; i++) { const x = s.r() * N, y = s.r() * N, r = i < 500 ? 4 + s.r() * 5 : 1.2 + s.r() * 3, [v, w] = K[(s.r() * 6.99) | 0], n = 4 + ((s.r() * 3) | 0), a0 = s.r() * TAU; s.c.fillStyle = s.g(v * (0.85 + s.r() * 0.3), 0.92, w); const f = () => { s.c.beginPath(); for (let k = 0; k < n; k++) { const a = a0 + (k / n) * TAU, d = r * (0.7 + s.r() * 0.5); k ? s.c.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.8) : s.c.moveTo(Math.cos(a) * d, Math.sin(a) * d * 0.8); } s.c.fill(); }; if (x < 10 || y < 10 || x > N - 10 || y > N - 10) wrap(s.c, x, y, 10, f); else { s.c.translate(x, y); f(); s.c.translate(-x, -y); } }
      // listwy cynkowe co metr, wydeptana ścieżka, rysy
      for (const q of [0, 256]) for (const [c, st] of [[s.c, s.g(48, 0.9)], [s.h, '#200']] as const) { c.fillStyle = st; c.fillRect(q, 0, 4, N); c.fillRect(0, q, N, 4); } s.c.fillStyle = s.g(150, 0.5, 0.2); for (const q of [0, 256]) { s.c.fillRect(q + 1.4, 0, 1.2, N); s.c.fillRect(0, q + 1.4, N, 1.2); } cracks(s, 5, 30, 34, 1.7); blots(s, 22, 34, 66, 30, 120, 0.4, 0.15); for (let i = 0; i < 5; i++) plama(s.c, s.r() * N, s.r() * N, 5 + s.r() * 12, s.r, s.g(52, 0.55, 0.3));
    },
  },
  // PCW z lat siedemdziesiątych: kółka w kratkę, przetarte do szmaty, przypalone niedopałkami
  gumolit: {
    grain: 0.1, bump: 0.1, paint: s => {
      const n = 8, w = N / n; s.h.fillStyle = '#909090'; s.h.fillRect(0, 0, N, N); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (i + j) % 2, x = i * w, y = j * w; s.c.fillStyle = s.g(o ? 124 : 104, 1, o ? 0.06 : 0.12); s.c.fillRect(x, y, w, w); s.c.save(); s.c.translate(x + w / 2, y + w / 2); s.c.fillStyle = s.g(o ? 96 : 138, 0.9, 0.12); s.c.beginPath(); s.c.roundRect(-w * 0.36, -w * 0.36, w * 0.72, w * 0.72, w * 0.26); s.c.fill(); s.c.fillStyle = s.g(o ? 138 : 88, 0.9, 0.16); dot(s.c, 0, 0, w * 0.2); s.c.fillStyle = s.g(o ? 78 : 128, 0.9, 0.1); dot(s.c, 0, 0, w * 0.09); s.c.restore(); }
      for (let i = 0; i < 26; i++) plama(s.c, s.r() * N, s.r() * N, 14 + s.r() * 46, s.r, s.g(104 + s.r() * 26, 0.34, 0.06)); for (let i = 0; i < 700; i++) { s.c.fillStyle = s.g(s.r() < 0.6 ? 60 : 170, 0.28, 0.1); s.c.fillRect(s.r() * N, s.r() * N, 3 + s.r() * 10, 1 + s.r()); } for (const [c, st] of [[s.c, s.g(40, 0.85)], [s.h, '#000']] as const) { c.fillStyle = st; c.fillRect(0, 254, N, 3); } for (let i = 0; i < 7; i++) plama(s.c, s.r() * N, s.r() * N, 8 + s.r() * 26, s.r, s.g(70 + s.r() * 26, 0.6, 0.35)); for (let i = 0; i < 9; i++) { const x = s.r() * N, y = s.r() * N; s.c.fillStyle = s.g(26, 0.9, 0.3); dot(s.c, x, y, 2.6); s.c.strokeStyle = s.g(64, 0.6, 0.8); s.c.lineWidth = 1.6; s.c.beginPath(); s.c.arc(x, y, 4, 0, TAU); s.c.stroke(); } blots(s, 22, 34, 70, 30, 120, 0.42, 0.25); cracks(s, 4, 18, 36, 1.8);
    },
  },
  // nadruk drewna na płycie: co drugi rząd ma ten sam sęk, styki spuchły od wody
  panele: {
    grain: 0.08, bump: 0.06,
    px: (x, y) => { const b = (y / 64) | 0, q = y % 64, pr = b % 2, jx = mod(x - los(b, 21) * N, N), g = wood(jx + pr * 170, q + pr * 90, 1 + pr), l = 0.9 + los(b, 22) * 0.16, sw = gladko(13, 2, Math.min(jx, N - jx)), e = q < 1.6 || jx < 2 ? 0.26 : q < 4 || q > 61 ? 0.84 : 1, v = (112 + g * 52) * l * e * (1 - sw * 0.2); return [v * (1.03 + sw * 0.08), v * 0.98, v * (0.88 - sw * 0.1), q < 2 || jx < 2 ? 20 : 150 + sw * 80]; },
    paint: s => { for (let b = 0; b < 8; b++) { const x = (los(b % 2, 23) * 300 + los(b, 21) * N) % N, y = b * 64 + 34; wrap(s.c, x, y, 34, () => { for (let k = 3; k > 0; k--) { s.c.strokeStyle = s.g(84 + k * 9, 0.4, 0.15); s.c.lineWidth = 2.4; s.c.beginPath(); s.c.ellipse(0, 0, k * 9, k * 4.4, 0, 0, TAU); s.c.stroke(); } s.c.fillStyle = s.g(66, 0.6, 0.2); s.c.beginPath(); s.c.ellipse(0, 0, 5, 3, 0, 0, TAU); s.c.fill(); }); } for (let i = 0; i < 12; i++) plama(s.c, s.r() * N, ((s.r() * 8) | 0) * 64 + (s.r() < 0.5 ? 3 : 61), 3 + s.r() * 5, s.r, s.g(150, 0.7, 0.2)); blots(s, 16, 40, 80, 30, 110, 0.3, 0.2); for (let i = 0; i < 16; i++) { s.c.strokeStyle = s.g(60, 0.3); s.c.lineWidth = 1; const x = s.r() * N, y = s.r() * N; s.c.beginPath(); s.c.moveTo(x, y); s.c.lineTo(x + (s.r() - 0.5) * 120, y + (s.r() - 0.5) * 40); s.c.stroke(); } },
  },
  // przemysłowa wylewka: 1 kafel = 3 m, żółta linia 45 cm od przodu, olej, ślady opon
  hala: {
    grain: 0.16, bump: 0.24, px: (x, y) => { const v = 92 + at(x, y) * 46 + (at(x * 4, y * 4) - 0.5) * 16; return [v, v * 0.995, v * 0.97, 130 + at(x * 2, y * 2) * 50]; },
    paint: s => {
      const c = s.c, ly = N * (1 - 0.15), lw = 19; for (let x = 0; x < N; x += 32) { c.fillStyle = 'rgba(168,128,44,.9)'; c.fillRect(x, ly - lw / 2, 32, lw); c.fillStyle = 'rgba(26,24,22,.9)'; c.beginPath(); c.moveTo(x + 6, ly + lw / 2); c.lineTo(x + 20, ly + lw / 2); c.lineTo(x + 30, ly - lw / 2); c.lineTo(x + 16, ly - lw / 2); c.fill(); } for (let i = 0; i < 80; i++) plama(c, s.r() * N, ly + (s.r() - 0.5) * lw, 2 + s.r() * 7, s.r, `rgba(104,102,98,${0.6 + s.r() * 0.4})`);
      for (const [q, st, w] of [[s.c, s.g(34, 0.9), 3], [s.h, '#000', 5]] as const) { q.fillStyle = st; q.fillRect(254, 0, w, N); q.fillRect(0, 200, N, w); } for (let i = 0; i < 6; i++) { const y = s.r() * N, a = (s.r() - 0.5) * 0.3; for (const d of [0, 34]) { c.strokeStyle = s.g(40, 0.22); c.lineWidth = 9; c.beginPath(); c.moveTo(-10, y + d); c.quadraticCurveTo(256, y + d + a * 260, N + 10, y + d); c.stroke(); } } for (let i = 0; i < 5; i++) { const x = s.r() * N, y = s.r() * N, r = 26 + s.r() * 44; for (let k = 0; k < 7; k++) { const a = s.r() * TAU, d = r * s.r() * 0.8, q = r * (0.35 + s.r() * 0.6); wrap(c, x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * 0.7, q, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, s.g(30, 0.34, 0.12)); g.addColorStop(0.55, s.g(34, 0.2, 0.12)); g.addColorStop(1, s.g(38, 0, 0.12)); c.fillStyle = g; c.fillRect(-q, -q, q * 2, q * 2); }); } for (let k = 0; k < 5; k++) { const a = s.r() * TAU; plama(c, x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r, 1.5 + s.r() * 4, s.r, s.g(30, 0.4, 0.1)); } } cracks(s, 7, 34, 36, 1.8); blots(s, 20, 36, 66, 30, 130, 0.36);
    },
  },
  // jodełka: klepki 7×35 cm pod kątem 45°, dwa kierunki łapią światło inaczej
  jodelka: {
    grain: 0.14, bump: 0.16,
    px: (x, y) => { const W = N / 15, X = x - y, Y = x + y, i = Math.floor(X / W), j = Math.floor(Y / W), k = mod(i - j, 10), fx = X / W - i, fy = Y / W - j, hor = k < 5, al = (hor ? k + fx : 9 - k + fy) * W, ac = (hor ? fy : fx) * W, s = hor ? i - k : i, t = hor ? j : j - (9 - k), id = mod(s + t, 30) * 31 + mod(s - t, 30) + (hor ? 0 : 977), e = Math.min(ac, W - ac, al, 5 * W - al), g = wood(al + los(id, 1) * 400, ac + los(id, 2) * 400, (los(id, 3) * 5) | 0), v = (80 + g * 84) * (0.78 + los(id, 4) * 0.34) * (hor ? 1.08 : 0.84) * (e < 1.6 ? 0.36 : 1), up = los(id, 5) > 0.95 ? 0.5 : 1; return [v * 1.08 * up, v * 0.95 * up, v * 0.78 * up, e < 1.6 ? 10 : 110 + los(id, 6) * 80]; },
    paint: s => { blots(s, 22, 34, 80, 30, 120, 0.36, 0.15); for (let i = 0; i < 6; i++) plama(s.c, s.r() * N, s.r() * N, 10 + s.r() * 22, s.r, s.g(44, 0.36, 0.25)); for (let i = 0; i < 40; i++) { s.c.strokeStyle = s.g(s.r() < 0.5 ? 46 : 150, 0.3); s.c.lineWidth = 1; const x = s.r() * N, y = s.r() * N; s.c.beginPath(); s.c.moveTo(x, y); s.c.lineTo(x + (s.r() - 0.5) * 70, y + (s.r() - 0.5) * 30); s.c.stroke(); } },
  },
  // kamienne płyty wytarte pośrodku, w fugach ziemia
  plyty: {
    grain: 0.24, bump: 0.4, paint: s => {
      s.c.fillStyle = s.g(40, 1, 0.1); s.c.fillRect(0, 0, N, N); s.h.fillStyle = '#100'; s.h.fillRect(0, 0, N, N); const R = [0, 118, 262, 380, 512]; for (let j = 0; j < 4; j++) { let x = j % 2 ? -60 : 0; const x0 = x; while (x < x0 + N - 4) { const last = x0 + N - x, w = last < 230 ? last : 96 + s.r() * 96, v = 88 + s.r() * 52, h = R[j + 1] - R[j], xx = mod(x, N), t = s.r(); slab(s.c, xx + 4, R[j] + 4, w - 8, h - 8, 9, `rgb(${v * (t < 0.3 ? 1.06 : 1)},${v * 0.98},${v * (t < 0.3 ? 0.86 : 0.95)})`); slab(s.h, xx + 4, R[j] + 4, w - 8, h - 8, 12, `rgb(${120 + s.r() * 60},0,0)`); slab(s.h, xx + 14, R[j] + 14, w - 28, h - 28, 22, `rgb(${160 + s.r() * 50},0,0)`); slab(s.c, xx + 20, R[j] + 20, w - 40, h - 40, 26, s.g(v * 1.14, 0.26)); if (s.r() < 0.45) for (const [c, st] of [[s.c, s.g(32, 0.9)], [s.h, '#000']] as const) { c.strokeStyle = st; c.lineWidth = 2.4; c.beginPath(); c.moveTo(xx + w * 0.2, R[j] + 4); for (let q = 1; q < 6; q++) c.lineTo(xx + w * (0.2 + q * 0.16 * (t - 0.35) + (los(j, q, (x | 0)) - 0.5) * 0.12), R[j] + (h * q) / 6); c.lineTo(xx + w * (0.2 + (t - 0.35) * 0.96), R[j] + h - 5); c.stroke(); } x += w; } }
      blots(s, 26, 30, 64, 24, 110, 0.42); blots(s, 8, 60, 80, 20, 60, 0.35, -0.2);
    },
  },
};
