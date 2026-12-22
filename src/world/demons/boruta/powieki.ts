import { BufferAttribute, BufferGeometry, SkinnedMesh, Vector3, type MeshStandardMaterial, type WebGLProgramParametersWithUniforms } from 'three';
import { EYE, EYE_R } from '../../../sculpt/demons/boruta/miary.ts';
import type { DemonRig } from '../base.ts';
import { lin, lin2 } from '../plachta.ts';

/** Powieki: cztery czasze na kościach powG i powD. Ostry brzeg, którego siatka z gliny by nie oddała, i mruganie, a czasem oczko puszczone do gościa. */
export function powieki(d: DemonRig): SkinnedMesh {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], aux: number[] = [], bi: number[] = [], ix: number[] = [], names = d.rig.skeleton.bones.map(b => b.name), NU = 22, SKORA = lin('#8a5a45'), CIEN = lin('#4a2420'), BRZEG = lin('#c08a6a'), P = new Vector3();
  for (const s of [1, -1]) for (const up of [1, -1]) {
    // przekrój: od bieguna do równika, potem zawinięty brzeg do środka
    const bone = names.indexOf(`pow${up > 0 ? 'G' : 'D'}${s > 0 ? 'L' : 'P'}`), o = pos.length / 3, prof: [number, number, number][] = [[0.12, 1.1, 0], [0.45, 1.115, 0], [0.8, 1.125, 0.1], [1.1, 1.13, 0.3], [1.34, 1.135, 0.7], [1.48, 1.155, 1], [1.56, 1.14, 1], [1.585, 1.08, 0.2], [1.57, 1.0, 0]];
    prof.forEach(([th, r], j) => { for (let i = 0; i <= NU; i++) { const a = (i / NU) * Math.PI * 2, wr = 1 + 0.018 * Math.sin(th * 26 + Math.sin(a * 2) * 1.5) * (j < 4 ? 1 : 0); P.set(Math.sin(th) * Math.sin(a), Math.cos(th) * up, Math.sin(th) * Math.cos(a)); pos.push(EYE[0] * s + P.x * EYE_R * r * wr, EYE[1] + P.y * EYE_R * r * wr, EYE[2] + P.z * EYE_R * r * wr); if (j > 6) P.set(0, -up, 0.3).normalize(); nor.push(P.x, P.y, P.z); const c = j > 6 ? CIEN : lin2(lin2(SKORA, CIEN, 0.55 * (1 - th / 1.5) + (up < 0 ? 0.15 : 0.1)), BRZEG, prof[j][2] * 0.45); col.push(...c); aux.push(j > 6 ? 0.35 : 0.9, 0, 0.5, 0); bi.push(bone, 0, 0, 0); } });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < NU; i++) { const a = o + j * (NU + 1) + i, b = a + NU + 1; if (up > 0) ix.push(a, b, a + 1, a + 1, b, b + 1); else ix.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const n = pos.length / 3, g = new BufferGeometry(), put = (k: string, a: number[] | Float32Array, q: number) => g.setAttribute(k, new BufferAttribute(new Float32Array(a), q)); put('position', pos, 3); put('normal', nor, 3); put('color', col, 3); put('aux', aux, 4); put('flap', new Float32Array(n), 1); put('slot', new Float32Array(n).fill(1), 1); put('skinWeight', bi.map((_, i) => (i % 4 ? 0 : 1)), 4); g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(bi), 4)); g.setIndex(ix);
  const m = new SkinnedMesh(g, d.built.meshes.find(q => q.name === 'glowa')!.material); m.name = 'powieki'; m.bind(d.rig.skeleton, d.built.obj.matrixWorld); m.frustumCulled = false; m.receiveShadow = true; d.built.obj.add(m); return m;
}
/** Oczy jak dwa dukaty: perełkowy otok, napis w kole i kozia źrenica w miejscu herbu. */
export function monety(d: DemonRig) {
  for (const e of d.built.eyes) { const m = e.mesh.material as MeshStandardMaterial, old = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (s: WebGLProgramParametersWithUniforms, r) => { old.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('vec3 l_c = eWhite', /* glsl */`{ float r = l_r, an = l_an/6.2832; l_pu = smoothstep(1., .86, pow(pow(abs(l_q.x)/.56, 2.2) + pow(abs(l_q.y)/(.2 + .16*eWide), 1.7), .5));
        float bead = smoothstep(.5, .2, length(vec2(fract(an*26.) - .5, (r - .88)*5.2))), ring = smoothstep(.028, .008, abs(r - .765)); float k = floor(an*20.), f = fract(an*20.); float lit = step(.16, f)*step(f, .84)*smoothstep(.12, .09, abs(r - .645))*step(.42, l_noise(vec3(k*3.7, floor(f*4.)*1.9, floor(r*22.)*2.3))); float ray = .5 + .5*sin(an*6.2832*16. + r*5.); float in_ = smoothstep(.54, .5, r); l_fib = mix(.4, .72 + .4*ray, in_) + .75*bead*smoothstep(.76, .8, r) + .65*ring + .7*lit; l_fib *= .72 + .4*smoothstep(-1., 1., l_q.y*.7 - l_q.x*.4) ; l_fib *= .85 + .3*l_noise(vEp*19.); }
        vec3 l_c = eWhite`); };
    m.customProgramCacheKey = () => `${key}:dukat`; m.needsUpdate = true; }
}
