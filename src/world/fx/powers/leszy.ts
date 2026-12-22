import { Object3D, type BufferAttribute, type InstancedMesh, type MeshStandardMaterial } from 'three';
import type { FxId } from '../../../data/types.ts';
import type { Cell } from '../../cell.ts';
import { Krzew } from '../../demons/las/galezie.ts';
import { sadz, wzrost, zywe, type Gatunek, type Sadzonka, type Wzrost } from '../../demons/las/puszcza.ts';
import type { FxCall, Room3 } from '../index.ts';
import { FLAT, V, bone, boom, clamp, ease, env, flick, floorAt, folk, gather, kind, mid, mood, prey, ring, rnd, shove, show, spread, thing, things, veins, wide } from './common.ts';
import { items } from './items.ts';

/** Światło księżyca przez korony, próchno, liście. Nasycony jest tylko flux. */
const KSIEZYC = '#a9bccb', PROCHNO = '#6b5030', LISC = '#5d4a2a', ZIEMIA = '#3a2b1c', MGLA = '#3c5646';
/** Dębowy liść w ludzkim rozmiarze: ten sam, który Leszy ma na porożu. */
let debowy: ReturnType<Krzew['roslina']> | null = null;
const lisc = () => (debowy ??= new Krzew().ziarno(4).lisc([0, -0.07, 0], [0, 1, 0], 0.15, { col: '#6b4d26', col2: '#7d6a35', zgiecie: 0.3 }).roslina());
/** Kurz i grudki ziemi, które wyrzuca korzeń. */
function grudy(c: FxCall, p: ReturnType<typeof V>, n: number, k: number, delay = 0) {
  c.flux.burst({ kind: 'shard', n, at: p, spread: 0.14, out: 0.9 * k, vel: V(0, 2.1 * k, 0.3), jit: 0.6, life: [0.5, 1.1], size: [0.034, 0.024], color: ZIEMIA, color2: '#1c140d', solid: 1, grav: 7, spin: 6, power: 0.8, delay }); c.flux.burst({ kind: 'smoke', n: Math.ceil(n / 5), at: p, spread: 0.2, out: 0.5, vel: V(0, 0.4 * k, 0.15), jit: 0.2, life: [0.9, 1.8], size: [0.12, 0.6], color: '#77664e', color2: '#2c241a', solid: 0.5, power: 0.45, curl: 0.4, delay });
}
/** Liście niesione wiatrem. */
const wieje = (c: FxCall, p: ReturnType<typeof V>, n: number, vel: ReturnType<typeof V>, spr = 0.6) => c.flux.burst({ kind: 'leaf', n, at: p, spread: spr, vel, jit: 0.8, life: [1.2, 2.4], size: [0.055, 0.045], color: PROCHNO, color2: LISC, solid: 0.95, curl: 1.6, grav: 0.35, drag: 0.7, spin: 5 });

// ------------------------------------------------------------------ Szum lasu
/** Cień gałęzi rzucony przez księżyc, którego w pokoju nie ma. uP.x: przesunięcie, uP.y: wiatr, uP.z: skala, uP.w: krycie cienia. uQ.xy: rozmiar w metrach. */
const CIEN = kind({ id: 'cien-galezi', geo: 'quad', decal: true, vert: FLAT, frag: /* glsl */`varying vec2 vQ; varying vec3 vW;
  float galaz(vec2 p, float zi, float wi){ float d = 1e3, s = 1., le = 1e3; p *= rot(.25*sin(zi*7.) + wi*.05); for (int i = 0; i < 8; i++) { float fi = float(i); d = min(d, (seg(p, vec2(0.), vec2(.04*sin(fi*3.+zi), 1.)) - .055*(1.-.05*fi))/s); if (i > 2) { vec2 q = rot(.6*sin(fi*5. + zi))*(p - vec2(.2*sin(fi*5.+zi), .62)); le = min(le, (length(q*vec2(1.7, .86)) - .36)/s); } p.y -= .86; float a = .52 + .22*sin(zi*3.1 + fi*2.3) + wi*(.03 + .022*fi)*sin(fClock*(2.1 + fi*.5) + fi*1.7 + zi); if (p.x < 0.) { p.x = -p.x; a += .26*sin(zi + fi*4.); } p = rot(a)*p; p *= 1.46; s *= 1.46; } return min(d, le); }
  void main(){ vec2 m = vQ*uQ.xy*.5; float cien = 0.; vec2 w = m + .05*uP.y*(vec2(l_noise(vec3(m*1.2, fClock*1.3)), l_noise(vec3(m*1.2 + 7., fClock*1.1))) - .5);
    for (int i = 0; i < 3; i++) { float fi = float(i), sk = uP.z*(1. - .24*fi), mie = .02 + .055*fi; vec2 p = w; p.x += uP.x*(1. + .35*fi) + fi*1.9; float st = 2.7*sk + .5, id = floor(p.x/st); p.x = (fract(p.x/st) - .5)*st; float od = h1(id*3.7 + fi*11.) > .5 ? 1. : -1.; p.y = p.y*od + uQ.y*.5 + .15; p.x += .3*(h1(id + fi*5.) - .5); float d = galaz(p/sk, id*1.7 + fi*4. + uS*20., uP.y)*sk; cien = max(cien, smoothstep(mie, -mie*.7, d)*(1. - .24*fi)); }
    float br = smoothstep(1., .7, abs(vQ.x))*smoothstep(1., .82, abs(vQ.y)), n = l_noise(vec3(m*.7 + uP.x*.2, fClock*.3)); float k = uA*br*(.55 + .45*smoothstep(.2, .6, n)); if (k < .004) discard; float swiatlo = (1. - cien)*smoothstep(.34, .8, n + .22*l_noise(vec3(m*2.6 - uP.x*.3, fClock*.5)));
    gl_FragColor = vec4(uC*swiatlo*.10*k, cien*uP.w*k); }` });
function rustle(c: FxCall) {
  const f = c.flux, b0 = c.room.box, side = b0.x1 - c.from.x > c.from.x - b0.x0 ? 1 : -1, T = 3.1; gather(c, bone(c, 'antL2')(), { n: 14, r: 1.1, t: 0.28 });
  spread(c, 6.5, (r, d, i) => {
    const b = r.box, w = wide(r), h = b.y1 - b.y0, x = (b.x0 + b.x1) / 2, s = i ? Math.sign(mid(r).x - c.from.x) || side : side, k = i ? 0.8 : 1, wiatr = (t: number) => env(t, 0.35, 1.3, 1.1);
    mood(c, r, { lamp: 0.5 * k, gloom: 0.3 * k, in: 0.35, hold: 1.4, out: 1.1, delay: d, pulse: t => 0.82 + 0.18 * Math.sin(t * 5.1 + i) });
    const krok = (z: { u: { uP: { value: { x: number; y: number } } } }, t: number) => { z.u.uP.value.x = -s * (0.4 + 1.25 * t + 0.35 * Math.sin(t * 2.3)); z.u.uP.value.y = 0.4 + 2.2 * wiatr(t); };
    show(c, CIEN, { at: V(x, (b.y0 + b.y1) / 2, b.z0 + 0.03), size: [w, h, 1], ttl: T, delay: 0.12 + d, fade: [0.4, 1], color: KSIEZYC, power: k, seed: 0.2 + i * 0.13, p: [0, 1, 1.05, 0.8], q: [w, h], order: 1, each: (z, _k, t) => krok(z, t) });
    show(c, CIEN, { at: V(x, b.y0 + 0.025, b.z0 / 2), rot: [-Math.PI / 2, 0, 0], size: [w, -b.z0, 1], ttl: T, delay: 0.12 + d, fade: [0.4, 1], color: KSIEZYC, power: 0.85 * k, seed: 0.5 + i * 0.13, p: [0, 1, 1.35, 0.72], q: [w, -b.z0], order: 1, each: (z, _k, t) => krok(z, t) });
    f.after(0.3 + d, () => { const n = i ? 7 : 24, p0 = (): ReturnType<typeof V> => V(s > 0 ? b.x0 + rnd(0, w * 0.4) : b.x1 - rnd(0, w * 0.4), b.y0 + rnd(0.5, 2.7), rnd(-3.7, -0.4)), list = Array.from({ length: n }, () => thing(p0(), { size: rnd(0.75, 1.25), from: rnd(0, 0.7), vel: V(s * rnd(1.4, 3), rnd(-0.2, 0.7), rnd(-0.3, 0.5)), tag: rnd(0, 6.28) }));
      things(c, r.cell, lisc(), { vertexColors: true, side: 2, rough: 0.85 }, list, 3.4, { shadow: false, each: (q, t, dt) => { if (q.rest) return; const g = wiatr(t + 0.2); q.vel.x += (s * (0.3 + 2.1 * g) - q.vel.x) * 1.6 * dt; q.vel.y += (-0.75 + 0.9 * g * Math.sin(t * 4.3 + q.tag) - q.vel.y) * 2.2 * dt; q.vel.z += (0.8 * Math.cos(t * 3.1 + q.tag * 2) - q.vel.z) * 1.4 * dt; q.pos.addScaledVector(q.vel, dt); q.rot.addScaledVector(q.spin, dt * (0.3 + 0.7 * g)); if (q.pos.x < b.x0 + 0.1 || q.pos.x > b.x1 - 0.1) { q.pos.x = clamp(q.pos.x, b.x0 + 0.1, b.x1 - 0.1); q.vel.x *= -0.3; } q.pos.z = clamp(q.pos.z, b.z0 + 0.1, -0.1); if (q.pos.y < b.y0 + 0.03) { q.pos.y = b.y0 + 0.03; q.rot.set(-1.45, q.rot.y, 0.1); q.rest = true; } } });
      wieje(c, V(s > 0 ? b.x0 + 0.7 : b.x1 - 0.7, b.y0 + 1.6, -1.8), i ? 6 : 12, V(s * 2.6, 0.2, 0.3), 0.9); shove(c, r, 0.22 * k, V(s > 0 ? b.x0 : b.x1, b.y0 + 1, -2), 0, 7);
      f.burst({ kind: 'dot', n: i ? 10 : 26, at: V(x, b.y0 + 1.5, -1.9), spread: V(w * 0.45, 1.1, 1.4), vel: V(s * 0.9, 0.05, 0), jit: 0.3, life: [1.4, 3], size: [0.016, 0.006], color: c.color, color2: c.color2, power: 1.3, solid: 0, curl: 0.9 }); });
  });
}

// ------------------------------------------------------------------ Korzenie
/** Pęknięcie podłogi biegnące od dłoni do stóp. uP.x: jak daleko doszło 0..1, uP.y: rozwarcie, uP.z: żar, uQ.x: długość w metrach. */
const PEKA = kind({ id: 'peknieta-podloga', geo: 'quad', decal: true, vert: FLAT, frag: /* glsl */`varying vec2 vQ; varying vec3 vW; void main(){ float u = vQ.x*.5 + .5, x = u*uQ.x, y = vQ.y*.42, sk = (l_noise(vec3(x*2.3, uS*30., 0.)) - .5)*.34 + (floor(l_noise(vec3(x*7., uS*30., 5.))*4.)/4. - .4)*.1; sk *= smoothstep(0., .12, u)*smoothstep(1., .9, u); float idz = smoothstep(uP.x, uP.x - .1, u); if (idz <= 0.) discard;
    float sze = uP.y*(.012 + .05*l_noise(vec3(x*5., 3., uS*9.)))*idz*(.4 + .6*smoothstep(0., .1, u)), d = abs(y - sk) - sze; float bx = fract(x*2.1 + uS*5.) - .5, bi = floor(x*2.1 + uS*5.), kie = h1(bi) > .5 ? 1. : -1., by = (y - sk)*kie, od = abs(bx*.48 - by*.55 + .02*sin(by*60.)) - .009*uP.y*smoothstep(.26, 0., by); if (by > 0. && by < .26) d = min(d, od);
    float dziura = smoothstep(.006, -.004, d), brz = smoothstep(.05, .0, d)*(1. - dziura), zar = exp(-max(d, 0.)*24.)*uP.z*(.6 + .4*sin(x*6. - fClock*9.)); float k = uA; vec3 col = uC*(zar*.34 + dziura*uP.z*(.35 + .6*l_noise(vec3(vW.xz*9., fClock*2.)))) + vec3(.16,.13,.10)*brz*.35; if ((dziura + brz + zar)*k < .01) discard; gl_FragColor = vec4(col*k, clamp(dziura*.96 + brz*.3, 0., 1.)*k); }` });
/** Rośliny jednej mocy: wspólny zegar, sprzątanie i materiał na komórkę światła. */
class Zagon {
  readonly u: Wzrost; private m = new Map<Cell, MeshStandardMaterial>(); readonly im: InstancedMesh[] = []; private c: FxCall;
  constructor(c: FxCall, ksiezyc = 0) { this.c = c; this.u = wzrost(c.color, ksiezyc); }
  sadz(n: Gatunek, r: Room3, l: readonly Sadzonka[]) { if (!l.length) return; let m = this.m.get(r.cell); if (!m) this.m.set(r.cell, (m = zywe(r.cell, this.u))); const i = sadz(n, m, l); this.im.push(i); this.c.flux.obj.add(i); }
  koniec() { for (const i of this.im) { i.removeFromParent(); i.geometry.dispose(); i.dispose(); } for (const m of this.m.values()) m.dispose(); }
}
function roots(c: FxCall) {
  const f = c.flux, r = c.room, b = r.box, HIT = 0.4, TRZYMA = 9.6, reka = bone(c, 'handP'), z = new Zagon(c), ludzie = folk(c, r); let skad = c.from.clone().setY(b.y0 + 0.02);
  mood(c, r, { lamp: 0.45, gloom: 0.35, in: 0.35, hold: 1.3, out: 1 }); const cele = ludzie.length ? ludzie.map(v => v.feet().clone()) : [prey(c).feet().clone()];
  f.burst({ kind: 'smoke', n: 8, at: V((b.x0 + b.x1) / 2, b.y0 + 0.05, -1.6), spread: V(wide(r) * 0.4, 0.02, 1), vel: V(0, 0.25, 0), jit: 0.1, life: [0.6, 1.1], size: [0.06, 0.3], color: '#77664e', color2: '#2c241a', solid: 0.4, power: 0.4 });
  const start = () => {
    skad = reka().clone().setY(b.y0 + 0.02); boom(c, skad.clone().setY(b.y0 + 0.4), 3.4, 0.5); f.jolt(0.42); f.light(skad.clone().setY(b.y0 + 0.5), c.color, 9, 6, 0.9); grudy(c, skad, 26, 1.3); veins(c, r, skad, { r: 3.4, k: 0.16, hold: 0.5, out: 1 }); shove(c, r, 0.5, skad);
    const oploty: Sadzonka[] = [], luki: Sadzonka[] = []; cele.forEach((p, i) => {
      const dx = p.x - skad.x, dz = p.z - skad.z, L = Math.max(0.6, Math.hypot(dx, dz)), kat = Math.atan2(-dz, dx), czas = clamp(L / 9, 0.12, 0.6);
      show(c, PEKA, { at: V((skad.x + p.x) / 2, b.y0 + 0.022, (skad.z + p.z) / 2), rot: [-Math.PI / 2, 0, kat], size: [L, 0.84, 1], ttl: 3.4, fade: [0.02, 0.9], q: [L], seed: 0.13 + i * 0.21, order: 1, each: (s, _k, t) => { s.u.uP.value.set(ease(0, czas, t) * 1.1, ease(0, czas + 0.1, t), env(t, 0.08, 0.55, 1), 0); } });
      const n = Math.max(1, Math.min(4, Math.floor(L / 0.85))); for (let j = 0; j < n; j++) { const t = (j + 0.6) / (n + 0.35), x = skad.x + dx * t + rnd(-0.12, 0.12), y = skad.z + dz * t + rnd(-0.12, 0.12), od = czas * t; luki.push({ x: clamp(x, b.x0 + 0.5, b.x1 - 0.5), y: b.y0, z: Math.min(-0.35, y), obrot: kat + rnd(-0.5, 0.5), skala: rnd(0.7, 1.15), od, dl: 0.34, cof: 0.1 + 0.3 * rnd() }); f.after(od, () => grudy(c, V(x, b.y0 + 0.04, y), 9, 1)); }
      oploty.push({ x: p.x, y: b.y0, z: p.z, obrot: rnd(0, 6.28), skala: 1, od: czas, dl: 0.6, cof: 0.55 }); f.after(czas, () => { const q = V(p.x, b.y0 + 0.05, p.z); grudy(c, q, 20, 1.2); ring(c, q.clone().setY(b.y0 + 0.03), 0.9, { ttl: 0.6, power: 0.8, solid: 0 }); f.jolt(0.2); });
      f.after(czas + 0.28, () => f.burst({ kind: 'spark', n: 12, at: V(p.x, b.y0 + 0.5, p.z), spread: V(0.24, 0.4, 0.2), out: 0.5, jit: 0.3, life: [0.3, 0.8], size: [0.018, 0.005], color: c.color2, color2: c.color, power: 1.6, curl: 0.8 }));
    });
    const deski = cele.slice(0, 4).flatMap(p => [0, 1].map(() => thing(V(p.x + rnd(-0.4, 0.4), b.y0 + 0.06, p.z + rnd(-0.1, 0.35)), { size: rnd(0.4, 0.62), from: 0.18 + rnd(0, 0.2), vel: V(rnd(-1, 1), rnd(2, 3.4), rnd(-0.2, 0.7)) }))); things(c, r.cell, items.plank(), { vertexColors: true, rough: 0.9 }, deski, 3, { floor: b.y0 });
    // kto się wyrwie i odejdzie, ma korzenie za sobą: oplot więdnie, a z podłogi co pół metra wyskakuje następny i łapie za kostki
    const GONI = 7, goni: Sadzonka[] = ludzie.flatMap(() => Array.from({ length: GONI }, (): Sadzonka => ({ x: 0, y: b.y0 - 5, z: 0, od: 1e4, dl: 0.3, cof: rnd(0, 0.4) }))), slad = cele.map(p => ({ p: p.clone(), n: 0, uciekl: false, krok: 0.5 }));
    z.sadz('luk', r, luki); z.sadz('oplot', r, oploty); const opl = z.im[z.im.length - 1]; z.sadz('luk', r, goni); const gon = z.im[z.im.length - 1], ust = new Object3D();
    const lap = (i: number, p: ReturnType<typeof V>, G: number) => { const s = slad[i], j = i * GONI + (s.n++ % GONI), a = gon.geometry.getAttribute('aI') as BufferAttribute; ust.position.set(p.x + rnd(-0.08, 0.08), b.y0 - 0.02, p.z + rnd(-0.16, 0.12)); ust.rotation.set(0, rnd(0, 6.28), rnd(-0.15, 0.15)); ust.scale.set(rnd(0.4, 0.8), rnd(0.45, 1.05), rnd(0.5, 0.9)); s.krok = rnd(0.35, 0.8); ust.updateMatrix(); gon.setMatrixAt(j, ust.matrix); gon.instanceMatrix.needsUpdate = true; a.setX(j, G); a.needsUpdate = true; grudy(c, V(p.x, b.y0 + 0.04, p.z), 7, 0.8); s.p.copy(p); };
    f.loop(TRZYMA, (dt, _k, t) => {
      const G = z.u.uG.value; G.x += dt; G.y = ease(TRZYMA - 1.5, TRZYMA - 0.1, t); G.z = 1.2 * (1 - 0.6 * ease(1, 2, t)); G.w = 0.5 + 0.5 * Math.sin(t * 2.4);
      ludzie.forEach((v, i) => { const p = v.feet(), s = slad[i], o = Math.hypot(p.x - s.p.x, p.z - s.p.z); if (Math.abs(p.y - b.y0) > 0.4 || t > TRZYMA - 1.6 || p.x < b.x0 || p.x > b.x1) return; if (!s.uciekl) { if (o < 0.26 || t < 1) return; s.uciekl = true; const a = opl.geometry.getAttribute('aI') as BufferAttribute; a.setX(i, G.x + 1.1); a.setY(i, -1 / 1.1); a.needsUpdate = true; lap(i, p, G.x); } else if (o > s.krok) lap(i, p, G.x); });
    }, () => { z.koniec(); });
    f.after(TRZYMA - 1.4, () => { for (const p of cele) f.burst({ kind: 'smoke', n: 5, at: V(p.x, b.y0 + 0.2, p.z), spread: 0.3, vel: V(0, 0.2, 0), jit: 0.15, life: [0.8, 1.5], size: [0.08, 0.4], color: '#77664e', color2: '#2c241a', solid: 0.4, power: 0.4 }); });
  }; f.after(HIT, start);
}

// ------------------------------------------------------------------ Las za ścianą (wodzenie i puszcza)
/**
 * Ściana rozmywa się i widać przez nią las: warstwy pni z paralaksą, ścieżka, mgła i światełka. uP.x: jak daleko sięga dziura 0..1, uP.y: dryf (m), uP.z: liczba warstw, uP.w: podłoga.
 * uQ.xy: skąd się rozlewa (współrzędna wzdłuż ściany, wysokość), uQ.z: światełka 0..1, uQ.w: zasięg w metrach.
 */
const SCIEZKI = kind({ id: 'las-za-sciana', geo: 'quad', decal: true, vert: /* glsl */`varying vec3 vW, vT, vN; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; vT = normalize(modelMatrix[0].xyz); vN = normalize(modelMatrix[2].xyz); gl_Position = projectionMatrix*viewMatrix*w; }`, frag: /* glsl */`varying vec3 vW, vT, vN;
  void main(){ vec3 rd = normalize(vW - cameraPosition); float dn = max(.08, abs(dot(rd, vN))); float tu = dot(vW, vT), ty = vW.y - uP.w; float n = l_fbm(vec3(tu*1.3, ty*1.3, uS*9. + fClock*.12)); float m = uP.x*(uQ.w + 1.6) - length(vec2(tu - uQ.x, (ty - uQ.y)*.8)) - (n - .47)*3.2; if (m < 0.) discard; float brzeg = smoothstep(.34, 0., m), wn = smoothstep(0., .3, m);
    float dz = uP.y; vec3 mg = uC*.0055 + vec3(.0070,.0112,.0126); float px = fwidth(tu) + .004;
    /* daleka mgła: najjaśniejsza na horyzoncie i tam, dokąd prowadzi ścieżka; z góry skośne smugi księżyca */
    float pol = exp(-pow((tu - uQ.x)*.62, 2.)), chm = l_noise(vec3(tu*.8 + fClock*.05, ty*1.4, uS*7.)); vec3 hor = mg*(.7 + 1.5*chm) + (vec3(.030,.043,.041) + uC*.008)*pol*(.55 + .7*n);
    vec3 col = mix(hor, mg*.3, smoothstep(-.02, .30, rd.y)) + vec3(.060,.078,.080)*smoothstep(.55, .85, l_noise(vec3((tu + ty*.42)*1.55, uS*31., fClock*.07)))*smoothstep(-.2, 2.2, ty)*(.4 + n);
    /* ziemia: ścieżka wije się w głąb i znika */
    if (rd.y < -.004) { float t = (uP.w - vW.y)/rd.y; vec3 h = vW + rd*t; float gl = abs(dot(h - vW, vN)), hu = dot(h, vT) + dz*.5; float sr = uQ.x + dz*.5 + sin(gl*.75 + uS*40.)*(.25 + gl*.16), sz = .42 + .05*gl, sc = smoothstep(sz, sz*.55, abs(hu - sr) + .16*(l_noise(vec3(hu*3., gl*3., 2.)) - .5)); vec3 zi = mix(vec3(.022,.028,.017)*(.5 + l_noise(vec3(hu*5., gl*5., 1.))), vec3(.21,.205,.165)*(.6 + .5*l_noise(vec3(hu*7., gl*7., 4.))), sc); col = mix(zi*.95, col, 1. - exp(-gl*.16)); }
    float ile = uP.z; for (float i = 4.; i >= 0.; i--) { if (i >= ile) continue; float D = .42*pow(1.95, i), ff = exp(-D*.17); vec3 h = vW + rd*(D/dn); float kie = mod(i, 2.) < .5 ? 1. : -1., u = dot(h, vT) + kie*dz*(.35 + .22*i) + i*7.3 + uS*50., y = h.y - uP.w, s = 1.02 + .26*i, id = floor(u/s), r1 = h1(id*1.73 + i*13.1), r2 = h1(id*2.9 + i*5.7), r3 = h1(id*4.1 + i*3.3); /* przecinka nad ścieżką: tu nie stoi żaden pień */
      float x = (fract(u/s) - .5 - (r1 - .5)*.5)*s + (y - 1.)*(r2 - .5)*.14 + .03*sin(y*2.1 + id*3.), w = (.075 + .10*r3)*(1. + .5*smoothstep(.45, -.05, y)), pp = px*(1. + D*.35), d = abs(x) + .014*(l_noise(vec3(y*5., id, i)) - .5) - w; float kor = smoothstep(1.05, .5, abs(dot(h, vT) - uQ.x - dz*.5 - sin(D*.75 + uS*40.)*(.25 + D*.16))/(1. + .07*D)), jest = step(.16, r2)*(1. - smoothstep(.1, .3, kor));
      float by = y - 1.15 - 1.5*r1 - abs(x)*(.35 + .5*r3) - .05*sin(x*9.), ga = abs(by) - .022*smoothstep(.62, .05, abs(x)), by2 = y - 2.1 - .9*r3 - abs(x)*(.7*r1 + .15), ga2 = abs(by2) - .016*smoothstep(.55, .05, abs(x)); if (abs(x) < .6) d = min(d, min(ga, ga2));
      float tr = smoothstep(pp, -pp, d)*jest; float brz = step(.80, r3), bruz = l_noise(vec3(x*38., y*5., id)); vec3 ko = mix(vec3(.030,.025,.020)*(.35 + 1.*bruz), vec3(.17,.165,.15)*(1. - .8*smoothstep(.62, .7, l_noise(vec3(x*11., y*30., id)))), brz)*(.55 + .6*smoothstep(w, -w, x)); col = mix(col, mix(mg*1.5, ko, ff), tr);
      float pap = .16 + .22*l_noise(vec3(u*2.4, i, 0.)) + .10*abs(fract(u*6.) - .5) , tp = smoothstep(pp*2., -pp*2., y - pap*(1. - .1*i))*step(-.3, y); if (i < 3.) col = mix(col, mix(mg*1.3, vec3(.013,.021,.009)*(.5 + l_noise(vec3(u*16., y*16., i))), ff), tp*(rd.y < 0. ? 1. - kor : 1. - .5*kor)*.9);
      /* mgła między warstwami i błędne światełka */
      col = mix(col, mg*(1.6 + 3.4*l_noise(vec3(u*.7 - fClock*.1, y*1.1, i))), .30*smoothstep(1.9, .1, y)*(1. - .75*kor)); if (i > 0. && uQ.z > .01) for (float j = 0.; j < 2.; j++) { vec2 o = vec2((fract(h1(i*3.1 + j*7.7) + fClock*(.017 + .01*j)*kie) - .5)*uQ.w*1.7 + uQ.x, .8 + .9*h1(j + i*2.) + .16*sin(fClock*1.3 + i*2. + j*4.)); float q = length(vec2(dot(h, vT) - o.x, y - o.y)); float mig = .65 + .35*sin(fClock*(2.3 + j) + i*3.); col += (uC2*smoothstep(.055, .012, q)*1.6 + uC*exp(-q*7.5)*.5)*uQ.z*mig*ff; } }
    float zyl = smoothstep(.5, .0, abs(l_noise(vec3(tu*6., ty*6., uS*9.))*2. - 1.)); vec3 e = mix(uC, uC2, brzeg*brzeg)*brzeg*(.35 + .9*zyl); gl_FragColor = vec4((col*wn + e*.75)*uA, clamp(wn + brzeg*.3, 0., 1.)*uA); }` });
/** Odciski butów, które chodzą w kółko. uP.x: ile kroków przeszło, uP.y: promień, uP.z: liczba kroków w kole, uP.w: kierunek. */
const SLADY = kind({ id: 'slady-w-kolko', geo: 'quad', decal: true, vert: FLAT, frag: /* glsl */`varying vec2 vQ; varying vec3 vW; void main(){ vec2 p = vQ*uQ.xy*.5; float a = atan(p.y, p.x)*uP.w/6.28319 + .5, r = length(p*vec2(1., 1.25)), k = floor(a*uP.z), fa = (fract(a*uP.z) - .5)/uP.z*6.28319*uP.y, st = mod(k, 2.) < .5 ? 1. : -1., y = r - uP.y - st*.085; vec2 q = vec2(fa, y); float bu = min(length((q - vec2(.045, 0.))*vec2(1., 1.75)) - .088, length((q + vec2(.095, 0.))*vec2(1., 1.25)) - .045); float ob = floor(uP.x/uP.z), wiek = uP.x - k - ob*uP.z; if (wiek < 0.) wiek += uP.z; if (uP.x < k) discard; float w = exp(-wiek*.16)*smoothstep(0., .4, wiek + .01); float a_ = smoothstep(.014, -.01, bu)*w*uA*(.6 + .5*l_noise(vec3(vW.xz*40., 1.))); float gl = exp(-max(bu, 0.)*26.)*w*uA*.25; if (a_ + gl < .004) discard; gl_FragColor = vec4(mix(uC, uC2, .3)*(a_*.95 + gl*1.4), a_*.3); }` });
/** Rozmywa trzy ściany pokoju. T: ile trwa, d: opóźnienie, warstwy: jak głęboki las. */
function rozmyj(c: FxCall, r: Room3, d: number, T: number, o: { warstwy: number; swiatla: number; dryf: number; boki: boolean; w?: number; g?: number; ob: (t: number) => number }) {
  const b = r.box, w = wide(r), h = b.y1 - b.y0, y = b.y0 + h / 2, seed = rnd(0.05, 0.95), daj = (at: ReturnType<typeof V>, ry: number, L: number, u: number, v: number, zas: number, kier: number) => show(c, SCIEZKI, { at, rot: [0, ry, 0], size: [L, h, 1], ttl: T, delay: d, fade: [0.03, 0.1], seed: (seed + zas * 0.17) % 1, p: [0, 0, o.warstwy, b.y0], q: [u, v, o.swiatla, zas], order: 1, each: (s, _k, t) => { s.u.uP.value.x = o.ob(t); s.u.uP.value.y = kier * o.dryf * t; } });
  const lewo = c.from.x < (b.x0 + b.x1) / 2; daj(V((b.x0 + b.x1) / 2, y, b.z0 + 0.035), 0, w, lewo ? b.x0 + w * 0.34 : b.x0 + w * 0.66, 1.1, w * 0.72, lewo ? 1 : -1);
  if (o.boki) { daj(V(b.x0 + 0.03, y, b.z0 / 2), Math.PI / 2, -b.z0, 1.35, 1.1, 3.4, -1); daj(V(b.x1 - 0.03, y, b.z0 / 2), -Math.PI / 2, -b.z0, -1.35, 1.1, 3.4, 1); }
}
function astray(c: FxCall) {
  const f = c.flux, T = 4.4; gather(c, bone(c, 'head')(), { n: 26, r: 1.7, t: 0.32 });
  spread(c, 9, (r, d, i) => {
    const b = r.box, w = wide(r), D = 0.26 + d, y = b.y0, drzwi = [V(b.x0 + 0.15, y + 1.1, -1.35), V(b.x1 - 0.15, y + 1.1, -1.35)]; flick(c, r, 0.35, d); mood(c, r, { lamp: 0.62, gloom: 0.4, in: 0.4, hold: 2.2, out: 1.1, delay: d }); f.after(D, () => { for (const [j, p] of drzwi.entries()) { f.burst({ kind: 'smoke', n: 5, at: p, spread: V(0.1, 0.9, 0.4), vel: V(j ? -0.7 : 0.7, 0.05, 0.1), jit: 0.2, life: [1.2, 2.4], size: [0.2, 0.9], color: MGLA, color2: '#121c17', solid: 0.42, power: 0.45, curl: 0.4 }); f.light(p, c.color, 3.2, 4, 1.1); } f.jolt(0.12); boom(c, mid(r), 2.6, 0.2, 0.9); });
    rozmyj(c, r, D, T, { warstwy: 5, swiatla: 1, dryf: c.calm ? 0.08 : 0.42, boki: true, ob: t => 1.15 * ease(0, 0.95, t) * (1 - ease(2.9, T - 0.05, t)) + 0.02 * Math.sin(t * 2.1) });
    if (!i) { const m = floorAt(r, clamp(prey(c).feet().x, b.x0 + 1.2, b.x1 - 1.2), -1.45, 0.024); show(c, SLADY, { at: m, rot: [-Math.PI / 2, 0, 0], size: [2.6, 2.4, 1], ttl: 4, delay: 0.5 + d, fade: [0.1, 0.9], p: [0, 0.82, 12, 1], q: [2.6, 2.4], order: 1, each: (s, _k, t) => { s.u.uP.value.x = t * 7.5; } }); }
    // błędne ogniki: każdy idzie w inną stronę niż poprzedni, żaden nie wychodzi
    const n = i ? 2 : 4; for (let j = 0; j < n; j++) { const s = j % 2 ? 1 : -1, z = rnd(-3.2, -0.6), h = rnd(0.9, 2.1), fz = rnd(0, 6), p = V(), x0 = s > 0 ? b.x0 + 0.1 : b.x1 - 0.1, x1 = b.x0 + b.x1 - x0, dl = rnd(2.2, 3); f.after(D + 0.25 + j * 0.22, () => { let t0 = 0; f.loop(dl, dt => { t0 += dt; const k = t0 / dl, tam = k < 0.62 ? k * 1.25 : 0.775 - (k - 0.62) * 1.5; p.set(x0 + (x1 - x0) * clamp(tam, 0.02, 0.98), y + h + 0.2 * Math.sin(t0 * 2.3 + fz), z + 0.5 * Math.sin(t0 * 1.7 + fz)); }); p.set(x0, y + h, z); let co = 0; f.loop(dl, dt => { co += dt; if (co > 0.045) { co = 0; f.burst({ kind: 'dot', n: 1, at: p, spread: 0.015, jit: 0.05, life: [0.35, 0.9], size: [0.05, 0.008], color: c.color2, color2: c.color, power: 2.2, solid: 0, curl: 0.3 }); } }); f.trail(() => p, dl, { color: c.color, color2: c.color2, width: 0.02, power: 1.1, len: 0.22, wild: 0.15, solid: 0 }); f.light(() => p, c.color, 2.6, 3.2, dl, k => Math.sin(Math.PI * k)); }); }
    f.after(D + 0.3, () => f.burst({ kind: 'dot', n: 22, at: mid(r), spread: V(w * 0.45, 1, 1.5), vel: V(0, 0.08, 0), jit: 0.2, life: [1.8, 3.4], size: [0.016, 0.006], color: c.color, color2: c.color2, power: 1.2, solid: 0, curl: 0.8 }));
  });
}

// ------------------------------------------------------------------ Puszcza wraca
/** Pary oczu w głębi lasu. uB: pudło pokoju, uP.x: otwarcie 0..1, uP.y: ile par (0..1 z puli), uV[0]: na kogo patrzą. */
const OCZY = kind({ id: 'oczy-puszczy', geo: 'flock', bare: true, vert: /* glsl */`attribute vec4 aI; varying vec2 vQ; varying vec4 vI; varying vec2 vL; void main(){ vQ = position.xy; vI = aI; if (aI.x > uP.y) { gl_Position = vec4(2., 2., 2., 1.); return; } vec3 c = (modelMatrix*vec4(0., 0., 0., 1.)).xyz + (vec3(aI.y, pow(aI.z, 1.25), aI.w) - vec3(.5, .47, .5))*uB; float s = mix(.06, .16, fract(aI.y*37.7)*fract(aI.w*19.3)); vec4 mv = viewMatrix*vec4(c, 1.); vec3 k = (viewMatrix*vec4(uV[0].xyz, 1.)).xyz - mv.xyz; vL = k.xy/max(.6, length(k)); mv.xy += position.xy*vec2(1.9, 1.)*s; gl_Position = projectionMatrix*mv; }`, frag: /* glsl */`varying vec2 vQ; varying vec4 vI; varying vec2 vL; void main(){ float r = fract(vI.y*91.7 + vI.z*13.3), r2 = fract(vI.w*57.1), prog = r*.62, o = smoothstep(prog, prog + .16, uP.x), mr = fract(fClock*(.16 + .2*r2) + r*7.); o *= 1. - smoothstep(.05, .0, abs(mr - .5))*step(uP.x, .999); if (o < .03) discard; vec2 e = vec2(abs(vQ.x)*1.9 - .92, vQ.y); e.y += e.x*(r2 - .35)*.5; float kr = mix(.62, .3, r2); vec2 q = e/vec2(.52, kr*o); float mi = dot(q, q), li = smoothstep(1.05, .72, mi); vec2 z = e - vL*vec2(.17, .12); float zr = r2 > .55 ? length(z*vec2(4.6, 1.5)) : length(z*2.6); float ir = li*(1. - smoothstep(.5, .34, zr)*.96); float hal = exp(-dot(e, e)*3.6)*.07*o; float k = uA*l_soft(.12); vec3 c = mix(uC, uC2, smoothstep(.9, .1, mi)*.7*r)*(ir*1.3 + hal*.7); if (max(c.g, li)*k < .006) discard; gl_FragColor = vec4(c*k, li*k*.55); }` });
/** Mgła przy ziemi w jednym pokoju: jedna karta, świat w metrach. uP.x: wysokość, uP.y: podłoga. */
const OPAR = kind({ id: 'opar-puszczy', geo: 'quad', vert: FLAT, frag: /* glsl */`varying vec2 vQ; varying vec3 vW; void main(){ float y = vW.y - uP.y, n = l_fbm(vec3(vW.x*.9 - fClock*.13, y*1.5 - fClock*.06, vW.z + fClock*.11)), n2 = l_noise(vec3(vW.x*2.7 + fClock*.2, y*3.4, fClock*.23)); float top = uP.x*(.35 + 1.1*n), a = smoothstep(top, 0., y)*smoothstep(.22, .62, n + .18*n2)*smoothstep(1., .86, abs(vQ.x))*uA*l_soft(.55); if (a < .004) discard; vec3 c = uC2*(.10 + .30*n2) + uC*.05*n*smoothstep(.9, .0, y); gl_FragColor = vec4(c*a, a*.5); }` });
function forest(c: FxCall) {
  const f = c.flux, T = 4.4, COF = 2.85, z = new Zagon(c, 1), zegar = z.u.uG.value, serce = bone(c, 'serce'), pokoi = c.rooms.length; let zyje = true; gather(c, serce(), { n: 44, r: 2.6, t: 0.34, size: 0.034 }); f.jolt(0.12);
  f.after(0.36, () => { const p = serce().clone(); boom(c, p, 6, 0.8, 1); f.jolt(0.65); f.bang(0.06, c.color); f.light(p, c.color, 22, 10, 1.4); });
  spread(c, 14, (r, d, i) => {
    const b = r.box, w = wide(r), h = b.y1 - b.y0, WYS = (h + 0.3) / 3.4, D = 0.34 + d, x = () => rnd(b.x0 + 0.35, b.x1 - 0.35), blisko = i < 4, sos: Sadzonka[] = [], brz: Sadzonka[] = [], runo: Sadzonka[] = [], kon: Sadzonka[] = [], omin = (q: number) => (i || Math.abs(q - c.from.x) > 1.15 ? q : c.from.x + (q > c.from.x ? 1.15 : -1.15) * (1 + rnd(0, 0.3)));
    mood(c, r, { lamp: 0.42, gloom: 0.18, in: 0.35, hold: 2.3, out: 1.2, delay: d }); veins(c, r, i ? V(mid(r).x, b.y0, -2.4) : c.from, { r: w * 0.8 + 1.5, k: 0.1, delay: D, in: 0.3, hold: 0.3, out: 0.7 });
    const n = Math.max(4, Math.round(w / 0.82)); for (let j = 0; j < n; j++) { const q = { x: omin(clamp(b.x0 + ((j + 0.5) / n) * w + rnd(-0.3, 0.3), b.x0 + 0.25, b.x1 - 0.25)), y: b.y0, z: j % 2 ? rnd(-4.05, -3.7) : rnd(-3.5, -2.9), obrot: rnd(0, 6.28), skala: rnd(0.95, 1.6), wys: WYS, pochyl: rnd(-0.05, 0.05), od: D + rnd(0, 0.35), dl: rnd(0.5, 0.85), cof: 2 + rnd() }; (rnd() < 0.55 ? sos : brz).push(q); }
    // dwa pnie z przodu, przy samych ścianach: kadrują pokój, nikogo nie zasłaniają
    for (const s of [0, 1]) (s ? sos : brz).push({ x: s ? b.x1 - 0.16 : b.x0 + 0.16, y: b.y0, z: rnd(-0.6, -0.3), obrot: rnd(0, 6.28), skala: rnd(0.8, 1.1), wys: WYS, od: D + rnd(0.1, 0.4), dl: 0.7 });
    const m = Math.max(4, Math.round(w * 1.15)); for (let j = 0; j < m; j++) runo.push({ x: clamp(b.x0 + ((j + 0.5) / m) * w + rnd(-0.3, 0.3), b.x0 + 0.25, b.x1 - 0.25), y: b.y0, z: j % 3 ? rnd(-3.9, -2.3) : rnd(-0.5, -0.22), obrot: rnd(0, 6.28), skala: j % 3 ? rnd(1.15, 1.9) : rnd(0.5, 0.8), od: D + 0.12 + rnd(0, 0.5), dl: rnd(0.4, 0.75) });
    for (let j = 0; j < Math.max(2, Math.round(w / 2.2)); j++) kon.push({ x: x(), y: b.y1, z: rnd(-3.7, -1.2), obrot: rnd(-0.6, 0.6) + (j % 2 ? Math.PI * 0.95 : 0), skala: rnd(0.8, 1.25), od: D + 0.2 + rnd(0, 0.4), dl: rnd(0.55, 0.9) });
    f.after(Math.max(0, D - 0.04), () => { if (!zyje) return; z.sadz('sosna', r, sos); z.sadz('brzoza', r, brz); z.sadz('runo', r, runo); z.sadz('konar', r, kon); shove(c, r, 0.55, i ? mid(r) : c.from); });
    rozmyj(c, r, D + 0.1, T - 0.5, { warstwy: pokoi > 8 ? 3 : 4, swiatla: 0, dryf: 0.05, boki: blisko && pokoi < 9, ob: t => 1.15 * ease(0, 0.8, t) * (1 - ease(COF - 0.1, T - 0.62, t)) });
    show(c, OPAR, { at: V(mid(r).x, b.y0 + 0.95, -0.75), size: [w, 1.9, 1], ttl: T - 0.2, delay: D, fade: [0.5, 1], color2: MGLA, p: [1.05, b.y0], order: 2 });
    const oczy = Math.min(1, (10 + w * 3.2) / 320), kto = folk(c, r)[0], pat = kto ? () => kto.head() : () => V(mid(r).x, b.y0 + 1.6, 1.5); show(c, OCZY, { at: V(mid(r).x, b.y0 + h * 0.5, -3.1), box: [w - 0.4, h - 0.5, 1.9], ttl: COF, delay: D + 0.35, fade: [0.05, 0.12], p: [0, oczy], order: 3, seed: rnd(), each: (s, _k, t) => { s.u.uP.value.x = 0.999 * ease(0.1, 1.25, t) * (1 - ease(2.02 + d * 0.15, 2.2 + d * 0.15, t)); const q = pat(); s.u.uV.value[0].set(q.x, q.y, q.z, 0); } });
    f.after(D, () => { const q = V(mid(r).x, b.y0 + 0.05, -1.9); f.burst({ kind: 'shard', n: blisko ? 16 : 7, at: q, spread: V(w * 0.42, 0.02, 1.7), vel: V(0, 2.3, 0.2), jit: 0.7, life: [0.5, 1], size: [0.034, 0.024], color: ZIEMIA, color2: '#1c140d', solid: 1, grav: 7, spin: 6, power: 0.8 }); f.burst({ kind: 'dot', n: blisko ? 26 : 12, at: q, spread: V(w * 0.45, 0.4, 1.6), vel: V(0, 0.75, 0), jit: 0.4, life: [1.5, 3.2], size: [0.019, 0.006], color: c.color, color2: c.color2, power: 1.5, solid: 0, curl: 1, drag: 0.5 }); wieje(c, V(mid(r).x, b.y1 - 0.3, -1.8), blisko ? 8 : 4, V(0, -0.5, 0.2), w * 0.4); });
    f.after(D + COF, () => { if (blisko) wieje(c, V(mid(r).x, b.y0 + 1.7, -2.2), 9, V(0, 0.3, -0.7), w * 0.35); });
  });
  f.loop(T + 0.8, (dt, _k, t) => { zegar.x += dt; zegar.y = ease(COF, T + 0.35, t); zegar.z = 1.1 - 0.6 * ease(1, 2, t); }, () => { zyje = false; z.koniec(); });
}

export const leszy: Partial<Record<FxId, (c: FxCall) => void>> = { rustle, roots, astray, forest };
