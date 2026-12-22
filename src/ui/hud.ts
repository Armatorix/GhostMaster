import type { DemonId, PersonDef } from '../data/types.ts';
import { ANCHOR_NAME, DEMONS, SCOPE_NAME, TAG_NAME, TIER_NAME, TRAITS } from '../data/demons.ts';
import type { Refusal, Sim } from '../sim/sim.ts';
import { icon } from '../render/icons.ts';
import { bustArt, demonArt, eyeArt } from './art.ts';
import { flag, h, hourText, text, vary } from './dom.ts';

export interface HudActions {
  select(id: DemonId | null): void; cast(i: number): void; auto(i: number): void; preview(i: number | null): void;
  focus(id: string | null): void; speed(n: number): void; mute(): void; menu(): void; center(): void;
}
const WHY: Record<Refusal, string> = {
  anchor: 'Najpierw osadź demona w siedlisku.', locked: 'Ta moc jest jeszcze zablokowana. Kupisz ją za pióra przed nocą.', cooldown: 'Ta moc jeszcze odpoczywa.',
  dread: 'Za mało grozy. Rośnie sama, a szybciej od cudzego strachu.', empty: 'Nie ma tu nikogo, na kogo ta moc zadziała.', banned: 'Demon jest wypędzony. Zaraz wróci.',
};
const KEYS = ['Q', 'W', 'E', 'R'];

export class Hud {
  readonly el: HTMLElement;
  private sim: Sim; private act: HudActions;
  private clock = h('strong', { class: 'clock' }); private left = h('span', { class: 'left' });
  private speeds: HTMLButtonElement[] = []; private muteBtn: HTMLButtonElement;
  private dread = h('div', { class: 'dread', role: 'meter', 'aria-label': 'Groza', title: 'Groza płaci za moce. Rośnie sama, a szybciej od strachu ludzi.', 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i'), h('b'));
  private cards = new Map<DemonId, { el: HTMLButtonElement; note: HTMLElement }>();
  private powers = h('div', { class: 'powers' });
  private tags: { el: HTMLElement; cast: HTMLButtonElement; cost: HTMLElement; auto: HTMLButtonElement }[] = [];
  private cast = h('aside', { class: 'cast', 'aria-label': 'Mieszkańcy' });
  private chips = new Map<string, { el: HTMLButtonElement; state: HTMLElement; face: HTMLElement; scare: number }>();
  private file = h('section', { class: 'file', hidden: true });
  private fileKey = '';
  private toastEl = h('p', { class: 'toast', role: 'status' }); private toastT = 0;
  private teachEl = h('div', { class: 'teach', hidden: true });
  private sealEl = h('div', { class: 'seal' }, h('i'), h('span', {}, 'Talizman'));
  private tip = h('div', { class: 'tip', hidden: true });
  private about = h('p', { class: 'about', hidden: true }); private aboutT = 0;
  private center: HTMLButtonElement;
  private shown: DemonId | null | undefined;

  constructor(sim: Sim, act: HudActions) {
    this.sim = sim; this.act = act;
    const btn = (label: string, title: string, f: () => void, cls = '') => h('button', { type: 'button', class: 'tool ' + cls, title, 'aria-label': title, on: { click: f } }, label);
    this.speeds = [btn('II', 'Pauza (spacja)', () => act.speed(0)), btn('1×', 'Normalne tempo', () => act.speed(1)), btn('2×', 'Dwa razy szybciej', () => act.speed(2)), btn('4×', 'Cztery razy szybciej', () => act.speed(4))];
    this.muteBtn = btn('Dźwięk', 'Włącz lub wyłącz dźwięk (M)', act.mute, 'wide');
    this.center = h('button', { type: 'button', class: 'tool center', hidden: true, on: { click: act.center } }, 'Wyśrodkuj dom');
    for (const p of sim.level.people) {
      const state = h('span', { class: 'bars' }, h('i', { class: 'u' }), h('i', { class: 'f' })), face = h('span', { class: 'face' }, bustArt(p.look, 34));
      const el = h('button', { type: 'button', class: 'chip', title: p.name, on: { click: () => act.focus(this.sim.focus === p.id ? null : p.id) } }, face, h('span', { class: 'who' }, h('span', { class: 'name' }, p.name), state));
      this.chips.set(p.id, { el, state, face, scare: 0 }); this.cast.append(el);
    }
    const demons = h('div', { class: 'demons' });
    sim.demons.forEach((d, i) => {
      const note = h('span', { class: 'note' });
      const el = h('button', { type: 'button', class: 'demon', style: `--c:${DEMONS[d.id].color}`, title: `${DEMONS[d.id].name} (klawisz ${i + 1})`, on: { click: () => act.select(this.shown === d.id ? null : d.id) } }, demonArt(d.id, 72), h('span', { class: 'name' }, DEMONS[d.id].name), note);
      this.cards.set(d.id, { el, note }); demons.append(el);
    });
    this.el = h('div', { class: 'hud' },
      h('header', { class: 'top' }, h('div', { class: 'when' }, this.clock, h('span', { class: 'where' }, h('span', { class: 'place' }, sim.level.name), this.left)), this.sealEl, h('div', { class: 'tools' }, ...this.speeds, this.muteBtn, btn('Menu', 'Menu (Esc)', act.menu, 'wide'))),
      this.cast, this.file, this.tip, this.toastEl, this.teachEl, this.about, this.center,
      h('footer', { class: 'shelf' }, h('div', { class: 'row' }, h('div', { class: 'pool' }, h('span', { class: 'lab' }, 'Groza'), this.dread), demons, this.powers)));
  }

  toast(s: string) { this.toastEl.textContent = s; this.toastEl.classList.add('on'); this.toastT = 2.8; }
  refuse(r: Refusal) { this.toast(WHY[r]); }
  teach(s: string | null, skip?: () => void, next?: () => void) {
    this.teachEl.hidden = !s; this.el.classList.toggle('learning', !!s); if (!s) return;
    this.teachEl.replaceChildren(eyeArt(46), h('p', {}, s), ...(next ? [h('button', { type: 'button', class: 'next', on: { click: next } }, 'Dalej')] : []), h('button', { type: 'button', class: 'plain', on: { click: () => skip?.() } }, 'Pomiń naukę'));
  }

  private showPowers(id: DemonId | null) {
    this.shown = id; this.tags = []; this.powers.replaceChildren();
    if (!id) { this.powers.append(h('p', { class: 'hint' }, 'Wybierz demona, a potem kliknij biały znaczek nad meblem.')); return; }
    const def = DEMONS[id], d = this.sim.demon(id);
    def.powers.forEach((p, i) => {
      const cost = h('b', { class: 'cost' }), open = d.unlocked[i];
      const cast = h('button', { type: 'button', class: 'cast-btn', title: `${TIER_NAME[p.tier]}: ${p.desc}`, on: { click: () => this.act.cast(i), pointerenter: () => { this.act.preview(i); this.about.textContent = `${p.name}. ${p.desc}`; this.about.hidden = false; this.aboutT = 3; }, pointerleave: () => this.act.preview(null), focus: () => this.act.preview(i), blur: () => this.act.preview(null) } },
        h('span', { class: 'head' }, h('span', { class: 'name' }, p.name), cost), h('span', { class: 'desc' }, open ? p.desc : 'Odblokujesz ją za pióro przed nocą.'), h('span', { class: 'meta' }, icon(p.tags[0], 18), `${TIER_NAME[p.tier]}, ${SCOPE_NAME[p.scope]}`), h('kbd', {}, KEYS[i]));
      const auto = h('button', { type: 'button', class: 'auto', 'aria-pressed': 'false', title: 'Demon używa tej mocy bez rozkazu, ale kosztuje to prawie półtora raza więcej grozy', on: { click: () => this.act.auto(i) } }, 'sam');
      const el = h('div', { class: `power t${p.tier}${open ? '' : ' shut'}` }, cast, open && auto);
      this.tags.push({ el, cast, cost, auto }); this.powers.append(el);
    });
  }

  private showFile(id: string | null) {
    const p = id ? this.sim.person(id) : null, key = p ? id + [...p.known].join() + (p.mood === 'gone') : '';
    if (key === this.fileKey) return; this.fileKey = key; this.file.hidden = !p; this.el.classList.toggle('filed', !!p); if (!p) return;
    const d: PersonDef = p.def, hidden = d.phobias.length - p.known.size;
    this.file.replaceChildren(h('button', { type: 'button', class: 'close', 'aria-label': 'Zamknij kartę', on: { click: () => this.act.focus(null) } }, '×'), h('h3', {}, d.name), h('p', { class: 'bio' }, d.bio), ...d.traits.map(t => h('p', { class: 'trait' }, h('b', {}, TRAITS[t].name + '. '), TRAITS[t].desc)),
      h('p', { class: 'fobs' }, h('b', {}, 'Fobie: '), ...[...p.known].map(t => h('span', { class: 'fob' }, icon(t, 20), TAG_NAME[t])), hidden > 0 && h('span', { class: 'fob q' }, hidden === 1 ? 'jedna nieodkryta' : 'dwie nieodkryte')),
      h('p', { class: 'small' }, p.mood === 'gone' ? 'Tej osoby już tu nie ma.' : 'Moce na jedną osobę wybiorą ten cel w pierwszej kolejności.'));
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
    text(this.clock, hourText(s.clock)); flag(this.clock, 'late', s.clock > 6.5);
    text(this.left, `Zostało ${s.remaining} z ${s.people.length}`);
    this.speeds.forEach((b, i) => flag(b, 'on', speed === [0, 1, 2, 4][i])); flag(this.muteBtn, 'off', muted);
    vary(this.dread, '--v', (s.dread / 100).toFixed(3)); text(this.dread.lastElementChild as HTMLElement, String(Math.floor(s.dread))); this.dread.setAttribute('aria-valuenow', String(Math.floor(s.dread)));
    vary(this.sealEl, '--v', (s.seal / s.level.seal.need).toFixed(3)); text(this.sealEl.lastElementChild as HTMLElement, s.sealBroken ? 'Talizman pękł' : `Talizman: ${s.nav.rooms.get(s.level.seal.room)!.name}`); flag(this.sealEl, 'done', s.sealBroken);
    if (this.toastT > 0 && (this.toastT -= dt) <= 0) this.toastEl.classList.remove('on');
    for (const d of s.demons) {
      const c = this.cards.get(d.id)!; flag(c.el, 'on', sel === d.id); const out = s.t < d.bannedUntil; flag(c.el, 'out', out); flag(c.el, 'idle', !d.anchor && !out);
      text(c.note, out ? `wróci za ${Math.ceil(d.bannedUntil - s.t)} s` : d.anchor ? s.nav.rooms.get(d.anchor.room)!.name : 'czeka'); c.el.setAttribute('aria-pressed', String(sel === d.id));
    }
    if (sel) { const d = s.demon(sel), def = DEMONS[sel]; this.tags.forEach((t, i) => {
      if (!d.unlocked[i]) { text(t.cost, ''); return; }
      const c = s.cost(d, i), no = s.refusal(sel, i); text(t.cost, String(c)); flag(t.cost, 'jam', c > def.powers[i].cost);
      vary(t.el, '--cd', (d.cd[i] / def.powers[i].cd).toFixed(3)); flag(t.el, 'no', !!no); flag(t.auto, 'on', d.auto[i]); t.auto.setAttribute('aria-pressed', String(d.auto[i]));
    }); }
    for (const p of s.people) {
      const c = this.chips.get(p.def.id)!; vary(c.state, '--u', (p.unease / 100).toFixed(2)); vary(c.state, '--f', Math.min(1, p.fear / 100).toFixed(2));
      flag(c.el, 'gone', p.mood === 'gone'); flag(c.el, 'on', s.focus === p.def.id); flag(c.el, 'panic', p.mood === 'panic');
      const lvl = p.mood === 'panic' || p.fear > 55 ? 2 : p.unease > 45 || p.fear > 22 ? 1 : 0; if (lvl !== c.scare) { c.scare = lvl; c.face.replaceChildren(bustArt(p.def.look, 34, lvl as 0 | 1 | 2)); }
    }
    this.showFile(s.focus);
  }
  static anchorsText(id: DemonId) { return DEMONS[id].anchors.map(a => ANCHOR_NAME[a]).join(', '); }
}
