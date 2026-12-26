// Punhos-fantasma, rastro e aura: três desenhos por instância para todos os Stands juntos.
import * as T from 'three';
import { tubo, bola, juntar, mover } from './geo.js';
const MAXP = 300, MAXA = 260;
export function criarFantasmas(cena, tratar) {
  // braço que nasce do nada e fecha num punho; +x é a frente
  const S = 7, f = [[tubo([[-1.1, 0, 0], [-.5, .01, 0], [-.02, 0, 0]], [.02, .13, .16], S, { tampa: false }), 0], [mover(bola(9), { p: [.13, .01, 0], e: [.18, .14, .18] }), 1], ...[-1.5, -.5, .5, 1.5].map(i => [tubo([[.14, .1, i * .085], [.29, .07, i * .085], [.3, -.04, i * .085], [.16, -.11, i * .085]], [.045, .055, .05, .03], 5), 1]), [tubo([[.05, -.03, .17], [.17, -.03, .2], [.3, -.06, .13]], [.05, .055, .04], 5), 1]];
  const g = juntar(...f.map(q => q[0])), geo = new T.InstancedBufferGeometry(), lado = new Float32Array(f.flatMap(q => Array(q[0].P.length / 3).fill(q[1]))), at = (n, a, s) => geo.setAttribute(n, new T.BufferAttribute(a, s));
  at('position', new Float32Array(g.P), 3); at('normal', new Float32Array(g.N), 3); at('parte', lado, 1); geo.setIndex(g.I); const inst = (geo, n, s, max) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(T.DynamicDrawUsage); geo.setAttribute(n, a); return a; };
  const P = ['ax', 'ay', 'az', 'ap'].map(n => inst(geo, n, 3, MAXP)), cL = inst(geo, 'corL', 4, MAXP), cM = inst(geo, 'corM', 3, MAXP);
  const mat = new T.ShaderMaterial({ side: T.FrontSide, vertexShader: `attribute vec3 ax, ay, az, ap, corM; attribute vec4 corL; attribute float parte; varying vec3 vN, vV, vC; varying float vA, vL; void main() { vL = smoothstep(-.75, .1, position.x); vec3 p = ap + ax * position.x + ay * position.y + az * position.z; vec4 v = viewMatrix * vec4(p, 1.); vN = normalize(mat3(viewMatrix) * (ax * normal.x + ay * normal.y + az * normal.z)); vV = -v.xyz; vC = mix(corM, corL.rgb, parte); vA = corL.a * smoothstep(-1.15, -.1, position.x); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec3 vN, vV, vC; varying float vA, vL; void main() { if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > vA) discard; vec3 n = normalize(vN); float f = 1. - max(0., dot(n, normalize(vV))), l = smoothstep(-.1, .25, dot(n, normalize(vec3(-.4, .75, .5)))); vec3 c = vC * mix(vec3(.42, .36, .5), vec3(1.05), l) * mix(.62, 1., vL); c = mix(c, vC * .10, smoothstep(.55, .66, f)); gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>\n }`.replace(' #include', '\n#include') });
  const mp = new T.Mesh(geo, mat); mp.frustumCulled = false; mp.renderOrder = 3; cena.add(mp);
  // aura e rastro: chamas viradas para a câmera
  const ga = new T.InstancedBufferGeometry(); ga.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); ga.setIndex([0, 1, 2, 0, 2, 3]); const aP = inst(ga, 'ap', 4, MAXA), aC = inst(ga, 'ac', 4, MAXA), aV = inst(ga, 'av', 4, MAXA);
  const ma = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 ap, ac, av; varying vec2 u; varying vec4 c; varying float se; void main() { u = position.xy; c = ac; se = av.w; vec4 v = viewMatrix * vec4(ap.xyz, 1.); vec3 d = mat3(viewMatrix) * av.xyz; float l = length(d.xy); vec2 y = l > .001 ? d.xy / l : vec2(0., 1.); v.xy += (vec2(y.y, -y.x) * position.x + y * position.y * (1.35 + min(2.4, l * 1.6))) * ap.w; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec2 u; varying vec4 c; varying float se; void main() { float y = u.y * .5 + .5, w = mix(.75, .05, y * y) + .13 * sin(y * 9. + se); float d = abs(u.x) / max(.02, w); float a = smoothstep(1., .55, d) * smoothstep(0., .25, y) * smoothstep(1., .7, y); gl_FragColor = vec4(c.rgb * (1. + .8 * smoothstep(.6, .0, d)), a * c.a); }` });
  const mA = new T.Mesh(ga, ma); mA.frustumCulled = false; mA.renderOrder = 4; cena.add(mA); for (const m of [mat, ma]) tratar?.(m, { livre: { value: 1 }, fantasma: true });
  const socos = [], chamas = [], k = new T.Color(), hex = c => { k.set(c); return [k.r, k.g, k.b]; }, cache = {}, cor = c => cache[c] ||= hex(c);
  return {
    get n() { return socos.length; },
    // Um punho-fantasma: parte de (x,y,z) e corre `alc` metros na direção d.
    soco(x, y, z, dx, dy, dz, { tam = .5, alc = .8, vida = .13, luva = '#fff', manga = luva, alfa = .75, giro = 0, dono = null }) { if (socos.length >= MAXP) socos.shift(); socos.push({ x, y, z, dx, dy, dz, tam, alc, vida, t: 0, l: cor(luva), m: cor(manga), alfa, giro, dono }); },
    chama(x, y, z, vx, vy, vz, { r = .1, vida = .5, cor: c = '#fff', alfa = .5 }) { if (chamas.length >= MAXA) chamas.shift(); chamas.push({ x, y, z, vx, vy, vz, r, vida, t: 0, c: cor(c), alfa, se: Math.random() * 6 }); },
    limpar() { socos.length = chamas.length = 0; },
    atualizar(dt, ritmo) {
      let n = 0; for (let i = socos.length - 1; i >= 0; i--) { const s = socos[i]; if ((s.t += dt * (ritmo ? ritmo(s.dono) : 1)) > s.vida) socos.splice(i, 1); }
      for (const s of socos) { const q = s.t / s.vida, e = 1 - (1 - q) ** 3, d = s.alc * (e - .18 * q * q), a = [s.dx, s.dy, s.dz], h = Math.hypot(a[0], a[2]) || 1e-3, b = [-a[0] * a[1] / h, h, -a[2] * a[1] / h], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cg = Math.cos(s.giro), sg = Math.sin(s.giro), T_ = s.tam, es = T_ * (1.35 - .4 * q);
        P[0].setXYZ(n, a[0] * es, a[1] * es, a[2] * es); P[1].setXYZ(n, (b[0] * cg + c[0] * sg) * T_, (b[1] * cg + c[1] * sg) * T_, (b[2] * cg + c[2] * sg) * T_); P[2].setXYZ(n, (c[0] * cg - b[0] * sg) * T_, (c[1] * cg - b[1] * sg) * T_, (c[2] * cg - b[2] * sg) * T_); P[3].setXYZ(n, s.x + a[0] * d, s.y + a[1] * d, s.z + a[2] * d); cL.setXYZW(n, ...s.l, s.alfa * Math.min(1, q * 12) * (1 - q ** 7)); cM.setXYZ(n, ...s.m); n++; }
      geo.instanceCount = n; mp.visible = n > 0; if (n) for (const a of [...P, cL, cM]) a.needsUpdate = true;
      n = 0; for (let i = chamas.length - 1; i >= 0; i--) { const s = chamas[i]; if ((s.t += dt) > s.vida) { chamas.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const q = s.t / s.vida; aP.setXYZW(n, s.x, s.y, s.z, s.r * (.6 + .7 * q) * (1 - q * q * .7)); aC.setXYZW(n, ...s.c, s.alfa * Math.min(1, q * 5) * (1 - q)); aV.setXYZW(n, s.vx, s.vy, s.vz, s.se + s.t * 8); n++; }
      ga.instanceCount = n; mA.visible = n > 0; if (n) for (const a of [aP, aC, aV]) a.needsUpdate = true;
    },
    descartar() { for (const m of [mp, mA]) { cena.remove(m); m.geometry.dispose(); m.material.dispose(); } },
  };
}
