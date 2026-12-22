/** Podgląd faktur, ikon i rysunków interfejsu: node tools/view.mjs tools/ui-tex.ts OUT.png */
import { icon, type Glyph } from '../src/ui/icons.ts'; import { paper, plank, tin, wax, wood } from '../src/ui/tex.ts';
document.getElementById('c')!.remove(); const b = document.body; b.style.cssText = 'margin:0;padding:12px;background:#15110f;color:#d9cfbc;overflow:auto;display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start';
const t0 = performance.now(), all = { wood: wood(), tin1: tin(1), tin2: tin(2), tin3: tin(3), paper: paper(440, 400, 22, 1, 6), scrap: paper(260, 60, 11, 1.5, 2), wax: wax(240, 58, 3, [112, 27, 34]), plank: plank(2), plank2: plank(5), seal: wax(64, 64, 5, [188, 124, 48], 1), sealR: wax(56, 56, 8, [118, 28, 36], 1) }, ms = performance.now() - t0;
const Q: Record<string, number> = { tin1: 1.4, tin2: 1.4, tin3: 1.4, scrap: 1.5, wax: 1.5, plank: 1.5, plank2: 1.5, seal: 1.5, sealR: 1.5 };
for (const [k, cv] of Object.entries(all)) { const q = Q[k] ?? 1; cv.style.cssText = `width:${cv.width / q}px;height:${cv.height / q}px;flex:none`; b.append(cv); }
const p = document.createElement('p'); p.textContent = `${ms.toFixed(0)} ms`; b.append(p);
for (const g of ['woda', 'ogien', 'szklo', 'prad', 'graty', 'sen', 'prog', 'ziemia', 'ciemnosc', 'halas', 'dotyk', 'lustra', 'ciasnota', 'burza', 'zwierzeta', 'kropla', 'plomyk', 'pauza', 'dzwiek', 'cisza', 'menu', 'oko'] as Glyph[]) b.append(icon(g, 52));
document.title = 'gotowe';
import { eyeArt, featherArt, roosterArt } from '../src/ui/ink.ts';
const st = document.createElement('style'); st.textContent = '.feather .vane{fill:none;stroke:currentColor;stroke-width:1.2;opacity:.6}.feather .barb,.feather .quill{fill:none;stroke:currentColor;opacity:.4}.feather.won .vane{fill:#b4602a;stroke:#1a0d07;opacity:1}.feather.won .barb{stroke:#4a1e0e;opacity:1}.feather.won .quill{stroke:#f0d9a8;opacity:1;stroke-width:1.4}'; document.head.append(st);
for (const e of [eyeArt(46), eyeArt(120), eyeArt(220), roosterArt(130), roosterArt(220), featherArt(28, true), featherArt(28, false), featherArt(54, true), featherArt(54, false)]) b.prepend(e);
