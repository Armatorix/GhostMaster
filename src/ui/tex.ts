/** Faktury interfejsu liczone przy starcie: osmolone drewno, zaśniedziała blacha, nadpalony papier, wosk. Trafiają do arkusza stylów jako tła i ramki dziewięciopolowe. */

const G = new Float32Array(65536); { let s = 7919; for (let i = 0; i < G.length; i++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; G[i] = (s >>> 8) / 16777216; } }
/** Szum wartości; px > 0 zawija go w poziomie co px komórek (faktura powtarzalna). */
export function noise(x: number, y: number, px = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), w = (n: number) => (px ? ((n % px) + px) % px : n) & 255, x0 = w(xi), x1 = w(xi + 1), y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
  const p = G[y0 | x0], q = G[y0 | x1], r = G[y1 | x0], s = G[y1 | x1]; return p + (q - p) * a + (r - p + (p - q - r + s) * a) * b;
}
export const fbm = (x: number, y: number, px = 0) => noise(x, y, px) * 0.55 + noise(x * 2 + 17, y * 2 + 5, px * 2) * 0.29 + noise(x * 4 + 3, y * 4 + 41, px * 4) * 0.16;
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type Px = (x: number, y: number, o: number[]) => void;
/** Płótna w zwykłej pamięci: zapis do pliku z karty graficznej czekałby, aż skończy ona kompilować shadery lasu. */
const plain = (cv: HTMLCanvasElement) => cv.getContext('2d', { willReadFrequently: true })!;
/** Maluje w*h pikseli CSS w skali q. Kolor 0..255 bez przemnożenia, krycie 0..1. */
function bake(w: number, h: number, q: number, f: Px): HTMLCanvasElement {
  const cv = document.createElement('canvas'), W = (cv.width = Math.round(w * q)), H = (cv.height = Math.round(h * q)), c = plain(cv), im = c.createImageData(W, H), d = im.data, o = [0, 0, 0, 1];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { o[3] = 1; f((x + 0.5) / q, (y + 0.5) / q, o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = Math.max(0, Math.min(1, o[3])) * 255; }
  c.putImageData(im, 0, 0); return cv;
}
/** Odległość od brzegu prostokąta z postrzępieniem. */
const edge = (x: number, y: number, w: number, h: number) => Math.min(x, y, w - x, h - y);

/** Zwęglona deska półki: pęknięcia wzdłuż słojów, żar dawno zgasł, górna krawędź wykruszona. */
export const wood = () => bake(1024, 170, 1, (x, y, o) => {
  const P = 1024, wave = fbm((x / P) * 6, y * 0.012, 6) * 46, g = fbm((x / P) * 20, (y + wave) * 0.19, 20), fine = noise((x / P) * 128, (y + wave) * 0.9, 128), crack = sm(0.075, 0, Math.abs(fbm((x / P) * 13 + 4, (y + wave * 0.8) * 0.055 + 9, 13) - 0.5)), cross = sm(0.035, 0, Math.abs(noise((x / P) * 40, y * 0.05 + 30, 40) - 0.5)) * crack;
  const lip = 7 + 5 * fbm((x / P) * 30, 2, 30) + 3 * noise((x / P) * 100, 8, 100), k = 14 + g * 27 + fine * 7 - crack * 17 - cross * 8, hi = sm(lip + 5, lip, y) * (0.4 + 0.6 * g) * 46, down = 1 - 0.42 * sm(20, 170, y);
  o[0] = (k * 1.16 + hi * 1.1 + 2) * down; o[1] = (k * 0.93 + hi * 0.86 + 1) * down; o[2] = (k * 0.78 + hi * 0.64 + 1) * down; o[3] = sm(lip - 3, lip, y);
});

/** Blaszka: obrzeże z wybijanych kropek jak na wotach, śniedź w zagłębieniach. */
export const tin = (seed: number) => {
  const w = 220, h = 124, near = (v: number, n: number) => Math.min(v, n - v);
  const rim = (x: number, y: number) => { // przekrój: wywinięty brzeg, rowek, wybite guzki co 9 px, środek lekko pofalowany
    const e = edge(x, y, w, h) + (fbm(x * 0.05 + seed * 9, y * 0.05) - 0.5) * 2, bx = ((x + 4.5) % 9) - 4.5, by = ((y + 4.5) % 9) - 4.5, dx = near(x, w), dy = near(y, h), dot = dy < dx ? Math.hypot(bx, dy - 9) : Math.hypot(by, dx - 9);
    return Math.max(0, 1 - ((e - 2.8) / 2.6) ** 2) * 2.6 + Math.max(0, 1 - (dot / 2.7) ** 2) * 2.1 + sm(12, 15, e) * 0.9 + fbm(x * 0.035 + seed * 31, y * 0.045 + seed) * 5;
  };
  return bake(w, h, 1.4, (x, y, o) => {
    const e = edge(x, y, w, h) + (noise(x * 0.13 + seed * 5, y * 0.13) - 0.5) * 2 + (noise(x * 0.5, y * 0.5 + seed) - 0.5), n = rim(x, y), lit = Math.max(-1, Math.min(1.3, -((n - rim(x + 1, y)) * 0.6 + (n - rim(x, y + 1)) * 1)));
    const pat = sm(0.44, 0.72, fbm(x * 0.03 + seed * 13, y * 0.036 + 7)), rust = sm(0.6, 0.8, fbm(x * 0.05 + seed * 3, y * 0.05 + 21)), sc = sm(0.02, 0, Math.abs(noise(x * 0.018 + y * 0.09 + seed * 3, y * 0.02 - x * 0.012) - 0.5)) * 9, k = 37 + 6 * noise(x * 0.9, y * 0.9) + 8 * fbm(x * 0.015, y * 0.7) + lit * 30 + sc - 9 * sm(16, 60, e);
    o[0] = k * (1.04 - pat * 0.14 + rust * 0.2); o[1] = k * (0.98 + pat * 0.03 - rust * 0.06); o[2] = k * (0.9 - rust * 0.2); o[3] = sm(0.2, 1.3, e);
  });
};

/** Papier: włókna, zacieki i brzeg nadpalony na brązowo, czarno, a potem wcale. */
export const paper = (w: number, h: number, burn: number, q: number, seed: number) => bake(w, h, q, (x, y, o) => {
  const e = edge(x, y, w, h), bite = (fbm(x * 0.035 + seed, y * 0.035) - 0.42) * burn * 1.5 + (noise(x * 0.21, y * 0.21 + seed) - 0.5) * burn * 0.3 + (noise(x * 0.7, y * 0.7) - 0.5) * 1.6, d = e - Math.max(0, bite);
  const fib = noise(x * 0.12 + y * 0.6, y * 0.05 - x * 0.02) * 7 + noise(x * 1.1, y * 1.1) * 9, stain = sm(0.5, 0.74, fbm(x * 0.011 + seed * 3, y * 0.013 + 4)), ring = sm(0.018, 0, Math.abs(fbm(x * 0.011 + seed * 3, y * 0.013 + 4) - 0.56)), base = 143 + fib - stain * 15 - ring * 5, singe = sm(burn * 1.25, burn * 0.18, d), coal = sm(burn * 0.42, burn * 0.12, d + (noise(x * 0.4, y * 0.4) - 0.5) * 3);
  let r = base * 1.08, g = base * 0.96, b = base * 0.76; r += (58 - r) * singe * 0.88; g += (36 - g) * singe * 0.9; b += (20 - b) * singe * 0.92; r += (13 - r) * coal; g += (10 - g) * coal; b += (8 - b) * coal; o[0] = r; o[1] = g; o[2] = b; o[3] = sm(0, 1.6, d);
});

/** Placek wosku z odciśniętym brzegiem. */
export const wax = (w: number, h: number, seed: number, rgb: [number, number, number], round = 0) => {
  const R = Math.min(w, h) / 2, at = (x: number, y: number) => { const wob = (fbm(x * 0.045 + seed * 7, y * 0.045 + seed) - 0.5) * (round ? 9 : 7); if (round) return R - 1 - Math.hypot(x - w / 2, y - h / 2) + wob; const r = R * 0.75, dx = Math.max(0, r - x, x - (w - r)), dy = Math.max(0, r - y, y - (h - r)); return dx && dy ? r - Math.hypot(dx, dy) + wob * 0.8 : edge(x, y, w, h) + wob * 0.8 - 0.5; };
  const hgt = (x: number, y: number) => { const e = at(x, y), lip = round ? R * 0.3 : 6; return sm(0, lip * 0.62, e) * 3.4 - sm(lip * 0.8, lip * 1.35, e) * 1.7 + fbm(x * 0.07, y * 0.09 + seed) * 1.5; };
  return bake(w, h, 1.5, (x, y, o) => {
    const e = at(x, y), n = hgt(x, y), lx = n - hgt(x + 1, y), ly = n - hgt(x, y + 1), lit = -(lx * 0.55 + ly * 0.9), spec = Math.max(0, lit - 0.18) ** 2 * 1.9, k = 0.82 + lit * 0.62 + (fbm(x * 0.03 + seed, y * 0.06) - 0.5) * 0.26, thin = sm(5, 0, e) * 0.25;
    for (let i = 0; i < 3; i++) o[i] = Math.min(255, rgb[i] * (k + thin) + spec * 120); o[3] = sm(0, 1.3, e);
  });
};
/** Mała deseczka: przyciski poboczne i narzędzia. */
export const plank = (seed: number) => { const w = 200, h = 52; return bake(w, h, 1.5, (x, y, o) => { const e = edge(x, y, w, h) + (noise(x * 0.11 + seed * 3, y * 0.2) - 0.5) * 3 + (noise(x * 0.6, y * 0.6 + seed) - 0.5) * 1.4, wv = fbm(x * 0.02 + seed, y * 0.03) * 24, g = fbm(x * 0.035 + seed * 8, (y + wv) * 0.21), crack = sm(0.05, 0, Math.abs(fbm(x * 0.02 + seed * 4, (y + wv) * 0.07) - 0.5)), k = 26 + g * 26 - crack * 14 + sm(4.5, 1, e) * (y < h / 2 ? 34 : -14); o[0] = k * 1.16; o[1] = k * 0.96; o[2] = k * 0.8; o[3] = sm(0.2, 1.4, e); }); };

// ------------------------------------------------------------ tablice trzech rozdziałów

const breath = () => new Promise<void>(r => setTimeout(r));
/** Duża faktura liczona po kawałku między klatkami, żeby ekran tytułowy nie stanął. */
export async function bakeSlow(w: number, h: number, q: number, f: Px): Promise<HTMLCanvasElement> {
  const cv = document.createElement('canvas'), W = (cv.width = Math.round(w * q)), H = (cv.height = Math.round(h * q)), c = plain(cv), im = c.createImageData(W, H), d = im.data, o = [0, 0, 0, 1]; let t = performance.now();
  for (let y = 0, i = 0; y < H; y++) { for (let x = 0; x < W; x++, i += 4) { o[3] = 1; f((x + 0.5) / q, (y + 0.5) / q, o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = Math.max(0, Math.min(1, o[3])) * 255; } if (performance.now() - t > 7) { await breath(); t = performance.now(); } }
  c.putImageData(im, 0, 0); return cv;
}
export const WALL = [1024, 640] as const;
/** Wieś: pionowe dechy tablicy sołeckiej. Szpary, sęki, dwa rzędy gwoździ, u dołu wilgoć i mech. */
export const boards: Px = (x, y, o) => {
  const [W, H] = WALL, n = Math.floor(x / 128), u = x - n * 128, s = n * 37.3 + 5, wob = (noise(y * 0.05, s) - 0.5) * 3, e = Math.min(u, 128 - u) + wob, wv = fbm(u * 0.02 + s, y * 0.006) * 30, kx = 34 + noise(s, 1) * 60, ky = 130 + noise(s, 7) * 380, kd = Math.hypot(u - kx, (y - ky) * 0.55), bend = Math.exp(-kd * 0.035) * 26;
  const g = fbm((u + wv + bend) * 0.17 + s, y * 0.011), fine = noise((u + wv) * 0.9 + s, y * 0.03), crack = sm(0.04, 0, Math.abs(fbm((u + wv + bend) * 0.05 + s, y * 0.0055 + 9) - 0.5)), knot = sm(13, 4, kd), ring = sm(17, 13, kd) * sm(9, 13, kd), tone = 0.8 + 0.42 * noise(s, 3);
  let k = (19 + g * 27 + fine * 7 - crack * 15 - knot * 12 + ring * 7) * tone; k *= 0.16 + 0.84 * sm(-0.5, 3.4, e); k += sm(6.5, 4, e) * sm(2.4, 4, e) * 7;
  let r = k * 1.17, gr = k * 0.95, b = k * 0.77; const wet = sm(H * 0.62, H, y + (noise(x * 0.03, 3) - 0.5) * 120), moss = wet * sm(0.42, 0.62, fbm(x * 0.03, y * 0.035 + 40)) * (0.5 + 0.5 * sm(9, 1, e)); r *= 1 - wet * 0.35; gr *= 1 - wet * 0.28; b *= 1 - wet * 0.3; r += (29 - r) * moss * 0.6; gr += (35 - gr) * moss * 0.6; b += (20 - b) * moss * 0.6;
  for (const ny of [15, H - 15]) { const d = Math.hypot(u - 64, y - ny); if (d < 9) { const head = sm(4.6, 3.8, d), lit = head * (0.5 - (u - 64 + y - ny) * 0.09); r = r * (1 - sm(9, 3, d) * 0.5) * (1 - head) + head * (38 + lit * 46); gr = gr * (1 - sm(9, 3, d) * 0.5) * (1 - head) + head * (36 + lit * 42); b = b * (1 - sm(9, 3, d) * 0.5) * (1 - head) + head * (33 + lit * 36); } }
  const v = 1 - 0.34 * sm(0.55, 1, Math.hypot(x / W - 0.5, (y / H - 0.45) * 0.8) * 1.7); o[0] = r * v; o[1] = gr * v; o[2] = b * v;
};
/** Płyta: surowy beton, spoiny zalane smołą, zacieki spod okna i olejna lamperia, która odchodzi płatami. */
export const concrete: Px = (x, y, o) => {
  const [W, H] = WALL, blot = fbm(x * 0.011 + 3, y * 0.013), agg = noise(x * 0.8, y * 0.8), pit = sm(0.76, 0.9, noise(x * 0.33 + 7, y * 0.33)), streak = sm(0.5, 0.82, noise(x * 0.055 + 2, y * 0.0035)) * sm(H * 0.7, 20, y), form = sm(0.03, 0, Math.abs(((y * 0.0125) % 1) - 0.5)) * 0.5;
  let k = 45 + blot * 30 + agg * 9 - pit * 20 - streak * 15 - form * 5, r = k * 1.02, g = k, b = k * 0.95;
  // lamperia
  const top = H * 0.63 + (noise(x * 0.012, 5) - 0.5) * 3, inside = sm(top - 1, top + 1, y), flake = fbm(x * 0.021 + 11, y * 0.024 + 3) + (noise(x * 0.11, y * 0.11) - 0.5) * 0.12, on = inside * sm(0.36, 0.375, flake), lip = inside * sm(0.03, 0.005, Math.abs(flake - 0.383)); const p = 33 + blot * 14 + noise(x * 0.24, y * 0.05) * 4 + sm(26, 0, Math.abs(y - top - 70)) * 5; r += (p * 0.88 - r) * on; g += (p * 1.03 - g) * on; b += (p * 0.84 - b) * on; r += lip * 15; g += lip * 16; b += lip * 13;
  const line = sm(4.5, 3, Math.abs(y - top - 3)) * (0.5 + 0.5 * sm(0.32, 0.4, flake)); r += (44 - r) * line * 0.75; g += (27 - g) * line * 0.75; b += (22 - b) * line * 0.75;
  for (const jx of [W / 3, (2 * W) / 3]) { const d = Math.abs(x - jx + (noise(y * 0.04, jx) - 0.5) * 7), tar = sm(5.5, 3.6, d); r *= 1 - sm(16, 4, d) * 0.22; g *= 1 - sm(16, 4, d) * 0.22; b *= 1 - sm(16, 4, d) * 0.22; const q = 15 + noise(x * 0.3, y * 0.2) * 9; r += (q - r) * tar; g += (q - g) * tar; b += (q * 0.98 - b) * tar; }
  const crack = sm(0.009, 0, Math.abs(fbm(x * 0.006 + 21, y * 0.004 + 2) - 0.5)) * sm(0.6, 0.72, noise(x * 0.007 + 4, y * 0.006 + 9)) * (1 - inside); r *= 1 - crack * 0.6; g *= 1 - crack * 0.6; b *= 1 - crack * 0.6;
  const v = 1 - 0.36 * sm(0.5, 1, Math.hypot(x / W - 0.5, (y / H - 0.3) * 0.8) * 1.7); o[0] = r * v; o[1] = g * v; o[2] = b * v;
};
/** Ziemia obiecana: plandeka bilbordu. Fałdy ciągną się od oczek, dołem idzie brud, a róg oddarł wiatr. */
export const banner: Px = (x, y, o) => {
  const [W, H] = WALL; let fold = 0; for (const [ex, ey] of [[0, 0], [W * 0.33, -8], [W * 0.67, -8], [W, 0], [0, H]]) { const dx = x - ex, dy = y - ey, d = Math.hypot(dx, dy) + 14; fold += Math.sin(Math.atan2(dy, dx) * 17 + noise(d * 0.012, ex * 0.01 + ey) * 5) * Math.exp(-d * 0.0062); }
  const soft = fbm(x * 0.004 + 2, y * 0.006), crease = Math.max(...[0.25, 0.5, 0.75].map(q => sm(2.4, 0, Math.abs(x - W * q + (noise(y * 0.02, q * 40) - 0.5) * 3))), sm(2.4, 0, Math.abs(y - H * 0.5 + (noise(x * 0.02, 3) - 0.5) * 3))) * (0.4 + 0.6 * noise(x * 0.03, y * 0.03)), weave = (noise(x * 1.7, y * 0.4) + noise(x * 0.4, y * 1.7)) * 3, drip = sm(0.5, 0.85, noise(x * 0.07, y * 0.006 + 60)) * sm(H * 0.2, H, y), dirt = sm(H * 0.55, H, y + (fbm(x * 0.02, 4) - 0.5) * 180);
  let k = 116 + fold * 17 + soft * 24 + weave - crease * 12 - drip * 16; k *= 1 - 0.5 * dirt; k *= 0.9 + 0.22 * Math.exp(-((x / W - 0.5) ** 2) * 5) * sm(H * 0.8, 0, y);
  const T = W * 0.982 + H * 0.93 + (fbm(x * 0.018, y * 0.018 + 70) - 0.5) * 120 + (noise(x * 0.12, y * 0.12) - 0.5) * 9, d = T - (x + y), hole = sm(0, -1.5, d), curl = sm(26, 3, d) * sm(-1, 2, d); k += curl * 34 - sm(60, 26, d) * sm(20, 30, d) * 26;
  const e = Math.min(x, y, W - x, H - y), hem = sm(13, 11.5, e) * sm(10, 11.5, e); k *= 1 - hem * 0.25; o[0] = k * (0.95 + dirt * 0.07); o[1] = k * 1.0; o[2] = k * (1.0 - dirt * 0.12); o[3] = 1 - hole;
};
/** Emaliowana tabliczka: granatowa obwódka, odpryski z rdzą przy śrubach. */
export const enamel = () => { const w = 260, h = 64; return bake(w, h, 1.5, (x, y, o) => {
  const e = edge(x, y, w, h), cx = Math.min(x, w - x), cy = Math.min(y, h - y), corner = Math.max(0, 9 - cx) ** 2 + Math.max(0, 9 - cy) ** 2, d = Math.min(e, 9 - Math.sqrt(corner)), sc = Math.hypot(cx - 14, cy - 14), chip = fbm(x * 0.09 + 5, y * 0.1) * 0.62 + sm(15, 3, sc) * 0.36 + sm(6, 0, e) * 0.24, bare = sm(0.68, 0.7, chip), rust = sm(0.6, 0.7, chip), gloss = sm(9, 2, e) * (y < h / 2 ? 13 : -15), rim = sm(4.2, 5, e) * sm(8.2, 7.4, e), base = 148 + fbm(x * 0.02, y * 0.03) * 16 + gloss;
  let r = base * 1.02, g = base * 1.0, b = base * 0.9; r += (39 - r) * rim * 0.86; g += (48 - g) * rim * 0.86; b += (66 - b) * rim * 0.86; r += (104 - r) * rust * 0.5; g += (66 - g) * rust * 0.55; b += (44 - b) * rust * 0.55; const q = noise(x * 0.5, y * 0.5); r += (36 + q * 16 - r) * bare; g += (25 + q * 9 - g) * bare; b += (20 + q * 6 - b) * bare; const screw = sm(3.6, 2.8, sc), sl = Math.abs((cx - 14) * 0.8 + (cy - 14) * 0.6) < 0.7 ? -34 : 0; r += (74 + sl - r) * screw; g += (72 + sl - g) * screw; b += (66 + sl - b) * screw; o[0] = r; o[1] = g; o[2] = b; o[3] = sm(0.1, 1.2, d);
}); };
/** Folia z reklamy: zimna biel, zagięty róg, pęcherze powietrza. */
export const foil = () => { const w = 260, h = 64; return bake(w, h, 1.5, (x, y, o) => { const e = edge(x, y, w, h), cut = x + (h - y) - 17, d = Math.min(e, cut * 0.7), k = 150 + fbm(x * 0.012, y * 0.02) * 20 + noise(x * 0.9, y * 0.9) * 3 + sm(3, 0.8, e) * 14 - sm(0, 1, y / h) * 14, fold = sm(17, 15, cut) * sm(-1, 1, cut); o[0] = k * 0.97 - fold * 34; o[1] = k - fold * 32; o[2] = k * 0.99 - fold * 28; o[3] = sm(0.1, 1.1, d); }); };
/** Blacha domofonu: szczotkowana stal, cztery śruby. */
export const steel = () => { const w = 240, h = 110; return bake(w, h, 1.4, (x, y, o) => { const e = edge(x, y, w, h), cx = Math.min(x, w - x), cy = Math.min(y, h - y), sc = Math.hypot(cx - 11, cy - 11), screw = sm(4.4, 3.6, sc), k = 43 + noise(x * 0.03, y * 1.4) * 10 + fbm(x * 0.012, y * 0.03 + 8) * 14 + sm(3.4, 1.4, e) * (y < h / 2 ? 34 : -20) - sm(0.62, 0.76, fbm(x * 0.04, y * 0.05 + 3)) * 9 + screw * (22 - (cx + cy - 22) * 3) - (screw && Math.abs(cx - cy) < 0.8 ? 40 : 0); o[0] = k * 1.02; o[1] = k; o[2] = k * 0.96; o[3] = sm(0.1, 1.2, e); }); };
/** Gonty daszku nad tablicą: rzędy zachodzą na siebie, dołem wystrzępione. */
export const shingles = () => bake(512, 46, 1.5, (x, y, o) => { const row = Math.floor(y / 15), v = y - row * 15, off = (row % 2) * 16, n = Math.floor((x + off) / 32), u = x + off - n * 32, id = noise(((n % 16) + 16) % 16 + 0.5, row * 3.7 + 0.5), k = (25 + id * 20 + noise(u * 0.4 + id * 40, y * 0.05) * 12) * (0.45 + 0.55 * sm(0, 6, v)) * (0.35 + 0.65 * sm(0, 1.8, Math.min(u, 32 - u))), low = 43 + noise(((x / 512) * 64), 9, 64) * 5 - id * 3; o[0] = k * 1.1; o[1] = k * 0.98; o[2] = k * 0.82; o[3] = sm(low + 1, low - 1, y); });

const url = (cv: HTMLCanvasElement) => `url(${cv.toDataURL('image/webp', 0.92)})`;
/** Obrazy, z których korzysta też nakładka rysowana na płótnie. */
export const stamps: { scrap?: HTMLCanvasElement; cry?: HTMLCanvasElement; seal?: HTMLCanvasElement } = {};

/** Liczy faktury partiami (gra w tym czasie już działa na zwykłych kolorach) i dopina arkusz. */
export async function texture() {
  const st = document.createElement('style'), rest = () => new Promise(r => setTimeout(r)); document.head.append(st);
  const add = (css: string) => { st.append(css); };
  add(`.wax{border-image-source:${url(wax(240, 58, 3, [112, 27, 34]))}}`); add(`.plank{border-image-source:${url(plank(2))}}.plank:nth-child(even){border-image-source:${url(plank(5))}}`); await rest();
  const seal = (stamps.seal = wax(64, 64, 5, [188, 124, 48], 1)); void seal; add(`.sealed{background-image:${url(wax(56, 56, 8, [118, 28, 36], 1))}}`);
  const scrap = (stamps.scrap = paper(260, 60, 11, 1.5, 2)); stamps.cry = tint(scrap, '#7c1220'); add(`.scrap{border-image-source:${url(scrap)}}`); await rest();
  add(`.shelf{background-image:${url(wood())}}`); await rest(); const t = [1, 2, 3].map(i => url(tin(i))); add(`.tin{border-image-source:${t[0]}}.tin:nth-child(3n+2){border-image-source:${t[1]}}.tin:nth-child(3n){border-image-source:${t[2]}}`); await rest();
  add(`.paper{border-image-source:${url(paper(440, 400, 22, 1, 6))}}`); await rest();
  add(`.enamel{border-image-source:${url(enamel())}}`); add(`.foil{border-image-source:${url(foil())}}`); await rest(); add(`.plyta .status,.opened.plyta{border-image-source:${url(steel())}}`); add(`.wies .lights{background-image:${url(shingles())}}`);
  for (const [id, f] of [['wies', boards], ['plyta', concrete], ['ziemia', banner]] as const) { await rest(); add(`.wall.${id}{background-image:${url(await bakeSlow(...WALL, 0.8, f))}}`); }
}
function tint(src: HTMLCanvasElement, color: string) { const cv = document.createElement('canvas'), c = plain(cv); cv.width = src.width; cv.height = src.height; c.drawImage(src, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.45; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(src, 0, 0); return cv; }
