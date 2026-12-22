// Sprawdza układ map: meble nie nachodzą na siebie, talizman ma miejsce, każdy demon ma gdzie mieszkać.
import { LEVELS } from '../src/data/levels.ts';
import { PROPS } from '../src/data/props.ts';
import { DEMONS, DEMON_ORDER } from '../src/data/demons.ts';
import { Nav } from '../src/sim/nav.ts';
const all = LEVELS.flatMap(l => l.people.map(p => p.id)); for (const id of new Set(all)) if (all.filter(x => x === id).length > 1) console.log('powtórzone id osoby', id);
for (const lv of LEVELS) {
  const say = s => console.log(lv.id, s), nav = new Nav(lv);
  for (const r of lv.rooms) {
    const b = r.props.map(p => ({ k: p.kind, a: p.x - PROPS[p.kind].w / 2, z: p.x + PROPS[p.kind].w / 2, y0: PROPS[p.kind].lift, y1: PROPS[p.kind].lift + PROPS[p.kind].h }));
    for (const p of b) if (p.a < -2 || p.z > r.w + 2) say(`${r.id}: ${p.k} wystaje ${p.a}..${p.z} z ${r.w}`);
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (Math.min(b[i].z, b[j].z) - Math.max(b[i].a, b[j].a) > 6 && Math.min(b[i].y1, b[j].y1) - Math.max(b[i].y0, b[j].y0) > 4) say(`${r.id}: ${b[i].k} na ${b[j].k}`);
    if (lv.seal.room === r.id) for (const p of b) if (p.y1 > 92 && p.a < lv.seal.x + 31 && p.z > lv.seal.x - 31) say(`talizman za ${p.k}`);
    for (const o of lv.rooms) if (!nav.path(r.id, r.x + 20, o.id, o.x + 20)) say(`brak drogi ${r.id}>${o.id}`);
  }
  for (const s of lv.stairs) { const a = lv.rooms.find(r => r.id === s.from), b = lv.rooms.find(r => r.id === s.to); if (!a || !b || b.floor !== a.floor + 1 || s.x0 <= a.x || s.x0 >= a.x + a.w || s.x1 <= b.x || s.x1 >= b.x + b.w) say(`złe schody ${s.from}>${s.to}`); }
  for (const id of DEMON_ORDER) { const n = lv.rooms.reduce((q, r) => q + r.props.filter(p => DEMONS[id].anchors.includes(PROPS[p.kind].anchor)).length, 0); if (n < 2) say(`${id}: siedlisk ${n}`); }
}
console.log('map:', LEVELS.length);
