import type { DemonId } from '../data/types.ts';
import { ANCHOR_NAME, DEMONS, POWER_PRICE, SCOPE_NAME, TIER_NAME, TRAITS } from '../data/demons.ts';
import { LEVELS } from '../data/levels.ts';
import type { Sim } from '../sim/sim.ts';
import { demonArt, eyeArt, featherArt, fluxOf, houseArt, personArt, roosterArt } from './art.ts';
import { h, hourText, plural } from './dom.ts';
import { flames } from './hud.ts';
import { icon, type Glyph } from './icons.ts';
import type { Save } from './save.ts';

/** big: placek wosku, reszta: osmolona deseczka. */
const btn = (label: string, f: () => void, cls = '') => h('button', { type: 'button', class: `btn ${cls.includes('big') ? 'wax' : 'plank'} ${cls}`, on: { click: f } }, h('span', {}, label));
const feathers = (f: [boolean, boolean, boolean] | undefined, px: number) => h('span', { class: 'feathers', role: 'img', 'aria-label': `Pióra: ${(f ?? []).filter(Boolean).length} z 3` }, ...[0, 1, 2].map(i => featherArt(px, !!f?.[i])));
const purse = (s: Save) => h('p', { class: 'purse' }, featherArt(28, true), `${s.purse} ${plural(s.purse, 'pióro', 'pióra', 'piór')} do wydania`);

export function titleScreen(s: Save, a: { play(): void; help(): void; reset(): void }) {
  const wipe = h('button', { type: 'button', class: 'plain', on: { click: () => { if (wipe.dataset.sure) a.reset(); else { wipe.dataset.sure = '1'; wipe.textContent = 'Na pewno skasować postęp?'; } } } }, 'Zacznij od zera');
  return h('main', { class: 'screen title' }, h('div', { class: 'poster' }, h('h1', {}, 'Licho nie śpi'), h('p', { class: 'lead' }, 'Ludzie zajęli wasze domy. Rozstaw demony po kątach, zgaś światło i wypłosz wszystkich, zanim zapieje kogut.'),
    h('div', { class: 'acts' }, btn(s.started ? 'Graj dalej' : 'Zacznij pierwszą noc', a.play, 'big'), btn('Jak grać', a.help, 'ghost')), s.started && wipe));
}

/** Zdjęcia domów wiszą na gwoździach, spina je czerwona nitka: tyle, ile już wolno odwiedzić. */
export function mapScreen(s: Save, a: { pick(i: number): void; back(): void }) {
  const pics = LEVELS.map((lv, i) => { const open = s.open(i); return h('button', { type: 'button', class: 'place', disabled: !open, on: { click: () => a.pick(i) } }, h('span', { class: 'photo' }, houseArt(lv)), h('span', { class: 'cap scrap' }, h('strong', {}, lv.name), h('span', {}, open ? lv.place : `Najpierw: ${LEVELS[i - 1].name}`), open && feathers(s.data.feathers[lv.id], 28)), h('i', { class: 'nail', 'aria-hidden': 'true' })); });
  const NS = 'http://www.w3.org/2000/svg', layer = (cls: string) => { const e = document.createElementNS(NS, 'svg'); e.setAttribute('class', cls); e.setAttribute('aria-hidden', 'true'); return e; }, over = layer('thread'), under = layer('thread under'), wall = h('div', { class: 'places' }, ...pics); wall.prepend(under, over); // nić między rzędami chodzi pod zdjęciami, żeby nie przecinać podpisów
  const string = () => {
    const o = wall.getBoundingClientRect(), at = pics.map(p => { const n = p.querySelector('.nail')!.getBoundingClientRect(); return { x: n.x - o.x + n.width / 2, y: n.y - o.y + n.height / 2 }; }); for (const l of [over, under]) { l.setAttribute('width', String(wall.offsetWidth)); l.setAttribute('height', String(wall.offsetHeight)); }
    const paths = at.slice(1).map((q, i) => { const p = at[i], e = document.createElementNS(NS, 'path'), sag = 14 + Math.abs(q.x - p.x) * 0.05; e.setAttribute('d', `M${p.x} ${p.y}Q${(p.x + q.x) / 2} ${Math.max(p.y, q.y) * 0.5 + Math.min(p.y, q.y) * 0.5 + sag} ${q.x} ${q.y}`); e.setAttribute('class', s.open(i + 1) ? 'tied' : ''); return { e, flat: Math.abs(q.y - p.y) < 60 }; }); over.replaceChildren(...paths.filter(p => p.flat).map(p => p.e)); under.replaceChildren(...paths.filter(p => !p.flat).map(p => p.e));
  };
  const watch = new ResizeObserver(() => { if (wall.isConnected) string(); else if (wall.offsetWidth === 0) watch.disconnect(); }); watch.observe(wall);
  return h('main', { class: 'screen map' }, h('header', { class: 'bar' }, h('h2', {}, 'Dokąd dziś?'), purse(s), btn('Ekran tytułowy', a.back, 'ghost')), wall);
}

export function briefScreen(s: Save, i: number, a: { go(team: DemonId[]): void; back(): void }) {
  const lv = LEVELS[i], own = s.data.demons, slots = Math.min(lv.slots, own.length);
  let team = s.data.team.filter(id => own.includes(id)).slice(0, slots); for (const id of own) if (team.length < slots && !team.includes(id)) team.push(id);
  let shown: DemonId = team[0];
  const grid = h('div', { class: 'roster' }), sheet = h('div', { class: 'sheet' }), count = h('p', { class: 'count' }), money = h('div'), go = btn('Zacznij nawiedzanie', () => a.go(team), 'big');
  const draw = () => {
    const held = (document.activeElement as HTMLElement | null)?.dataset.k;
    money.replaceChildren(purse(s)); count.textContent = `Drużyna: ${team.length} z ${slots}`; go.disabled = !team.length;
    grid.replaceChildren(...own.map(id => { const on = team.includes(id); return h('button', { type: 'button', 'data-k': id, class: `demon tin${on ? ' picked' : ''}${shown === id ? ' on' : ''}`, 'aria-pressed': String(on), style: `--c:${fluxOf(id)}`, on: { click: () => { shown = id; draw(); } } }, demonArt(id, 96), h('span', { class: 'plate' }, h('span', { class: 'name' }, DEMONS[id].name), h('span', { class: 'note' }, on ? 'w drużynie' : 'odpoczywa'))); }));
    const d = DEMONS[shown], u = s.unlocked(shown), on = team.includes(shown); sheet.style.setProperty('--c', fluxOf(shown));
    sheet.replaceChildren(h('div', { class: 'sheet-head' }, h('span', { class: 'sheet-art' }, demonArt(shown, 168)), h('div', {}, h('h3', {}, `${d.name}, ${d.title}`), h('p', {}, d.lore), h('p', { class: 'homes' }, 'Siedliska: ', ...d.anchors.map(x => h('span', { class: 'fob' }, icon(x as Glyph, 20), ANCHOR_NAME[x]))),
      btn(on ? 'Niech odpocznie' : team.length < slots ? 'Weź do drużyny' : `Zamień z: ${DEMONS[team[team.length - 1]].name}`, () => { team = on ? team.filter(x => x !== shown) : [...team.slice(0, slots - 1), shown]; draw(); }, 'ghost'))),
      h('ul', { class: 'skills' }, ...d.powers.map((p, k) => h('li', { class: u[k] ? '' : 'shut' }, h('span', { class: 'mark' }, icon(p.tags[0] as Glyph, 24)), h('div', {}, h('b', {}, p.name), h('span', {}, p.desc), h('span', { class: 'weigh' }, flames(p.tier, 12), `${TIER_NAME[p.tier]}, ${SCOPE_NAME[p.scope]}`), !u[k] && (() => { const b = btn(`Odblokuj za ${POWER_PRICE[k]} pióro`, () => { if (s.buy(shown, k)) draw(); }, 'small'); b.disabled = s.purse < POWER_PRICE[k]; return b; })())))));
    sheet.querySelectorAll('button').forEach((b, k) => { b.dataset.k = `sheet${k}`; });
    if (held) ([...grid.children, ...sheet.querySelectorAll('button')] as HTMLElement[]).find(b => b.dataset.k === held)?.focus();
  };
  draw();
  return h('main', { class: 'screen brief' }, h('div', { class: 'cols' },
    h('section', { class: 'letter paper' }, h('h2', {}, lv.name), h('p', { class: 'addr' }, lv.place), ...lv.brief.map(t => h('p', {}, t)), h('p', { class: 'sealhint' }, eyeArt(54), h('span', {}, lv.seal.hint)),
      h('h3', {}, 'Kto tam jest'), h('ul', { class: 'people' }, ...lv.people.map(p => h('li', {}, h('span', { class: 'face mid' }, personArt(p, 56)), h('div', {}, h('b', {}, p.name), h('span', {}, p.traits.length ? p.traits.map(t => TRAITS[t].name).join(', ') : 'nic szczególnego'))))),
      h('dl', { class: 'gloss' }, ...[...new Set(lv.people.flatMap(p => p.traits))].map(t => h('div', {}, h('dt', {}, TRAITS[t].name), h('dd', {}, TRAITS[t].desc))))),
    h('section', { class: 'team' }, h('div', { class: 'team-head' }, h('h2', {}, 'Kogo bierzesz?'), count, money), grid, sheet, h('div', { class: 'acts' }, go, btn('Wróć do mapy', a.back, 'ghost')))));
}

export function resultScreen(sim: Sim, joined: DemonId[], a: { next: (() => void) | null; again(): void; map(): void }) {
  const lv = sim.level, won = sim.status === 'won', f = sim.feathers(), par = hourText(lv.parHour), last = lv.id === LEVELS[LEVELS.length - 1].id;
  const jail = lv.seal.demon === 'bebok' ? 'Akt własności wciąż wisi' : `Talizman cały, ${DEMONS[lv.seal.demon].name} wciąż czeka`;
  const why = ['Wszyscy uciekli', f[1] ? 'Talizman pękł' : jail, f[2] ? `Koniec przed ${par}` : `Trzeba skończyć przed ${par}`];
  return h('main', { class: `screen result${won ? '' : ' lost'}` }, h('div', { class: 'verdict' }, won ? eyeArt(170) : roosterArt(170), h('h2', {}, won ? (last ? 'Las wraca' : 'Dom jest wasz') : 'Zapiał kogut'),
    h('p', { class: 'lead' }, won ? lv.outro : `${sim.remaining} ${plural(sim.remaining, 'osoba doczekała', 'osoby doczekały', 'osób doczekało')} świtu. Zacznij od szmerów: dopóki ktoś nie jest niespokojny, zjawy mało na niego działają.`),
    won && h('ul', { class: 'marks' }, ...f.map((on, i) => h('li', { class: on ? 'on' : '' }, featherArt(58, on), why[i]))),
    won && h('p', { class: 'small' }, `Ostatni człowiek wybiegł o ${hourText(sim.clock)}. Straszyliście ${sim.scares} ${plural(sim.scares, 'raz', 'razy', 'razy')}.`),
    joined.length > 0 && h('div', { class: 'joined' }, ...joined.map(id => h('div', { style: `--c:${fluxOf(id)}` }, h('span', { class: 'sheet-art' }, demonArt(id, 112)), h('p', {}, h('b', {}, DEMONS[id].name), ' dołącza do drużyny.')))),
    h('div', { class: 'acts' }, won && a.next && btn('Następne miejsce', a.next, 'big'), btn(won ? 'Powtórz noc' : 'Spróbuj jeszcze raz', a.again, won ? 'ghost' : 'big'), btn('Mapa', a.map, 'ghost'))));
}

export function helpPanel(close: () => void) {
  const row = (t: string, d: string) => h('div', {}, h('dt', {}, t), h('dd', {}, d));
  return h('div', { class: 'veil', on: { click: e => { if (e.target === e.currentTarget) close(); } } }, h('section', { class: 'panel paper', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Jak grać' }, h('h2', {}, 'Jak grać'), h('dl', {},
    row('Osadź demona', 'Wybierz go na dole i kliknij woskową pieczęć nad meblem. Każdy demon lubi inne siedliska. Możesz go przenosić co kilka sekund.'),
    row('Najpierw niepokój', 'Szmery wypełniają blady pasek. Im jest pełniejszy, tym mocniej działają zjawy i koszmary.'),
    row('Potem strach', 'Zjawy i koszmary wypełniają czerwony pasek. Gdy się zapełni, człowiek ucieka z domu i straszy innych po drodze.'),
    row('Pilnuj grozy', 'To blady płyn w butli. Płacisz nim za moce. Przybywa go powoli, a szybciej po każdym udanym straszeniu.'),
    row('Zmieniaj repertuar', 'Ta sama moc powtarzana w kółko nudzi. Ciemność i samotność wzmacniają strach, tłum i światło go gaszą.'),
    row('Klikaj ludzi', 'Zobaczysz charakter i odkryte fobie. Moce na jedną osobę wybiorą wskazany cel. Trafiona fobia prawie podwaja strach.'),
    row('Skrusz talizman', 'W każdym domu wisi jeden. Pęka od strachu ludzi w swoim pokoju i zwykle więzi demona, który do was dołączy.'),
    row('Zbieraj pióra', 'Trzy na noc: za wypłoszenie wszystkich, za talizman i za pośpiech. Wydajesz je przed nocą na nowe moce.'),
    row('Rozglądaj się', 'Przeciąganie przesuwa dom, a prawy przycisk myszy albo dwa palce go obracają. Kółko lub rozsunięcie palców przybliża. Przycisk „Wyśrodkuj dom” wraca do całości.'),
    row('Klawisze', '1–5 wybór demona, Q W E R moce, spacja pauza, M dźwięk, Esc menu.')), h('div', { class: 'acts' }, btn('Rozumiem', close, 'big'))));
}

export function pausePanel(a: { resume(): void; again(): void; help(): void; map(): void }) {
  return h('div', { class: 'veil' }, h('section', { class: 'panel slim', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Przerwa' }, h('h2', {}, 'Przerwa'), h('div', { class: 'stack' }, btn('Wróć do nawiedzania', a.resume, 'big'), btn('Zacznij noc od nowa', a.again, 'ghost'), btn('Jak grać', a.help, 'ghost'), btn('Wyjdź na mapę', a.map, 'ghost'))));
}

const OMENS = [
  'Zegar w sieni stanął. Potem ruszył wstecz.', 'Ktoś policzył schody. Wyszło o jeden więcej.', 'Pies nie szczeka. Patrzy w kąt.', 'W studni odbija się nie ten księżyc.', 'Klamka jest mokra. Od środka.',
  'Piec wygasł wczoraj, a popiół wciąż jest ciepły.', 'Ćmy siadły na szybie i czekają na znak.', 'Ktoś zlizał sól z progu.', 'Lustro zasłonięto. Od tamtej strony.', 'W ścianie coś puka. Raz, dwa, trzy. Teraz ty.',
];
/** Ekran ładowania: oko powoli się budzi, a zdania zmieniają się, gdy czekanie się dłuży. */
export function loadScreen(name: string) {
  let k = Math.floor(Math.random() * OMENS.length); const line = h('p', { class: 'omen', role: 'status' }, OMENS[k]), el = h('main', { class: 'screen load' }, eyeArt(150), h('h2', {}, name), line), id = setInterval(() => { if (!el.isConnected) { clearInterval(id); return; } k = (k + 1) % OMENS.length; line.textContent = OMENS[k]; line.classList.remove('omen'); void line.offsetWidth; line.classList.add('omen'); }, 3200); return el;
}
