/**
 * Przejścia między ekranami bez zrzutów: node tools/ui-flow.mjs [--only jezyk,noc,mapa,rozdzial,stary,koniec,potkniecie]
 * Język pierwszego uruchomienia, przełącznik na tytule i w środku nocy, mapa klawiszami i palcem, otwarcie rozdziału po czwartej wygranej, zakończenie, dźwięki rozdziałów. Kończy się błędem, gdy coś nie gra.
 */
import { build } from 'esbuild';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CHAPTERS, LEVELS } from '../src/data/levels.ts';
const raw = process.argv.slice(2), oi = raw.indexOf('--only'), only = oi < 0 ? null : raw[oi + 1].split(','), root = join(import.meta.dirname, '..'), KEY = 'licho-nie-spi/1';
const res = await build({ entryPoints: [join(root, 'src/main.ts')], bundle: true, write: false, outdir: 'x', format: 'iife', target: 'es2022', loader: { '.bin': 'binary', '.woff2': 'dataurl' }, logLevel: 'error' }), pick = e => res.outputFiles.find(f => f.path.endsWith(e))?.text ?? '';
const dir = await mkdtemp(join(tmpdir(), 'licho-')), page = join(dir, 'i.html'); await writeFile(page, (await readFile(join(root, 'src/index.html'), 'utf8')).replace('/*STYLE*/', () => pick('.css')).replace('/*SCRIPT*/', () => pick('.js').replaceAll('</script', '<\\/script')));
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core'), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
let bad = 0; const ok = (what, good, got = '') => { console.log(`${good ? 'ok  ' : 'ŹLE '} ${what}${good ? '' : `  → ${JSON.stringify(got)}`}`); if (!good) bad++; };

/** Świeża przeglądarka z zapisem save (albo bez). */
async function open(o = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: 'pl-PL', ...o.ctx }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); }); p.setDefaultTimeout(20000);
  if (o.save) await p.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify(o.save)]);
  await p.goto(pathToFileURL(page).href); await p.waitForFunction(() => !!window.__licho, null, { timeout: 45000 }).catch(() => { throw new Error('strona nie wstała: ' + errs.join('; ')); });
  await p.evaluate(() => { const L = window.__licho, w = L.world; w.tier = 0; w.size(innerWidth, innerHeight); window.heard = []; for (const k of ['unlock', 'ambience', 'seal', 'nope', 'light']) { const f = L.audio[k].bind(L.audio); L.audio[k] = (...a) => { window.heard.push([k, ...a].join(' ').trim()); f(...a); }; } });
  return { ctx, p, errs, text: q => p.evaluate(q => document.querySelector(q)?.textContent ?? null, q), has: q => p.evaluate(q => !!document.querySelector(q), q), heard: () => p.evaluate(() => window.heard.splice(0)), saved: () => p.evaluate(k => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY), doc: () => p.evaluate(() => `${document.documentElement.lang} ${document.title}`) };
}
const night = async (g, i, team) => { await g.p.evaluate(([i, t]) => { window.__licho.toBrief(i); void window.__licho.begin(i, t); }, [i, team]); await g.p.waitForFunction(() => !!window.__licho.night, null, { timeout: 60000 }); }, win = g => g.p.evaluate(() => { const L = window.__licho, s = L.night.sim; for (const q of s.people) q.mood = 'gone'; s.status = 'won'; s.sealBroken = true; L.finish(L.night); });
/** Zapis po n pierwszych mapach. */
const wins = n => ({ feathers: Object.fromEntries(LEVELS.slice(0, n).map(l => [l.id, [true, true, false]])), demons: ['bebok', 'utopiec', 'ognik'], powers: {}, team: ['bebok', 'utopiec'], muted: false, taught: true, lang: 'pl', kept: [], gift: 0, met: CHAPTERS.map(c => c.id).filter((_, k) => !k || n > k * 6), chapter: 'wies' });

const PARTS = {
  async jezyk() {
    const g = await open({ ctx: { locale: 'de-DE' } }); ok('obca przeglądarka: angielski', await g.doc() === 'en Licho Never Sleeps', await g.doc()); await g.p.click('.lang [data-lang="pl"]'); ok('przełącznik na tytule działa od razu', await g.doc() === 'pl Licho nie śpi' && await g.text('h1') === 'Licho nie śpi', await g.doc());
    ok('fokus zostaje na przełączniku', await g.p.evaluate(() => document.activeElement?.dataset.lang) === 'pl'); await g.p.reload(); await g.p.waitForFunction(() => !!window.__licho); ok('język jest zapisany', await g.doc() === 'pl Licho nie śpi', await g.doc()); await g.ctx.close();
    const h = await open(); ok('polska przeglądarka: polski', await h.doc() === 'pl Licho nie śpi', await h.doc()); return h;
  },
  async noc() {
    const g = await open(); await night(g, 0, ['bebok', 'utopiec']); await g.p.waitForTimeout(600); const pl = await g.text('.teach p'), sim = await g.p.evaluate(() => { const n = window.__licho.night; window.simek = n.sim; return n.sim.t; });
    ok('noc włącza podkład rozdziału', (await g.heard()).includes('ambience wies')); await g.p.keyboard.press('Escape'); const was = await g.text('.veil h2, .panel h2'); await g.p.click('.panel [data-lang="en"], .veil [data-lang="en"]'); const now = await g.text('.veil h2, .panel h2');
    ok('pauza zmienia język w miejscu', was === 'Przerwa' && now === 'Paused', [was, now]); ok('samouczek po angielsku', await g.text('.teach p') !== pl && /[a-z]/.test(await g.text('.teach p')), await g.text('.teach p')); ok('to ta sama noc', await g.p.evaluate(t => window.__licho.night.sim === window.simek && window.simek.t >= t && window.simek.t < t + 3, sim));
    const left = await g.p.evaluate(() => [...document.querySelectorAll('.hud, .hud *')].flatMap(e => [e.title, e.getAttribute('aria-label'), ...[...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data)]).filter(t => t && /[ąęćśźż]|klawisz|Zostało|Talizman|Groza|\bsam\b/i.test(t))); ok('w panelu nocy nie ma resztek polskiego', left.every(t => /Bebok|Utopiec|Wólka/.test(t)), left);
    await g.p.keyboard.press('Escape'); ok('Esc wraca do nocy', !await g.has('.panel') && await g.p.evaluate(() => !!window.__licho.night)); await g.p.evaluate(() => window.__licho.toTitle()); ok('tytuł wraca do sieni', (await g.heard()).includes('ambience')); return g;
  },
  async mapa() {
    const g = await open({ save: wins(2), ctx: { hasTouch: true } }), wall = () => g.p.evaluate(() => document.querySelector('#wall').className), at = () => g.p.evaluate(() => { const e = document.activeElement; return e.classList.contains('place') ? `karta ${[...document.querySelectorAll('.place')].indexOf(e)}` : e.id; }), key = async k => { await g.p.keyboard.press(k); await g.p.waitForTimeout(60); };
    await g.p.evaluate(() => window.__licho.toMap()); await g.p.waitForTimeout(80); ok('fokus na nowej mapie', await at() === 'karta 2', await at()); await key('ArrowRight'); ok('strzałka za krawędzią rzędu: następny rozdział', (await wall()).includes('plyta'), await wall()); await key('1'); await key('ArrowDown'); await key('ArrowLeft'); ok('w dół i w lewo: środek drugiego rzędu', await at() === 'karta 4', await at()); await key('ArrowUp'); ok('w górę: karta wyżej', await at() === 'karta 1', await at()); await key('ArrowUp'); ok('jeszcze wyżej: zakładka', await at() === 'tab-wies', await at());
    await key('ArrowRight'); ok('strzałka na zakładce zmienia rozdział', (await wall()).includes('plyta shut') && await at() === 'tab-plyta', [await wall(), await at()]); await key('3'); ok('klawisz 3', (await wall()).includes('ziemia'), await wall()); await key('PageUp'); ok('Page Up', (await wall()).includes('plyta'), await wall());
    ok('zamknięty rozdział mówi, ile brakuje', (await g.text('.status')).includes('Skończ jeszcze 2 mapy w rozdziale „Wsi spokojna”.'), await g.text('.status')); await g.heard(); await g.p.locator('.place').first().click({ force: true }); ok('zamknięta mapa: grzechot i odmowa', (await g.heard()).includes('nope') && await g.has('.place.no') && await g.has('.map'));
    await key('1'); const cdp = await g.ctx.newCDPSession(g.p), drag = async (x0, x1) => { const y = 400, s = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === null ? [] : [{ x, y }] }); await s('touchStart', x0); for (let i = 1; i <= 8; i++) { await s('touchMove', x0 + (x1 - x0) * i / 8); await g.p.waitForTimeout(16); } await s('touchEnd', null); await g.p.waitForTimeout(120); };
    await drag(900, 500); ok('palec w lewo: następny rozdział', (await wall()).includes('plyta'), await wall()); await drag(500, 900); ok('palec w prawo: poprzedni', (await wall()).includes('wies'), await wall()); ok('przesunięcie nie uruchamia mapy', await g.has('.map')); await key('Escape'); ok('Esc: ekran tytułowy', await g.has('.title')); return g;
  },
  async rozdzial() {
    const g = await open({ save: wins(3) }); await night(g, 3, ['bebok', 'utopiec']); await g.heard(); await win(g); await g.p.waitForTimeout(500); ok('czwarta wygrana: wynik mówi o rozdziale', (await g.text('.opened'))?.includes('Wielka płyta'), await g.text('.opened')); ok('zamek jeszcze milczy', !(await g.heard()).includes('unlock'));
    await g.p.click('.verdict .btn.big'); await g.p.waitForTimeout(80); ok('główny przycisk prowadzi do nowego rozdziału', await g.has('.wall.plyta.debut .bolt')); await g.p.waitForTimeout(900); const h = await g.heard(); ok('zamek szczęka raz, razem z kłódką', h.filter(x => x === 'unlock').length === 1, h); ok('w nowym rozdziale jest co grać', await g.has('.place.fresh'));
    await g.p.evaluate(() => { window.__licho.toTitle(); window.__licho.toMap(); }); await g.p.waitForTimeout(400); ok('otwarcie widać tylko raz', await g.has('.wall.plyta') && !await g.has('.debut') && !(await g.heard()).includes('unlock')); ok('zapis pamięta rozdział', (await g.saved()).chapter === 'plyta' && (await g.saved()).met.includes('plyta')); return g;
  },
  /** Zapis z czasów sześciu map, dokładnie taki, jaki zostawiała tamta gra. */
  async stary() {
    const w = [true, true, true], g = await open({ save: { feathers: { bocian: w, kamienica: w, wesele: w }, demons: ['bebok', 'utopiec', 'ognik', 'klobuk', 'zmora'], powers: { bebok: [true, true, true, true] }, team: ['bebok', 'zmora'], muted: false, taught: true }, ctx: { locale: 'en-GB' } });
    ok('stary zapis: dalej po polsku', await g.doc() === 'pl Licho nie śpi', await g.doc()); await g.p.click('.btn.big'); await g.p.waitForTimeout(100); ok('pióra: 9 zdobytych minus 2 wydane po starej cenie', (await g.text('.map .purse'))?.includes('7'), await g.text('.map .purse')); await g.p.keyboard.press('2'); await g.p.waitForTimeout(100);
    const s = await g.p.evaluate(() => [...document.querySelectorAll('.place')].map(e => e.classList[1]).join(' ')); ok('rozdział z wygraną kamienicą zostaje otwarty', s === 'won fresh shut shut shut shut', s); await g.p.keyboard.press('1'); await g.p.waitForTimeout(100); const v = await g.p.evaluate(() => [...document.querySelectorAll('.place')].map(e => `${e.classList[1]}`).join(' ')); ok('młyn, otwarty wcześniej, dalej jest otwarty', v === 'won fresh won fresh shut shut' || v === 'won fresh won fresh fresh shut', v); return g;
  },
  async koniec() {
    const g = await open({ save: wins(17) });
    await g.p.evaluate(() => window.__licho.toEnd()); await g.p.waitForTimeout(100); ok('zakończenie: jedno oko otwarte, póki czegoś brakuje', (await g.text('.end h2')) === 'Licho śpi jednym okiem', await g.text('.end h2')); await g.p.click('.end .btn.big'); ok('z zakończenia na mapę', await g.has('.map'));
    await night(g, 17, ['bebok', 'utopiec']); await win(g); await g.p.waitForTimeout(200); ok('ostatnia mapa: „Co było potem”', (await g.text('.verdict .btn.big')) === 'Co było potem', await g.text('.verdict .btn.big')); await g.p.click('.verdict .btn.big'); ok('i zakończenie', await g.has('.end')); await g.p.keyboard.press('Escape'); ok('Esc z zakończenia: mapa trzeciego rozdziału', await g.has('.wall.ziemia'), await g.p.evaluate(() => document.querySelector('#wall')?.className)); return g;
  },
  /** Błąd w jednej klatce: gra ma iść dalej, a konsola dostać go raz. */
  async potkniecie() {
    const g = await open(), slips = () => g.errs.filter(e => e.includes('próba')).length, frames = () => g.p.evaluate(() => new Promise(r => { const s = window.__licho.night.sim, a = s.t; setTimeout(() => r(s.t - a), 700); }));
    await g.p.evaluate(() => { const L = window.__licho, w = L.world, f = w.render; window.psuj = true; w.render = function (...a) { if (window.psuj && !L.night && document.querySelector('.title, .brief, .load') && new Error().stack.includes('tick')) { window.razy = (window.razy ?? 0) + 1; throw new Error('próba tła'); } return f.apply(this, a); }; });
    await g.p.waitForTimeout(400); await night(g, 0, ['bebok', 'utopiec']); ok('noc zaczyna się mimo błędów tła', await g.p.evaluate(() => window.razy > 5), await g.p.evaluate(() => window.razy)); ok('błąd tła w konsoli raz', slips() === 1, slips());
    await g.p.evaluate(() => { const s = window.__licho.night.scene, f = s.step; window.razy = 0; s.step = function (...a) { if (window.psuj) { window.razy++; throw new Error('próba demona'); } return f.apply(this, a); }; }); const t = await frames(); ok('czas nocy płynie mimo błędów ruchu', t > 0.2 && await g.p.evaluate(() => window.razy > 5), t); ok('błąd ruchu w konsoli raz', slips() === 2, slips());
    await g.p.evaluate(() => { window.psuj = false; }); ok('po błędzie noc idzie dalej', await frames() > 0.2); g.errs.splice(0, 99, ...g.errs.filter(e => !e.includes('próba'))); return g;
  },
};
try {
  for (const [k, f] of Object.entries(PARTS)) if (!only || only.includes(k)) { console.log(`— ${k}`); try { const g = await f(); ok('bez błędów strony', !g.errs.length, g.errs.slice(0, 3)); await g.ctx.close(); } catch (e) { ok(k, false, String(e.message).slice(0, 400)); } }
} finally { await b.close(); await rm(dir, { recursive: true, force: true }); }
console.log(bad ? `nie przeszło: ${bad}` : 'wszystko przeszło'); process.exitCode = bad ? 1 : 0;
