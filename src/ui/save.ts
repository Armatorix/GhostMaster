import type { DemonId } from '../data/types.ts';
import { DEMON_ORDER, POWER_PRICE, STARTERS } from '../data/demons.ts';
import { LEVELS } from '../data/levels.ts';

export interface SaveData {
  feathers: Record<string, [boolean, boolean, boolean]>;
  demons: DemonId[];
  powers: Partial<Record<DemonId, boolean[]>>;
  team: DemonId[];
  muted: boolean;
  taught: boolean;
}
const KEY = 'licho-nie-spi/1';
const fresh = (): SaveData => ({ feathers: {}, demons: [...STARTERS], powers: {}, team: [...STARTERS], muted: false, taught: false });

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
    return d;
  }
  store() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* brak pamięci */ } }
  reset() { const m = this.data.muted; this.data = { ...fresh(), muted: m }; this.store(); }

  get started() { return Object.keys(this.data.feathers).length > 0; }
  unlocked(id: DemonId): boolean[] { return this.data.powers[id] ?? POWER_PRICE.map(p => p === 0); }
  get earned() { return Object.values(this.data.feathers).flat().filter(Boolean).length; }
  get spent() { return this.data.demons.reduce((s, id) => s + this.unlocked(id).reduce((a, on, i) => a + (on ? POWER_PRICE[i] : 0), 0), 0); }
  get purse() { return this.earned - this.spent; }
  buy(id: DemonId, i: number): boolean {
    const u = [...this.unlocked(id)];
    if (u[i] || this.purse < POWER_PRICE[i]) return false;
    u[i] = true; this.data.powers[id] = u; this.store(); return true;
  }
  open(i: number) { return i === 0 || !!this.data.feathers[LEVELS[i - 1].id]?.[0]; }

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
