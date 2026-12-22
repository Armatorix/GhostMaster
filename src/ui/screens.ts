import type { DemonId } from '../data/types.ts';
import { ANCHOR_NAME, DEMONS, POWER_PRICE, SCOPE_NAME, TIER_NAME, TRAITS } from '../data/demons.ts';
import { CHAPTERS, LEVELS } from '../data/levels.ts';
import { lang, plural, tx, type Lang, type Say } from '../i18n.ts';
import type { Sim } from '../sim/sim.ts';
import { demonArt, eyeArt, featherArt, fluxOf, lidArt, personArt, roosterArt } from './art.ts';
import { h, hourText } from './dom.ts';
import { flames, price } from './hud.ts';
import { icon, type Glyph } from './icons.ts';
import type { Save } from './save.ts';

export const TITLE = tx('Licho nie śpi', 'Licho Never Sleeps');
/** big: placek wosku, reszta: osmolona deseczka. */
export const btn = (label: Say, f: () => void, cls = '') => h('button', { type: 'button', class: `btn ${cls.includes('big') ? 'wax' : 'plank'} ${cls}`, on: { click: f } }, h('span', {}, label));
export const feathers = (f: [boolean, boolean, boolean] | undefined, px: number) => { const n = (f ?? []).filter(Boolean).length; return h('span', { class: 'feathers', role: 'img', 'aria-label': tx(`Pióra: ${n} z 3`, `Feathers: ${n} of 3`) }, ...[0, 1, 2].map(i => featherArt(px, !!f?.[i]))); };
export const purse = (s: Save) => h('p', { class: 'purse' }, featherArt(28, true), tx(`${price(s.purse)} do wydania`, `${price(s.purse)} to spend`));
/** Przełącznik języka. Obie nazwy są zawsze we własnym języku, żeby trafił do niego każdy. */
export const langSwitch = (set: (l: Lang) => void) => h('div', { class: 'lang', role: 'group', 'aria-label': 'Język / Language' }, ...([['pl', 'PL', 'Polski'], ['en', 'EN', 'English']] as const).map(([id, short, full]) => h('button', { type: 'button', class: `tool plank${lang() === id ? ' on' : ''}`, lang: id, title: full, 'aria-label': `${short}, ${full}`, 'aria-pressed': String(lang() === id), 'data-lang': id, on: { click: () => set(id) } }, short)));

export function titleScreen(s: Save, a: { play(): void; help(): void; reset(): void; speak(l: Lang): void }) {
  const wipe = h('button', { type: 'button', class: 'plain', on: { click: () => { if (wipe.dataset.sure) a.reset(); else { wipe.dataset.sure = '1'; wipe.textContent = String(tx('Na pewno skasować postęp?', 'Really erase all progress?')); } } } }, tx('Zacznij od zera', 'Start from scratch'));
  return h('main', { class: 'screen title' }, langSwitch(a.speak), h('div', { class: 'poster' }, h('h1', {}, TITLE), h('p', { class: 'lead' }, tx('Ludzie zajęli wasze domy. Rozstaw demony po kątach, zgaś światło i wypłosz wszystkich, zanim zapieje kogut.', 'People have moved into your homes. Put demons in the corners, kill the lights and scare everyone out before the cock crows.')),
    h('div', { class: 'acts' }, btn(s.started ? tx('Graj dalej', 'Continue') : tx('Zacznij pierwszą noc', 'Start the first night'), a.play, 'big'), btn(tx('Jak grać', 'How to play'), a.help, 'ghost')), s.started && wipe));
}

/** Bez WebGL 2 gra nie ruszy, więc zamiast pustej strony mówi dlaczego. */
export function darkScreen(speak: (l: Lang) => void) {
  return h('main', { class: 'screen load' }, langSwitch(speak), eyeArt(150), h('h2', {}, tx('Ciemność zupełna', 'Pitch black')), h('p', { class: 'lead', role: 'alert' }, tx('Ta przeglądarka nie włączyła grafiki 3D (WebGL 2), a bez niej nawet Licho nic nie widzi. Włącz akcelerację sprzętową w ustawieniach przeglądarki albo otwórz grę w innej.', 'This browser didn’t start its 3D graphics (WebGL 2), and without them even Licho can’t see a thing. Turn on hardware acceleration in the browser settings, or open the game in another browser.')),
    btn(tx('Spróbuj jeszcze raz', 'Try again'), () => location.reload(), 'big'));
}

export function briefScreen(s: Save, i: number, a: { go(team: DemonId[]): void; back(): void }) {
  const lv = LEVELS[i], own = s.data.demons, slots = Math.min(lv.slots, own.length);
  let team = s.data.team.filter(id => own.includes(id)).slice(0, slots); for (const id of own) if (team.length < slots && !team.includes(id)) team.push(id);
  let shown: DemonId = team[0];
  const grid = h('div', { class: `roster${own.length > 9 ? ' crowd' : ''}` }), sheet = h('div', { class: 'sheet' }), count = h('p', { class: 'count' }), money = h('div'), go = btn(tx('Zacznij nawiedzanie', 'Start haunting'), () => a.go(team), 'big');
  /** Kupno mocy: gdy piór brakuje, przycisk mówi ilu. */
  const offer = (k: number) => {
    const p = POWER_PRICE[k], lack = p - s.purse, b = btn(tx(`Odblokuj za ${price(p)}`, `Unlock for ${price(p)}`), () => { if (s.buy(shown, k)) draw(); }, 'small'); b.disabled = lack > 0;
    return h('span', { class: 'offer' }, b, lack > 0 && h('span', { class: 'lack' }, tx(`brakuje ${lack}`, `${lack} short`)));
  };
  const draw = () => {
    const held = (document.activeElement as HTMLElement | null)?.dataset.k;
    money.replaceChildren(purse(s)); count.textContent = String(tx(`Drużyna: ${team.length} z ${slots}`, `Team: ${team.length} of ${slots}`)); go.disabled = !team.length;
    grid.replaceChildren(...own.map(id => { const on = team.includes(id); return h('button', { type: 'button', 'data-k': id, class: `demon tin${on ? ' picked' : ''}${shown === id ? ' on' : ''}`, 'aria-pressed': String(on), style: `--c:${fluxOf(id)}`, on: { click: () => { shown = id; draw(); } } }, demonArt(id, 96), h('span', { class: 'plate' }, h('span', { class: 'name' }, DEMONS[id].name), h('span', { class: 'note' }, on ? tx('w drużynie', 'on the team') : tx('odpoczywa', 'resting')))); }));
    const d = DEMONS[shown], u = s.unlocked(shown), on = team.includes(shown); sheet.style.setProperty('--c', fluxOf(shown));
    sheet.replaceChildren(h('div', { class: 'sheet-head' }, h('span', { class: 'sheet-art' }, demonArt(shown, 168)), h('div', {}, h('h3', {}, `${d.name}, ${d.title}`), h('p', {}, d.lore), h('p', { class: 'homes' }, tx('Siedliska: ', 'Haunts: '), ...d.anchors.map(x => h('span', { class: 'fob' }, icon(x as Glyph, 20), ANCHOR_NAME[x]))),
      btn(on ? tx('Niech odpocznie', 'Leave at home') : team.length < slots ? tx('Weź do drużyny', 'Add to the team') : tx(`Zamień z: ${DEMONS[team[team.length - 1]].name}`, `Swap with ${DEMONS[team[team.length - 1]].name}`), () => { team = on ? team.filter(x => x !== shown) : [...team.slice(0, slots - 1), shown]; draw(); }, 'ghost'))),
      h('ul', { class: 'skills' }, ...d.powers.map((p, k) => h('li', { class: u[k] ? '' : 'shut' }, h('span', { class: 'mark' }, icon(p.tags[0] as Glyph, 24)), h('div', {}, h('b', {}, p.name), h('span', {}, p.desc), h('span', { class: 'weigh' }, flames(p.tier, 12), `${TIER_NAME[p.tier]}, ${SCOPE_NAME[p.scope]}`), !u[k] && offer(k))))));
    sheet.querySelectorAll('button').forEach((b, k) => { b.dataset.k = `sheet${k}`; });
    if (held) ([...grid.children, ...sheet.querySelectorAll('button')] as HTMLElement[]).find(b => b.dataset.k === held)?.focus();
  };
  draw();
  return h('main', { class: 'screen brief' }, h('div', { class: 'cols' },
    h('section', { class: 'letter paper' }, h('h2', {}, lv.name), h('p', { class: 'addr' }, lv.place), ...lv.brief.map(t => h('p', {}, t)), h('p', { class: 'sealhint' }, eyeArt(54), h('span', {}, lv.seal.hint)),
      h('h3', {}, tx('Kto tam jest', 'Who’s inside')), h('ul', { class: 'people' }, ...lv.people.map(p => h('li', {}, h('span', { class: 'face mid' }, personArt(p, 56)), h('div', {}, h('b', {}, p.name), h('span', {}, p.traits.length ? p.traits.map(t => TRAITS[t].name).join(', ') : tx('nic szczególnego', 'nothing special')))))),
      h('dl', { class: 'gloss' }, ...[...new Set(lv.people.flatMap(p => p.traits))].map(t => h('div', {}, h('dt', {}, TRAITS[t].name), h('dd', {}, TRAITS[t].desc))))),
    h('section', { class: 'team' }, h('div', { class: 'team-head' }, h('h2', {}, tx('Kogo bierzesz?', 'Who’s coming?')), count, money), grid, sheet, h('div', { class: 'acts' }, go, btn(tx('Wróć do mapy', 'Back to the map'), a.back, 'ghost')))));
}

/** opened: numer rozdziału, który właśnie się otworzył. end: droga do zakończenia po ostatniej mapie. */
export function resultScreen(sim: Sim, joined: DemonId[], opened: number | null, a: { next: (() => void) | null; end: (() => void) | null; chapter(): void; again(): void; map(): void }) {
  const lv = sim.level, won = sim.status === 'won', f = sim.feathers(), par = hourText(lv.parHour), left = sim.remaining, news = won && opened !== null ? CHAPTERS[opened] : null;
  const jail = lv.seal.demon ? tx(`Talizman cały, ${DEMONS[lv.seal.demon].name} wciąż czeka`, `Talisman intact, ${DEMONS[lv.seal.demon].name} still waiting`) : lv.seal.held ?? tx('Talizman cały', 'Talisman intact');
  const why = [tx('Wszyscy uciekli', 'Everybody ran'), f[1] ? tx('Talizman pękł', 'Talisman broken') : jail, f[2] ? tx(`Koniec przed ${par}`, `Done before ${par}`) : tx(`Trzeba skończyć przed ${par}`, `Has to be done before ${par}`)];
  const lead = won ? lv.outro : tx(`${left} ${plural(left, ['osoba doczekała', 'osoby doczekały', 'osób doczekało'], ['', ''])} świtu. Zacznij od szmerów: dopóki ktoś nie jest niespokojny, zjawy mało na niego działają.`, `${left} ${plural(left, ['', '', ''], ['person', 'people'])} made it to dawn. Start with murmurs: spectres barely touch anyone who isn’t uneasy yet.`);
  return h('main', { class: `screen result${won ? '' : ' lost'}` }, h('div', { class: 'verdict' }, won ? eyeArt(170) : roosterArt(170), h('h2', {}, won ? (a.end ? tx('Las wraca', 'The forest returns') : tx('Dom jest wasz', 'The house is yours')) : tx('Zapiał kogut', 'The cock has crowed')),
    h('p', { class: 'lead' }, lead),
    won && h('ul', { class: 'marks' }, ...f.map((on, i) => h('li', { class: on ? 'on' : '' }, featherArt(58, on), h('span', {}, why[i])))),
    won && h('p', { class: 'small' }, tx(`Ostatni człowiek wybiegł o ${hourText(sim.clock)}. Straszyliście ${sim.scares} ${plural(sim.scares, ['raz', 'razy', 'razy'], ['', ''])}.`, `The last one ran out at ${hourText(sim.clock)}. You scared people ${sim.scares} ${plural(sim.scares, ['', '', ''], ['time', 'times'])}.`)),
    joined.length > 0 && h('div', { class: 'joined' }, ...joined.map(id => h('div', { style: `--c:${fluxOf(id)}` }, h('span', { class: 'sheet-art' }, demonArt(id, 112)), h('p', {}, h('b', {}, DEMONS[id].name), tx(' dołącza do drużyny.', ' joins the team.'))))),
    news && h('p', { class: `opened ${news.id}` }, icon('otwarta', 26), h('span', {}, tx('Nowy rozdział: ', 'New chapter: '), h('b', {}, news.name))),
    h('div', { class: 'acts' }, won && a.end && btn(tx('Co było potem', 'What happened next'), a.end, 'big'), news && btn(tx('Wejdź do rozdziału', 'Enter the chapter'), a.chapter, 'big'), won && !a.end && a.next && btn(tx('Następne miejsce', 'Next place'), a.next, news ? 'ghost' : 'big'), btn(won ? tx('Powtórz noc', 'Replay the night') : tx('Spróbuj jeszcze raz', 'Try again'), a.again, won ? 'ghost' : 'big'), btn(tx('Mapa', 'Map'), a.map, 'ghost'))));
}

const AFTER = [
  tx('Na wsi znów zostawiają mleko na progu. Nikt nie pyta, dla kogo. Rano miska jest czysta i odwrócona do góry dnem.', 'In the village they leave milk on the doorstep again. Nobody asks who it’s for. By morning the bowl is clean and upside down.'),
  tx('W bloku naprawił się domofon. Dzwoni co noc o trzeciej, zawsze z piwnicy, i zawsze ktoś otwiera.', 'In the tower block the intercom fixed itself. It rings every night at three, always from the basement, and somebody always buzzes them in.'),
  tx('Na placu budowy rosną brzozy. Deweloper sprzedaje już widok na las. Las patrzy w drugą stronę, prosto na niego.', 'Birches are growing on the building site. The developer is already selling forest views. The forest is looking right back at him.'),
];
/** Zakończenie: Licho nareszcie zamyka oko. Na stałe dopiero wtedy, gdy nie zostało już nic do straszenia. */
export function endScreen(s: Save, a: { map(): void; title(): void }) {
  const won = LEVELS.filter(l => s.won(l.id)), all = won.length === LEVELS.length && s.earned === LEVELS.length * 3, people = won.reduce((n, l) => n + l.people.length, 0), maps = LEVELS.length - won.length, plumes = LEVELS.length * 3 - s.earned;
  const rest = [maps > 0 && `${maps} ${plural(maps, ['dom', 'domy', 'domów'], ['house', 'houses'])}`, plumes > 0 && price(plumes)].filter(Boolean), few = (n: number) => n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14), first = maps || plumes;
  return h('main', { class: `screen end${all ? ' asleep' : ''}` }, h('div', { class: 'verdict' }, h('div', { class: 'eyes', 'aria-hidden': 'true' }, eyeArt(150), lidArt(150)), h('h2', {}, all ? tx('Licho śpi', 'Licho sleeps') : tx('Licho śpi jednym okiem', 'Licho sleeps with one eye open')),
    h('div', { class: 'after' }, ...CHAPTERS.map((c, k) => h('section', { class: c.id }, h('h3', {}, c.name), h('p', {}, AFTER[k])))),
    h('p', { class: 'lead' }, all ? tx('Wszystkie domy są wasze. Możesz zgasić światło.', 'Every house is yours. You can turn off the light now.') : tx(`Ma tylko jedno. ${first === 1 ? 'Został' + (maps ? '' : 'o') : few(first) ? 'Zostały' : 'Zostało'} jeszcze ${rest.join(' i ')}.`, `It only has the one. There ${first === 1 ? 'is' : 'are'} still ${rest.join(' and ')} left.`)),
    h('p', { class: 'small' }, tx(`Wypłoszeni ludzie: ${people}. Nawiedzone domy: ${won.length} z ${LEVELS.length}. Pióra: ${s.earned} z ${LEVELS.length * 3}.`, `People scared out: ${people}. Houses haunted: ${won.length} of ${LEVELS.length}. Feathers: ${s.earned} of ${LEVELS.length * 3}.`)),
    h('ul', { class: 'cortege', 'aria-label': tx('Drużyna', 'The team') }, ...s.data.demons.map((id, i) => h('li', { style: `--c:${fluxOf(id)};--i:${i}`, title: DEMONS[id].name }, demonArt(id, 72)))),
    h('div', { class: 'acts' }, btn(tx('Wróć na mapę', 'Back to the map'), a.map, 'big'), btn(tx('Ekran tytułowy', 'Title screen'), a.title, 'ghost'))));
}

export function helpPanel(close: () => void) {
  const row = (t: Say, d: Say) => h('div', {}, h('dt', {}, t), h('dd', {}, d));
  return h('div', { class: 'veil', on: { click: e => { if (e.target === e.currentTarget) close(); } } }, h('section', { class: 'panel paper', role: 'dialog', 'aria-modal': 'true', 'aria-label': tx('Jak grać', 'How to play') }, h('h2', {}, tx('Jak grać', 'How to play')), h('dl', {},
    row(tx('Osadź demona', 'Settle a demon'), tx('Wybierz go na dole i kliknij woskową pieczęć nad meblem. Każdy demon lubi inne siedliska. Możesz go przenosić co kilka sekund.', 'Pick one at the bottom and click a wax seal above the furniture. Every demon likes different haunts. You can move it every few seconds.')),
    row(tx('Najpierw niepokój', 'Unease first'), tx('Szmery wypełniają blady pasek. Im jest pełniejszy, tym mocniej działają zjawy i koszmary.', 'Murmurs fill the pale bar. The fuller it gets, the harder spectres and nightmares hit.')),
    row(tx('Potem strach', 'Then fear'), tx('Zjawy i koszmary wypełniają czerwony pasek. Gdy się zapełni, człowiek ucieka z domu i straszy innych po drodze.', 'Spectres and nightmares fill the red bar. When it’s full, that person runs out of the house and scares others on the way.')),
    row(tx('Pilnuj grozy', 'Mind your dread'), tx('To blady płyn w butli. Płacisz nim za moce. Przybywa go powoli, a szybciej po każdym udanym straszeniu.', 'That’s the pale fluid in the bottle. It pays for powers. It builds slowly, and faster after every good scare.')),
    row(tx('Zmieniaj repertuar', 'Vary the act'), tx('Ta sama moc powtarzana w kółko nudzi. Ciemność i samotność wzmacniają strach, tłum i światło go gaszą.', 'The same power over and over gets boring. Darkness and solitude feed fear, crowds and lights put it out.')),
    row(tx('Klikaj ludzi', 'Click people'), tx('Zobaczysz charakter i odkryte fobie. Moce na jedną osobę wybiorą wskazany cel. Trafiona fobia prawie podwaja strach.', 'You’ll see their character and any phobias you’ve found. Single-target powers go for the person you picked. Hitting a phobia nearly doubles the fear.')),
    row(tx('Skrusz talizman', 'Break the talisman'), tx('W każdym domu jest jeden. Pęka od strachu ludzi w swoim pokoju. Zwykle więzi demona, który do was dołączy, a czasem zapas grozy.', 'Every house has one. It cracks when people in its room are afraid. Most hold a demon who will join you, some a store of dread.')),
    row(tx('Zbieraj pióra', 'Collect feathers'), tx('Trzy na noc: za wypłoszenie wszystkich, za talizman i za pośpiech. Wydajesz je przed nocą na nowe moce.', 'Three a night: for scaring everyone out, for the talisman and for speed. Spend them before a night on new powers.')),
    row(tx('Rozglądaj się', 'Look around'), tx('Przeciąganie przesuwa dom, a prawy przycisk myszy albo dwa palce go obracają. Kółko lub rozsunięcie palców przybliża. Przycisk „Wyśrodkuj dom” wraca do całości.', 'Drag to move the house, use the right mouse button or two fingers to turn it. The wheel or a pinch zooms. “Centre the house” takes you back.')),
    row(tx('Klawisze', 'Keys'), tx('1–5 wybór demona, Q W E R moce, spacja pauza, M dźwięk, Esc menu. Na mapie 1–3 i strzałki zmieniają rozdział.', '1–5 pick a demon, Q W E R powers, space pause, M sound, Esc menu. On the map, 1–3 and the arrows change chapter.'))), h('div', { class: 'acts' }, btn(tx('Rozumiem', 'Got it'), close, 'big'))));
}

export function pausePanel(a: { resume(): void; again(): void; help(): void; map(): void; speak(l: Lang): void }) {
  return h('div', { class: 'veil' }, h('section', { class: 'panel slim', role: 'dialog', 'aria-modal': 'true', 'aria-label': tx('Przerwa', 'Paused') }, h('h2', {}, tx('Przerwa', 'Paused')), h('div', { class: 'stack' }, btn(tx('Wróć do nawiedzania', 'Back to haunting'), a.resume, 'big'), btn(tx('Zacznij noc od nowa', 'Restart the night'), a.again, 'ghost'), btn(tx('Jak grać', 'How to play'), a.help, 'ghost'), btn(tx('Wyjdź na mapę', 'Leave for the map'), a.map, 'ghost')), langSwitch(a.speak)));
}

const OMENS = [
  tx('Zegar w sieni stanął. Potem ruszył wstecz.', 'The hall clock stopped. Then it started again, backwards.'), tx('Ktoś policzył schody. Wyszło o jeden więcej.', 'Somebody counted the stairs. There was one too many.'), tx('Pies nie szczeka. Patrzy w kąt.', 'The dog isn’t barking. It’s staring into the corner.'), tx('W studni odbija się nie ten księżyc.', 'The well is reflecting the wrong moon.'), tx('Klamka jest mokra. Od środka.', 'The door handle is wet. On the inside.'),
  tx('Piec wygasł wczoraj, a popiół wciąż jest ciepły.', 'The stove went out yesterday. The ash is still warm.'), tx('Ćmy siadły na szybie i czekają na znak.', 'Moths have settled on the glass. They’re waiting for a signal.'), tx('Ktoś zlizał sól z progu.', 'Somebody licked the salt off the doorstep.'), tx('Lustro zasłonięto. Od tamtej strony.', 'The mirror has been covered. From the other side.'), tx('W ścianie coś puka. Raz, dwa, trzy. Teraz ty.', 'Something is knocking in the wall. One, two, three. Your turn.'),
  tx('Winda przyjechała pusta. Nikt jej nie wołał, a ktoś wysiadł.', 'The lift arrived empty. Nobody called it, and somebody got out.'), tx('Numerek z automatu ma datę urodzenia. Twoją.', 'The ticket from the queue machine has a date of birth on it. Yours.'), tx('Szlaban podniósł się sam i ukłonił.', 'The barrier went up by itself, and took a bow.'),
];
/** Ekran ładowania: oko powoli się budzi, a zdania zmieniają się, gdy czekanie się dłuży. */
export function loadScreen(name: Say) {
  let k = Math.floor(Math.random() * OMENS.length); const line = h('p', { class: 'omen', role: 'status' }, OMENS[k]), el = h('main', { class: 'screen load' }, eyeArt(150), h('h2', {}, name), line), id = setInterval(() => { if (!el.isConnected) { clearInterval(id); return; } k = (k + 1) % OMENS.length; line.textContent = String(OMENS[k]); line.classList.remove('omen'); void line.offsetWidth; line.classList.add('omen'); }, 3200); return el;
}
