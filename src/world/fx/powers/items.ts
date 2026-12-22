import { BoxGeometry, BufferAttribute, CircleGeometry, Color, CylinderGeometry, DodecahedronGeometry, LatheGeometry, SphereGeometry, TorusGeometry, Vector2, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Drobiazgi, którymi rzucają demony. Kolor w wierzchołkach, środek w zerze, wielkość naturalna w metrach (lekko powiększone, żeby były widoczne z daleka). */
const col = (g: BufferGeometry, c: string, f?: (x: number, y: number, z: number) => string | null) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new Color(), p = g.attributes.position; for (let i = 0; i < n; i++) { k.set(f?.(p.getX(i), p.getY(i), p.getZ(i)) ?? c); a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new BufferAttribute(a, 3)); return g; };
const join = (gs: BufferGeometry[]) => { const g = mergeGeometries(gs.map(q => (q.index ? q.toNonIndexed() : q)))!; for (const q of gs) q.dispose(); return g; };
const CACHE = new Map<string, BufferGeometry>();
const once = (id: string, f: () => BufferGeometry) => () => { let g = CACHE.get(id); if (!g) CACHE.set(id, (g = f())); return g; };

export const items = {
  /** Klucz z kółkiem i zębami. */
  key: once('klucz', () => join([col(new TorusGeometry(0.06, 0.016, 7, 18), '#c9a24a').translate(0, 0.13, 0), col(new CylinderGeometry(0.014, 0.014, 0.22, 7), '#c9a24a').translate(0, -0.03, 0), col(new BoxGeometry(0.06, 0.028, 0.016), '#a8843a').translate(0.035, -0.12, 0), col(new BoxGeometry(0.045, 0.022, 0.016), '#a8843a').translate(0.028, -0.075, 0)])),
  phone: once('telefon', () => join([col(new BoxGeometry(0.12, 0.22, 0.016), '#15171c'), col(new BoxGeometry(0.104, 0.19, 0.004), '#9fc7d8').translate(0, 0, 0.009)])),
  coin: once('moneta', () => col(new CylinderGeometry(0.05, 0.05, 0.012, 18), '#c08a3c')),
  specs: once('okulary', () => join([col(new TorusGeometry(0.05, 0.009, 6, 18), '#2a2320').translate(-0.06, 0, 0), col(new TorusGeometry(0.05, 0.009, 6, 18), '#2a2320').translate(0.06, 0, 0), col(new BoxGeometry(0.03, 0.01, 0.01), '#2a2320'), col(new BoxGeometry(0.008, 0.01, 0.13), '#2a2320').translate(-0.11, 0, -0.065), col(new BoxGeometry(0.008, 0.01, 0.13), '#2a2320').translate(0.11, 0, -0.065)])),
  spoon: once('łyżka', () => join([col(new SphereGeometry(0.04, 10, 8), '#a9a79c').scale(0.8, 1.2, 0.35).translate(0, 0.1, 0), col(new CylinderGeometry(0.009, 0.012, 0.2, 6), '#a9a79c').translate(0, -0.04, 0)])),
  /** Fajansowy talerz z malowanym szlakiem. */
  plate: once('talerz', () => { const g = new LatheGeometry([[0, 0], [0.09, 0], [0.1, 0.012], [0.19, 0.034], [0.2, 0.043], [0.186, 0.046], [0.1, 0.022], [0, 0.014]].map(([x, y]) => new Vector2(x, y)), 36); return col(g, '#d9d2bd', (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); return y < 0.008 && r < 0.12 ? '#b9b29c' : r > 0.183 ? '#3a568c' : r > 0.115 && Math.cos(a * 9) > 0.35 ? '#b0453a' : null; }); }),
  cup: once('kubek', () => join([col(new LatheGeometry([[0, 0], [0.055, 0], [0.066, 0.02], [0.07, 0.12], [0.064, 0.12], [0.058, 0.02], [0, 0.014]].map(([x, y]) => new Vector2(x, y)), 20), '#cfc6ae', (_x, y) => (y > 0.1 ? '#5c7a55' : null)).translate(0, -0.06, 0), col(new TorusGeometry(0.036, 0.009, 6, 14), '#cfc6ae').translate(0.088, 0, 0)])),
  /** Skorupa talerza. */
  shard: once('skorupa', () => { const g = new CylinderGeometry(0.085, 0.07, 0.014, 5, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 0.55 + 0.45 * Math.abs(Math.sin(a * 2.3 + 0.7)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return col(g, '#d3ccb8', x => (x > 0.045 ? '#3a568c' : null)); }),
  /** Tafla szkła: cienki trójkąt. */
  glass: once('szklo', () => col(new CylinderGeometry(0.1, 0.1, 0.008, 3, 1).scale(0.7, 1, 1.25), '#cfe3e6')),
  rock: once('kamien', () => { const g = new DodecahedronGeometry(0.1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.78 + 0.34 * Math.abs(Math.sin(x * 31 + y * 17) * Math.cos(z * 23 + y * 9)); p.setXYZ(i, x * k, y * k * 0.86, z * k); } g.computeVertexNormals(); return col(g, '#6f675a', (_x, y) => (y > 0.05 ? '#8b8270' : null)); }),
  plank: once('drzazga', () => col(new BoxGeometry(0.05, 0.3, 0.02), '#5a3d24', (_x, y) => (Math.abs(y) > 0.14 ? '#8a6440' : null))),
  paper: once('kartka', () => { const g = new BoxGeometry(0.22, 0.3, 0.003, 6, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 14) * 0.03); g.computeVertexNormals(); return col(g, '#cfc7ae'); }),
  leaf: once('lisc', () => { const g = new CircleGeometry(0.11, 10).scale(0.5, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.6); g.computeVertexNormals(); return col(g, '#7a5a26', x => (Math.abs(x) < 0.01 ? '#4d3a1c' : null)); }),
  egg: once('jajo', () => { const g = new SphereGeometry(0.075, 14, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * (y > 0 ? 1.45 : 1.1)); } g.computeVertexNormals(); return col(g, '#d9bfa0'); }),
  /** Ogniwo łańcucha, długie na 0.2 m wzdłuż Y. */
  link: once('ogniwo', () => { const g = new TorusGeometry(0.065, 0.021, 8, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sign(p.getY(i)) * 0.035); g.computeVertexNormals(); return g; }),
  icicle: once('sopel', () => { const g = new CylinderGeometry(0.055, 0.004, 1, 7, 6).translate(0, -0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.22 * Math.sin(y * 23); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return col(g, '#bcd6de'); }),
  slipper: once('kapec', () => join([col(new SphereGeometry(0.09, 12, 8), '#7a3b32').scale(0.62, 0.55, 1.1).translate(0, 0.03, 0.06), col(new BoxGeometry(0.1, 0.025, 0.3), '#3a2a22')])),
  bucket: once('wiadro', () => join([col(new CylinderGeometry(0.16, 0.12, 0.28, 18, 1, true), '#7d8580'), col(new CylinderGeometry(0.12, 0.12, 0.012, 18), '#5d6460').translate(0, -0.14, 0), col(new TorusGeometry(0.16, 0.012, 6, 20), '#959c96').rotateX(Math.PI / 2).translate(0, 0.14, 0)])),
};
