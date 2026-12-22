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
/** Maluje w*h pikseli CSS w skali q. Kolor 0..255 bez przemnożenia, krycie 0..1. */
function bake(w: number, h: number, q: number, f: Px): HTMLCanvasElement {
  const cv = document.createElement('canvas'), W = (cv.width = Math.round(w * q)), H = (cv.height = Math.round(h * q)), c = cv.getContext('2d')!, im = c.createImageData(W, H), d = im.data, o = [0, 0, 0, 1];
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
  add(`.paper{border-image-source:${url(paper(440, 400, 22, 1, 6))}}`);
}
function tint(src: HTMLCanvasElement, color: string) { const cv = document.createElement('canvas'), c = cv.getContext('2d')!; cv.width = src.width; cv.height = src.height; c.drawImage(src, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.45; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(src, 0, 0); return cv; }
