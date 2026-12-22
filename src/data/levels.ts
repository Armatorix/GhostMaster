import { tx } from '../i18n.ts';
import type { ChapterDef, LevelDef } from './types.ts';
import { bocian } from './levels/bocian.ts';
import { remiza } from './levels/remiza.ts';
import { wesele } from './levels/wesele.ts';
import { mlyn } from './levels/mlyn.ts';
import { plebania } from './levels/plebania.ts';
import { dwor } from './levels/dwor.ts';
import { kamienica } from './levels/kamienica.ts';
import { blok } from './levels/blok.ts';
import { urzad } from './levels/urzad.ts';
import { sanatorium } from './levels/sanatorium.ts';
import { dworzec } from './levels/dworzec.ts';
import { kopalnia } from './levels/kopalnia.ts';
import { smazalnia } from './levels/smazalnia.ts';
import { osiedle } from './levels/osiedle.ts';
import { januszex } from './levels/januszex.ts';
import { telewizja } from './levels/telewizja.ts';
import { zamek } from './levels/zamek.ts';
import { deweloper } from './levels/deweloper.ts';

/** Trzy rozdziały: wieś, Polska z betonu i Polska na kredyt. */
export const CHAPTERS: ChapterDef[] = [
  {
    id: 'wies', name: tx('Wsi spokojna', 'Peaceful Village'),
    motto: tx('Strzecha, remiza i dwór. Tu w licho wierzą wszyscy, tylko nikt się nie przyzna.', 'Thatch, a fire station and a manor. Everyone here believes in evil spirits, but nobody will admit it.'),
    levels: [bocian, remiza, wesele, mlyn, plebania, dwor],
  },
  {
    id: 'plyta', name: tx('Wielka płyta', 'Concrete Dreams'),
    motto: tx('Klatka schodowa, okienko i peron. Ustrój się zmienił, przeciąg został.', 'A stairwell, a service window and a platform. The system changed, the draught stayed.'),
    levels: [kamienica, blok, urzad, sanatorium, dworzec, kopalnia],
  },
  {
    id: 'ziemia', name: tx('Ziemia obiecana', 'The Promised Land'),
    motto: tx('Kredyt na trzydzieści lat, las za szlabanem i paragon, od którego robi się zimno.', 'A thirty-year mortgage, a forest behind a barrier and a receipt that chills the blood.'),
    levels: [smazalnia, osiedle, januszex, telewizja, zamek, deweloper],
  },
];
/** Wszystkie mapy po kolei. */
export const LEVELS: LevelDef[] = CHAPTERS.flatMap(c => c.levels);
export const levelOf = (id: string) => LEVELS.find(l => l.id === id)!;
/** Ile map trzeba skończyć w rozdziale, żeby otworzyć następny. */
export const GATE = 4;
