import type { DemonId, LevelDef } from '../data/types.ts';
import { ANCHOR_NAME, DEMONS, POWER_PRICE, TRAITS } from '../data/demons.ts';
import { LEVELS } from '../data/levels.ts';
import type { Sim } from '../sim/sim.ts';
import { Building } from '../render/scene.ts';
import { icon } from '../render/icons.ts';
import { bustArt, demonArt, eyeArt, featherArt, roosterArt } from './art.ts';
import { h, hourText, plural } from './dom.ts';
import type { Save } from './save.ts';

const btn = (label: string, f: () => void, cls = '') => h('button', { type: 'button', class: 'btn ' + cls, on: { click: f } }, label);
const feathers = (f: [boolean, boolean, boolean] | undefined, px: number) => h('span', { class: 'feathers', role: 'img', 'aria-label': `Pióra: ${(f ?? []).filter(Boolean).length} z 3` }, ...[0, 1, 2].map(i => featherArt(px, !!f?.[i])));
const purse = (s: Save) => h('p', { class: 'purse' }, featherArt(26, true), `${s.purse} ${plural(s.purse, 'pióro', 'pióra', 'piór')} do wydania`);

export function titleScreen(s: Save, a: { play(): void; help(): void; reset(): void }) {
  const wipe = h('button', { type: 'button', class: 'plain', on: { click: () => { if (wipe.dataset.sure) a.reset(); else { wipe.dataset.sure = '1'; wipe.textContent = 'Na pewno skasować postęp?'; } } } }, 'Zacznij od zera');
  return h('main', { class: 'screen title' }, h('div', { class: 'poster' }, h('h1', {}, 'Licho nie śpi'), h('p', { class: 'lead' }, 'Ludzie zajęli wasze domy. Rozstaw demony, narób hałasu i wypłosz wszystkich, zanim zapieje kogut.'),
    h('div', { class: 'acts' }, btn(s.started ? 'Graj dalej' : 'Zacznij pierwszą noc', a.play, 'big'), btn('Jak grać', a.help, 'ghost')), s.started && wipe));
}

const thumbs = new Map<string, string>();
function thumb(lv: LevelDef) {
  let src = thumbs.get(lv.id);
  if (!src) { const b = new Building(lv); src = b.image(Math.min(0.62, 640 / b.w)).toDataURL(); thumbs.set(lv.id, src); }
  return h('img', { src, alt: '', class: 'thumb', draggable: 'false' });
}

export function mapScreen(s: Save, a: { pick(i: number): void; back(): void }) {
  return h('main', { class: 'screen map' }, h('header', { class: 'bar' }, h('h2', {}, 'Dokąd dziś?'), purse(s), btn('Ekran tytułowy', a.back, 'ghost')),
    h('div', { class: 'places' }, ...LEVELS.map((lv, i) => { const open = s.open(i); return h('button', { type: 'button', class: 'place', disabled: !open, on: { click: () => a.pick(i) } }, thumb(lv), h('span', { class: 'cap' }, h('strong', {}, lv.name), h('span', {}, open ? lv.place : `Najpierw: ${LEVELS[i - 1].name}`), open && feathers(s.data.feathers[lv.id], 28))); })));
}

export function briefScreen(s: Save, i: number, a: { go(team: DemonId[]): void; back(): void }) {
  const lv = LEVELS[i], own = s.data.demons, slots = Math.min(lv.slots, own.length);
  let team = s.data.team.filter(id => own.includes(id)).slice(0, slots); for (const id of own) if (team.length < slots && !team.includes(id)) team.push(id);
  let shown: DemonId = team[0];
  const grid = h('div', { class: 'roster' }), sheet = h('div', { class: 'sheet' }), count = h('p', { class: 'count' }), money = h('div'), go = btn('Zacznij nawiedzanie', () => a.go(team), 'big');
  const draw = () => {
    const held = (document.activeElement as HTMLElement | null)?.dataset.k;
    money.replaceChildren(purse(s)); count.textContent = `Drużyna: ${team.length} z ${slots}`; go.disabled = !team.length;
    grid.replaceChildren(...own.map(id => { const on = team.includes(id); return h('button', { type: 'button', 'data-k': id, class: `demon${on ? ' picked' : ''}${shown === id ? ' on' : ''}`, 'aria-pressed': String(on), style: `--c:${DEMONS[id].color}`, on: { click: () => { shown = id; draw(); } } }, demonArt(id, 84), h('span', { class: 'name' }, DEMONS[id].name), h('span', { class: 'note' }, on ? 'w drużynie' : 'odpoczywa')); }));
    const d = DEMONS[shown], u = s.unlocked(shown), on = team.includes(shown);
    sheet.replaceChildren(h('div', { class: 'sheet-head' }, h('div', {}, h('h3', {}, `${d.name}, ${d.title}`), h('p', {}, d.lore), h('p', { class: 'homes' }, 'Siedliska: ', ...d.anchors.map(x => h('span', { class: 'fob' }, icon(x, 20), ANCHOR_NAME[x])))),
      btn(on ? 'Niech odpocznie' : team.length < slots ? 'Weź do drużyny' : `Zamień z: ${DEMONS[team[team.length - 1]].name}`, () => { team = on ? team.filter(x => x !== shown) : [...team.slice(0, slots - 1), shown]; draw(); }, 'ghost')),
      h('ul', { class: 'skills' }, ...d.powers.map((p, k) => h('li', { class: u[k] ? '' : 'shut' }, icon(p.tags[0], 26), h('div', {}, h('b', {}, p.name), h('span', {}, p.desc)), !u[k] && (() => { const b = btn(`Odblokuj za ${POWER_PRICE[k]} pióro`, () => { if (s.buy(shown, k)) draw(); }, 'small'); b.disabled = s.purse < POWER_PRICE[k]; return b; })()))));
    sheet.querySelectorAll('button').forEach((b, k) => { b.dataset.k = `sheet${k}`; });
    if (held) ([...grid.children, ...sheet.querySelectorAll('button')] as HTMLElement[]).find(b => b.dataset.k === held)?.focus();
  };
  draw();
  return h('main', { class: 'screen brief' }, h('div', { class: 'cols' },
    h('section', { class: 'letter' }, h('h2', {}, lv.name), h('p', { class: 'addr' }, lv.place), ...lv.brief.map(t => h('p', {}, t)), h('p', { class: 'sealhint' }, eyeArt(44), h('span', {}, lv.seal.hint)),
      h('h3', {}, 'Kto tam jest'), h('ul', { class: 'people' }, ...lv.people.map(p => h('li', {}, bustArt(p.look, 46), h('div', {}, h('b', {}, p.name), h('span', {}, p.traits.length ? p.traits.map(t => TRAITS[t].name).join(', ') : 'nic szczególnego'))))),
      h('dl', { class: 'gloss' }, ...[...new Set(lv.people.flatMap(p => p.traits))].map(t => h('div', {}, h('dt', {}, TRAITS[t].name), h('dd', {}, TRAITS[t].desc))))),
    h('section', { class: 'team' }, h('div', { class: 'team-head' }, h('h2', {}, 'Kogo bierzesz?'), count, money), grid, sheet, h('div', { class: 'acts' }, go, btn('Wróć do mapy', a.back, 'ghost')))));
}

export function resultScreen(sim: Sim, joined: DemonId[], a: { next: (() => void) | null; again(): void; map(): void }) {
  const lv = sim.level, won = sim.status === 'won', f = sim.feathers(), par = hourText(lv.parHour), last = lv.id === LEVELS[LEVELS.length - 1].id;
  const jail = lv.seal.demon === 'bebok' ? 'Akt własności wciąż wisi' : `Talizman cały, ${DEMONS[lv.seal.demon].name} wciąż czeka`;
  const why = ['Wszyscy uciekli', f[1] ? 'Talizman pękł' : jail, f[2] ? `Koniec przed ${par}` : `Trzeba skończyć przed ${par}`];
  return h('main', { class: 'screen result' }, h('div', { class: 'verdict' }, won ? eyeArt(120) : roosterArt(130), h('h2', {}, won ? (last ? 'Las wraca' : 'Dom jest wasz') : 'Zapiał kogut'),
    h('p', { class: 'lead' }, won ? lv.outro : `${sim.remaining} ${plural(sim.remaining, 'osoba doczekała', 'osoby doczekały', 'osób doczekało')} świtu. Zacznij od szmerów: dopóki ktoś nie jest niespokojny, zjawy mało na niego działają.`),
    won && h('ul', { class: 'marks' }, ...f.map((on, i) => h('li', { class: on ? 'on' : '' }, featherArt(54, on), why[i]))),
    won && h('p', { class: 'small' }, `Ostatni człowiek wybiegł o ${hourText(sim.clock)}. Straszyliście ${sim.scares} ${plural(sim.scares, 'raz', 'razy', 'razy')}.`),
    joined.length > 0 && h('div', { class: 'joined' }, ...joined.map(id => h('div', {}, demonArt(id, 96), h('p', {}, h('b', {}, DEMONS[id].name), ' dołącza do drużyny.')))),
    h('div', { class: 'acts' }, won && a.next && btn('Następne miejsce', a.next, 'big'), btn(won ? 'Powtórz noc' : 'Spróbuj jeszcze raz', a.again, won ? 'ghost' : 'big'), btn('Mapa', a.map, 'ghost'))));
}

export function helpPanel(close: () => void) {
  const row = (t: string, d: string) => h('div', {}, h('dt', {}, t), h('dd', {}, d));
  return h('div', { class: 'veil', on: { click: e => { if (e.target === e.currentTarget) close(); } } }, h('section', { class: 'panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Jak grać' }, h('h2', {}, 'Jak grać'), h('dl', {},
    row('Osadź demona', 'Wybierz go na dole i kliknij gwiazdkę nad meblem. Każdy demon lubi inne siedliska. Możesz go przenosić co kilka sekund.'),
    row('Najpierw niepokój', 'Szmery wypełniają fioletowy pasek. Im jest pełniejszy, tym mocniej działają zjawy i koszmary.'),
    row('Potem strach', 'Zjawy i koszmary wypełniają czerwony pasek. Gdy się zapełni, człowiek ucieka z domu i straszy innych po drodze.'),
    row('Pilnuj grozy', 'Groza płaci za moce. Rośnie powoli sama i szybciej od każdego udanego straszenia.'),
    row('Zmieniaj repertuar', 'Ta sama moc powtarzana w kółko nudzi. Ciemność i samotność wzmacniają strach, tłum i światło go gaszą.'),
    row('Klikaj ludzi', 'Zobaczysz charakter i odkryte fobie. Moce na jedną osobę wybiorą wskazany cel. Trafiona fobia prawie podwaja strach.'),
    row('Skrusz talizman', 'W każdym domu wisi jeden. Pęka od strachu ludzi w swoim pokoju i zwykle więzi demona, który do was dołączy.'),
    row('Zbieraj pióra', 'Trzy na noc: za wypłoszenie wszystkich, za talizman i za pośpiech. Wydajesz je przed nocą na nowe moce.'),
    row('Klawisze', '1–5 wybór demona, Q W E R moce, spacja pauza, M dźwięk, Esc menu. Kółko myszy przybliża, przeciąganie przesuwa.')), h('div', { class: 'acts' }, btn('Rozumiem', close, 'big'))));
}

export function pausePanel(a: { resume(): void; again(): void; help(): void; map(): void }) {
  return h('div', { class: 'veil' }, h('section', { class: 'panel slim', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Przerwa' }, h('h2', {}, 'Przerwa'), h('div', { class: 'stack' }, btn('Wróć do nawiedzania', a.resume, 'big'), btn('Zacznij noc od nowa', a.again, 'ghost'), btn('Jak grać', a.help, 'ghost'), btn('Wyjdź na mapę', a.map, 'ghost'))));
}
