/** Sprawdza schody: bieg ma się mieścić w dolnym pokoju, wylot w górnym, a meble mają zostać widoczne. node tools/schody.mjs [--szukaj | --blisko] (blisko = najmniejsze przesunięcie) */
import { LEVELS } from '../src/data/levels.ts';
import { PROPS } from '../src/data/props.ts';
const near = process.argv.includes('--blisko'), find = near || process.argv.includes('--szukaj'), over = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
for (const l of LEVELS) {
  const room = id => l.rooms.find(r => r.id === id), cost = (s, x0, x1) => {
    const f = room(s.from), t = room(s.to), a = Math.min(x0, x1), b = Math.max(x0, x1); let c = 0;
    for (const p of f.props) { const w = PROPS[p.kind].w; c += over(a, b, f.x + p.x - w / 2, f.x + p.x + w / 2) / w * (PROPS[p.kind].h > 90 ? 1.3 : 0.7); }
    for (const p of t.props) { const w = PROPS[p.kind].w; c += over(a, b, t.x + p.x - w / 2, t.x + p.x + w / 2) / w * 0.35; }
    for (const [r, k] of [[f, 1.6], [t, 1]]) if (l.seal.room === r.id) c += over(a, b, r.x + l.seal.x - 28, r.x + l.seal.x + 28) / 56 * k;
    for (const o of l.stairs) if (o !== s) { const oa = Math.min(o.x0, o.x1), ob = Math.max(o.x0, o.x1); if (o.from === s.from) c += over(a - 14, b + 14, oa, ob) / 100 * 3; if (o.to === s.from) c += over(a - 8, b + 8, oa, ob) / 100 * 2.2; if (o.from === s.to) c += over(a - 8, b + 8, oa, ob) / 100 * 2.2; if (o.to === s.to) c += over(a - 14, b + 14, oa, ob) / 100 * 3; }
    return c; };
  for (const s of l.stairs) {
    const f = room(s.from), t = room(s.to), ok = (x0, x1) => Math.min(x0, x1) >= f.x + 12 && Math.max(x0, x1) <= f.x + f.w - 12 && Math.min(x0, x1) >= t.x + 12 && Math.max(x0, x1) <= t.x + t.w - 12, now = cost(s, s.x0, s.x1), good = ok(s.x0, s.x1);
    if (good && (near || !(find && now > 1.1))) continue; let best = null;
    if (find) for (let a = f.x + 14; a <= f.x + f.w - 14; a += 2) for (const run of [100, -100, 90, -90, 80, -80]) if (ok(a, a + run)) { const c = cost(s, a, a + run) + (Math.sign(run) === Math.sign(s.x1 - s.x0) ? 0 : near ? 1 : 0.15) + (100 - Math.abs(run)) * 0.01 + Math.abs((a + a + run) / 2 - (s.x0 + s.x1) / 2) * (near ? 0.02 : 0.0008); if (!best || c < best.c) best = { a, b: a + run, c }; }
    console.log(`${l.id.padEnd(11)} ${s.from}→${s.to}`.padEnd(38), `${s.x0}→${s.x1}`.padEnd(10), good ? 'zasłania' : 'POZA', now.toFixed(2).padStart(5), best ? `lepiej ${best.a}→${best.b} (${best.c.toFixed(2)})` : find ? 'brak miejsca' : '', `[wspólne ${Math.max(f.x, t.x)}..${Math.min(f.x + f.w, t.x + t.w)}]`);
  }
}
