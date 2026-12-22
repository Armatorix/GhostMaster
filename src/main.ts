import './style.css';
import type { DemonId } from './data/types.ts';
import { DEMONS, DEMON_ORDER, TAG_NAME } from './data/demons.ts';
import { CHAPTERS, LEVELS } from './data/levels.ts';
import { setLang, tx, lang, type Lang, type Say, type Txt } from './i18n.ts';
import { Sim, type SimEvent } from './sim/sim.ts';
import { Stage, type Hover } from './world/stage.ts';
import { World } from './world/world.ts';
import { Backdrop } from './world/backdrop.ts';
import { Overlay } from './ui/overlay.ts';
import { Audio } from './audio/audio.ts';
import { Save, chapterOf } from './ui/save.ts';
import { Hud } from './ui/hud.ts';
import { flag } from './ui/dom.ts';
import { develop, facesReady, openDarkroom, warm } from './ui/art.ts';
import { texture } from './ui/tex.ts';
import { mapScreen } from './ui/map.ts';
import { TITLE, briefScreen, darkScreen, endScreen, helpPanel, loadScreen, pausePanel, resultScreen, titleScreen } from './ui/screens.ts';

const cv = document.getElementById('stage') as HTMLCanvasElement, ui = document.getElementById('ui')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const save = new Save(), audio = new Audio(); name(save.data.lang);
const world = open3d(), over = new Overlay(document.getElementById('over') as HTMLCanvasElement);
world.cam.calm = calm;
audio.setMuted(save.data.muted); openDarkroom(world); void texture();

/** Język gry, tytuł karty i opisy dla czytnika ekranu. */
function name(l: Lang) { setLang(l); document.documentElement.lang = l; document.title = String(TITLE); cv.setAttribute('aria-label', String(tx('Przekrój nawiedzanego domu', 'Cutaway view of a haunted house'))); }
/** Zmiana języka w trakcie gry: zapis i od razu ten sam ekran w nowym języku. */
function speak(l: Lang, redraw: () => void) { if (l === lang()) return; save.data.lang = l; save.store(); name(l); audio.click(); redraw(); (ui.querySelector(`.lang [data-lang="${l}"]`) as HTMLElement | null)?.focus({ preventScroll: true }); }
/** Bez WebGL 2 zostaje sama plansza z wyjaśnieniem. */
function open3d() { try { return new World(cv); } catch (e) { const say = () => ui.replaceChildren(darkScreen(l => speak(l, say))); say(); void texture(); throw e; } }

let W = 0, H = 0, time = 0;
const ptr = { x: innerWidth * 0.4, y: innerHeight * 0.7 };
let night: Night | null = null, ticket = 0;
let veil: HTMLElement | null = null;

/** Nazwa mocy w angielskim zdaniu samouczka: zawsze ta sama co na przycisku. */
const en = (t: Txt) => t.en || t.pl;
const used = (n: Night, power: string) => n.sim.people.some(p => p.memory.has(power));
/** Bez warunku `done` podpowiedź czeka na przycisk „Dalej”. */
const LESSONS: { say: Say; done?: (n: Night) => boolean; /** Można iść dalej bez wykonania. */ skip?: boolean }[] = [
  { say: tx('Jestem Licho i dziś ty rządzisz. Zacznij od Beboka: kliknij jego blaszkę na dole.', 'I’m Licho, and tonight you’re in charge. Start with Bebok: click his tin plate at the bottom.'), done: n => n.sel === 'bebok' || !!n.sim.demon('bebok').anchor },
  { say: tx('Woskowe pieczęcie to siedliska. Bebok mieszka w łóżkach i starych gratach. Kliknij pieczęć w pokoju, w którym ktoś jest.', 'The wax seals are haunts. Bebok lives in beds and old junk. Click a seal in a room with somebody in it.'), done: n => !!n.sim.demon('bebok').anchor },
  { say: tx('Użyj „Chichotu” Beboka. Szmery wypełniają blady pasek niepokoju. Bez niego nikt się porządnie nie przestraszy.', `Use Bebok’s “${en(DEMONS.bebok.powers[0].name)}”. Murmurs fill the pale bar, unease. Without it nobody gets properly scared.`), done: n => used(n, 'chichot') },
  { say: tx('Teraz „Łap za kostkę”. Zjawy wypełniają czerwony pasek strachu. Gdy się zapełni, człowiek ucieka na dobre.', `Now “${en(DEMONS.bebok.powers[1].name)}”. Spectres fill the red bar, fear. When it’s full, that person runs away for good.`), done: n => used(n, 'kostka') },
  { say: tx('Kliknij dowolną osobę. Zobaczysz jej fobie, a moce na jedną osobę wybiorą właśnie ją.', 'Click anyone. You’ll see their phobias, and single-target powers will go for them.'), done: n => !!n.sim.focus },
  { say: matchMedia('(pointer: coarse)').matches ? tx('Rozejrzyj się: przeciągnij dom palcem. Dwoma palcami go obrócisz i przybliżysz. „Wyśrodkuj dom” wraca do całości.', 'Look around: drag the house with a finger. Two fingers turn it and zoom in. “Centre the house” takes you back.') : tx('Rozejrzyj się: przeciągnij dom myszą, a prawym przyciskiem go obróć. Kółko przybliża, „Wyśrodkuj dom” wraca do całości.', 'Look around: drag the house with the mouse, turn it with the right button. The wheel zooms, “Centre the house” takes you back.') },
  { say: tx('Ta sama moc szybko się nudzi. Dołącz Utopca: osiedli się w wannie, zlewie albo beczce.', 'The same power gets old fast. Bring in Utopiec: he’ll settle in a bath, a sink or a barrel.'), done: n => !!n.sim.demon('utopiec').anchor },
  { say: tx('Za moce płacisz grozą. To blady płyn w butli na dole. Przybywa go powoli, a szybciej od cudzego strachu.', 'Powers cost dread, the pale fluid in the bottle below. It builds slowly, and faster when people are afraid.') },
  { say: tx('Na piętrze wisi talizman. Pęka, gdy ludzie boją się w jego pokoju. Pod nim siedzi Błędny Ognik, który do nas dołączy.', 'There’s a talisman upstairs. It cracks when people are afraid in its room. The Will-o’-the-Wisp is stuck underneath and will join us.'), done: n => n.sim.seal > 0, skip: true },
  { say: tx('Ludzie chodzą po domu, więc przenoś i demony. Przycisk „sam” każe demonowi straszyć bez rozkazu, ale zużywa więcej grozy.', 'People wander about, so move your demons too. The “auto” button lets a demon haunt without orders, but it burns more dread.') },
];

class Night {
  readonly i: number; readonly team: DemonId[]; readonly sim: Sim; readonly scene: Stage; hud: Hud;
  sel: DemonId | null = null; speed = 1; lastSpeed = 1; hover: Hover = {}; preview: number | null = null; ended = 0; lesson: number;
  private acc = 0;

  constructor(i: number, team: DemonId[], sim: Sim, scene: Stage) {
    this.i = i; this.team = team; this.sim = sim; this.scene = scene;
    this.hud = this.panel();
    this.lesson = i === 0 && !save.data.taught && team.includes('bebok') && team.includes('utopiec') ? 0 : -1;
    this.teach();
  }
  private panel() {
    return new Hud(this.sim, {
      select: id => this.select(id), cast: k => this.cast(k), auto: k => { const d = this.sim.demon(this.sel!); d.auto[k] = !d.auto[k]; audio.click(); },
      preview: k => { this.preview = k; }, focus: id => { this.sim.focus = id; audio.click(); }, speed: n => this.setSpeed(n), mute: toggleMute, menu: () => openPause(), center: () => world.cam.reset(),
    }, calm);
  }
  /** Panel w nowym języku. Noc trwa dalej, zmieniają się tylko napisy. */
  relabel() { this.hud = this.panel(); this.teach(); this.hud.update(0, this.sel, this.speed, save.data.muted, world.cam.moved); }
  private teach() { const l = LESSONS[this.lesson]; this.hud.teach(l?.say ?? null, () => this.endLesson(), l && (!l.done || l.skip) ? () => this.nextLesson() : undefined); }
  private nextLesson() { this.lesson++; if (this.lesson >= LESSONS.length) this.endLesson(); else { this.teach(); refit(); } }
  private endLesson() { this.lesson = -1; save.data.taught = true; save.store(); this.teach(); refit(); }

  setSpeed(n: number) { if (n === 0 && this.speed === 0) n = this.lastSpeed; if (n) this.lastSpeed = n; this.speed = n; audio.click(); }
  select(id: DemonId | null) { this.sel = id; this.preview = null; audio.click(); }
  cast(k: number) { if (!this.sel || this.ended) return; const no = this.sim.cast(this.sel, k); if (no) { this.hud.refuse(no); audio.nope(); } }

  click() {
    if (this.ended) return;
    const hv = this.hover;
    if (this.sel && hv.anchor) {
      const d = this.sim.demon(this.sel);
      if (this.sim.place(this.sel, hv.anchor.id)) { audio.whoosh(); audio.place(); }
      else if (d.anchor?.id !== hv.anchor.id) { this.hud.toast(this.sim.t < d.bannedUntil ? tx('Demon jest wypędzony. Zaraz wróci.', 'This demon has been banished. Back in a moment.') : tx(`${DEMONS[this.sel].name} przeniesie się za ${Math.ceil(d.moveCd)} s.`, `${DEMONS[this.sel].name} can move in ${Math.ceil(d.moveCd)} s.`)); audio.nope(); }
    } else if (hv.person) { this.sim.focus = this.sim.focus === hv.person ? null : hv.person; audio.click(); }
    else if (hv.demon) this.select(hv.demon);
    else if (this.sim.focus) this.sim.focus = null;
  }

  private on(e: SimEvent) {
    const sim = this.sim, who = 'person' in e ? sim.people.find(p => p.def.id === e.person)?.def.name ?? '' : ''; this.scene.on(e);
    switch (e.type) {
      case 'cast': audio.fx(e.power.fx); break;
      case 'scare': if (e.fear > 12) audio.gasp(); break;
      case 'say': over.say(e.person, e.text); break;
      case 'panic': audio.soul(); audio.scream(e.person.length + sim.t | 0); break;
      case 'left': audio.door(); this.hud.toast(sim.remaining ? tx(`${who}: poza domem. Zostało ${sim.remaining}.`, `${who} is out of the house. ${sim.remaining} to go.`) : tx(`${who}: poza domem. Nikt nie został.`, `${who} is out of the house. That’s everyone.`)); break;
      case 'light': audio.light(); break;
      case 'phobia': this.hud.toast(tx(`${who}. Odkryta fobia: ${TAG_NAME[e.tag]}.`, `${who}. Phobia discovered: ${TAG_NAME[e.tag]}.`)); break;
      case 'ritual': audio.bell(); this.hud.toast(tx(`${who} okadza siedlisko. ${DEMONS[e.demon].name} zaraz wyleci. Przestrasz, żeby przerwać!`, `${who} is smoking out a haunt. ${DEMONS[e.demon].name} is about to be thrown out. A good scare will stop it!`)); break;
      case 'broken': this.hud.toast(tx('Okadzanie przerwane.', 'Ritual interrupted.')); break;
      case 'banish': audio.banish(); this.hud.toast(tx(`Wypędzony demon: ${DEMONS[e.demon].name}. Wróci za chwilę.`, `Banished: ${DEMONS[e.demon].name}. Back in a while.`)); break;
      case 'back': this.hud.toast(tx(`${DEMONS[e.demon].name} wraca. Wybierz nowe siedlisko.`, `${DEMONS[e.demon].name} is back. Pick a new haunt.`)); break;
      case 'seal': audio.seal(!!e.demon); this.hud.toast(e.demon ? tx(`Talizman pękł. ${DEMONS[e.demon].name} na wolności!`, `The talisman broke. ${DEMONS[e.demon].name} is free!`) : sim.level.seal.broke ?? tx('Talizman pękł.', 'The talisman broke.')); break;
      case 'hour': if (e.hour === 7) { audio.bell(); this.hud.toast(tx('Piąta rano. Do świtu została godzina.', 'Five in the morning. One hour until dawn.')); } break;
      case 'end': this.ended = 0.001; if (!e.won) audio.rooster(); else audio.chime(); break;
      case 'crack': break;
    }
  }

  frame(dt: number) {
    const paused = !!veil || this.speed === 0, sp = paused ? 0 : this.speed, g = dt * sp * this.scene.slowmo;
    if (!this.ended) {
      this.acc = Math.min(this.acc + g, 0.5);
      while (this.acc >= 1 / 60) { this.acc -= 1 / 60; this.sim.step(1 / 60); }
    } else { this.ended += dt; if (this.ended > 2.4) { finish(this); return; } }
    for (const e of this.sim.events.splice(0)) this.on(e);
    if (this.lesson >= 0 && LESSONS[this.lesson].done?.(this)) this.nextLesson();
    audio.tension = Math.min(1, this.sim.people.filter(p => p.mood !== 'gone').reduce((a, p) => a + p.fear / 100, 0) / Math.max(1, this.sim.remaining) + Math.max(0, this.sim.clock - 6) * 0.3); audio.dawn = Math.max(0, Math.min(1, this.sim.clock - 7));
    audio.stones(this.sim.people.filter(p => p.mood !== 'gone' && this.sim.t < p.stoneUntil).length);
    this.scene.step(dt, this.ended ? dt : g); world.cam.sway.x = ptr.x / W * 2 - 1; world.cam.sway.y = ptr.y / H * 2 - 1;
    world.render(dt, this.scene.flux); this.hover = this.scene.pick(ptr.x, ptr.y, this.sel);
    const d = this.sel ? this.sim.demon(this.sel) : null;
    const rooms = this.preview != null && d?.anchor ? this.sim.scopeRooms(DEMONS[d.id].powers[this.preview], d.anchor.room) : null;
    over.draw(this.scene, { selected: this.sel, hover: this.hover, preview: rooms, t: time, dt: g, calm });
    this.hud.update(dt, this.sel, this.speed, save.data.muted, world.cam.moved);
    const hv = this.hover, room = hv.room ? this.sim.nav.rooms.get(hv.room)!.name : '';
    const tip = !overStage ? null : hv.anchor ? `${hv.anchor.label}, ${this.sim.nav.rooms.get(hv.anchor.room)!.name}` : hv.person ? this.sim.person(hv.person).def.name : hv.seal ? tx('Talizman. Pęka od strachu ludzi w tym pokoju.', 'Talisman. It cracks when people in this room are afraid.') : hv.demon ? DEMONS[hv.demon].name : room || null; this.hud.tipAt(ptr.x, ptr.y, tip && String(tip));
    flag(cv, 'point', !!(hv.anchor || hv.person || hv.demon));
  }
}

// ------------------------------------------------------------------ ekrany

/** Klawisze ekranu, na którym nie ma nocy (mapa, odprawa). */
let keys: ((e: KeyboardEvent) => void) | null = null;
const escape = (f: () => void) => (e: KeyboardEvent) => { if (e.key === 'Escape') f(); };
/** Liczą się rozdziały już pokazane na mapie, nie te otwarte: zamek ma szczęknąć wtedy, gdy na ekranie puszcza kłódka. */
const seen = () => CHAPTERS.filter(c => save.data.met.includes(c.id)).length, tally = () => { setTimeout(() => audio.chapters(seen()), calm ? 120 : 270); };
function show(el: HTMLElement, press: typeof keys = null) { audio.tension = audio.dawn = 0; tally(); ui.replaceChildren(el); veil = null; keys = press; (el.querySelector('.btn.big') as HTMLElement | null)?.focus({ preventScroll: true }); }
function leave() { ticket++; night?.scene.dispose(); night = null; over.clear(); }
function toTitle() { leave(); audio.ambience(null); show(titleScreen(save, { play: () => { audio.start(); save.started ? toMap() : toBrief(0); }, help: () => openHelp(), reset: () => { save.reset(); toTitle(); }, speak: l => speak(l, toTitle) })); }
/** k: numer rozdziału; bez niego mapa otwiera się tam, gdzie gracz był ostatnio. */
function toMap(k?: number) {
  leave(); if (k !== undefined) save.data.chapter = CHAPTERS[k].id; const mine = ticket;
  const m = mapScreen(save, { pick: toBrief, back: toTitle, end: toEnd, nope: () => audio.nope(), turn: () => audio.whoosh(), debut: () => { audio.start(); tally(); if (!calm) for (const t of [250, 700]) setTimeout(() => { if (mine === ticket) audio.light(); }, t); } });
  show(m.el, m.key); warm([], LEVELS.filter((_, i) => save.open(i)));
}
function toEnd() { leave(); show(endScreen(save, { map: () => toMap(), title: toTitle }), escape(() => toMap())); }
function toBrief(i: number) { audio.start(); leave(); save.data.chapter = CHAPTERS[chapterOf(i)].id; save.store(); show(briefScreen(save, i, { go: team => { save.data.team = team; save.store(); begin(i, team); }, back: () => toMap() }), escape(() => toMap())); }
let held = false;
/** Dom się nie zbudował (np. karta graficzna odmówiła): wracamy na mapę, zamiast zostawić gracza przed ekranem ładowania. */
async function begin(i: number, team: DemonId[]) { try { await enter(i, team); } catch (e) { console.error(e); held = false; toMap(); } }
async function enter(i: number, team: DemonId[]) {
  audio.start(); audio.ambience(CHAPTERS[chapterOf(i)].id); leave(); const mine = ticket, sim = new Sim(LEVELS[i], team.map(id => ({ id, unlocked: save.unlocked(id) })), (Date.now() % 1e6) + 1); show(loadScreen(LEVELS[i].name));
  // portrety najpierw: w trakcie nocy nic już nie szarpie; ekran z okiem zostaje na tyle długo, żeby dało się przeczytać zdanie
  await Promise.all([facesReady(LEVELS[i].people, team), new Promise(r => setTimeout(r, 900))]); if (mine !== ticket) return; const scene = await Stage.build(world, sim, calm); if (mine !== ticket) { scene.dispose(); return; }
  held = true; await scene.warm(); held = false; if (mine !== ticket) { scene.dispose(); return; } // shadery za zasłoną, żeby pierwsza klatka nocy nie zacięła
  night = new Night(i, team, sim, scene); keys = null; mount(night); layout(true); if (!calm) world.cam.intro();
}
function mount(n: Night) { ui.replaceChildren(n.hud.el); veil = null; grow.disconnect(); grow.observe(n.hud.el.querySelector('.shelf')!); }
function finish(n: Night) {
  const was = CHAPTERS.map((_, k) => save.chapterOpen(k)), won = n.sim.status === 'won', joined = save.record(n.sim.level.id, n.sim.feathers(), n.sim.sealBroken); leave(); if (won) { save.data.taught = true; save.store(); }
  // po wygranej mapa otwiera się na nowym rozdziale, a gdy żaden się nie otworzył, tam, gdzie jest następna nowa mapa
  const fresh = CHAPTERS.findIndex((_, k) => !was[k] && save.chapterOpen(k)), next = won ? save.next(n.i) : null, home = fresh >= 0 ? fresh : next !== null ? chapterOf(next) : chapterOf(n.i);
  show(resultScreen(n.sim, joined, fresh >= 0 ? fresh : null, { next: next !== null ? () => toBrief(next) : null, end: won && n.i === LEVELS.length - 1 ? toEnd : null, chapter: () => toMap(home), again: () => toBrief(n.i), map: () => toMap(home) }), escape(() => toMap(home)));
}
function raise(el: HTMLElement) { veil?.remove(); veil = el; ui.append(el); (el.querySelector('.btn') as HTMLElement | null)?.focus({ preventScroll: true }); el.scrollTop = 0; }
function lower() { veil?.remove(); veil = null; }
function openHelp(back?: () => void) { raise(helpPanel(() => { lower(); back?.(); })); }
function openPause() { const n = night; if (!n || n.ended) return; raise(pausePanel({ resume: lower, again: () => begin(n.i, n.team), help: () => openHelp(openPause), map: () => toMap(), speak: l => speak(l, () => { n.relabel(); mount(n); layout(); openPause(); }) })); }
function toggleMute() { save.data.muted = !save.data.muted; save.store(); audio.setMuted(save.data.muted); }

// ------------------------------------------------------------------ płótno i wejście

let shelfH = 0;
const grow = new ResizeObserver(() => { const el = night?.hud.el.querySelector('.shelf'); if (el && Math.abs(el.getBoundingClientRect().height - shelfH) > 8) refit(); });
/** Dopasowuje widok, o ile gracz nie ustawił go sam. */
function refit() { if (!night) return; const el = night.hud.el; el.style.setProperty('--teach', `${el.querySelector('.teach')!.getBoundingClientRect().height}px`); if (!world.cam.moved) layout(); }
function layout(snap = false) {
  if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; world.size(W, H); over.size(W, H); }
  if (!night) return;
  night.hud.el.style.setProperty('--top', `${night.hud.el.querySelector('.top')!.getBoundingClientRect().height}px`);
  const box = (q: string) => night!.hud.el.querySelector(q)!.getBoundingClientRect(), shelf = box('.shelf'), top = box('.top'), cast = box('.cast'), side = W > 860 || H <= 560;
  night.hud.el.style.setProperty('--shelf', `${shelf.height}px`);
  const teach = box('.teach'), floor = teach.height && side ? teach.top : shelf.top, roof = side ? top.bottom : Math.max(top.bottom, cast.bottom, teach.bottom);
  shelfH = shelf.height;
  // na telefonie strych wchodzi pod górny pasek, a okap za krawędź ekranu, bo liczą się pokoje
  const low = H <= 560, thin = !side && W < 560; world.cam.fit(W, H, { l: thin ? -22 : 14, r: side ? W - cast.left + 6 : thin ? -22 : 14, t: roof + (low ? -26 : 6), b: H - floor + (low ? -4 : 6) }, night.scene.house.bounds, snap);
}
addEventListener('resize', () => layout());
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden && night && night.speed) night.setSpeed(0); });

let overStage = false;
const touch = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0, turn = false; const mid = { x: 0, y: 0 };
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; overStage = e.target === cv && e.pointerType === 'mouse'; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => { if (e.button > 2) return; turn = e.button !== 0 || e.shiftKey; cv.setPointerCapture(e.pointerId); touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = touch.size > 1 ? 99 : 0; pinch = 0; ptr.x = e.clientX; ptr.y = e.clientY; });
cv.addEventListener('pointermove', e => {
  const p = touch.get(e.pointerId); if (!p || !night) return;
  if (e.pointerType === 'mouse' && e.buttons === 0) { touch.delete(e.pointerId); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (touch.size === 1) { if (moved > 8) turn ? world.cam.orbit(dx, dy) : world.cam.pan(dx, dy); }
  else { const [a, b] = [...touch.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (pinch) { world.cam.zoom(mx, my, pinch / d); world.cam.orbit(mx - mid.x, my - mid.y); } pinch = d; mid.x = mx; mid.y = my; }
});
const lift = (e: PointerEvent) => { const had = touch.delete(e.pointerId); if (had && e.type === 'pointerup' && night && moved <= 8 && !turn) { night.hover = night.scene.pick(e.clientX, e.clientY, night.sel, e.pointerType !== 'mouse'); night.click(); } };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => { if (!night) return; e.preventDefault(); world.cam.zoom(e.clientX, e.clientY, Math.exp(e.deltaY * 0.0012)); }, { passive: false });
cv.addEventListener('dblclick', () => { if (night && !night.hover.person && !night.hover.anchor) world.cam.reset(); });

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.repeat && (e.key === 'Escape' || e.key.toLowerCase() === 'm')) return;
  if (e.key.toLowerCase() === 'm') { toggleMute(); return; }
  if (e.key === 'Escape') { if (veil) { (veil.querySelector('.btn') as HTMLElement).click(); return; } if (night?.sim.focus) night.sim.focus = null; else if (night?.sel) night.select(null); else if (night) openPause(); else keys?.(e); return; }
  if (!night && !veil) { keys?.(e); return; }
  if (!night || veil) return;
  const n = Number(e.key), k = ['q', 'w', 'e', 'r'].indexOf(e.key.toLowerCase());
  if (n >= 1 && n <= night.team.length) night.select(night.team[n - 1]);
  else if (k >= 0 && !e.repeat) night.cast(k);
  else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) night.setSpeed(0); }
});

// Uchwyt dla testów w przeglądarce. stop: zatrzymuje obraz i czas.
const probe = { get night() { return night; }, save, world, audio, begin, toTitle, toMap, toBrief, toEnd, finish, speak: (l: Lang) => speak(l, () => { if (night) { night.relabel(); mount(night); layout(); } else toTitle(); }), stop: false };
const backdrop = new Backdrop(world);
let prev = performance.now(); const slips = new Set<string>();
/** Potknięcie w jednej klatce nie może zatrzymać gry. Każdy błąd trafia do konsoli raz, a nie sześćdziesiąt razy na sekundę. */
function safely(f: () => void) { try { f(); } catch (e) { const m = String(e); if (slips.size < 20 && !slips.has(m)) { slips.add(m); console.error('Klatka się potknęła:', e); } } }
function tick(now: number) {
  try {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now; if (probe.stop) return; time += dt;
    safely(() => { if (night) { cv.classList.add('up'); night.frame(dt); } else if (!held) backdrop.frame(dt, ptr.x / W * 2 - 1, ptr.y / H * 2 - 1, calm); });
    safely(() => develop(night ? 2 : 9)); // osobno, bo na portrety czeka początek nocy
  } finally { requestAnimationFrame(tick); }
}
// w tle wywołują się najpierw domy, które gracz zobaczy jako pierwsze; reszta poczeka na mapę
audio.chapters(seen()); layout(); toTitle(); warm(DEMON_ORDER, CHAPTERS.find(c => c.id === save.data.chapter)!.levels);
void document.fonts.load('800 40px "Grenze Gotisch"', 'Aą').then(() => document.fonts.load('500 16px "Alegreya Sans"', 'Aą')).finally(() => requestAnimationFrame(tick));

Object.assign(window, { __licho: probe });
