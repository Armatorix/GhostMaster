import './style.css';
import type { DemonId } from './data/types.ts';
import { DEMONS, DEMON_ORDER, TAG_NAME } from './data/demons.ts';
import { LEVELS } from './data/levels.ts';
import { Sim, type SimEvent } from './sim/sim.ts';
import { Scene, Sky, type Hover } from './render/scene.ts';
import { C, cut, jit, paperMode } from './render/paper.ts';
import { drawDemon } from './render/demons.ts';
import { Audio } from './audio/audio.ts';
import { Save } from './ui/save.ts';
import { Hud } from './ui/hud.ts';
import { flag } from './ui/dom.ts';
import { briefScreen, helpPanel, mapScreen, pausePanel, resultScreen, titleScreen } from './ui/screens.ts';

const cv = document.getElementById('stage') as HTMLCanvasElement, ctx = cv.getContext('2d')!, ui = document.getElementById('ui')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const save = new Save(), audio = new Audio(), sky = new Sky();
audio.setMuted(save.data.muted);

let W = 0, H = 0, DPR = 1, time = 0;
const ptr = { x: innerWidth * 0.4, y: innerHeight * 0.7 };
let night: Night | null = null, screen: 'title' | 'other' = 'title';
let veil: HTMLElement | null = null;

const used = (n: Night, power: string) => n.sim.people.some(p => p.memory.has(power));
/** Bez warunku `done` podpowiedź czeka na przycisk „Dalej”. */
const LESSONS: { say: string; done?: (n: Night) => boolean }[] = [
  { say: 'Jestem Licho i dziś ty rządzisz. Zacznij od Beboka: kliknij jego kartę na dole.', done: n => n.sel === 'bebok' || !!n.sim.demon('bebok').anchor },
  { say: 'Białe znaczki to siedliska. Bebok mieszka w łóżkach i starych gratach. Kliknij znaczek w pokoju, w którym ktoś jest.', done: n => !!n.sim.demon('bebok').anchor },
  { say: 'Użyj „Chichotu” Beboka. Szmery wypełniają fioletowy pasek niepokoju. Bez niego nikt się porządnie nie przestraszy.', done: n => used(n, 'chichot') },
  { say: 'Teraz „Łap za kostkę”. Zjawy wypełniają czerwony pasek strachu. Gdy się zapełni, człowiek ucieka na dobre.', done: n => used(n, 'kostka') },
  { say: 'Kliknij dowolną osobę. Zobaczysz jej fobie, a moce na jedną osobę wybiorą właśnie ją.', done: n => !!n.sim.focus },
  { say: 'Ta sama moc szybko się nudzi. Dołącz Utopca: osiedli się w wannie, zlewie albo beczce.', done: n => !!n.sim.demon('utopiec').anchor },
  { say: 'Za moce płacisz grozą. To kolorowy słupek na dole. Rośnie sam, a szybciej od cudzego strachu.' },
  { say: 'Na piętrze wisi talizman. Pęka, gdy ludzie boją się w jego pokoju. Pod nim siedzi Błędny Ognik, który do nas dołączy.', done: n => n.sim.seal > 0 },
  { say: 'Ludzie chodzą po domu, więc przenoś i demony. Przycisk „sam” każe demonowi straszyć bez rozkazu, ale zużywa więcej grozy.' },
];

class Night {
  readonly i: number; readonly team: DemonId[]; readonly sim: Sim; readonly scene: Scene; readonly hud: Hud;
  sel: DemonId | null = null; speed = 1; lastSpeed = 1; hover: Hover = {}; preview: number | null = null; ended = 0; zoomed = false; lesson: number;
  private acc = 0;

  constructor(i: number, team: DemonId[]) {
    this.i = i; this.team = team;
    this.sim = new Sim(LEVELS[i], team.map(id => ({ id, unlocked: save.unlocked(id) })), (Date.now() % 1e6) + 1);
    this.scene = new Scene(this.sim, sky, calm);
    this.hud = new Hud(this.sim, {
      select: id => this.select(id), cast: k => this.cast(k), auto: k => { const d = this.sim.demon(this.sel!); d.auto[k] = !d.auto[k]; audio.click(); },
      preview: k => { this.preview = k; }, focus: id => { this.sim.focus = id; audio.click(); }, speed: n => this.setSpeed(n), mute: toggleMute, menu: () => openPause(), center: () => layout(),
    });
    this.lesson = i === 0 && !save.data.taught && team.includes('bebok') && team.includes('utopiec') ? 0 : -1;
    this.teach();
  }
  private teach() { const l = LESSONS[this.lesson]; this.hud.teach(l?.say ?? null, () => this.endLesson(), l && (!l.done || l.say.startsWith('Na piętrze')) ? () => this.nextLesson() : undefined); }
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
      if (this.sim.place(this.sel, hv.anchor.id)) { audio.place(); this.scene.pop(this.sel); this.scene.fx.spawn('grab', hv.anchor.x, hv.anchor.y - hv.anchor.h / 2, []); }
      else if (d.anchor?.id !== hv.anchor.id) { this.hud.toast(this.sim.t < d.bannedUntil ? 'Demon jest wypędzony. Zaraz wróci.' : `${DEMONS[this.sel].name} przeniesie się za ${Math.ceil(d.moveCd)} s.`); audio.nope(); }
    } else if (hv.person) { this.sim.focus = this.sim.focus === hv.person ? null : hv.person; audio.click(); }
    else if (hv.demon) this.select(hv.demon);
    else if (this.sim.focus) this.sim.focus = null;
  }

  private on(e: SimEvent) {
    const s = this.scene, sim = this.sim;
    switch (e.type) {
      case 'cast': {
        const def = DEMONS[e.demon]; s.surge(e.demon); audio.fx(e.power.fx);
        const v = e.target ? sim.person(e.target) : null, local = e.power.effect === 'lure' || e.power.effect === 'call' ? [e.room] : e.rooms;
        const near = v && v.room === e.room;
        s.fx.spawn(e.power.fx, near ? v.x : e.x, near ? v.y - 50 : e.y, local.map(r => s.roomBox(r)));
        if (e.power.id === 'mruganie') for (const r of e.rooms) s.flicker(r, 1.8);
        if (e.power.fx === 'thunder' || e.power.fx === 'storm') for (const r of e.rooms) s.flicker(r, 0.7);
        if ((e.power.id === 'kostka' || e.power.id === 'reka') && v) s.paw(v.def.id, def.color);
        break;
      }
      case 'scare': if (e.fear > 12) audio.gasp(); break;
      case 'say': s.say(e.person, e.text); break;
      case 'panic': audio.scream(e.person.length + sim.t | 0); break;
      case 'left': audio.door(); this.hud.toast(`${sim.person(e.person).def.name}: poza domem. Zostało ${sim.remaining}.`); break;
      case 'light': audio.light(); break;
      case 'phobia': this.hud.toast(`${sim.person(e.person).def.name}. Odkryta fobia: ${TAG_NAME[e.tag]}.`); break;
      case 'ritual': audio.bell(); this.hud.toast(`${sim.person(e.person).def.name} okadza siedlisko. ${DEMONS[e.demon].name} zaraz wyleci. Przestrasz, żeby przerwać!`); break;
      case 'broken': this.hud.toast('Okadzanie przerwane.'); break;
      case 'banish': audio.banish(); this.hud.toast(`Wypędzony demon: ${DEMONS[e.demon].name}. Wróci za chwilę.`); break;
      case 'back': this.hud.toast(`${DEMONS[e.demon].name} wraca. Wybierz nowe siedlisko.`); break;
      case 'seal': audio.chime(); s.sealFreed(); this.hud.toast(e.demon === 'bebok' ? 'Akt własności podarty. Kurhan jest wolny.' : `Talizman pękł. ${DEMONS[e.demon].name} na wolności!`); break;
      case 'hour': if (e.hour === 7) { audio.bell(); this.hud.toast('Piąta rano. Do świtu została godzina.'); } break;
      case 'end': this.ended = 0.001; if (!e.won) audio.rooster(); else audio.chime(); break;
      case 'crack': break;
    }
  }

  frame(dt: number) {
    const paused = !!veil || this.speed === 0, sp = paused ? 0 : this.speed, g = dt * sp;
    if (!this.ended) {
      this.acc = Math.min(this.acc + g, 0.5);
      while (this.acc >= 1 / 60) { this.acc -= 1 / 60; this.sim.step(1 / 60); }
    } else { this.ended += dt; if (this.ended > 2.4) { finish(this); return; } }
    for (const e of this.sim.events.splice(0)) this.on(e);
    if (this.lesson >= 0 && LESSONS[this.lesson].done?.(this)) this.nextLesson();
    audio.tension = Math.min(1, this.sim.people.filter(p => p.mood !== 'gone').reduce((a, p) => a + p.fear / 100, 0) / Math.max(1, this.sim.remaining) + Math.max(0, this.sim.clock - 6) * 0.3);
    this.scene.step(dt, this.ended ? dt : g);
    this.hover = this.scene.pick(ptr.x, ptr.y, this.sel);
    const d = this.sel ? this.sim.demon(this.sel) : null;
    const rooms = this.preview != null && d?.anchor ? this.sim.scopeRooms(DEMONS[d.id].powers[this.preview], d.anchor.room) : null;
    this.scene.draw(ctx, { selected: this.sel, hover: this.hover, preview: rooms ? { rooms } : null, time, ptr, calm });
    this.hud.update(dt, this.sel, this.speed, save.data.muted, this.zoomed);
    const hv = this.hover, room = hv.room ? this.sim.nav.rooms.get(hv.room)!.name : '';
    this.hud.tipAt(ptr.x, ptr.y, !overStage ? null : hv.anchor ? `${hv.anchor.label}, ${this.sim.nav.rooms.get(hv.anchor.room)!.name}` : hv.person ? this.sim.person(hv.person).def.name : hv.seal ? 'Talizman. Pęka od strachu ludzi w tym pokoju.' : hv.demon ? DEMONS[hv.demon].name : room || null);
    flag(cv, 'point', !!(hv.anchor || hv.person || hv.demon));
  }
}

// ------------------------------------------------------------------ ekrany

function show(el: HTMLElement) { audio.tension = 0; ui.replaceChildren(el); veil = null; (el.querySelector('.btn.big') as HTMLElement | null)?.focus({ preventScroll: true }); }
function toTitle() { night = null; screen = 'title'; show(titleScreen(save, { play: () => { audio.start(); save.started ? toMap() : toBrief(0); }, help: () => openHelp(), reset: () => { save.reset(); toTitle(); } })); }
function toMap() { night = null; screen = 'other'; audio.tension = 0; show(mapScreen(save, { pick: toBrief, back: toTitle })); }
function toBrief(i: number) { audio.start(); night = null; screen = 'other'; show(briefScreen(save, i, { go: team => { save.data.team = team; save.store(); begin(i, team); }, back: toMap })); }
function begin(i: number, team: DemonId[]) { audio.start(); night = new Night(i, team); screen = 'other'; ui.replaceChildren(night.hud.el); veil = null; grow.disconnect(); grow.observe(night.hud.el.querySelector('.shelf')!); layout(); }
function finish(n: Night) {
  const joined = save.record(n.sim.level.id, n.sim.feathers(), n.sim.sealBroken); night = null; if (n.sim.status === 'won') { save.data.taught = true; save.store(); }
  show(resultScreen(n.sim, joined, { next: n.i + 1 < LEVELS.length ? () => toBrief(n.i + 1) : null, again: () => toBrief(n.i), map: toMap }));
}
function raise(el: HTMLElement) { veil?.remove(); veil = el; ui.append(el); (el.querySelector('.btn') as HTMLElement | null)?.focus(); }
function lower() { veil?.remove(); veil = null; }
function openHelp(back?: () => void) { raise(helpPanel(() => { lower(); back?.(); })); }
function openPause() { const n = night; if (!n || n.ended) return; raise(pausePanel({ resume: lower, again: () => begin(n.i, n.team), help: () => openHelp(openPause), map: toMap })); }
function toggleMute() { save.data.muted = !save.data.muted; save.store(); audio.setMuted(save.data.muted); }

// ------------------------------------------------------------------ płótno i wejście

let shelfH = 0;
const grow = new ResizeObserver(() => { const el = night?.hud.el.querySelector('.shelf'); if (el && Math.abs(el.getBoundingClientRect().height - shelfH) > 8) refit(); });
/** Dopasowuje widok, o ile gracz nie ustawił go sam. */
function refit() { if (night && !night.zoomed) layout(); }
function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  if (!night) return;
  night.zoomed = false;
  night.hud.el.style.setProperty('--top', `${night.hud.el.querySelector('.top')!.getBoundingClientRect().height}px`);
  const box = (q: string) => night!.hud.el.querySelector(q)!.getBoundingClientRect(), shelf = box('.shelf'), top = box('.top'), cast = box('.cast'), side = W > 860 || H <= 560;
  night.hud.el.style.setProperty('--shelf', `${shelf.height}px`);
  const teach = box('.teach'), floor = teach.height && side ? teach.top : shelf.top, roof = side ? top.bottom : Math.max(top.bottom, cast.bottom, teach.bottom);
  shelfH = shelf.height;
  night.scene.fit(W, H, DPR, { l: 14, r: side ? W - cast.left + 6 : 14, t: roof + 6, b: H - floor + 6 });
}
addEventListener('resize', layout);
document.addEventListener('visibilitychange', () => { audio.sleep(document.hidden); if (document.hidden && night && night.speed) night.setSpeed(0); });

let overStage = false;
const touch = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0;
const zoom = (x: number, y: number, k: number) => { night!.zoomed = true; const v = night!.scene.view, s = Math.max(0.35, Math.min(3, v.scale * k)), f = s / v.scale; v.x = x - (x - v.x) * f; v.y = y - (y - v.y) * f; v.scale = s; hold(); };
const hold = () => night!.scene.keep(50, H - shelfH);
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; overStage = e.target === cv && e.pointerType === 'mouse'; });
cv.addEventListener('pointerdown', e => { if (e.button !== 0) return; cv.setPointerCapture(e.pointerId); touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = touch.size > 1 ? 99 : 0; pinch = 0; ptr.x = e.clientX; ptr.y = e.clientY; });
cv.addEventListener('pointermove', e => {
  const p = touch.get(e.pointerId); if (!p || !night) return;
  if (e.pointerType === 'mouse' && e.buttons === 0) { touch.delete(e.pointerId); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
  if (touch.size === 1) { if (moved > 8) { night.zoomed = true; night.scene.view.x += dx; night.scene.view.y += dy; hold(); } }
  else { const [a, b] = [...touch.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom((a.x + b.x) / 2, (a.y + b.y) / 2, d / pinch); pinch = d; }
});
const lift = (e: PointerEvent) => { const had = touch.delete(e.pointerId); if (had && e.type === 'pointerup' && night && moved <= 8) { night.hover = night.scene.pick(e.clientX, e.clientY, night.sel); night.click(); } };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => { if (!night) return; e.preventDefault(); zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0014)); }, { passive: false });
cv.addEventListener('dblclick', () => { if (night && !night.hover.person && !night.hover.anchor) layout(); });

addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.repeat && (e.key === 'Escape' || e.key.toLowerCase() === 'm')) return;
  if (e.key.toLowerCase() === 'm') { toggleMute(); return; }
  if (e.key === 'Escape') { if (veil) { (veil.querySelector('.btn') as HTMLElement).click(); return; } if (night?.sim.focus) night.sim.focus = null; else if (night?.sel) night.select(null); else openPause(); return; }
  if (!night || veil) return;
  const n = Number(e.key), k = ['q', 'w', 'e', 'r'].indexOf(e.key.toLowerCase());
  if (n >= 1 && n <= night.team.length) night.select(night.team[n - 1]);
  else if (k >= 0 && !e.repeat) night.cast(k);
  else if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) night.setSpeed(0); }
});

// ------------------------------------------------------------------ tło ekranów

function backdrop() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const wide = W > 820, big = screen === 'title', r = Math.min(W * (wide ? 0.15 : 0.2), H * (wide ? 0.25 : 0.14));
  const eye = big ? (wide ? { x: W * 0.74, y: H * 0.38, r } : { x: W * 0.5, y: H * 0.23, r }) : null;
  sky.draw(ctx, W, H, 1.6, H * 0.84, time, ptr, eye);
  if (!big) return;
  paperMode(false, 1);
  const own = DEMON_ORDER, n = wide ? own.length : 5, gap = W / n, s = Math.min(1.25, gap / 118) * Math.min(1, H / 700), y = (x: number) => H - 62 * s - Math.sin(x * 0.005) * 12;
  own.slice(0, n).forEach((id, i) => { const x = gap * (i + 0.5); ctx.save(); ctx.translate(x, y(x) + 10 + (calm ? 0 : Math.max(0, Math.sin(time * 0.7 + i * 1.9) - 0.72) * -34)); ctx.scale(s, s); drawDemon(ctx, id, time + i, 0); ctx.restore(); });
  cut(ctx, '#14183f', q => { q.moveTo(-10, H + 10); for (let x = -10, i = 0; x < W + 20; x += 9, i++) { q.lineTo(x, y(x) + 6); q.lineTo(x + 4, y(x) - 5 - Math.abs(jit(i, 12))); } q.lineTo(W + 20, H + 10); q.closePath(); }, 6);
  cut(ctx, C.granat, q => { for (let x = 20; x < W; x += 46) { q.moveTo(x + 7, H - 20); q.arc(x, H - 20, 7, 0, 6.3); } }, 0);
}

let prev = performance.now();
function tick(now: number) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now; time += dt;
  if (night) night.frame(dt); else { sky.step(dt); backdrop(); }
  requestAnimationFrame(tick);
}
layout(); toTitle();
void document.fonts.load('800 40px "Grenze Gotisch"', 'Aą').then(() => document.fonts.load('500 16px "Alegreya Sans"', 'Aą')).finally(() => requestAnimationFrame(tick));

// Uchwyt dla testów w przeglądarce.
Object.assign(window, { __licho: { get night() { return night; }, save, begin, toMap, toBrief, finish } });
