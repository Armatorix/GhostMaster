import { BufferAttribute, BufferGeometry, Mesh, Vector3, Vector4, type IUniform } from 'three';
import { mat, type Cell } from '../../cell.ts';
import type { Ghost } from '../../spectral.ts';

/** Kręcony sznur między dwoma ruchomymi punktami (układ rodzica): zwis i drżenie liczy shader, więc nic się nie przebudowuje. */
export class Sznur {
  readonly mesh: Mesh; readonly a = new Vector3(); readonly b = new Vector3(); /** x: zwis (m), y: szarpanie wiatru (m), z: promień, w: długość do splotu. */ readonly s: Vector4;
  constructor(cell: Cell, g: Ghost, o: { r?: number; color?: string; sag?: number; wind?: number } = {}) {
    this.s = new Vector4(o.sag ?? 0.08, o.wind ?? 0.02, o.r ?? 0.011, 1); const n = 26, m = 6, pos: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const g = (j / m) * Math.PI * 2; pos.push(Math.cos(g), i / n, Math.sin(g)); if (i < n) { const a = i * m + j, b = i * m + ((j + 1) % m); ix.push(a, a + m, b, b, a + m, b + m); } }
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('normal', new BufferAttribute(new Float32Array(pos), 3)); geo.setIndex(ix);
    const u: Record<string, IUniform> = { rA: { value: this.a }, rB: { value: this.b }, rS: { value: this.s }, rSeed: { value: Math.random() * 30 }, sShow: g.sShow };
    this.mesh = new Mesh(geo, mat(cell, { color: o.color ?? '#7a6a4c', rough: 0.9, grime: 0.3, extra: { key: 'sznur', uniforms: u, vertPars: `uniform vec3 rA, rB; uniform vec4 rS; uniform float rSeed; varying vec3 vRo;
      vec3 r_at(float u){ float k = 4.*u*(1.-u); return mix(rA, rB, u) + vec3(sin(u*8. - lTime*7. + rSeed)*rS.y, -rS.x + cos(u*9. - lTime*6.1 + rSeed)*rS.y, sin(u*7. - lTime*5.3 + rSeed*2.)*rS.y)*k; }`,
      vert: `{ float r_u = position.y; vec3 r_c = r_at(r_u), r_t = normalize(r_at(r_u + .02) - r_at(r_u - .02)), r_n = normalize(cross(r_t, vec3(.13,.21,.97))), r_b = cross(r_t, r_n), r_o = r_n*position.x + r_b*position.z; float r_l = r_u*length(rB - rA); transformed = r_c + r_o*rS.z; objectNormal = r_o; vNormal = normalize(normalMatrix*r_o); vRo = vec3(r_l, atan(position.z, position.x), r_u); }`,
      fragPars: 'varying vec3 vRo; uniform float sShow;', fragColor: 'if (sShow < .3) discard; float r_w = sin(vRo.x*260. + vRo.y*2.); diffuseColor.rgb *= .62 + .45*smoothstep(-.7, .6, r_w) + .2*(l_noise(vec3(vRo.x*90., vRo.y, 1.)) - .5);' } })); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
}
