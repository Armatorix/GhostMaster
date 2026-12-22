import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, Matrix4, SkinnedMesh, Sphere, SphereGeometry, TorusGeometry, Vector3, type Bone, type IUniform } from 'three';
import type { Look, PersonDef } from '../../data/types.ts';
import { mat, type Cell } from '../cell.ts';
import { Dangle, Rig } from '../model.ts';
import { EyeBall } from '../spectral.ts';
import { hashStr, seeded } from '../units.ts';
import { modele, type Dodatek } from './modele.ts';
import { kolnierz, szelki } from './kolnierz.ts';
import { KRYJE, okucia } from './czapki.ts';
import { KAMIEN, gruz } from './kamien.ts';
import { rola, type Rola, type Rzecz, type Wzor } from './obsada.ts';
import { ozdoby } from './ozdoby.ts';
import { bezPasa, bezSkalpu } from './niewidoczne.ts';
import { nowaRzecz } from './rzeczy.ts';
import { DOLY, dobierz, farbuj, obuj, wKiecce, wykoncz } from './stroje.ts';
import { Skladacz, rura, type Farby, type Kosci, type V } from './skladacz.ts';

const OKO_R = 0.056, RAD = Math.PI / 180, L2 = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Przygasza jaskrawe barwy z danych: mniej nasycenia, ciemniej, odrobina brudu. */
export function przygas(hex: string, nas = 0.58, jas = 0.8, brud = 0.1): Color { const c = new Color(hex), h = { h: 0, s: 0, l: 0 }; c.getHSL(h); c.setHSL(h.h, h.s * nas, h.l * (h.l > 0.8 ? 0.84 : jas)); return c.lerp(BRUD, brud); }
const BRUD = new Color('#6a5a44'), WZORY: Wzor[] = ['gladki', 'pasy', 'krata', 'kwiaty', 'prazki', 'dzianina', 'groszki', 'jodelka'];

export interface Uni { pDeba: IUniform<number>; pBlysk: IUniform<number>; pZar: IUniform<number>; pGlowa: IUniform<Vector3>; pWzor: IUniform<number>; pWzorK: IUniform<Color>; pDol: IUniform<number>; pDolK: IUniform<Color>; pSkala: IUniform<number>; /** Skamienienie, patrz `kamien.ts`. */ pKam: IUniform<number> }
/** Materiał ludzi: tkaniny z wzorem i splotem, ciepły brzeg skóry, włosy stające dęba, świecące drobiazgi. */
const material = (cell: Cell, u: Uni) => mat(cell, { sculpted: true, vertexColors: true, grime: 0.3, extra: { key: 'lud', uniforms: u as unknown as Record<string, IUniform>,
  vertPars: `attribute vec4 maska; attribute vec3 pat; uniform float pDeba; uniform vec3 pGlowa; varying vec4 vMaska; varying vec3 vPat, vPn; ${KAMIEN.vertPars}`,
  vert: /* glsl */`vMaska = maska; vPat = pat; vPn = normal; { float l_k = maska.w * flap * pDeba; if (l_k > 0.) { vec3 l_o = normalize(position - pGlowa + vec3(0., .02, 0.)); transformed += (l_o*.5 + vec3(0., 1., 0.)) * l_k * (.13 + .2*l_noise(position*34.)); transformed.xz += l_k * .007 * vec2(sin(lTime*47. + position.y*80.), cos(lTime*53. + position.x*90.)); } } ${KAMIEN.vert}`,
  fragPars: /* glsl */`${KAMIEN.fragPars} varying vec4 vMaska; varying vec3 vPat, vPn; uniform float pWzor, pDol, pBlysk, pZar, pSkala; uniform vec3 pWzorK, pDolK, pGlowa;
    float l_line(float x, float w){ float f = fwidth(x) + 1e-4, d = abs(fract(x) - .5); return smoothstep(w*.5 + f, w*.5 - f, d) * smoothstep(.9, .3, f); }
    float l_wzor(float k, vec2 q){ if (k < .5) return 0.; if (k < 1.5) return l_line(q.y*13., .42); if (k < 2.5) return .55*l_line(q.x*9.5, .5) + .55*l_line(q.y*9.5, .5) + .3*(l_line(q.x*9.5 + .5, .07) + l_line(q.y*9.5 + .5, .07));
      if (k < 3.5) { vec2 c = q*15.; vec2 i = floor(c), f = fract(c) - .5; f += .28*(vec2(l_hash(vec3(i, 1.)), l_hash(vec3(i, 7.))) - .5); float a = atan(f.y, f.x) + 6.28*l_hash(vec3(i, 3.)), r = length(f); return smoothstep(.0, -.1, r - .24 - .1*cos(a*5.)) * step(.32, l_hash(vec3(i, 5.))) * smoothstep(.9, .3, fwidth(c.x)); }
      if (k < 4.5) return .75*l_line(q.x*26., .13); if (k < 5.5) { float z = abs(fract(q.x*30.) - .5); return .7*smoothstep(.55, .2, abs(fract(q.y*42. + z*1.1) - .5)) * smoothstep(1.2, .3, fwidth(q.x*30.)); }
      if (k < 6.5) { vec2 c = q*17.; c.x += .5*mod(floor(c.y), 2.); float r = length(fract(c) - .5), f = fwidth(c.y); return smoothstep(.2 + f, .2 - f, r) * smoothstep(.9, .3, f); }
      if (k > 7.5) { vec2 c = q*7.5; vec2 i = floor(c), f = fract(c) - .5; f += .36*(vec2(l_hash(vec3(i, 1.)), l_hash(vec3(i, 7.))) - .5); float h = l_hash(vec3(i, 3.)), s = .13 + .15*l_hash(vec3(i, 9.)), r = length(f), e = fwidth(c.x) + 1e-4, a = atan(f.x, f.y); if (h > .84) return .9*smoothstep(e, -e, max(r - s*.8, s*.66 - length(f - vec2(s*.42, s*.12)))); return .9*step(.22, h) * smoothstep(e, -e, r - s*(.34 + .66*pow(abs(cos(a*2.5)), 4.))) * smoothstep(.9, .3, e); }
      float z = abs(fract(q.x*15.) - .5)*2.; return .6*l_line(q.y*34. + z*1.6, .5); }`,
  fragColor: /* glsl */`{ vec3 l_an = abs(vPn); vec2 l_q = (l_an.x > l_an.z*1.15 ? vPat.zy : vPat.xy) * pSkala; float l_t = vMaska.x, l_b = vMaska.y;
      if (l_t > .02) diffuseColor.rgb = mix(diffuseColor.rgb, pWzorK * (.75 + .25*vAux.x), l_wzor(pWzor, l_q) * l_t * .82); if (l_b > .02) diffuseColor.rgb = mix(diffuseColor.rgb, pDolK * (.75 + .25*vAux.x), l_wzor(pDol, l_q) * l_b * .8);
      float l_sp = (l_t + l_b); if (l_sp > .02) { vec2 w = l_q*vec2(210., 210.); float f = smoothstep(1.4, .4, fwidth(w.x)); diffuseColor.rgb *= 1. + l_sp*f*.16*(sin(w.x*3.14)*sin(w.y*3.14)); diffuseColor.rgb *= 1. - .16*l_sp*l_noise(vPat*19.); }
      if (vMaska.w > .5) { vec3 h = vPat - pGlowa; float a = atan(h.x, h.z + .03)*.17, s1 = l_noise(vec3(a*95., vPat.y*9., h.z*14.)), s2 = l_noise(vec3(a*260. + 5., vPat.y*16., h.x*20.)), f = smoothstep(1.2, .3, fwidth(a*260.)); diffuseColor.rgb *= .62 + .52*s1 + .3*f*(s2 - .5) + .2*smoothstep(.72, .9, s1); } } ${KAMIEN.fragColor}`,
  fragEmit: /* glsl */`${KAMIEN.fragPrzed} { float l_f = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.); totalEmissiveRadiance += diffuseColor.rgb * l_f * vAux.x * (.05 + .10*vMaska.z) * (lAmb*3. + lLampC*min(1., lLampA.w*.1));
      totalEmissiveRadiance += diffuseColor.rgb * vMaska.z * vec3(.05, .012, .006) * min(1., lLampA.w*.1); if (vAux.y > .9) totalEmissiveRadiance += vColor.rgb * pBlysk * 14.; else if (vAux.y > .02) totalEmissiveRadiance += vColor.rgb * vAux.y * pZar * 3.;
      if (vAux.w > .02) { vec3 l_dl = lLampA.xyz - vLw; float l_o = clamp(dot(normalize(vViewPosition), normal), 0., 1.); totalEmissiveRadiance += vColor.rgb * vAux.w * l_o * l_o * (lAmb*1.1 + lLampC * lLampA.w * .07 / (1. + dot(l_dl, l_dl)*.3)) * (.8 + .2*step(.5, fract(vPat.y*150. + floor(vPat.x*150.)*.5))); } } ${KAMIEN.fragEmit}` } });

export interface Miary { sylw: Rola['sylw']; kat: number; mied: number; kr2: V; bark: V; ram: number; prz: number; biodro: V; udo: number; lyd: number; kos: number; glo: V; szy: V; brzuch: number; skala: number; rosl: number }
export interface Lalka { obj: Group; mesh: SkinnedMesh; rig: Rig; b: Record<string, Bone>; oczy: EyeBall[]; u: Uni; r: Rola; look: Look; m: Miary; h: number; rnd: () => number; dyndaja: Dangle[]; rzeczy: Partial<Record<Rzecz, string>>; aparat: boolean; kiecka: boolean; tris: number }

const GRUBE: Record<string, number> = { m: 0.13, k: 0.12, g: 0.24, gk: 0.2, c: 0.105 };
const LUSTRO = new Matrix4().makeScale(-1, 1, 1), zamien = (k: Kosci): Kosci => k.map(b => ({ name: b.name.replace(/L$/, 'P'), parent: b.parent?.replace(/L$/, 'P'), at: [-b.at[0], b.at[1], b.at[2]] }));

export function zbuduj(def: PersonDef, cell: Cell): Lalka {
  const M = modele(), r0 = rola(def), r: Rola = { ...r0, stroj: dobierz(r0.sylw, r0.stroj) }, L = def.look, h = hashStr(def.id), rnd = seeded(h), kob = r.sylw === 'k' || r.sylw === 'gk', U = M.ubrania[r.sylw], szum = (k: number) => 1 + (rnd() - 0.5) * 2 * k;
  const kiecka = wKiecce(r), podomka = kiecka && r.stroj === 'fartuch', szycie = ['garnitur', 'habit', 'sutanna'].includes(r.stroj), skora = przygas(L.skin, 0.82, 0.93, 0.03), siwe = r.wiek > 0.8, wlosy = przygas(L.hair, 0.72, 0.86, 0.06), gora = przygas(L.top), dol = przygas(L.bottom);
  // rajstopy pod sukienką, gdy dół jest tego samego koloru co góra
  if (kiecka && L.top === L.bottom) dol.copy(r.wiek > 0.4 ? new Color('#4a3b33') : skora).lerp(new Color('#2a2022'), r.wiek > 0.4 ? 0.2 : 0.35);
  const usta = r.usta ? new Color(r.usta).lerp(skora, 0.28) : skora.clone().multiply(new Color('#e2a49a')), kol2 = r.kol2 ? przygas(r.kol2, 0.7, 0.9, 0.06) : r.stroj === 'habit' ? new Color('#c9c2b2') : r.stroj === 'fartuch' ? new Color('#b5ad9a') : r.stroj === 'slubna' ? new Color('#b3a893') : gora.clone().multiplyScalar(0.5);
  const dodatek = L.extra === 'stula' ? new Color('#5d3464') : L.extra === 'krawat' || r.stroj === 'garnitur' ? przygas(['#8c2433', '#3a5a6b', '#7a5a22', '#4d3a6b'][h % 4], 0.8, 0.85) : r.stroj === 'koszula' && r.sylw === 'g' ? new Color('#5a2f22') : r.stroj === 'fartuch' ? new Color('#7d2f2c') : r.sylw === 'k' ? kol2.clone().lerp(new Color('#7c3640'), 0.5) : new Color('#6a2c30');
  const buty = r.butyKol ? przygas(r.butyKol) : r.buty === 'trampki' ? przygas(['#7a2f2c', '#2f3f5e', '#3a3a3a', '#5d6b52'][h % 4]) : r.buty === 'robocze' ? new Color('#4b3725') : r.buty === 'czolenka' ? gora.clone().multiplyScalar(0.42).lerp(new Color('#241417'), 0.4) : new Color('#2b1d17');
  const farby: Farby = { 1: skora, 2: wlosy, 3: gora, 4: dol, 5: dodatek, 6: buty, 7: usta, 8: r.koszula ? przygas(r.koszula, 0.7, 0.92, 0.05) : new Color('#bfb8a8'), 9: kol2, 10: r.czapkaKol ? przygas(r.czapkaKol, 0.72, 0.92, 0.05) : L.hairStyle === 'chustka' ? wlosy : gora.clone().multiplyScalar(0.6) };
  if (r.fryz === 'kucharska' || L.hairStyle === 'chustka' || L.hairStyle === 'kapelusz' || L.hairStyle === 'czapka') farby[2] = r.fryz === 'kucharska' ? new Color('#4a3626') : L.hairStyle === 'chustka' ? new Color('#3a2620') : wlosy;

  if (r.wlosyKol) farby[2] = przygas(r.wlosyKol, 0.72, 0.86, 0.06); if (r.dodatek) farby[5] = przygas(r.dodatek, 0.75, 0.9, 0.05); farbuj(farby, r, L, def.id, przygas); if (r.stroj === 'kamizelka') { farby[8] = farby[8].clone().lerp(gora, 0.35); farby[3] = r.kol2 ? kol2 : gora; }
  const S = new Skladacz(farby), kosc = (n: string) => U.bones.find(b => b.name === n)!.at, bark = kosc('ramieL'), lok = kosc('przedL'), nad = kosc('dlonL'), glo = kosc('glowa'), kat = Math.atan2(lok[0] - bark[0], bark[1] - lok[1]); S.kosci(U.bones);
  const czesc = (m: { pieces: { name: string; geo: SkinnedMesh['geometry'] }[] }, n: string) => m.pieces.filter(p => p.name === n || p.name.startsWith(`${n}:`));
  /** Rękawy w pozie A wiszą ukośnie: wzór tkaniny kładziemy na nich wzdłuż ręki. */
  const proste = (p: Vector3) => { const s = Math.sign(p.x), dx = Math.abs(p.x) - bark[0], dy = p.y - bark[1], ramie = L2(-0.02, 0.09, dx * Math.cos(kat) * 0.6 - dy * Math.sin(kat) + dx * 0.55 - 0.02) * (dx > -0.02 && dx * Math.sin(kat) - dy * Math.cos(kat) > 0 ? 1 : 0); if (ramie > 0) { const c = Math.cos(kat), q = Math.sin(kat), nx = dx * c + dy * q, ny = -dx * q + dy * c, k = ramie * L2(-0.14, -0.09, nx); p.x = s * (bark[0] + dx + (nx - dx) * k); p.y = bark[1] + dy + (ny - dy) * k; } };
  for (const p of czesc(U, r.stroj)) S.model(p.geo, U.bones, { pat: proste }); const dolny = czesc(U, DOLY[r.stroj] ?? 'spodnie'); if (!kiecka) for (const p of dolny) S.model(bezPasa(p.geo, kosc('miednica')[1]), U.bones); wykoncz(S, U.bones, [...czesc(U, r.stroj), ...(kiecka ? [] : dolny)].map(p => p.geo), def, r);
  if (r.stroj !== 'kontusz' || r.koszula) kolnierz(S, podomka ? 'bluzka' : r.stroj, r.sylw, kosc('szyja') as V, kosc('kreg2') as V, czesc(U, r.stroj).map(p => p.geo), r.stroj === 'garnitur' ? kosc('kreg1')[1] + (r.sylw === 'g' ? 0.05 : 0.075) : r.stroj === 'kitel' ? kosc('kreg2')[1] - 0.02 : r.stroj === 'kamizelka' ? kosc('kreg2')[1] + 0.005 : r.stroj === 'bluzka' ? kosc('kreg2')[1] + 0.045 : podomka ? kosc('kreg2')[1] + 0.1 : undefined);
  if (r.stroj === 'koszula' && r.sylw === 'g') szelki(S, U.bones, czesc(U, r.stroj).map(p => p.geo), kosc('miednica')[1] - 0.03, kosc('szyja')[1]);

  // dłonie i buty: jedna lewa sztuka, druga z odbicia
  const D = M.dlonie[kob ? 'damska' : 'meska'], obr = new Matrix4().makeRotationZ(kat), B = M.buty[obuj(r, def.id)];
  const palce: Kosci = D.bones.map(b => { const v = new Vector3(...b.at).applyMatrix4(obr); return { name: b.name, parent: b.parent ?? 'przedL', at: [v.x + nad[0], v.y + nad[1], v.z + nad[2]] }; }), kostka = kosc('stopaL'), but: Kosci = B.bones.map(b => ({ name: b.name, parent: b.parent ?? 'lydkaL', at: [b.at[0] + kostka[0], b.at[1] + kostka[1], b.at[2] + kostka[2]] }));
  S.kosci(palce); S.kosci(zamien(palce)); S.kosci(but); S.kosci(zamien(but)); const mD = new Matrix4().makeTranslation(...nad).multiply(obr), mB = new Matrix4().makeTranslation(...kostka).multiply(new Matrix4().makeRotationY(0.12));
  for (const p of D.pieces) { S.model(p.geo, D.bones, { m: mD }); S.model(p.geo, zamien(D.bones), { m: LUSTRO.clone().multiply(mD) }); } for (const p of B.pieces) { S.model(p.geo, B.bones, { m: mB }); S.model(p.geo, zamien(B.bones), { m: LUSTRO.clone().multiply(mB) }); }

  // głowa z odchyłkami rysów tej osoby
  const G = M.glowy[r.glowa], at: V = [glo[0], glo[1], glo[2]], tw = (r.tw ?? 1) * szum(0.012), zu = (r.zu ?? 1) * szum(0.02), br = (r.br ?? 1) * szum(0.03), no = (r.no ?? 1) * szum(0.05), nw = (r.nw ?? 1) * szum(0.04), krzyw = (p: Vector3) => {
    const przod = L2(-0.02, 0.09, p.z), dolna = L2(0.13, 0.04, p.y); p.x *= 1 + (tw - 1) * L2(0.2, 0.12, p.y) * przod + (zu - 1) * dolna; if (p.y < 0.035) p.y -= (br - 1) * 0.09 * L2(0.035, -0.02, p.y) * przod;
    const n = L2(0.052, 0.018, Math.abs(p.x)) * L2(0.078, 0.1, p.y) * L2(0.2, 0.15, p.y) * L2(0.125, 0.15, p.z); if (n > 0) { p.z += (no - 1) * 0.55 * Math.max(0, p.z - 0.135) * n + (no - 1) * 0.018 * n; p.y -= (no - 1) * 0.02 * n * L2(0.17, 0.11, p.y); p.x *= 1 + (nw - 1) * n; } };
  S.kosci(G.bones, at); const nakrycie = (r.duze ?? 1) > 1 ? [] : M.wlosy[r.fryz].pieces.map(p => p.geo); const pod = KRYJE[r.fryz], bezCzubka = (g: SkinnedMesh['geometry']) => (pod ? bezPasa(g, pod) : g); for (const p of G.pieces) S.model(bezCzubka(bezSkalpu(p.geo, nakrycie)), G.bones, { at, krzyw });
  const zarost = (id: Dodatek) => { const m = M.dodatki[id]; for (const p of m.pieces) S.model(p.geo, m.bones, { at, krzyw: id.startsWith('brwi') ? undefined : krzyw, farby: id.startsWith('brwi') ? { ...farby, 2: siwe ? farby[2].clone().multiplyScalar(0.75) : L.hairStyle === 'chustka' ? new Color('#4a382c') : farby[2].clone().multiplyScalar(0.72) } : farby }); };
  const W = M.wlosy[r.fryz], dz = r.duze ?? 1, zaDuze = dz > 1 ? (q: Vector3) => { q.x *= dz; q.y = 0.2 + (q.y - 0.2) * dz - 0.18 * (dz - 1); q.z = -0.02 + (q.z + 0.02) * dz + (0.3 - q.y) * 0.05; } : undefined; S.kosci(W.bones, at); for (const p of W.pieces) S.model(bezCzubka(p.geo), W.bones, { at, krzyw: zaDuze }); okucia(S, r.fryz, zaDuze); const gb = r.brwi ?? 1; zarost(gb > 1.25 ? 'brwi2' : gb < 0.95 || kob ? 'brwi0' : 'brwi1');
  if (r.zarost) zarost(r.zarost); else if (L.extra === 'broda') zarost(r.sylw === 'c' ? 'brodka' : 'broda'); else if (L.extra === 'wasy') zarost(r.wiek > 0.7 ? 'wasik' : 'wasy');
  twarz(S, r, kob); if (L.extra === 'okulary' || r.ozdoby?.includes('okulary')) okulary(S, h, r); if (L.extra === 'sluchawki') sluchawki(S, r); const rzeczy: Partial<Record<Rzecz, string>> = {}, aparat = L.extra === 'aparat'; if (aparat) aparatFoto(S, kosc('kreg2'), kosc('szyja'), r);
  if (r.stroj === 'habit' || r.stroj === 'sutanna') krzyzyk(S, r, kosc('kreg2'));
  const lista: Rzecz[] = [...new Set([...(r.rzecz ? [r.rzecz] : []), ...(L.extra === 'stula' || def.traits.includes('egzorcysta') ? ['kadzielnica' as const] : [])])]; for (const q of lista) rzeczy[q] = rzecz(S, q, kat);
  ozdoby(S, U.bones, [...czesc(U, r.stroj), ...(kiecka ? [] : dolny)].map(p => p.geo), { r, id: def.id }); gruz(S);

  const geo = S.scal(), rig = new Rig(S.bones), k2 = kosc('kreg2'), bio = kosc('udoL'), wzrost = (r.wzrost ?? 1) * (L.build === 'maly' ? 0.86 : 1) * (1 + (rnd() - 0.5) * 0.07) * (1 - 0.03 * r.wiek), obj = new Group();
  const kolW = (c?: string) => (c ? przygas(c, 0.7, 0.9, 0.05) : new Color('#000000')), u: Uni = { pDeba: { value: 0 }, pBlysk: { value: 0 }, pZar: { value: 1 }, pGlowa: { value: new Vector3(glo[0], glo[1] + 0.2, glo[2]) }, pWzor: { value: r.stroj === 'szata' && !r.wzor ? 8 : WZORY.indexOf(r.wzor ?? 'gladki') }, pWzorK: { value: kolW(r.wzorKol ?? (r.stroj === 'szata' ? '#c9ad6a' : undefined)) }, pDol: { value: szycie && !kiecka ? WZORY.indexOf(r.wzor ?? 'gladki') : 0 }, pDolK: { value: kolW(r.wzorKol) }, pSkala: { value: 1 }, pKam: { value: 0 } };
  const mesh = new SkinnedMesh(geo, material(cell, u)); mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = new Sphere(new Vector3(0, 1, 0), 1.8); obj.add(rig.root, mesh); mesh.bind(rig.skeleton, new Matrix4()); obj.scale.setScalar(1);
  const ge = (KULA ??= new SphereGeometry(OKO_R, 12, 12, -0.75, Math.PI + 1.5)), biel = r.wiek > 0.6 ? '#c9bd9f' : '#d6d0bf', oczy = (['L', 'P'] as const).map(s => { const e = new EyeBall(cell, { bone: `oko${s}`, at: [0, 0, 0], r: OKO_R, iris: r.oczy, white: biel, irisSize: 0.56, glow: 0 }); e.mesh.geometry.dispose(); e.mesh.geometry = ge; rig.bones[`oko${s}`].add(e.mesh); return e; });
  const dyndaja: Dangle[] = []; if (rig.bones.wlos1) dyndaja.push(new Dangle([rig.bones.wlos1, rig.bones.wlos2, rig.bones.wlos3], r.fryz === 'welon' ? 16 : r.fryz === 'bob' ? 40 : 24, r.fryz === 'welon' ? 0.7 : r.fryz === 'bob' ? 0.25 : 0.55));
  const m: Miary = { sylw: r.sylw, kat, mied: kosc('miednica')[1], kr2: k2, bark, ram: Math.hypot(lok[0] - bark[0], lok[1] - bark[1], lok[2] - bark[2]), prz: Math.hypot(nad[0] - lok[0], nad[1] - lok[1], nad[2] - lok[2]), biodro: bio, udo: Math.hypot(0, bio[1] - kosc('lydkaL')[1], 0.006), lyd: Math.hypot(kosc('lydkaL')[1] - kostka[1], 0.018), kos: kostka[1], glo, szy: kosc('szyja'), brzuch: GRUBE[r.sylw], skala: wzrost, rosl: (glo[1] + 0.4) * wzrost };
  return { obj, mesh, rig, b: rig.bones, oczy, u, r, look: L, m, h, rnd, dyndaja, rzeczy, aparat, kiecka, tris: geo.index!.count / 3 + 2 * (ge.index!.count / 3) };
}
let KULA: SphereGeometry | null = null;

// ------------------------------------------------------------ drobiazgi
/** Powieki, rzęsy, zęby, język. Tył powiek i gałek siedzi w czaszce, więc go nie ma. */
function twarz(S: Skladacz, r: Rola, kob: boolean) {
  const R = OKO_R * 1.075, rz = r.rzesy ?? 0, cien = r.powieki ?? (r.wiek > 0.6 ? '#d3a79b' : '#e6c2b6');
  for (const s of ['L', 'P'] as const) {
    const k = s === 'L' ? 1 : -1; S.bryla(new SphereGeometry(R, 11, 5, -0.55, Math.PI + 1.1, 0, Math.PI / 2), `powiekaG${s}`, r.powieki ? { col: cien, gloss: 0.5, ao: 0.85 } : { slot: 1, col: cien, gloss: 0.45, ao: 0.85 }); S.bryla(new SphereGeometry(R * 0.995, 10, 4, -0.55, Math.PI + 1.1, Math.PI / 2, Math.PI / 2), `powiekaD${s}`, { slot: 1, col: '#ecc4b8', gloss: 0.45, ao: 0.8 });
    S.bryla(new TorusGeometry(R * 1.004, 0.0024 + 0.0019 * rz, 4, 12, Math.PI), `powiekaG${s}`, { col: rz ? '#120c0c' : '#3a261f', gloss: 0.3, rot: [90, 0, 0] }); S.bryla(new TorusGeometry(R, 0.0019, 3, 10, Math.PI), `powiekaD${s}`, { slot: 1, col: '#a86f62', gloss: 0.5, rot: [90, 0, 0] });
    if (rz > 0.5) for (const [a, l] of [[0.62, 0.02], [0.86, 0.024], [1.12, 0.021]] as const) { const c = new ConeGeometry(0.0032, l * (0.7 + 0.4 * rz), 4); c.translate(0, l * 0.35, 0); S.bryla(c, `powiekaG${s}`, { col: '#120c0c', at: [Math.sin(a) * R * k, 0.002, Math.cos(a) * R], rot: [62, a * k * 57.3, 0] }); }
  }
  const zab = r.wiek > 0.6 ? '#b8a57f' : '#cfc5ab', luk = (n: number, y: number, bone: string, hh: number, o: V) => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.27, w = 0.0118 * (Math.abs(a) < 0.3 ? 1.12 : 0.95); S.bryla(new BoxGeometry(w, hh * (Math.abs(a) < 0.3 ? 1.1 : 0.92), 0.008), bone, { col: zab, gloss: 0.7, ao: 0.75, at: [Math.sin(a) * 0.045 - o[0], y - o[1], 0.088 + Math.cos(a) * 0.045 - o[2]], rot: [0, a * 57.3, 0] }); } };
  luk(7, 0.0535, 'glowa', 0.013, [0, 0, 0]); luk(6, 0.0305, 'szczeka', 0.0105, [0, 0.1, -0.005]); S.bryla(new SphereGeometry(1, 10, 7), 'szczeka', { col: '#7d3236', gloss: 0.8, ao: 0.6, at: [0, 0.028 - 0.1, 0.092 + 0.005], scale: [0.03, 0.0085, 0.034] }); void kob;
}
function okulary(S: Skladacz, h: number, r: Rola) {
  const stare = r.wiek > 0.5, k = ['#2a211d', '#5a3a22', '#1c1c22', '#6d5a38'][h % 4], R = stare ? 0.05 : 0.0555, g = stare ? 0.0032 : 0.0052, y = stare ? 0.16 : 0.166, z = 0.181;
  for (const s of [1, -1]) { S.bryla(new TorusGeometry(R, g, 5, 20), 'glowa', { col: k, gloss: 0.75, at: [0.069 * s, y, z - 0.004], rot: [stare ? -6 : -3, 12 * s, 0], scale: [1.04, stare ? 0.86 : 0.94, 1] }); S.bryla(rura([[(0.069 + R) * s, y + 0.012, z - 0.017], [0.146 * s, y + 0.014, 0.12], [0.166 * s, y + 0.008, 0.0], [0.167 * s, y - 0.018, -0.03]], [g * 0.9], [g * 1.2], 5, 8, [0, 1, 0]), 'glowa', { col: k, gloss: 0.7 }); }
  S.bryla(rura([[-0.02, y + 0.008, z - 0.002], [0, y + 0.017, z + 0.006], [0.02, y + 0.008, z - 0.002]], [g * 0.95], [g * 0.95], 5, 6, [0, 1, 0]), 'glowa', { col: k, gloss: 0.75 });
}
function sluchawki(S: Skladacz, r: Rola) { const w = r.fryz === 'dlugie' ? 0.206 : r.fryz === 'irokez' ? 0.172 : 0.194, k = '#1b1a1f', na = r.fryz !== 'irokez'; S.bryla(new TorusGeometry(0.19, 0.0095, 6, 26, Math.PI), 'glowa', { col: k, gloss: 0.5, at: [0, na ? 0.175 : 0.15, na ? -0.03 : -0.01], scale: [w / 0.19, na ? 1.24 : 1.12, 1.7], rot: na ? [0, 0, 0] : [-97, 0, 0] }); for (const s of [1, -1]) { const y = 0.152, z = -0.012; S.bryla(new CylinderGeometry(0.05, 0.053, 0.028, 18), 'glowa', { col: '#26242b', gloss: 0.45, at: [w * s, y, z], rot: [0, 0, 90] }); S.bryla(new TorusGeometry(0.041, 0.013, 6, 16), 'glowa', { col: '#141318', gloss: 0.3, at: [(w - 0.014) * s, y, z], rot: [0, 90, 0] }); S.bryla(new CylinderGeometry(0.03, 0.03, 0.008, 14), 'glowa', { slot: 5, col: '#e0d8d0', gloss: 0.6, at: [(w + 0.016) * s, y, z], rot: [0, 0, 90] }); } }
/** Aparat na pasku: kość `aparat` wisi na piersi, do zdjęcia wędruje przed twarz. */
function aparatFoto(S: Skladacz, k2: V, sz: V, r: Rola) {
  const z = GRUBE[r.sylw] + (r.sylw === 'k' ? 0.075 : 0.05), at: V = [0, k2[1] + (r.sylw === 'g' ? 0.0 : -0.02), k2[2] + z + 0.03]; S.kosci([{ name: 'aparat', at, parent: 'kreg2' }]);
  S.bryla(new BoxGeometry(0.135, 0.082, 0.05), 'aparat', { col: '#1c1b1f', gloss: 0.45 }).bryla(new BoxGeometry(0.137, 0.018, 0.052), 'aparat', { col: '#8c8577', gloss: 0.7, at: [0, 0.036, 0] }).bryla(new BoxGeometry(0.05, 0.03, 0.044), 'aparat', { col: '#26242a', gloss: 0.45, at: [0, 0.055, 0] }).bryla(new CylinderGeometry(0.033, 0.036, 0.05, 18), 'aparat', { col: '#141317', gloss: 0.6, at: [0, -0.004, 0.045], rot: [90, 0, 0] }).bryla(new SphereGeometry(0.026, 12, 6, 0, 6.3, 0, 1.2), 'aparat', { col: '#1b2a3c', gloss: 0.98, at: [0, -0.004, 0.055], rot: [90, 0, 0], scale: [1, 0.55, 1] }).bryla(new CylinderGeometry(0.009, 0.009, 0.012, 10), 'aparat', { col: '#7c2a28', gloss: 0.6, at: [-0.045, 0.05, 0] }).bryla(new BoxGeometry(0.044, 0.02, 0.006), 'aparat', { col: '#fff6e0', glow: 1, gloss: 0.8, at: [0, 0.058, 0.024] });
  for (const s of [1, -1]) S.bryla(rura([[0.066 * s, 0.03, 0], [0.078 * s, (sz[1] - at[1]) * 0.55, -0.012], [0.062 * s, sz[1] - at[1] - 0.005, -z + 0.03], [0.03 * s, sz[1] - at[1] + 0.022, -z - 0.05]], [0.0095], [0.0032], 5, 12, [0, 0, 1]), 'kreg2', { col: '#231d1b', gloss: 0.35, at: [at[0] - k2[0], at[1] - k2[1], at[2] - k2[2]] });
}
function krzyzyk(S: Skladacz, r: Rola, k2: V) { const y = 0.02, z = GRUBE[r.sylw] + (r.sylw === 'k' ? 0.055 : 0.02); S.bryla(new BoxGeometry(0.012, 0.07, 0.009), 'kreg2', { col: '#7d6a45', gloss: 0.8, at: [0, y - 0.01, z] }).bryla(new BoxGeometry(0.044, 0.012, 0.009), 'kreg2', { col: '#7d6a45', gloss: 0.8, at: [0, y + 0.006, z] }); for (const s of [1, -1]) S.bryla(rura([[0, y + 0.028, z], [0.035 * s, 0.13, z - 0.012], [0.06 * s, 0.225, z - 0.07]], [0.0022], [0.0022], 4, 8), 'kreg2', { col: '#6d6250', gloss: 0.7 }); void k2; }

/**
 * Rzecz w prawej dłoni. Układ dłoni: palce -Y, wnętrze +X, kciuk +Z; po złożeniu obrócona do pozy A.
 * Każda ma swoją kość, którą animacja zwija do zera, gdy ręka jest pusta. Zwraca nazwę kości.
 */
function rzecz(S: Skladacz, co: Rzecz, kat: number): string {
  const d = S.kosc('dlonP').at, m = new Matrix4().makeRotationZ(-kat), w = new Vector3(0.026, -0.085, 0.004).applyMatrix4(m), n = `rz_${co}`; S.kosci([{ name: n, at: [d[0] + w.x, d[1] + w.y, d[2] + w.z], parent: 'dlonP' }]); const K = -kat / RAD;
  // bryły podajemy w układzie dłoni, a obrót do pozy A dokładamy tutaj
  const p = (g: BoxGeometry | CylinderGeometry | SphereGeometry | TorusGeometry | ReturnType<typeof rura>, o: { col: string; gloss?: number; glow?: number; at?: V; rot?: V; scale?: V; bone?: string }) => { if (o.scale) g.scale(...o.scale); if (o.rot) { g.rotateX(o.rot[0] * RAD); g.rotateY(o.rot[1] * RAD); g.rotateZ(o.rot[2] * RAD); } if (o.at) g.translate(...o.at); S.bryla(g, o.bone ?? n, { col: o.col, gloss: o.gloss ?? 0.4, glow: o.glow, rot: [0, 0, K] }); };
  switch (co) {
    case 'telefon': p(new BoxGeometry(0.0105, 0.15, 0.076), { col: '#17171b', gloss: 0.7, at: [0.004, -0.012, 0] }); p(new BoxGeometry(0.002, 0.134, 0.066), { col: '#8fb0c0', glow: 0.32, gloss: 0.8, at: [0.0102, -0.012, 0] }); break;
    case 'notes': p(new BoxGeometry(0.012, 0.21, 0.15), { col: '#4a2f24', at: [0.004, -0.03, 0.03] }); p(new BoxGeometry(0.004, 0.198, 0.138), { col: '#b7ac93', gloss: 0.1, at: [0.012, -0.03, 0.03] }); p(new CylinderGeometry(0.004, 0.004, 0.15, 6), { col: '#8c6a2c', at: [0.018, -0.02, 0.05], rot: [12, 0, 0] }); for (let i = 0; i < 6; i++) p(new BoxGeometry(0.001, 0.003, 0.1), { col: '#5a5348', at: [0.0145, 0.045 - i * 0.026, 0.028] }); break;
    case 'miernik': p(new BoxGeometry(0.04, 0.11, 0.09), { col: '#5a5a48', gloss: 0.35, at: [0.022, -0.012, 0.012] }); p(new BoxGeometry(0.004, 0.05, 0.066), { col: '#c8b88a', glow: 0.14, gloss: 0.7, at: [0.044, 0.008, 0.012] }); p(new BoxGeometry(0.005, 0.04, 0.003), { col: '#6b1f1a', at: [0.047, 0.006, 0.02], rot: [28, 0, 0] }); p(new CylinderGeometry(0.0025, 0.003, 0.2, 5), { col: '#9a958a', gloss: 0.8, at: [0.02, -0.15, 0.04], rot: [8, 0, 0] }); p(new TorusGeometry(0.034, 0.003, 5, 16), { col: '#9a7a44', gloss: 0.8, at: [0.02, -0.25, 0.024] }); p(new CylinderGeometry(0.009, 0.009, 0.012, 10), { col: '#2a2622', at: [0.047, -0.042, 0.0], rot: [0, 0, 90] }); p(new SphereGeometry(0.0065, 8, 6), { col: '#c8503a', glow: 0.5, at: [0.044, -0.042, 0.036] }); break;
    case 'kubek': p(new CylinderGeometry(0.034, 0.03, 0.09, 16, 1), { col: '#8c8472', gloss: 0.6, at: [0.036, -0.02, 0.002], rot: [90, 0, 0] }); p(new CylinderGeometry(0.03, 0.03, 0.003, 14), { col: '#24140c', gloss: 0.9, at: [0.036, -0.02, 0.047], rot: [90, 0, 0] }); p(new TorusGeometry(0.022, 0.005, 6, 14), { col: '#8c8472', gloss: 0.6, at: [0.006, -0.02, 0.0], rot: [90, 0, 0] }); break;
    case 'latarka': p(new CylinderGeometry(0.0165, 0.0165, 0.15, 12), { col: '#222327', gloss: 0.6, at: [0.022, -0.02, 0.0], rot: [90, 0, 0] }); p(new CylinderGeometry(0.029, 0.018, 0.045, 14), { col: '#2c2d33', gloss: 0.6, at: [0.022, -0.02, 0.095], rot: [90, 0, 0] }); p(new CylinderGeometry(0.0255, 0.0255, 0.004, 14), { col: '#ffe6b0', glow: 0.85, at: [0.022, -0.02, 0.118], rot: [90, 0, 0] }); break;
    case 'klucze': p(new TorusGeometry(0.033, 0.0035, 5, 18), { col: '#8a8272', gloss: 0.85, at: [0.02, -0.03, 0.0], rot: [0, 90, 0] }); for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36; p(new BoxGeometry(0.004, 0.07, 0.01), { col: i % 2 ? '#8f7a45' : '#7d7a74', gloss: 0.8, at: [0.02 + (i % 2) * 0.006, -0.095, Math.sin(a) * 0.055], rot: [a * 40, 0, 0] }); } break;
    case 'chochla': p(new CylinderGeometry(0.006, 0.0075, 0.34, 7), { col: '#8d8577', gloss: 0.8, at: [0.02, -0.02, 0.09], rot: [80, 0, 0] }); p(new SphereGeometry(0.046, 14, 7, 0, 6.3, 0, 1.75), { col: '#8d8577', gloss: 0.85, at: [0.02, -0.002, 0.29], rot: [195, 0, 0] }); break;
    case 'kieliszek': p(new CylinderGeometry(0.027, 0.02, 0.055, 14), { col: '#8a9088', gloss: 0.95, at: [0.028, -0.03, 0.028], rot: [90, 0, 0] }); p(new CylinderGeometry(0.024, 0.024, 0.004, 14), { col: '#6d5a2a', gloss: 0.95, at: [0.028, -0.03, 0.054], rot: [90, 0, 0] }); break;
    case 'tasma': p(new TorusGeometry(0.044, 0.017, 7, 20), { col: '#77736a', gloss: 0.6, at: [0.026, -0.03, 0.0], rot: [0, 90, 0], scale: [1, 1, 1.3] }); break;
    case 'chusteczka': p(new SphereGeometry(0.036, 10, 7), { col: '#b8b09e', gloss: 0.1, at: [0.024, -0.03, 0.012], scale: [0.7, 1.1, 1] }); p(new ConeGeometry(0.03, 0.08, 6), { col: '#aaa28f', gloss: 0.1, at: [0.022, -0.045, 0.055], rot: [118, 0, 0] }); break;
    case 'kadzielnica': {
      // łańcuch z dwóch odcinków i czasza; kości wiszą pionowo w pozie wypalonej, dlatego bez obrotu dłoni
      const a = S.kosc(n).at; S.kosci([{ name: 'lanc1', at: [...a], parent: n }, { name: 'lanc2', at: [a[0], a[1] - 0.17, a[2]], parent: 'lanc1' }]);
      for (const [b, l] of [['lanc1', 0.17], ['lanc2', 0.11]] as const) for (let i = 0; i < Math.round(l / 0.021); i++) S.bryla(new TorusGeometry(0.0085, 0.0022, 3, 7), b, { col: '#8d7a4c', gloss: 0.8, at: [0, -0.01 - i * 0.021, 0], rot: [0, i % 2 ? 90 : 0, 0], scale: [0.75, 1.35, 1] });
      for (let i = 0; i < 3; i++) { const g = i * 2.094; S.bryla(rura([[0, -0.11, 0], [Math.sin(g) * 0.036, -0.15, Math.cos(g) * 0.036], [Math.sin(g) * 0.056, -0.205, Math.cos(g) * 0.056]], [0.0022], [0.0022], 4, 5), 'lanc2', { col: '#8d7a4c', gloss: 0.8 }); }
      S.bryla(new SphereGeometry(0.058, 16, 8, 0, 6.3, 1.45, 1.7), 'lanc2', { col: '#8f7434', gloss: 0.85, at: [0, -0.205, 0] }).bryla(new SphereGeometry(0.056, 16, 7, 0, 6.3, 0, 1.45), 'lanc2', { col: '#9a7f3c', gloss: 0.85, at: [0, -0.19, 0], scale: [1, 0.86, 1] }).bryla(new CylinderGeometry(0.054, 0.054, 0.009, 14), 'lanc2', { col: '#ff8a3a', glow: 0.55, at: [0, -0.199, 0] }).bryla(new CylinderGeometry(0.024, 0.034, 0.018, 12), 'lanc2', { col: '#7d6530', gloss: 0.8, at: [0, -0.268, 0] }).bryla(new ConeGeometry(0.014, 0.04, 8), 'lanc2', { col: '#9a7f3c', gloss: 0.85, at: [0, -0.127, 0] });
    }
    default: nowaRzecz(S, co, n, kat);
  }
  return n;
}
