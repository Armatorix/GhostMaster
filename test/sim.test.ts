import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, levelOf } from '../src/data/levels.ts';
import { DEMONS, DEMON_ORDER, STARTERS } from '../src/data/demons.ts';
import { PROPS } from '../src/data/props.ts';
import { Sim } from '../src/sim/sim.ts';
import { play } from './bot.ts';
import { Save } from '../src/ui/save.ts';

const all = [true, true, true, true];
const run = (s: Sim, sec: number) => { for (let i = 0; i < sec * 20; i++) s.step(1 / 20); };

for (const lv of LEVELS) test(`mapa „${lv.name}” jest spójna`, () => {
  const ids = new Set(lv.rooms.map(r => r.id)), s = new Sim(lv, [], 1);
  assert.equal(ids.size, lv.rooms.length);
  assert.ok(ids.has(lv.seal.room)); assert.ok(lv.seal.demon ? DEMONS[lv.seal.demon] : lv.seal.broke && lv.seal.held, 'talizman bez demona musi mieć własne teksty');
  for (const r of lv.rooms) {
    assert.ok(r.floor >= 0 && r.floor < lv.floors);
    for (const q of r.props) { const w = PROPS[q.kind].w / 2; assert.ok(q.x - w >= -2 && q.x + w <= r.w + 2, `${r.id}: ${q.kind} wystaje`); }
    const out = s.nav.pathOut(r.id, r.x + r.w / 2);
    assert.equal(out.at(-1)?.kind, 'exit', `${r.id}: brak drogi do wyjścia`);
    for (const o of lv.rooms) assert.ok(s.nav.path(r.id, r.x + 20, o.id, o.x + 20), `${r.id} -> ${o.id}`);
  }
  for (const st of lv.stairs) {
    const a = lv.rooms.find(r => r.id === st.from)!, b = lv.rooms.find(r => r.id === st.to)!;
    assert.equal(b.floor, a.floor + 1, `${st.from}-${st.to}: schody muszą łączyć sąsiednie piętra`);
    assert.ok(st.x0 > a.x && st.x0 < a.x + a.w && st.x1 > b.x && st.x1 < b.x + b.w, `${st.from}-${st.to}: schody poza pokojem`);
  }
  for (const p of lv.people) { assert.ok(ids.has(p.start)); for (const x of p.haunts) assert.ok(ids.has(x), `${p.id}: ${x}`); }
});

test('każdego demona da się zdobyć i ma gdzie mieszkać', () => {
  const got = new Set([...STARTERS, ...LEVELS.flatMap(l => [l.seal.demon, l.reward])]);
  for (const id of DEMON_ORDER) { assert.ok(got.has(id), id); for (const lv of LEVELS) assert.ok(lv.rooms.some(r => r.props.some(p => DEMONS[id].anchors.includes(PROPS[p.kind].anchor!))), `${id} w ${lv.id}`); }
});

test('koszty, odnawianie i odmowy działają', () => {
  const s = new Sim(levelOf('bocian'), [{ id: 'bebok', unlocked: [true, false, false, false] }], 3);
  assert.equal(s.cast('bebok', 0), 'anchor');
  assert.equal(s.place('bebok', s.anchors.find(a => a.type === 'woda')!.id), false, 'Bebok nie mieszka w wodzie');
  const a = s.anchors.find(o => o.room === 'izba' && o.type === 'sen')!; assert.ok(s.place('bebok', a.id));
  const before = s.dread; assert.equal(s.cast('bebok', 0), null); assert.ok(s.dread < before);
  assert.equal(s.cast('bebok', 0), 'cooldown'); assert.equal(s.cast('bebok', 1), 'locked');
});

test('niepokój wzmacnia strach, a powtórki go osłabiają', () => {
  const s = new Sim(levelOf('bocian'), [{ id: 'bebok', unlocked: all }], 3), p = s.person('ola'), bu = DEMONS.bebok.powers[3];
  const calm = s.effect(bu, p).fear; p.unease = 90; const tense = s.effect(bu, p).fear; assert.ok(tense > calm * 2);
  p.memory.set('bu', { n: 2, t: s.t }); assert.ok(s.effect(bu, p).fear < tense * 0.5);
});

test('zatrzask trzyma ludzi, a pełny strach wypędza z domu', () => {
  const s = new Sim(levelOf('bocian'), [{ id: 'bebok', unlocked: all }], 3), p = s.person('darek');
  s.rooms.get('izba')!.lockUntil = 5; p.fear = 99.9; p.unease = 100; s.dread = 100;
  s.place('bebok', s.anchors.find(o => o.room === 'izba' && o.type === 'sen')!.id); s.cast('bebok', 3);
  assert.equal(p.mood, 'panic'); run(s, 4); assert.equal(p.room, 'izba'); run(s, 14); assert.equal(p.mood, 'gone');
});

test('egzorcysta wypędza aktywnego demona, a demon wraca', () => {
  const lv = levelOf('sanatorium'), s = new Sim(lv, [{ id: 'klobuk', unlocked: all }], 5); let banished = false, back = false;
  s.place('klobuk', s.anchors.find(a => a.room === 'kaplica' && a.type === 'graty')!.id);
  for (let i = 0; i < 20 * 150 && !back; i++) { s.demons[0].heat = banished ? 0 : 60; s.step(1 / 20); for (const e of s.events.splice(0)) { if (e.type === 'banish') banished = true; if (e.type === 'back') back = true; } }
  assert.ok(banished && back);
});

test('bezczynny gracz przegrywa o świcie', () => {
  const s = new Sim(levelOf('bocian'), [{ id: 'bebok', unlocked: all }], 1); run(s, levelOf('bocian').night + 1);
  assert.equal(s.status, 'lost'); assert.equal(s.remaining, 4); assert.deepEqual(s.feathers(), [false, false, false]);
});

test('ten sam seed daje ten sam przebieg', () => {
  const team = [{ id: 'bebok' as const, unlocked: all }, { id: 'utopiec' as const, unlocked: all }], a = play(levelOf('bocian'), team, 9), b = play(levelOf('bocian'), team, 9);
  assert.equal(a.t, b.t); assert.equal(a.scares, b.scares); assert.equal(a.status, 'won');
});

test('nikt nie grzęźnie: pozycje mieszczą się w domu przez całą noc', () => {
  for (const lv of LEVELS) { const s = new Sim(lv, [], 7); for (let i = 0; i < 20 * 200; i++) { s.step(1 / 20); s.events.length = 0; for (const p of s.people) if (p.stairT === 0) { const r = s.nav.rooms.get(p.room)!; assert.ok(p.x >= r.x - 1 && p.x <= r.x + r.w + 1, `${lv.id}/${p.def.id} poza pokojem ${p.room}`); } } }
});

test('zwabiony egzorcysta porzuca okadzanie', () => {
  const s = new Sim(levelOf('sanatorium'), [{ id: 'klobuk', unlocked: all }, { id: 'mamuna', unlocked: all }], 5), nun = s.person('bonifacja');
  s.place('klobuk', s.anchors.find(a => a.room === 'kaplica' && a.type === 'graty')!.id); s.place('mamuna', s.anchors.find(a => a.room === 'pijalnia' && a.type === 'woda')!.id);
  for (let i = 0; i < 20 * 120 && nun.mood !== 'ritual'; i++) { s.demons[0].heat = 60; s.step(1 / 20); }
  assert.equal(nun.mood, 'ritual'); s.focus = 'bonifacja'; s.dread = 100; assert.equal(s.cast('mamuna', 0), null); run(s, 8);
  assert.ok(s.demon('klobuk').anchor, 'Kłobuk został'); assert.notEqual(nun.room, 'kaplica');
});

test('kto o świcie jest już za drzwiami, ten uciekł', () => {
  const s = new Sim(levelOf('bocian'), [], 1); s.t = levelOf('bocian').night - 0.01; for (const p of s.people) { p.outside = true; p.dir = -1; } s.step(0.05); assert.equal(s.status, 'won');
});

test('Podmiana odmawia, gdy cel stoi na schodach', () => {
  const s = new Sim(levelOf('wesele'), [{ id: 'mamuna', unlocked: all }], 2); s.dread = 100; const a = s.anchors.find(o => o.room === 'hol' && o.type === 'prog')!; s.place('mamuna', a.id);
  for (const p of s.inRoom('hol')) { p.stairT = 0.5; } const before = s.dread; assert.equal(s.cast('mamuna', 2), 'empty'); assert.equal(s.dread, before);
});

test('zamknięte drzwi nie wpychają nikogo w ścianę', () => {
  const s = new Sim(levelOf('bocian'), [], 4);
  for (let i = 0; i < 20 * 120; i++) { for (const r of s.rooms.values()) r.lockUntil = s.t + 1; s.step(1 / 20); for (const p of s.people) if (p.stairT === 0) { const r = s.nav.rooms.get(p.room)!; assert.ok(p.x >= r.x && p.x <= r.x + r.w, `${p.def.id} w ścianie`); } }
});

test('uszkodzony zapis nie psuje gry', () => {
  for (const bad of [{ feathers: null }, { powers: null }, { powers: { bebok: 5 } }, { team: ['bebok', 'bebok', 'x'] }, { demons: 7, feathers: { bocian: 'tak' } }]) {
    const s = new Save(bad as never); assert.equal(s.purse, 0); assert.equal(s.started, false); assert.equal(s.unlocked('bebok').length, 4); assert.ok(s.data.demons.includes('bebok')); assert.equal(new Set(s.data.team).size, s.data.team.length);
  }
  const ok = new Save({ feathers: { bocian: [true, true, false] }, demons: ['bebok', 'ognik'], powers: { bebok: [true, true, true, false] }, team: ['ognik'], muted: true, taught: true } as never);
  assert.equal(ok.purse, 1); assert.deepEqual(ok.data.team, ['ognik']); assert.ok(ok.open(1));
});

test('korzenie i przerębel trzymają w miejscu, a worek tylko w pokoju', () => {
  for (const [id, k, still] of [['leszy', 1, true], ['marzanna', 2, true], ['bebok', 1, false]] as const) {
    const pw = DEMONS[id].powers.findIndex(p => p.effect === 'hold'), s = new Sim(levelOf('zamek'), [{ id, unlocked: all }], 3 + k), a = s.anchors.find(q => s.canInhabit(id, q) && s.inRoom(q.room).length) ?? s.anchors.find(q => s.canInhabit(id, q))!;
    s.place(id, a.id); const r = s.nav.rooms.get(a.room)!, p = s.inRoom(a.room)[0] ?? s.people[0]; if (p.room !== a.room) { p.room = a.room; p.x = r.x + r.w / 2; p.y = s.people.find(q => q.room === a.room && q !== p)?.y ?? p.y; } p.path = []; p.stairT = 0;
    s.dread = 100; assert.equal(s.cast(id, pw), null); const x = p.x; let far = 0; for (let i = 0; i < 20 * 7; i++) { s.step(1 / 20); assert.equal(p.room, a.room, `${id}: ktoś wyszedł`); far = Math.max(far, Math.abs(p.x - x)); }
    if (still) assert.equal(far, 0, `${id}: ktoś chodzi`); else assert.ok(far > 5, `${id}: nikt nie szuka`);
  }
});
