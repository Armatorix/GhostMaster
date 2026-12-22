import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, GATE, LEVELS } from '../src/data/levels.ts';
import type { DemonId } from '../src/data/types.ts';
import { Save, type SaveData } from '../src/ui/save.ts';

/** Gra sprzed rozdziałów, przepisana wprost z tamtej wersji: kolejność map i ceny mocy. */
const ROW = ['bocian', 'kamienica', 'wesele', 'mlyn', 'sanatorium', 'deweloper'], PRICE = [0, 0, 1, 1];
interface Old { feathers: Record<string, [boolean, boolean, boolean]>; demons: DemonId[]; powers: Partial<Record<DemonId, boolean[]>>; team: DemonId[]; muted: boolean; taught: boolean }
const oldOpen = (o: Old, i: number) => i === 0 || !!o.feathers[ROW[i - 1]]?.[0];
const oldPurse = (o: Old) => Object.values(o.feathers).flat().filter(Boolean).length - o.demons.reduce((s, id) => s + (o.powers[id] ?? []).reduce((a, on, i) => a + (on ? PRICE[i] : 0), 0), 0);
const old = (won: string[], more: Partial<Old> = {}): Old => ({ feathers: Object.fromEntries(won.map(id => [id, [true, true, true]])), demons: ['bebok', 'utopiec'], powers: {}, team: ['bebok', 'utopiec'], muted: false, taught: true, ...more });
const load = (o: unknown) => new Save(JSON.parse(JSON.stringify(o)) as SaveData);
const at = (id: string) => LEVELS.findIndex(l => l.id === id);
/** Zapis i ponowne wczytanie, jak przy odświeżeniu strony. */
const again = (s: Save) => load(s.data);

const TEAM: DemonId[] = ['bebok', 'utopiec', 'ognik', 'klobuk', 'zmora', 'mamuna', 'skarbnik', 'planetnik', 'strzyga'];

for (let n = 0; n <= ROW.length; n++) test(`stary zapis po ${n} mapach niczego nie traci`, () => {
  const o = old(ROW.slice(0, n), { demons: TEAM, team: ['strzyga', 'zmora'], powers: n > 2 ? { bebok: [true, true, true, true], strzyga: [true, true, false, true] } : {} }), s = load(o);
  for (const q of [s, again(s), again(again(s))]) {
    ROW.forEach((id, i) => { if (oldOpen(o, i)) assert.ok(q.open(at(id)), `${id} była otwarta`); });
    assert.deepEqual(q.data.feathers, o.feathers); assert.deepEqual(q.data.demons, TEAM); assert.deepEqual(q.data.team, ['strzyga', 'zmora']);
    assert.equal(q.purse, oldPurse(o), 'pióra do wydania'); if (n > 2) assert.deepEqual(q.unlocked('bebok'), [true, true, true, true]);
    assert.equal(q.data.lang, 'pl', 'kto grał po polsku, gra dalej po polsku');
  }
});

test('stary zapis z dziurami w kolejności też zachowuje otwarte mapy', () => {
  // przegrana noc nie zostawia śladu, ale dawny gracz mógł wygrać środkowe mapy na różne sposoby
  for (let mask = 0; mask < 64; mask++) { const o = old(ROW.filter((_, i) => mask & (1 << i))), s = again(load(o)); ROW.forEach((id, i) => { if (oldOpen(o, i) || o.feathers[id]) assert.ok(s.open(at(id)), `${mask}: ${id}`); }); }
});

test('otwarta dawniej mapa nie zamyka się po dalszej grze', () => {
  let s = load(old(['bocian', 'kamienica'])); assert.ok(s.open(at('wesele')));
  s.record('remiza', [true, false, false], false); s = again(s); assert.ok(s.open(at('wesele'))); assert.ok(s.chapterOpen(1));
});

test('nowa gra: mapy po kolei, a rozdział po czterech', () => {
  let s = new Save(); assert.deepEqual(LEVELS.map((_, i) => i).filter(i => s.open(i)), [0]); assert.equal(s.missing(1), GATE); assert.ok(!s.chapterOpen(1));
  s.record('bocian', [true, true, true], true); s = again(s);
  assert.ok(!s.open(at('kamienica')), 'dawna kolejność nie dotyczy nowych graczy'); assert.ok(s.open(1)); assert.equal(s.missing(1), GATE - 1);
  for (const l of CHAPTERS[0].levels.slice(1, GATE)) { assert.ok(!s.chapterOpen(1)); s.record(l.id, [true, false, false], false); }
  s = again(s); assert.ok(s.chapterOpen(1)); assert.equal(s.missing(1), 0); assert.ok(s.open(at(CHAPTERS[1].levels[0].id))); assert.ok(!s.open(at(CHAPTERS[1].levels[1].id))); assert.ok(!s.chapterOpen(2));
});

test('po wygranej gra wskazuje następną nową mapę', () => {
  const s = new Save(); s.record('bocian', [true, false, false], false); assert.equal(s.next(0), 1);
  for (const l of CHAPTERS[0].levels) s.record(l.id, [true, false, false], false);
  assert.equal(s.next(5), at(CHAPTERS[1].levels[0].id), 'rozdział skończony, więc następny');
  for (const l of LEVELS) s.record(l.id, [true, true, true], true); assert.equal(s.next(3), null); assert.ok(s.finished);
});

test('nowe pola zapisu są odporne na śmieci', () => {
  for (const bad of [{ kept: 'x' }, { kept: [7, 'nic', 'blok'], gift: 1e9 }, { kept: [], gift: 'dużo' }, { kept: [], met: 3, chapter: 'mars' }, { lang: 'de' }]) {
    const s = load(bad); assert.ok(s.data.kept.every(id => LEVELS.some(l => l.id === id))); assert.ok(s.purse <= 13); assert.ok(s.data.met.includes('wies')); assert.ok(CHAPTERS.some(c => c.id === s.data.chapter)); assert.ok(['pl', 'en'].includes(s.data.lang));
  }
});

test('zerowanie postępu zostawia język i ciszę', () => {
  const s = load({ ...old(['bocian']), kept: [], lang: 'en', muted: true }); s.reset(); assert.equal(s.data.lang, 'en'); assert.equal(s.data.muted, true); assert.equal(s.started, false); assert.deepEqual(LEVELS.map((_, i) => i).filter(i => s.open(i)), [0]);
});
