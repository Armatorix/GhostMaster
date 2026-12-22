import type { ChapterId, LevelDef } from '../data/types.ts';
import { CHAPTERS, GATE, LEVELS } from '../data/levels.ts';
import { plural, tx, type Txt } from '../i18n.ts';
import { featherArt, houseArt } from './art.ts';
import { h } from './dom.ts';
import { icon } from './icons.ts';
import type { Save } from './save.ts';
import { btn, feathers, purse } from './screens.ts';

type Pt = { x: number; y: number };
/** Każdy rozdział wisi na czym innym: na desce sołtysa, na ścianie klatki, na bilbordzie. */
interface Look {
  /** Drobny druk na brzegu tablicy. */ board: Txt; fresh: Txt; won: Txt; /** Materiał podpisu pod zdjęciem. */ cap: string;
  /** Co łączy kolejne mapy: czerwona nić, kabel domofonu, taśma z budowy. flat: sąsiedzi w jednym rzędzie. */ wire(p: Pt, q: Pt, flat: boolean): string;
}
const cable = (p: Pt, q: Pt, flat: boolean) => { if (Math.abs(p.x - q.x) < 14) return `M${p.x} ${p.y}V${q.y}`; const s = Math.sign(q.x - p.x) * 7, m = flat ? Math.min(p.y, q.y) - 19 : q.y - 22, up = flat ? 7 : -7; return `M${p.x} ${p.y}V${m + up}Q${p.x} ${m} ${p.x + s} ${m}H${q.x - s}Q${q.x} ${m} ${q.x} ${m + 7}V${q.y}`; };
const LOOK: Record<ChapterId, Look> = {
  wies: { board: tx('Tablica sołecka. Nie zrywać, nie podpalać, nie straszyć.', 'Village notice board. No tearing, burning or haunting.'), fresh: tx('Jeszcze śpią', 'Still asleep'), won: tx('Tu już straszy', 'Haunted'), cap: 'scrap', wire: (p, q) => `M${p.x} ${p.y}Q${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + 14 + Math.abs(q.x - p.x) * 0.05} ${q.x} ${q.y}` },
  plyta: { board: tx('Domofon nieczynny od 1983. Proszę stukać.', 'Intercom out of order since 1983. Please knock.'), fresh: tx('Nowi lokatorzy', 'New tenants'), won: tx('Wymeldowani', 'Moved out'), cap: 'enamel', wire: cable },
  ziemia: { board: tx('* Wizualizacja. Las nie stanowi części oferty.', '* Artist’s impression. Forest not included.'), fresh: tx('Nowa oferta', 'New listing'), won: tx('Sprzedane duchom', 'Sold to ghosts'), cap: 'foil', wire: (p, q) => `M${p.x} ${p.y}Q${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + 9} ${q.x} ${q.y}` },
};
/** „1 mapę” do skończenia, „1 mapa” do otwarcia. */
const more = (n: number, one = 'mapę') => `${n} ${plural(n, [one, 'mapy', 'map'], ['more map', 'more maps'])}`;
const NS = 'http://www.w3.org/2000/svg';

export interface MapActions { pick(i: number): void; back(): void; end(): void; /** Kliknięta zamknięta mapa. */ nope(): void; /** Zmiana rozdziału. */ turn(): void; /** Rozdział otwiera się pierwszy raz. */ debut(k: number): void }

/** Mapa: trzy tablice, na każdej sześć domów. Zwraca też obsługę klawiszy, bo strzałki działają bez wskazywania czegokolwiek. */
export function mapScreen(s: Save, a: MapActions): { el: HTMLElement; key(e: KeyboardEvent): void } {
  let k = CHAPTERS.findIndex(c => c.id === s.data.chapter), wall = h('section'), cards: HTMLButtonElement[] = [];
  const tabs = CHAPTERS.map((c, i) => h('button', { type: 'button', role: 'tab', id: `tab-${c.id}`, 'aria-controls': 'wall', class: `tab ${c.id}`, on: { click: () => turn(i) } }));
  const label = () => CHAPTERS.forEach((c, i) => {
    const t = tabs[i], open = s.chapterOpen(i), hot = open && !s.data.met.includes(c.id), on = i === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; t.classList.toggle('on', on); t.classList.toggle('shut', !open); t.classList.toggle('hot', hot);
    t.replaceChildren(h('kbd', { 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 't' }, c.name), h('span', { class: 'n' }, open ? (hot ? tx('otwarty', 'now open') : `${s.done(i)}/${c.levels.length}`) : icon('klodka', 17), !open && tx(`jeszcze ${s.missing(i)}`, `${s.missing(i)} to go`)));
  });
  const turn = (i: number, grab: 'tab' | 'card' | null = null) => {
    if (i < 0 || i >= CHAPTERS.length || (i === k && wall.isConnected)) { if (grab === 'tab') tabs[k].focus(); return; }
    const way = Math.sign(i - k); k = i; s.data.chapter = CHAPTERS[k].id; s.store(); a.turn(); hang(way); if (grab === 'tab') tabs[k].focus(); else if (grab === 'card') focus();
  };
  const focus = () => (cards.find(c => c.classList.contains('fresh')) ?? cards.find(c => !c.classList.contains('shut')) ?? cards[0]).focus({ preventScroll: true });

  /** Wiesza tablicę rozdziału k. way: z której strony wjeżdża. */
  const hang = (way: number) => {
    const c = CHAPTERS[k], look = LOOK[c.id], open = s.chapterOpen(k), debut = open && !s.data.met.includes(c.id), first = LEVELS.indexOf(c.levels[0]); if (debut) { s.data.met.push(c.id); s.store(); }
    cards = c.levels.map((lv, i) => card(lv, first + i, i));
    const places = h('div', { class: 'places' }, ...cards), next = h('section', { class: `wall ${c.id}${open ? '' : ' shut'}${debut ? ' debut' : ''}`, id: 'wall', role: 'tabpanel', 'aria-labelledby': `tab-${c.id}`, style: `--way:${way}` }, h('div', { class: 'lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('header', { class: 'sign' }, h('div', { class: 'motto' }, debut && h('p', { class: 'kicker' }, tx('Nowy rozdział', 'New chapter')), h('h3', {}, c.name), h('p', {}, c.motto)), status()), places, h('p', { class: 'board' }, look.board), debut && h('span', { class: 'bolt', 'aria-hidden': 'true' }, icon('klodka', 150)));
    wires(places, look, first); wall.replaceWith(next); wall = next; label(); swipe(next); if (debut) { a.debut(k); setTimeout(() => next.classList.remove('debut'), 3000); }
  };

  const card = (lv: LevelDef, i: number, n: number) => {
    const open = s.open(i), won = s.won(lv.id), look = LOOK[CHAPTERS[k].id], why = s.chapterOpen(k) ? tx(`Najpierw: ${LEVELS[i - 1]?.name}`, `First: ${LEVELS[i - 1]?.name}`) : tx('Cały rozdział jest jeszcze zamknięty', 'The whole chapter is still locked');
    const b = h('button', { type: 'button', class: `place${won ? ' won' : open ? ' fresh' : ' shut'}`, style: `--i:${n}`, 'aria-disabled': open ? null : 'true', on: { click: () => { if (open) { a.pick(i); return; } a.nope(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } } },
      h('span', { class: 'photo' }, houseArt(lv), !open && icon('klodka', 46, 'lock'), open && h('span', { class: 'sticker' }, won ? look.won : look.fresh)), h('span', { class: `cap ${look.cap}` }, h('strong', {}, lv.name), h('span', { class: 'sub' }, open ? lv.place : why), open && feathers(s.data.feathers[lv.id], 26)), h('i', { class: 'nail', 'aria-hidden': 'true' }));
    return b;
  };

  /** Ile zrobione i czego brakuje do następnego rozdziału. */
  const status = () => {
    const c = CHAPTERS[k], after = CHAPTERS[k + 1], lack = after ? s.missing(k + 1) : 0, box = (...kids: Parameters<typeof h>[2][]) => h('div', { class: 'status' }, ...kids);
    if (!s.chapterOpen(k)) { const p = CHAPTERS[k - 1], n = s.missing(k); return box(h('p', { class: 'gate' }, icon('klodka', 22), h('b', {}, tx('Zamknięte', 'Locked'))), h('p', {}, tx(`Skończ jeszcze ${more(n)} w rozdziale „${p.name}”.`, `Finish ${more(n)} in “${p.name}”.`)), btn(tx('Pokaż, które', 'Show me'), () => turn(s.chapterOpen(k - 1) ? k - 1 : 0, 'card'), 'small')); }
    const pips = h('span', { class: 'pips', 'aria-hidden': 'true' }, ...c.levels.map((l, i) => h('i', { class: `${s.won(l.id) ? 'on' : ''}${after && i === GATE - 1 ? ' gate' : ''}` })));
    return box(h('p', { class: 'tally' }, pips, h('b', {}, tx(`Mapy: ${s.done(k)} z ${c.levels.length}`, `Maps: ${s.done(k)} of ${c.levels.length}`)), h('span', { class: 'plumes' }, featherArt(20, true), h('b', {}, `${s.plumes(k)}/${c.levels.length * 3}`))),
      h('p', { class: 'gate' }, after && icon(lack ? 'klodka' : 'otwarta', 18), h('span', {}, after ? (lack ? tx(`Jeszcze ${more(lack, 'mapa')} i otworzy się „${after.name}”.`, `${more(lack)} to open “${after.name}”.`) : tx(`Rozdział „${after.name}” jest otwarty.`, `“${after.name}” is open.`)) : s.finished ? tx('Las wrócił na swoje.', 'The forest is back where it belongs.') : tx('Ostatni rozdział. Dalej jest już tylko las.', 'The last chapter. After this there’s only forest.'))),
      !after && s.finished && btn(tx('Zakończenie', 'The ending'), a.end, 'small'));
  };

  const wires = (places: HTMLElement, look: Look, first: number) => {
    const pics = cards, layer = (cls: string) => { const e = document.createElementNS(NS, 'svg'); e.setAttribute('class', cls); e.setAttribute('aria-hidden', 'true'); return e; }, over = layer('thread'), under = layer('thread under'); places.prepend(under, over); // nić między rzędami chodzi pod zdjęciami, żeby nie przecinać podpisów
    const string = () => {
      const o = places.getBoundingClientRect(), at = pics.map(p => { const n = p.querySelector('.nail')!.getBoundingClientRect(); return { x: n.x - o.x + n.width / 2, y: n.y - o.y + n.height / 2 }; }); for (const l of [over, under]) { l.setAttribute('width', String(places.offsetWidth)); l.setAttribute('height', String(places.offsetHeight)); l.replaceChildren(); }
      at.slice(1).forEach((q, i) => { const p = at[i], flat = Math.abs(q.y - p.y) < 60, tied = s.open(first + i + 1), d = look.wire(p, q, flat); for (const cls of tied ? ['tied', 'stripe'] : ['']) { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', d); e.setAttribute('class', cls); (flat ? over : under).append(e); } });
    };
    const watch = new ResizeObserver(() => { if (places.isConnected) string(); else watch.disconnect(); }); watch.observe(places);
  };

  /** Przesunięcie palcem w bok zmienia rozdział. */
  const swipe = (el: HTMLElement) => { let from: Pt | null = null; el.addEventListener('pointerdown', e => { from = e.pointerType === 'mouse' || !e.isPrimary ? null : { x: e.clientX, y: e.clientY }; }); el.addEventListener('pointercancel', () => { from = null; }); el.addEventListener('pointerup', e => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; from = null; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.8) turn(k - Math.sign(dx)); }); };

  const key = (e: KeyboardEvent) => {
    const n = Number(e.key), on = document.activeElement as HTMLElement | null, at = cards.indexOf(on as HTMLButtonElement), tab = tabs.includes(on as HTMLButtonElement), dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, dy = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (e.key === 'Escape') { a.back(); return; }
    if (n >= 1 && n <= CHAPTERS.length) { turn(n - 1, tab ? 'tab' : 'card'); return; }
    if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); turn(k + (e.key === 'PageDown' ? 1 : -1), tab ? 'tab' : 'card'); return; }
    if (!dx && !dy) return; e.preventDefault();
    if (at < 0) { if (dx) turn(k + dx, tab ? 'tab' : 'card'); else if (dy > 0) focus(); return; }
    const cols = Math.max(1, cards.filter(c => c.offsetTop - cards[0].offsetTop < 60).length), to = at + dx + dy * cols;
    if (dy && to < 0) tabs[k].focus(); else if (dx && (Math.floor(to / cols) !== Math.floor(at / cols) || to < 0) && cols > 1) turn(k + dx, 'card'); else if (cards[to]) { cards[to].focus(); cards[to].scrollIntoView({ block: 'nearest' }); }
  };

  const el = h('main', { class: 'screen map' }, h('header', { class: 'bar' }, h('h2', {}, tx('Dokąd dziś?', 'Where tonight?')), purse(s), btn(tx('Ekran tytułowy', 'Title screen'), a.back, 'ghost')), h('div', { class: 'tabs', role: 'tablist', 'aria-label': tx('Rozdziały', 'Chapters') }, ...tabs), wall);
  hang(0); queueMicrotask(() => { if (el.isConnected) focus(); });
  return { el, key };
}
