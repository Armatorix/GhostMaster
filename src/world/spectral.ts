import { Color, DoubleSide, Group, Mesh, SkinnedMesh, SphereGeometry, Vector3, Vector4, type IUniform, type Object3D } from 'three';
import type { Eye } from '../sculpt/clay.ts';
import { mat, type Cell } from './cell.ts';
import { fxMat, toFx } from './fxlayer.ts';
import type { Model, Rig } from './model.ts';

/** Uniformy ciała widmowego. */
export interface Ghost {
  sFlux: IUniform<Color>; sFlux2: IUniform<Color>;
  /** 0 = rozwiany, 1 = w pełni obecny. */ sShow: IUniform<number>;
  /** 0 = spokojny i półprzejrzysty, 1 = pełna moc. */ sPower: IUniform<number>;
  /** Gęstość ciała w spoczynku 0..1. */ sBody: IUniform<number>; sSeed: IUniform<number>;
  /** Wsysanie ciała: xyz to kierunek i zasięg w metrach (w układzie demona, przed obrotem), w = 0..1 jak bardzo ciało jest już wciągnięte. */ sPull: IUniform<Vector4>;
}
export const ghost = (flux: string, flux2: string, body = 0.86): Ghost => ({ sFlux: { value: new Color(flux) }, sFlux2: { value: new Color(flux2) }, sShow: { value: 1 }, sPower: { value: 0 }, sBody: { value: body }, sSeed: { value: Math.random() * 50 }, sPull: { value: new Vector4(0, 1, 0, 0) } });

const PARS = 'uniform vec3 sFlux, sFlux2; uniform float sShow, sPower, sBody, sSeed; uniform vec4 sPull; varying vec3 vBp;';
/** Wciąganie: strzęp po strzępie ciało skręca się, cienieje w nić i ucieka. Liczone po kościach, więc kierunek nie zależy od pozy. */
const PULL = /* glsl */`if (sPull.w > .001) { float l_p = smoothstep(0., 1., clamp(sPull.w*1.75 - l_noise(position*2.4 + sSeed)*.55 - l_noise(position*6.5)*.2, 0., 1.)), l_a = l_p*3.4; vec2 l_z = mat2(cos(l_a), sin(l_a), -sin(l_a), cos(l_a)) * transformed.xz * (1. - .86*l_p); transformed = vec3(l_z.x, mix(transformed.y, .95 + (transformed.y - .95)*.45, l_p), l_z.y) + sPull.xyz*l_p; }`;
/** Rzeźbione ciało: normalne światło sceny plus obwódka fluxu, żyły, rozwiewanie strzępów i zanikanie. */
/** rim: siła obwódki; kępy futra mają małą, bo cienkie włosy łapią ją z każdej strony. */
export const bodyMat = (cell: Cell, g: Ghost, rim = 1) => {
  const m = mat(cell, { sculpted: true, vertexColors: true, grime: 0.18, extra: { key: 'duch', uniforms: { ...(g as unknown as Record<string, IUniform>), sRim: { value: rim } }, vertPars: PARS, fragPars: PARS + ' uniform float sRim;',
    vert: 'vBp = position; { float l_w = aux.w * (.6 + sPower*.8); transformed += l_w * .16 * (l_curl(position*2.2 + vec3(0., -lTime*.8, sSeed)) * .35 + vec3(0., -.25*l_noise(position*4. + lTime), 0.)); }',
    fragColor: /* glsl */`
      float l_cloud = l_fbm(vBp*3.6 + vec3(0., lTime*.55, sSeed)); float l_edge = 0., l_ember = 0.;
      float l_keep = mix(1.05, l_cloud*1.55 - .1, clamp(vAux.w*1.05*(1.-sPower*.35), 0., 1.));
      /* znikanie: podłużne strzępy, brzeg żarzy się dwa razy: szeroko kolorem fluxu, wąsko do białości */
      if (sShow < .995) { float l_diss = l_fbm(vBp*vec3(6.4, 2.7, 6.4) + vec3(0., -lTime*.7, sSeed))*.72 + .17*l_noise(vBp*17.) + .06; float l_gone = l_diss - (sShow*1.16 - .12); if (l_gone > 0.) discard; l_ember = smoothstep(-.17, 0., l_gone); l_edge = smoothstep(-.035, 0., l_gone); }
      diffuseColor.rgb *= 1. - .8*l_ember; diffuseColor.a = clamp(l_keep, 0., 1.) * mix(sBody, 1., sPower); if (diffuseColor.a < .04) discard;`,
    fragEmit: /* glsl */`{ float l_f = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6); float l_v = l_vein(vBp*2.4 + vec3(0., -lTime*.25, sSeed));
      totalEmissiveRadiance += mix(sFlux, sFlux2, l_cloud) * l_f * (.26 + .85*sPower) * sRim + sFlux * l_v * (.03 + .8*sPower) * (1.-vAux.y) * (.3+.7*sRim);
      totalEmissiveRadiance += sFlux * vAux.y * (1.15 + 2.4*sPower) * (.82 + .18*sin(lTime*5.3 + vBp.y*9. + sSeed)); totalEmissiveRadiance += sFlux * l_ember*l_ember * 1.1 + mix(sFlux, sFlux2, .6) * l_edge * 3.4; totalEmissiveRadiance += sFlux * vAux.w * .16 * (1. + sPower); }` } });
  const base = m.onBeforeCompile; m.onBeforeCompile = (q, r) => { base.call(m, q, r); q.vertexShader = q.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>\n${PULL}`); };
  m.alphaToCoverage = true; m.side = DoubleSide; return m;
};
/**
 * Aura: cienka skóra energii tuż nad ciałem, porwana szumem na włókna i języki. Warstwa widmowa.
 * Sama jest niska: wysokie płomienie robi z niej echo fluxu w post.ts, które niesie ten blask prądem w górę.
 */
export const auraMat = (g: Ghost, reach = 0.16) => fxMat({ uniforms: { ...(g as unknown as Record<string, IUniform>), sReach: { value: reach } },
  vert: /* glsl */`#include <common>
    #include <skinning_pars_vertex>
    ${PARS} uniform float sReach; varying vec3 vN, vV; varying float vH; attribute vec4 aux;
    void main(){ vBp = position; vec3 objectNormal = normal;
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      float l_n = l_noise(position*5.2 + vec3(0., -lTime*2.3, sSeed)), l_t = l_noise(position*vec3(9., 3., 9.) + vec3(sSeed, -lTime*3.1, 0.)); l_t = smoothstep(.52, .95, l_t);
      vH = l_t; vec3 transformed = position + normal * sReach * (.1 + (.22 + .3*sPower) * l_n + (.1 + .5*sPower) * l_t);
      #include <skinning_vertex>
      ${PULL}
      vec4 w = modelMatrix * vec4(transformed, 1.); w.y += sReach * (.3 + 1.7*sPower) * l_t * max(0., normalize(mat3(modelMatrix)*objectNormal).y + .35);
      vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * objectNormal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  frag: /* glsl */`${PARS} varying vec3 vN, vV; varying float vH;
    void main(){ float l_d = clamp(dot(normalize(vN), normalize(vV)), 0., 1.); float rim = pow(1.-l_d, 2.1) * smoothstep(0., .3, l_d); vec3 l_p = vBp*vec3(5.5, 2.6, 5.5) + vec3(0., -lTime*1.5, sSeed);
      float l_w = l_noise(l_p*.8 + 11.); float l_r = 1. - abs(l_noise(l_p + l_w*1.7)*2.-1.), l_r2 = 1. - abs(l_noise(l_p*2.3 + l_w*2.6 + 5.)*2.-1.); float l_fib = l_r*l_r*l_r*.75 + pow(l_r2, 5.)*.6; float hole = smoothstep(.36, .66, l_w + .25*vH);
      float going = 1. - smoothstep(.0, .5, abs(sShow-.5)); float a = (rim*(.3 + 1.05*sPower) + .1*sPower*vH) * l_fib * hole * 1.7 * smoothstep(0., .5, sShow) + going * l_fib * (.1 + .5*rim); a *= l_soft(.2); if (a < .002) discard;
      vec3 c = mix(sFlux, sFlux2, clamp(l_fib*l_fib*.5 - .06, 0., 1.)); gl_FragColor = vec4(c * a * 1.35, a * .1); }` });

/** Gałka oczna ze spojrzeniem. `look(p)` kieruje źrenicę na punkt świata, `lid` 0..1 przymyka. */
export class EyeBall {
  readonly mesh: Mesh; readonly def: Eye; readonly u; private v = new Vector3(); private cur = new Vector3(0, 0, 1);
  constructor(cell: Cell, def: Eye, g?: Ghost) {
    const u = this.u = { eDir: { value: new Vector3(...(def.dir ?? [0, 0, 1])).normalize() }, eIris: { value: new Color(def.iris) }, eWhite: { value: new Color(def.white ?? '#d8d2bd') }, eSize: { value: def.irisSize ?? 0.5 }, eGlow: { value: def.glow ?? 0 }, eLid: { value: 0 }, eWide: { value: 0 }, eShow: g?.sShow ?? { value: 1 }, ePower: g?.sPower ?? { value: 0 } };
    const shape = def.pupil ?? 'round', pupil = shape === 'slit' ? 'length(l_q * vec2(3.4 - 1.6*eWide, .82))' : shape === 'goat' ? 'max(abs(l_q.y)*2.6, abs(l_q.x)*.86)' : shape === 'none' ? '9.' : 'length(l_q)*(1.9 + eWide*1.4)';
    const pars = 'uniform vec3 eDir, eIris, eWhite; uniform float eSize, eGlow, eLid, eWide, eShow, ePower; varying vec3 vEp;', m = mat(cell, { rough: 0.12, grime: 0, extra: { key: `oko:${shape}`, uniforms: u as unknown as Record<string, IUniform>, vertPars: 'varying vec3 vEp;', vert: 'vEp = normalize(position);', fragPars: pars,
      fragColor: /* glsl */`if (eShow < .35) discard; vec3 l_ax = normalize(cross(vec3(0.,1.,0.001), eDir)), l_ay = cross(eDir, l_ax); vec2 l_q = vec2(dot(vEp, l_ax), dot(vEp, l_ay)) / eSize; float l_r = length(l_q) + step(dot(vEp, eDir), 0.)*9.; float l_pu = smoothstep(.62, .5, ${pupil}); float l_ir = smoothstep(1., .9, l_r); float l_an = atan(l_q.y, l_q.x);
        float l_fib = .62 + .5*l_noise(vec3(l_an*7., l_r*2., 3.)) ; vec3 l_c = eWhite * (1. - .5*smoothstep(.9, 2.1, l_r)); l_c = mix(l_c, l_c*vec3(.86,.28,.24), .55*smoothstep(.55,.8,l_vein(vEp*3.1))*smoothstep(1.,1.9,l_r)); l_c = mix(l_c, eIris*l_fib*(1.25 - .6*l_r), l_ir); l_c = mix(l_c, eIris*.12, smoothstep(.78,.98,l_r)*l_ir); l_c = mix(l_c, vec3(.004), l_pu*l_ir);
        float l_lidm = step(1. - eLid*2.05, vEp.y) ; diffuseColor.rgb = mix(l_c, eIris*.08, l_lidm);`,
      fragEmit: 'totalEmissiveRadiance += eIris * l_ir * (1.-l_pu) * (1.-l_lidm) * l_fib * eGlow * (1.4 + 2.6*ePower) + eWhite*.03;' } });
    this.def = def; this.mesh = new Mesh(new SphereGeometry(def.r, 28, 20), m); this.mesh.position.set(...def.at);
  }
  /** Kierunek w układzie kości. */
  look(world: Vector3, k = 0.15, max = 0.62) { const d = this.v.copy(world); this.mesh.worldToLocal(d).normalize(); const base = this.def.dir ? this.cur.set(...this.def.dir).normalize() : this.cur.set(0, 0, 1); if (d.dot(base) < 1 - max) d.lerp(base, 1 - max).normalize(); this.u.eDir.value.lerp(d, k).normalize(); }
}

export interface Built { obj: Group; meshes: SkinnedMesh[]; auras: SkinnedMesh[]; eyes: EyeBall[] }
/** Składa model z wypalonych części: ciało, aura, oczy. */
export function buildGhost(model: Model, rig: Rig, cell: Cell, g: Ghost, aura = 0.16): Built {
  const obj = new Group(), body = bodyMat(cell, g), fur = bodyMat(cell, g, 0.12), am = auraMat(g, aura), meshes: SkinnedMesh[] = [], auras: SkinnedMesh[] = [], eyes: EyeBall[] = []; obj.add(rig.root);
  const bind = (m: SkinnedMesh) => { m.bind(rig.skeleton, obj.matrixWorld); m.frustumCulled = false; obj.add(m); return m; };
  for (const p of model.pieces) { const m = bind(new SkinnedMesh(p.geo, p.name.includes(':') ? fur : body)); m.name = p.name; m.castShadow = true; m.receiveShadow = true; meshes.push(m); if (!p.name.includes(':') && !p.name.startsWith('_')) auras.push(toFx(bind(new SkinnedMesh(p.geo, am)))); }
  for (const e of model.eyes) { const b = new EyeBall(cell, e, g), bone = model.bones.find(q => q.name === e.bone)!; b.mesh.position.set(e.at[0] - bone.at[0], e.at[1] - bone.at[1], e.at[2] - bone.at[2]); (rig.bones[e.bone] as Object3D).add(b.mesh); eyes.push(b); }
  return { obj, meshes, auras, eyes };
}
