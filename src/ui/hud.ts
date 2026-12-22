import type { DemonId, PersonDef } from '../data/types.ts';
import { DEMONS, POWER_PRICE, SCOPE_NAME, TAG_NAME, TIER_NAME, TRAITS } from '../data/demons.ts';
import { plural, tx, type Say, type Txt } from '../i18n.ts';
import type { Refusal, Sim } from '../sim/sim.ts';
import { demonArt, eyeArt, fluxOf, personArt } from './art.ts';
import { flag, h, hourText, text, vary } from './dom.ts';
import { icon, type Glyph } from './icons.ts';
import { Jar } from './jar.ts';

export interface HudActions {
  select(id: DemonId | null): void; cast(i: number): void; auto(i: number): void; preview(i: number | null): void;
  focus(id: string | null): void; speed(n: number): void; mute(): void; menu(): void; center(): void;
}
const WHY: Record<Refusal, Txt> = {
  anchor: tx('Najpierw osadź demona w siedlisku.', 'Settle the demon in a haunt first.'), locked: tx('Ta moc jest jeszcze zablokowana. Kupisz ją za pióra przed nocą.', 'This power is still locked. Buy it with feathers before the night.'), cooldown: tx('Ta moc jeszcze odpoczywa.', 'This power is still catching its breath.'),
  dread: tx('Za mało grozy. Rośnie sama, a szybciej od cudzego strachu.', 'Not enough dread. It builds by itself, and faster when people are afraid.'), empty: tx('Nie ma tu nikogo, na kogo ta moc zadziała.', 'There’s nobody here for this power to work on.'), banned: tx('Demon jest wypędzony. Zaraz wróci.', 'This demon has been banished. Back in a moment.'),
};
/** Cena w piórach, w bierniku: „1 pióro”, „2 pióra”. */
export const price = (n: number) => `${n} ${plural(n, ['pióro', 'pióra', 'piór'], ['feather', 'feathers'])}`;
const KEYS = ['Q', 'W', 'E', 'R'];
/** Waga mocy: jeden płomyk to szmer, dwa zjawa, trzy koszmar. */
export const flames = (tier: number, px = 13) => h('span', { class: `flames f${tier}`, 'aria-hidden': 'true' }, ...Array.from({ length: tier }, () => icon('plomyk', px)));

export class Hud {
  readonly el: HTMLElement;
  private sim: Sim; private act: HudActions; private jar: Jar;
  private clock = h('strong', { class: 'clock' }); private left = h('span', { class: 'left' }); private candle = h('span', { class: 'candle', 'aria-hidden': 'true' }, h('i'));
  private speeds: HTMLButtonElement[] = []; private muteBtn: HTMLButtonElement; private muteIcon: SVGSVGElement[];
  private dread: HTMLElement; private dreadN = h('b');
  private cards = new Map<DemonId, { el: HTMLButtonElement; note: HTMLElement }>();
  private powers = h('div', { class: 'powers' });
  private tags: { el: HTMLElement; cast: HTMLButtonElement; cost: HTMLElement; auto: HTMLButtonElement; wait: HTMLElement; hot: boolean }[] = [];
  private cast = h('aside', { class: 'cast', 'aria-label': tx('Ludzie w domu', 'People in the house') });
  private chips = new Map<string, { el: HTMLButtonElement; state: HTMLElement; faces: HTMLElement[]; scare: number }>();
  private file = h('section', { class: 'file paper', hidden: true });
  private fileKey = '';
  private toastEl = h('p', { class: 'toast scrap', role: 'status' }); private toastT = 0;
  private teachEl = h('div', { class: 'teach scrap', hidden: true });
  private sealEl = h('div', { class: 'seal' }, h('i', { class: 'sealed', 'aria-hidden': 'true' }), h('span'), h('em', { 'aria-hidden': 'true' }));
  private tip = h('div', { class: 'tip', hidden: true });
  private about = h('p', { class: 'about scrap', hidden: true }); private aboutT = 0;
  private center: HTMLButtonElement;
  private shown: DemonId | null | undefined;

  constructor(sim: Sim, act: HudActions, calm = false) {
    this.sim = sim; this.act = act; this.jar = new Jar(calm);
    this.dread = h('div', { class: 'dread', role: 'meter', 'aria-label': tx('Groza', 'Dread'), title: tx('Groza płaci za moce. Rośnie sama, a szybciej od strachu ludzi.', 'Dread pays for powers. It builds by itself, and faster when people are afraid.'), 'aria-valuemin': 0, 'aria-valuemax': 100 }, this.jar.cv, h('span', { class: 'label' }, h('span', { class: 'lab' }, tx('Groza', 'Dread')), this.dreadN));
    const btn = (kids: (Node | string)[], title: Say, f: () => void, cls = '') => h('button', { type: 'button', class: 'tool plank ' + cls, title, 'aria-label': title, on: { click: f } }, ...kids);
    this.speeds = [btn([icon('pauza', 18)], tx('Pauza (spacja)', 'Pause (space)'), () => act.speed(0)), btn(['1×'], tx('Normalne tempo', 'Normal speed'), () => act.speed(1)), btn(['2×'], tx('Dwa razy szybciej', 'Double speed'), () => act.speed(2)), btn(['4×'], tx('Cztery razy szybciej', 'Four times the speed'), () => act.speed(4))];
    this.muteIcon = [icon('dzwiek', 20, 'loud'), icon('cisza', 20, 'mute')]; this.muteBtn = btn(this.muteIcon, tx('Włącz lub wyłącz dźwięk (M)', 'Sound on or off (M)'), act.mute, 'wide');
    this.center = h('button', { type: 'button', class: 'tool plank center', hidden: true, on: { click: act.center } }, tx('Wyśrodkuj dom', 'Centre the house'));
    for (const p of sim.level.people) {
      const state = h('span', { class: 'bars' }, h('i', { class: 'u' }), h('i', { class: 'f' })), faces = ([0, 1, 2] as const).map(s => h('span', { class: `look${s ? '' : ' now'}` }, personArt(p, 38, s)));
      const el = h('button', { type: 'button', class: 'chip', title: p.name, 'aria-label': p.name, on: { click: () => act.focus(this.sim.focus === p.id ? null : p.id) } }, h('span', { class: 'face' }, ...faces), h('span', { class: 'who' }, h('span', { class: 'name' }, p.name), state));
      this.chips.set(p.id, { el, state, faces, scare: 0 }); this.cast.append(el);
    }
    const demons = h('div', { class: 'demons' });
    sim.demons.forEach((d, i) => {
      const note = h('span', { class: 'note' });
      const el = h('button', { type: 'button', class: 'demon tin', style: `--c:${fluxOf(d.id)}`, title: tx(`${DEMONS[d.id].name} (klawisz ${i + 1})`, `${DEMONS[d.id].name} (key ${i + 1})`), on: { click: () => act.select(this.shown === d.id ? null : d.id) } }, demonArt(d.id, 96), h('span', { class: 'plate' }, h('span', { class: 'name' }, DEMONS[d.id].name), note));
      this.cards.set(d.id, { el, note }); demons.append(el);
    });
    this.el = h('div', { class: 'hud' },
      h('header', { class: 'top' }, h('div', { class: 'when' }, this.candle, this.clock, h('span', { class: 'where' }, h('span', { class: 'spot' }, sim.level.name), this.left)), this.sealEl, h('div', { class: 'tools' }, ...this.speeds, this.muteBtn, btn([icon('menu', 20)], 'Menu (Esc)', act.menu, 'wide'))),
      this.cast, this.file, this.tip, this.toastEl, this.teachEl, this.about, this.center,
      h('footer', { class: 'shelf' }, h('div', { class: 'row' }, h('div', { class: 'pool' }, this.dread), demons, this.powers)));
  }

  toast(s: Say) { this.toastEl.textContent = String(s); this.toastEl.classList.add('on'); this.toastT = 2.8; }
  refuse(r: Refusal) { this.toast(WHY[r]); }
  teach(s: Say | null, skip?: () => void, next?: () => void) {
    this.teachEl.hidden = !s; this.el.classList.toggle('learning', !!s); if (!s) return;
    this.teachEl.replaceChildren(eyeArt(58), h('p', {}, s), ...(next ? [h('button', { type: 'button', class: 'next plank', on: { click: next } }, tx('Dalej', 'Next'))] : []), h('button', { type: 'button', class: 'plain', on: { click: () => skip?.() } }, tx('Pomiń naukę', 'Skip the lesson')));
  }

  private showPowers(id: DemonId | null) {
    this.shown = id; this.tags = []; this.powers.replaceChildren();
    if (!id) { this.powers.append(h('p', { class: 'hint' }, tx('Wybierz demona, a potem kliknij woskową pieczęć nad meblem.', 'Pick a demon, then click a wax seal above the furniture.'))); return; }
    const def = DEMONS[id], d = this.sim.demon(id); this.powers.style.setProperty('--c', fluxOf(id));
    def.powers.forEach((p, i) => {
      const cost = h('b', { class: 'cost' }), n = h('span'), open = d.unlocked[i], wait = h('i', { class: 'heat', 'aria-hidden': 'true' }); cost.append(icon('kropla', 13), n);
      const cast = h('button', { type: 'button', class: 'cast-btn', title: `${TIER_NAME[p.tier]}: ${p.desc}`, on: { click: () => this.act.cast(i), pointerenter: () => { this.act.preview(i); this.about.textContent = `${p.name}. ${p.desc}`; this.about.hidden = false; this.aboutT = 3; }, pointerleave: () => this.act.preview(null), focus: () => this.act.preview(i), blur: () => this.act.preview(null) } },
        h('span', { class: 'head' }, h('kbd', {}, KEYS[i]), h('span', { class: 'name' }, p.name), open && cost), h('span', { class: 'desc' }, open ? p.desc : tx(`Odblokujesz ją za ${price(POWER_PRICE[i])} przed nocą.`, `Unlock it for ${price(POWER_PRICE[i])} before the night.`)), h('span', { class: 'meta' }, flames(p.tier), h('span', { class: 'tier' }, TIER_NAME[p.tier]), icon(p.tags[0] as Glyph, 17, 'tag'), h('span', { class: 'scope' }, SCOPE_NAME[p.scope])));
      const auto = h('button', { type: 'button', class: 'auto', 'aria-pressed': 'false', 'aria-label': tx(`${p.name}: sam`, `${p.name}: auto`), title: tx('Demon używa tej mocy bez rozkazu, ale kosztuje to prawie półtora raza więcej grozy', 'The demon uses this power without orders, but it costs almost half as much dread again'), on: { click: () => this.act.auto(i) } }, h('span', {}, tx('sam', 'auto')));
      const el = h('div', { class: `power tin t${p.tier}${open ? '' : ' shut'}` }, wait, cast, open && auto);
      this.tags.push({ el, cast, cost: n, auto, wait, hot: d.cd[i] > 0 }); this.powers.append(el);
    });
  }

  private showFile(id: string | null) {
    const p = id ? this.sim.person(id) : null, key = p ? id + [...p.known].join() + (p.mood === 'gone') : '';
    if (key === this.fileKey) return; this.fileKey = key; this.file.hidden = !p; this.el.classList.toggle('filed', !!p); if (!p) return;
    const d: PersonDef = p.def, hidden = d.phobias.length - p.known.size;
    this.file.replaceChildren(h('button', { type: 'button', class: 'close', 'aria-label': tx('Zamknij kartę', 'Close the file'), on: { click: () => this.act.focus(null) } }, '×'), h('div', { class: 'file-head' }, h('span', { class: 'face big' }, personArt(d, 76)), h('h3', {}, d.name)), h('p', { class: 'bio' }, d.bio), ...d.traits.map(t => h('p', { class: 'trait' }, h('b', {}, TRAITS[t].name + '. '), TRAITS[t].desc)),
      h('p', { class: 'fobs' }, h('b', {}, tx('Fobie: ', 'Phobias: ')), ...[...p.known].map(t => h('span', { class: 'fob' }, icon(t as Glyph, 20), TAG_NAME[t])), hidden > 0 && h('span', { class: 'fob q' }, hidden === 1 ? tx('jedna nieodkryta', 'one still hidden') : tx('dwie nieodkryte', 'two still hidden'))),
      h('p', { class: 'small' }, p.mood === 'gone' ? tx('Tej osoby już tu nie ma.', 'This person has left, and won’t be back.') : tx('Moce na jedną osobę wybiorą ten cel w pierwszej kolejności.', 'Single-target powers will go for this person first.')));
  }

  tipAt(x: number, y: number, s: string | null) {
    this.tip.hidden = !s; if (!s) return; text(this.tip, s);
    this.tip.style.transform = `translate(${Math.min(innerWidth - this.tip.offsetWidth - 8, x + 14)}px, ${Math.max(6, y - 58)}px)`;
  }

  update(dt: number, sel: DemonId | null, speed: number, muted: boolean, zoomed: boolean) {
    if (this.center.hidden === zoomed) this.center.hidden = !zoomed;
    if (this.aboutT > 0 && (this.aboutT -= dt) <= 0) this.about.hidden = true;
    const s = this.sim;
    if (this.shown !== sel) this.showPowers(sel);
    text(this.clock, hourText(s.clock)); flag(this.clock, 'late', s.clock > 6.5); vary(this.candle, '--n', Math.max(0, 1 - s.clock / 8).toFixed(3)); flag(this.candle, 'late', s.clock > 6.5);
    text(this.left, tx(`Zostało ${s.remaining} z ${s.people.length}`, `${s.remaining} of ${s.people.length} left`));
    this.speeds.forEach((b, i) => { const on = speed === [0, 1, 2, 4][i]; if (b.classList.contains('on') !== on || !b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(on)); flag(b, 'on', on); }); flag(this.muteBtn, 'off', muted);
    this.jar.draw(dt, s.dread / 100); text(this.dreadN, String(Math.floor(s.dread))); const vn = String(Math.floor(s.dread)); if (this.dread.getAttribute('aria-valuenow') !== vn) this.dread.setAttribute('aria-valuenow', vn);
    vary(this.sealEl, '--v', (s.seal / s.level.seal.need).toFixed(3)); text(this.sealEl.children[1] as HTMLElement, s.sealBroken ? tx('Talizman pękł', 'Talisman broken') : tx(`Talizman: ${s.nav.rooms.get(s.level.seal.room)!.name}`, `Talisman: ${s.nav.rooms.get(s.level.seal.room)!.name}`)); flag(this.sealEl, 'done', s.sealBroken);
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.toastEl.classList.remove('on');
    for (const d of s.demons) {
      const c = this.cards.get(d.id)!; flag(c.el, 'on', sel === d.id); const out = s.t < d.bannedUntil; flag(c.el, 'out', out); flag(c.el, 'idle', !d.anchor && !out);
      text(c.note, out ? tx(`wróci za ${Math.ceil(d.bannedUntil - s.t)} s`, `back in ${Math.ceil(d.bannedUntil - s.t)} s`) : d.anchor ? s.nav.rooms.get(d.anchor.room)!.name : tx('czeka', 'waiting')); const pr = String(sel === d.id); if (c.el.getAttribute('aria-pressed') !== pr) c.el.setAttribute('aria-pressed', pr);
    }
    if (sel) { const d = s.demon(sel), def = DEMONS[sel]; this.tags.forEach((t, i) => {
      if (!d.unlocked[i]) return;
      const c = s.cost(d, i), no = s.refusal(sel, i), cd = d.cd[i] / def.powers[i].cd; text(t.cost, String(c)); flag(t.cost, 'jam', c > def.powers[i].cost); flag(t.el, 'poor', c > s.dread);
      vary(t.el, '--cd', cd.toFixed(3)); if (t.hot && cd <= 0) { t.el.classList.remove('flash'); void t.el.offsetWidth; t.el.classList.add('flash'); } t.hot = cd > 0; flag(t.el, 'wait', cd > 0); flag(t.el, 'no', !!no); flag(t.auto, 'on', d.auto[i]); const pr = String(d.auto[i]); if (t.auto.getAttribute('aria-pressed') !== pr) t.auto.setAttribute('aria-pressed', pr);
    }); }
    for (const p of s.people) {
      const c = this.chips.get(p.def.id)!; vary(c.state, '--u', (p.unease / 100).toFixed(2)); vary(c.state, '--f', Math.min(1, p.fear / 100).toFixed(2));
      flag(c.el, 'gone', p.mood === 'gone'); flag(c.el, 'on', s.focus === p.def.id); flag(c.el, 'panic', p.mood === 'panic');
      const lvl = p.mood === 'panic' || p.fear > 55 ? 2 : p.unease > 45 || p.fear > 22 ? 1 : 0; if (lvl !== c.scare) { c.scare = lvl; c.faces.forEach((f, i) => flag(f, 'now', i === lvl)); }
    }
    this.showFile(s.focus);
  }
}
