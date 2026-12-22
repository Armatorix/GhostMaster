import { LEVELS } from '../src/data/levels.ts';
import { play } from './bot.ts';
import type { DemonId } from '../src/data/types.ts';

/** Drużyny, jakie gracz realnie ma na danym etapie, i liczba odblokowanych mocy. */
const STAGES: [DemonId[], number][] = [
  [['bebok', 'utopiec'], 2],
  [['bebok', 'ognik', 'klobuk'], 3],
  [['zmora', 'klobuk', 'ognik'], 3],
  [['zmora', 'mamuna', 'skarbnik', 'klobuk'], 3],
  [['zmora', 'planetnik', 'klobuk', 'mamuna'], 4],
  [['strzyga', 'zmora', 'planetnik', 'klobuk', 'mamuna'], 4],
];

const N = Number(process.argv[2] ?? 12);
console.log('poziom'.padEnd(12), 'gracz'.padEnd(9), 'wygrane', 'pieczęć', 'śr. godzina', 'zostało');
LEVELS.forEach((lv, i) => {
  for (const [label, reaction] of [['szybki', 0.8], ['powolny', 3.2], ['ospały', 7]] as const) {
    let won = 0, seal = 0, clock = 0, left = 0;
    for (let s = 0; s < N; s++) {
      const [ids, n] = STAGES[i];
      const sim = play(lv, ids.map(id => ({ id, unlocked: [0, 1, 2, 3].map(k => k < n) })), 100 + s * 7, { reaction });
      if (sim.status === 'won') { won++; clock += sim.clock; }
      if (sim.sealBroken) seal++;
      left += sim.remaining;
    }
    console.log(lv.id.padEnd(12), label.padEnd(9), `${won}/${N}`.padEnd(7), `${seal}/${N}`.padEnd(7), (won ? (clock / won).toFixed(1) : '-').padEnd(11), (left / N).toFixed(1));
  }
});
