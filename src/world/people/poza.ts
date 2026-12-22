/**
 * Poza to zestaw liczb, które da się mieszać wagami. Kończyny opisują punkty (dłoń, kostka), a kąty liczy z nich szkielet.
 * Konwencja stron: L lewa, P prawa, a `x` rośnie zawsze NA ZEWNĄTRZ ciała, więc obie strony wpisuje się tak samo.
 */
const ZERO = {
  // miednica: przesunięcie (m) i obrót
  mx: 0, my: 0, mz: 0, mrx: 0, mry: 0, mrz: 0,
  k1x: 0, k1y: 0, k1z: 0, k2x: 0, k2y: 0, k2z: 0, sx: 0, sy: 0, sz: 0, gx: 0, gy: 0, gz: 0,
  /** Ile głowa podąża za wzrokiem. */ patrz: 1,
  // dłoń względem barku w długościach ręki, kierunek łokcia, palców, wnętrza dłoni, zaciśnięcie, bark w górę i w przód
  Lx: 0.12, Ly: -0.94, Lz: 0.06, Lex: 0.35, Ley: -0.1, Lez: -1, Lfx: 0, Lfy: -1, Lfz: 0.12, Ldx: -1, Ldy: 0, Ldz: 0, Lzw: 0.28, Lbg: 0, Lbp: 0, /** Cel dłoni jedzie z głową (0..1), np. przy poprawianiu okularów. */ Lgl: 0,
  Px: 0.12, Py: -0.94, Pz: 0.06, Pex: 0.35, Pey: -0.1, Pez: -1, Pfx: 0, Pfy: -1, Pfz: 0.12, Pdx: -1, Pdy: 0, Pdz: 0, Pzw: 0.28, Pbg: 0, Pbp: 0, Pgl: 0,
  // stopa względem miejsca spoczynku (m), pochylenie (dodatnie = pięta w górę), skręt na zewnątrz, zgięcie palców, kolano na zewnątrz, czy niesie ciężar
  Lsx: 0, Lsy: 0, Lsz: 0, Lsp: 0, Lsk: 0.16, Lsn: 0, Lko: 0.12, Lpl: 1,
  Psx: 0, Psy: 0, Psz: 0, Psp: 0, Psk: 0.16, Psn: 0, Pko: 0.12, Ppl: 1,
  // twarz: szczęka 0..1, szerokość ust, uśmiech, górna warga, brwi w górę, brwi zmartwione(+)/gniewne(-), powieki 0..1.3, dolna powieka, źrenice zwężone
  szcz: 0, usz: 0, usm: 0, war: 0, brg: 0, brk: 0, pow: 0.97, dol: 0.08, zr: 0,
  /** Drżenie. */ drg: 0, /** 0 pionowo, 1 leży na plecach. */ lez: 0, /** Obrót leżącego na bok. */ bok: 0,
};
export type Poza = typeof ZERO;
export type Kanal = keyof Poza;
const KLUCZE = Object.keys(ZERO) as Kanal[];
export const REKI = KLUCZE.filter(k => /^[LP](x|y|z|e.|f.|d.|zw|b.|gl)$/.test(k)), REKA_L = REKI.filter(k => k[0] === 'L'), REKA_P = REKI.filter(k => k[0] === 'P'), TWARZ: Kanal[] = ['szcz', 'usz', 'usm', 'war', 'brg', 'brk', 'pow', 'dol', 'zr'], GLOWA: Kanal[] = ['sx', 'sy', 'sz', 'gx', 'gy', 'gz', 'patrz'], TULOW: Kanal[] = ['mx', 'my', 'mz', 'mrx', 'mry', 'mrz', 'k1x', 'k1y', 'k1z', 'k2x', 'k2y', 'k2z'];
export const nowa = (): Poza => ({ ...ZERO });
export function zeruj(p: Poza) { for (const k of KLUCZE) p[k] = ZERO[k]; }
export function wygas(p: Poza) { for (const k of KLUCZE) p[k] = 0; }
export function dodaj(p: Poza, q: Poza, w: number) { for (const k of KLUCZE) p[k] += q[k] * w; }
/** Nakłada q na p z wagą w, tylko w podanych kanałach. */
export function naloz(p: Poza, q: Poza, w: number, kanaly: Kanal[]) { if (w > 0) for (const k of kanaly) p[k] += (q[k] - p[k]) * w; }

export const kl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const gl = (a: number, b: number, x: number) => { const t = kl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mie = (a: number, b: number, k: number) => a + (b - a) * k;
/** Gładki szum -1..1 z liczby. */
export const szum = (x: number) => (Math.sin(x * 1.7) + Math.sin(x * 2.93 + 1.3) + Math.sin(x * 0.71 + 4.2)) / 3;
type S = 'L' | 'P';
/** Ustawia rękę: dłoń, łokieć, palce, wnętrze, zaciśnięcie. */
export function reka(p: Poza, s: S, d: readonly number[], e: readonly number[] | null, f: readonly number[], w: readonly number[], zw: number) {
  if (s === 'L') { p.Lx = d[0]; p.Ly = d[1]; p.Lz = d[2]; if (e) { p.Lex = e[0]; p.Ley = e[1]; p.Lez = e[2]; } p.Lfx = f[0]; p.Lfy = f[1]; p.Lfz = f[2]; p.Ldx = w[0]; p.Ldy = w[1]; p.Ldz = w[2]; p.Lzw = zw; }
  else { p.Px = d[0]; p.Py = d[1]; p.Pz = d[2]; if (e) { p.Pex = e[0]; p.Pey = e[1]; p.Pez = e[2]; } p.Pfx = f[0]; p.Pfy = f[1]; p.Pfz = f[2]; p.Pdx = w[0]; p.Pdy = w[1]; p.Pdz = w[2]; p.Pzw = zw; }
}
export function noga(p: Poza, s: S, x: number, y: number, z: number, sp: number, sn: number, pl: number) { if (s === 'L') { p.Lsx = x; p.Lsy = y; p.Lsz = z; p.Lsp = sp; p.Lsn = sn; p.Lpl = pl; } else { p.Psx = x; p.Psy = y; p.Psz = z; p.Psp = sp; p.Psn = sn; p.Ppl = pl; } }
