import { LEVELS } from '../src/data/levels.ts';
import { Sim } from '../src/sim/sim.ts';
import type { DemonId } from '../src/data/types.ts';

/** Leniwy gracz: wszystko na „sam”, demony przenosi tylko wtedy, gdy zostały same w pokoju. */
export function lazy(level: number, ids: DemonId[], powers: number, seed: number, move = true) {
  const lv = LEVELS[level];
  const s = new Sim(lv, ids.map(id => ({ id, unlocked: [0, 1, 2, 3].map(k => k < powers) })), seed);
  for (const d of s.demons) d.auto = [true, true, true, true];
  let think = 0;
  while (s.status === 'play') {
    s.step(1 / 20); s.events.length = 0;
    if ((think -= 1 / 20) > 0) continue;
    think = 1.5;
    const count = (room: string) => s.inRoom(room).filter(p => p.mood !== 'panic').length;
    for (const d of s.demons) {
      if (d.moveCd > 0 || s.t < d.bannedUntil || (d.anchor && (!move || count(d.anchor.room)))) continue;
      const a = s.anchors.filter(o => s.canInhabit(d.id, o)).sort((x, y) => count(y.room) - count(x.room))[0];
      if (a && count(a.room)) s.place(d.id, a.id);
    }
  }
  return s;
}

if (import.meta.main) {
  const TEAMS: DemonId[][] = [['bebok', 'utopiec'], ['bebok', 'ognik', 'klobuk'], ['zmora', 'klobuk', 'ognik'], ['zmora', 'mamuna', 'skarbnik', 'klobuk'], ['zmora', 'planetnik', 'klobuk', 'mamuna'], ['strzyga', 'zmora', 'planetnik', 'klobuk', 'mamuna']];
  const only = process.argv[2] ? [Number(process.argv[2])] : LEVELS.map((_, i) => i), N = 12;
  for (const i of only) for (const powers of [2, 4]) {
    let won = 0, clock = 0, half = 0;
    for (let k = 0; k < N; k++) { const s = lazy(i, TEAMS[i], powers, 50 + k * 13); if (s.status === 'won') { won++; clock += s.clock; half += s.sealBroken ? 1 : 0; } }
    console.log(LEVELS[i].id.padEnd(11), `moce ${powers}`, `wygrane ${won}/${N}`, `śr. godzina ${won ? (clock / won).toFixed(1) : '-'}`, `talizman ${half}`);
  }
}
