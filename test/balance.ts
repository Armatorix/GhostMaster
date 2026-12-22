import { LEVELS } from '../src/data/levels.ts';
import { play } from './bot.ts';
import type { DemonId } from '../src/data/types.ts';

/** Drużyny, jakie gracz realnie ma na danej mapie, i liczba odblokowanych mocy. */
const STAGES: Record<string, [DemonId[], number]> = {
  bocian: [['bebok', 'utopiec'], 2],
  remiza: [['bebok', 'ognik', 'klobuk'], 2],
  wesele: [['marzanna', 'klobuk', 'ognik'], 3],
  mlyn: [['mamuna', 'marzanna', 'klobuk', 'ognik'], 3],
  plebania: [['planetnik', 'mamuna', 'marzanna', 'klobuk'], 3],
  dwor: [['planetnik', 'mamuna', 'marzanna', 'klobuk'], 3],
  kamienica: [['boruta', 'planetnik', 'mamuna', 'klobuk'], 3],
  blok: [['zmora', 'boruta', 'planetnik', 'marzanna'], 3],
  urzad: [['zmora', 'bazyliszek', 'planetnik', 'boruta'], 3],
  sanatorium: [['zmora', 'bazyliszek', 'planetnik', 'klobuk'], 3],
  dworzec: [['strzyga', 'zmora', 'bazyliszek', 'planetnik', 'boruta'], 4],
  kopalnia: [['strzyga', 'zmora', 'bazyliszek', 'klobuk', 'boruta'], 4],
  smazalnia: [['strzyga', 'skarbnik', 'zmora', 'utopiec', 'mamuna'], 4],
  osiedle: [['strzyga', 'zmora', 'bazyliszek', 'planetnik', 'mamuna'], 4],
  januszex: [['leszy', 'strzyga', 'zmora', 'bazyliszek', 'boruta'], 4],
  telewizja: [['leszy', 'strzyga', 'zmora', 'planetnik', 'boruta'], 4],
  zamek: [['leszy', 'strzyga', 'zmora', 'marzanna', 'boruta'], 4],
  deweloper: [['leszy', 'strzyga', 'zmora', 'planetnik', 'bazyliszek'], 4],
};

/** node test/balance.ts [ile nocy na wiersz] [id mapy, …] */
const N = Number(process.argv[2] ?? 12), only = process.argv.slice(3);
console.log('mapa'.padEnd(12), 'gracz'.padEnd(9), 'wygrane', 'talizman', 'śr. godzina', 'zostało');
for (const lv of LEVELS) for (const [label, reaction] of [['szybki', 0.8], ['powolny', 3.2], ['ospały', 7]] as const) {
  if (only.length && !only.includes(lv.id)) continue;
  let won = 0, seal = 0, clock = 0, left = 0; const [ids, n] = STAGES[lv.id];
  for (let s = 0; s < N; s++) {
    const sim = play(lv, ids.map(id => ({ id, unlocked: [0, 1, 2, 3].map(k => k < n) })), 100 + s * 7, { reaction });
    if (sim.status === 'won') { won++; clock += sim.clock; }
    if (sim.sealBroken) seal++;
    left += sim.remaining;
  }
  console.log(lv.id.padEnd(12), label.padEnd(9), `${won}/${N}`.padEnd(7), `${seal}/${N}`.padEnd(8), (won ? (clock / won).toFixed(1) : '-').padEnd(11), (left / N).toFixed(1));
}
