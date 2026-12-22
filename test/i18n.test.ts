import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, LEVELS } from '../src/data/levels.ts';
import { ANCHOR_NAME, DEMONS, SCOPE_NAME, TAG_NAME, TIER_NAME, TRAITS } from '../src/data/demons.ts';
import { PROPS } from '../src/data/props.ts';
import * as LINES from '../src/sim/lines.ts';
import { Txt, tx } from '../src/i18n.ts';

/** Teksty z całego drzewa danych. Ścieżka ma nazwy zamiast numerów: `people.kinga.bio`. */
function* texts(v: unknown, path = ''): Generator<[path: string, t: Txt]> {
  if (v instanceof Txt) { yield [path, v]; return; }
  if (!v || typeof v !== 'object') return;
  for (const [k, o] of Object.entries(v)) {
    const id = Array.isArray(v) && o && typeof o === 'object' && 'id' in o ? String(o.id) : k;
    yield* texts(o, path ? `${path}.${id}` : id);
  }
}

/** Nazwy własne mogą brzmieć tak samo w obu językach, zdania nie. */
const NAMES = /(^|\.)(name|label|place)$/;
const POLISH = /[ąćęłńóśźż]/i;

/** Co jest nie tak z jednym tekstem. */
function faults(path: string, { pl, en }: Txt): string[] {
  const out: string[] = [];
  if (!pl.trim()) out.push('pusty polski');
  if (!en.trim()) out.push('pusty angielski');
  if (/\bTODO\b/i.test(pl) || /\bTODO\b/i.test(en)) return [...out, 'TODO'];
  if (pl.trim().toLowerCase() === en.trim().toLowerCase() && pl.length > (NAMES.test(path) ? 26 : 12)) out.push('to samo w obu językach');
  // wielka litera oznacza nazwę własną (Kozie Doły, Kłobuk), a „zł” to znak waluty
  const words = (en.match(/[\p{L}\p{M}]+/gu) ?? []).filter(w => POLISH.test(w) && w !== 'zł' && w[0] === w[0].toLowerCase());
  if (words.length) out.push(`polskie słowa w angielskim (${words.join(', ')})`);
  if (en.includes('„')) out.push('polski cudzysłów w angielskim');
  for (const [l, s] of [['polskim', pl], ['angielskim', en]]) if (/—| – /.test(s)) out.push(`pauza w ${l}`);
  return out;
}

/** Jedna linia na pole, bez zrzutu obiektów i stosu wywołań. */
function report(where: string, bad: string[]) {
  if (!bad.length) return;
  const e = new Error(`${where}, do poprawy: ${bad.length}\n${bad.map(b => `  ${b}`).join('\n')}`);
  e.stack = e.message;
  throw e;
}
const short = (s: string) => (s.length > 48 ? `${s.slice(0, 47)}…` : s);
function check(where: string, data: unknown) {
  const all = [...texts(data)];
  assert.ok(all.length, `${where}: brak tekstów`);
  report(where, all.flatMap(([p, t]) => { const f = faults(p, t); return f.length ? [`${p}: ${f.join(', ')}${f.includes('TODO') ? '' : `  „${short(t.pl || t.en)}”`}`] : []; }));
}

test('strażnik tekstów łapie każdy rodzaj błędu', () => {
  const f = (pl: string, en: string, path = 'bio') => faults(path, tx(pl, en)).join();
  assert.equal(f('Boi się burzy.', 'Afraid of storms.'), '');
  assert.equal(f('Remiza w Kozich Dołach', 'Kozie Doły Fire Station', 'name'), '');
  assert.equal(f('Zielony Zakątek', 'Zielony Zakątek', 'name'), '');
  assert.equal(f('Toaleta (5 zł)', 'Toilet (5 zł)', 'name'), '');
  assert.equal(f('', 'Afraid.'), 'pusty polski'); assert.equal(f('Boi się.', ''), 'pusty angielski');
  assert.equal(f('TODO', 'TODO'), 'TODO');
  assert.match(f('Sprawdza maile co chwila.', 'Sprawdza maile co chwila.'), /to samo/);
  assert.match(f('Je pączki.', 'Eats pączki.'), /polskie słowa.*pączki/);
  assert.match(f('Mówi „nie”.', 'Says „no”.'), /cudzysłów/);
  assert.match(f('Śpi — jak zwykle.', 'Asleep, as usual.'), /pauza w polskim/); assert.match(f('Śpi.', 'Asleep — as usual.'), /pauza w angielskim/);
});

for (const lv of LEVELS) test(`teksty mapy ${lv.id}`, () => check(`src/data/levels/${lv.id}.ts`, lv));
test('teksty rozdziałów', () => check('src/data/levels.ts', CHAPTERS.map(({ id, name, motto }) => ({ id, name, motto }))));
test('teksty demonów', () => check('src/data/demons.ts', DEMONS));
test('słowniki', () => check('src/data/demons.ts', { TAG_NAME, ANCHOR_NAME, TIER_NAME, SCOPE_NAME, TRAITS }));
test('etykiety mebli', () => check('src/data/props.ts', PROPS));
test('dymki ludzi', () => check('src/sim/lines.ts', LINES));

test('teksty mieszczą się w swoich miejscach', () => {
  const bad: string[] = [], fit = (path: string, t: Txt, max: number) => { for (const s of [t.pl, t.en]) if (s.length > max) bad.push(`${path}: ${s.length} znaków, limit ${max}  „${short(s)}”`); };
  for (const d of Object.values(DEMONS)) {
    fit(`${d.id}.title`, d.title, 28);
    for (const p of d.powers) { fit(`${d.id}.${p.id}.name`, p.name, 18); fit(`${d.id}.${p.id}.desc`, p.desc, 112); }
  }
  // dymek to jeden wiersz papieru nad głową
  for (const [p, t] of texts(LINES)) fit(p, t, 45);
  report('Za długie', bad);
});

test('dymki się nie powtarzają', () => {
  const seen = new Map<string, string>(), bad: string[] = [];
  for (const [p, t] of texts(LINES)) for (const s of [t.pl, t.en]) { const was = seen.get(s); if (was) bad.push(`${p}: to samo co ${was}  „${s}”`); else seen.set(s, p); }
  report('src/sim/lines.ts', bad);
});
