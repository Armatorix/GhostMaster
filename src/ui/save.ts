import type { ChapterId, DemonId } from '../data/types.ts';
import { DEMON_ORDER, POWER_PRICE, STARTERS } from '../data/demons.ts';
import { CHAPTERS, GATE, LEVELS } from '../data/levels.ts';
import { guessLang, type Lang } from '../i18n.ts';

export interface SaveData {
  feathers: Record<string, [boolean, boolean, boolean]>;
  demons: DemonId[];
  powers: Partial<Record<DemonId, boolean[]>>;
  team: DemonId[];
  muted: boolean;
  taught: boolean;
  lang: Lang;
  /** Mapy otwarte, zanim gra dostała rozdziały. Zostają otwarte na zawsze. */
  kept: string[];
  /** Pióra oddane za moce kupione, zanim zdrożały. */
  gift: number;
  /** Rozdziały, których otwarcie gracz już obejrzał. */
  met: ChapterId[];
  /** Rozdział, na którym otwiera się mapa. */
  chapter: ChapterId;
}
const KEY = 'licho-nie-spi/1';
const fresh = (): SaveData => ({ feathers: {}, demons: [...STARTERS], powers: {}, team: [...STARTERS], muted: false, taught: false, lang: guessLang(), kept: [], gift: 0, met: ['wies'], chapter: 'wies' });
/** Gra sprzed rozdziałów: sześć map w jednym rzędzie, każda wygrana otwierała następną, a każda moc kosztowała najwyżej pióro. */
const OLD = { row: ['bocian', 'kamienica', 'wesele', 'mlyn', 'sanatorium', 'deweloper'], price: [0, 0, 1, 1] };

/** Zapis w przeglądarce. Bez dostępu do pamięci gra działa dalej, tylko nie pamięta postępu. */
export class Save {
  data: SaveData = fresh();
  constructor(from?: SaveData) {
    try { const raw = from ?? JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (raw && typeof raw === 'object') this.data = this.clean(raw); } catch { /* brak pamięci */ }
  }
  private clean(raw: Partial<SaveData>): SaveData {
    // zapis mógł zostać uszkodzony, więc bierzemy z niego tylko to, co ma właściwy kształt
    const d = fresh(), list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []), f = raw.feathers ?? {}, u = raw.powers ?? {};
    for (const lv of LEVELS) { const x = list((f as Record<string, unknown>)[lv.id]); if (x[0] === true) d.feathers[lv.id] = [true, x[1] === true, x[2] === true]; }
    d.demons = DEMON_ORDER.filter(id => STARTERS.includes(id) || list(raw.demons).includes(id));
    for (const id of d.demons) { const x = list((u as Record<string, unknown>)[id]); if (x.length) d.powers[id] = POWER_PRICE.map((p, i) => p === 0 || x[i] === true); }
    d.team = [...new Set(list(raw.team))].filter((id): id is DemonId => d.demons.includes(id as DemonId));
    d.muted = raw.muted === true; d.taught = raw.taught === true;
    d.met = CHAPTERS.map(c => c.id).filter(id => id === 'wies' || list(raw.met).includes(id)); d.chapter = CHAPTERS.find(c => c.id === raw.chapter)?.id ?? d.chapter;
    if (Array.isArray(raw.kept)) { d.kept = LEVELS.map(l => l.id).filter(id => raw.kept!.includes(id)); d.gift = Number.isInteger(raw.gift) ? Math.max(0, Math.min(DEMON_ORDER.length, raw.gift!)) : 0; }
    else { // zapis z sześciu map: nic, co gracz zdobył albo otworzył, nie może przepaść
      d.kept = OLD.row.filter((id, i) => i > 0 && !d.feathers[id] && d.feathers[OLD.row[i - 1]]);
      d.gift = Object.values(d.powers).reduce((s, on) => s + POWER_PRICE.reduce((a, p, i) => a + (on[i] ? p - OLD.price[i] : 0), 0), 0);
      d.lang = 'pl'; // tamta gra mówiła tylko po polsku
    }
    if (raw.lang === 'pl' || raw.lang === 'en') d.lang = raw.lang;
    return d;
  }
  store() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* brak pamięci */ } }
  reset() { const { muted, lang } = this.data; this.data = { ...fresh(), muted, lang }; this.store(); }

  get started() { return Object.keys(this.data.feathers).length > 0; }
  unlocked(id: DemonId): boolean[] { return this.data.powers[id] ?? POWER_PRICE.map(p => p === 0); }
  get earned() { return Object.values(this.data.feathers).flat().filter(Boolean).length; }
  get spent() { return this.data.demons.reduce((s, id) => s + this.unlocked(id).reduce((a, on, i) => a + (on ? POWER_PRICE[i] : 0), 0), 0); }
  /** Pióra do wydania. Długów nie ma. */
  get purse() { return Math.max(0, this.earned + this.data.gift - this.spent); }
  buy(id: DemonId, i: number): boolean {
    const u = [...this.unlocked(id)];
    if (u[i] || this.purse < POWER_PRICE[i]) return false;
    u[i] = true; this.data.powers[id] = u; this.store(); return true;
  }

  won(id: string) { return !!this.data.feathers[id]?.[0]; }
  /** Ile map rozdziału jest skończonych. */
  done(k: number) { return CHAPTERS[k].levels.filter(l => this.won(l.id)).length; }
  /** Ile piór zdobyto w rozdziale. */
  plumes(k: number) { return CHAPTERS[k].levels.flatMap(l => this.data.feathers[l.id] ?? []).filter(Boolean).length; }
  /** Rozdział otwiera się po czterech mapach poprzedniego. Kto grał, zanim rozdziały powstały, zachowuje to, co miał. */
  chapterOpen(k: number) { return k === 0 || this.done(k - 1) >= GATE || CHAPTERS[k].levels.some(l => this.won(l.id) || this.data.kept.includes(l.id)); }
  /** Ile map brakuje do otwarcia rozdziału. */
  missing(k: number) { return this.chapterOpen(k) ? 0 : GATE - this.done(k - 1); }
  /** W rozdziale mapy otwierają się po kolei, a skończone są zawsze otwarte. */
  open(i: number) {
    const id = LEVELS[i].id, k = chapterOf(i), row = CHAPTERS[k].levels, at = row.findIndex(l => l.id === id);
    return this.won(id) || this.data.kept.includes(id) || (this.chapterOpen(k) && (at === 0 || this.won(row[at - 1].id)));
  }
  /** Nowa mapa: otwarta i jeszcze niewygrana. */
  isNew(i: number) { return this.open(i) && !this.won(LEVELS[i].id); }
  /** Dokąd po mapie i: najpierw dalej w tym samym rozdziale, potem od początku gry. */
  next(i: number): number | null {
    const all = LEVELS.map((_, j) => j), k = chapterOf(i), here = all.filter(j => chapterOf(j) === k && j !== i);
    return [...here.filter(j => j > i), ...here, ...all].find(j => j !== i && this.isNew(j)) ?? null;
  }
  /** Ostatnia mapa wygrana, czyli koniec opowieści. */
  get finished() { return this.won(LEVELS[LEVELS.length - 1].id); }

  /** Zapisuje wynik i zwraca demony, które właśnie dołączyły. */
  record(level: string, f: [boolean, boolean, boolean], seal: boolean): DemonId[] {
    const lv = LEVELS.find(l => l.id === level)!, old = this.data.feathers[level] ?? [false, false, false];
    const joined: DemonId[] = [];
    if (f[0]) this.data.feathers[level] = [old[0] || f[0], old[1] || f[1], old[2] || f[2]];
    const add = (id?: DemonId) => { if (id && !this.data.demons.includes(id)) { this.data.demons.push(id); joined.push(id); } };
    if (f[0]) { add(lv.reward); if (seal) add(lv.seal.demon); }
    this.data.demons = DEMON_ORDER.filter(id => this.data.demons.includes(id));
    this.store(); return joined;
  }
}
/** Numer rozdziału, w którym leży mapa i. */
export const chapterOf = (i: number) => CHAPTERS.findIndex(c => c.levels.includes(LEVELS[i]));
