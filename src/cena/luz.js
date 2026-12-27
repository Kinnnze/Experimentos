// Sol, lua, sombra que segue a câmera, céu com nuvens e estrelas. Tudo é função do relógio do universo: se o tempo
// dispara, o sol dispara; quando passa rápido demais para o olho, vira a faixa de luz do Made in Heaven (e não pisca).
import * as T from 'three';
import { U, UNI, LEIS } from './efeitos/glsl.js';
export const DIA = 600; // segundos do universo em um dia inteiro
const c = s => new T.Color(s), limitar = (v, a, b) => v < a ? a : v > b ? b : v, lisa = (a, b, v) => { v = limitar((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const DIAZ = c('#2f7fe0'), DIAH = c('#c9ecff'), TARDZ = c('#4a4fb0'), TARDH = c('#ffb27a'), NOIZ = c('#0a1238'), NOIH = c('#2b3a7c'), SOL = c('#fff1d6'), SOLT = c('#ffb066'), LUA = c('#9fb4ff'), A = c('#000'), B = c('#000');
export function criarLuz(THREE, cena, renderer) {
  const sol = new T.DirectionalLight('#fff', 2.6), amb = new T.HemisphereLight('#fff', '#8f86a8', 1.5); sol.castShadow = true; cena.add(sol, sol.target, amb); const cam = sol.shadow.camera; let lado = 0, quadro = 0, pula = 1, tAnt = null, cAnt = 0, vira = 0, taxa = 0, qual = 1;
  const g = new T.IcosahedronGeometry(1, 3), mat = new T.ShaderMaterial({ uniforms: { ...U, uLua: { value: new T.Vector3() }, uDetalhe: { value: 1 } }, side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uLua; uniform float uDetalhe; ${UNI}${LEIS}
      void main() { vec3 d = normalize(vD), c = ar(d);
        if (uNoite > .01) c += vec3(.85, .92, 1.) * (estrelas(d, 40., .10) + estrelas(d + 4., 71., .07) * .6) * uNoite * smoothstep(0., .25, d.y);
        float s = dot(d, uSolDir); c += (uSolCor * 1.2 + .4) * smoothstep(.9986, .9992, s) * (1. - uFaixa); vec3 lu = normalize(uLua); float m = dot(d, lu); c += vec3(.34, .44, .78) * (pow(max(m, 0.), 14.) * .22 + pow(max(m, 0.), 220.) * .50) * uNoite * (1. - uFaixa); c += vec3(.9, .94, 1.) * smoothstep(.9988, .9991, m) * (1. - .75 * smoothstep(.9988, .9991, dot(d, normalize(lu + vec3(.022, .012, 0.))))) * uNoite;
        if (uFaixa > .001) { float q = abs(dot(d, uEixo)), n = rv2(vec2(atan(d.y, dot(d, cross(uEixo, vec3(0., 1., 0.)))) * 9. - uTu * .02, q * 30.)); c = mix(c, vec3(.20, .16, .42) + vec3(.30, .16, .20) * smoothstep(.7, 0., q), uFaixa * .7); c += (vec3(1.5, 1.2, .75) * exp(-q * 26.) + vec3(1., .42, .12) * exp(-q * 7.) * .55) * uFaixa * (.8 + .3 * n); }
        if (d.y > .015) { vec2 p = d.xz / (d.y + .16) * 1.25 + vec2(uTu * .006, uTu * .0025); float n = rv2(p) * .55 + rv2(p * 2.1 + 5.) * .28 + (uDetalhe > .5 ? rv2(p * 4.3 + 9.) * .14 + rv2(p * 9.1) * .07 : .10); float nb = smoothstep(.50, .70, n), lz = rv2(p + uSolDir.xz * .16) * .55 + rv2((p + uSolDir.xz * .16) * 2.1 + 5.) * .28 + .10;
          vec3 nuv = mix(uNuvem, uNuvemS, smoothstep(-.16, .20, lz - n + .06)); c = mix(c, nuv, nb * smoothstep(.015, .16, d.y) * .92); }
        if (d.y < .2 && d.y > -.03) { // morros e um vulcão no fim do mundo: dão um rumo e tapam a linha reta do mar
          vec2 r = normalize(d.xz); float lg = .018 + .055 * rv2(r * 3.1 + 7.) + .016 * rv2(r * 11.), pt = .008 + .038 * rv2(r * 5.3 + 21.) + .010 * rv2(r * 23.), av = acos(clamp(dot(r, vec2(-.80, .60)), -1., 1.)), vu = .175 * exp(-av * 4.6) - .012 * smoothstep(.045, 0., av) + .003 * rv2(r * 60.); vec3 ho = ar(normalize(vec3(d.x, .02, d.z))), az = mix(uZenite * .62, uHorizonte * .5, .35);
          vec3 cv = mix(ho, az, .42); cv = mix(cv, mix(ho, uNuvem, .75), smoothstep(.108, .122, d.y + .016 * (rv2(r * 46.) - .5))); c = mix(c, cv, smoothstep(vu + .0012, vu - .0012, d.y)); c = mix(c, mix(ho, az, .34), smoothstep(lg + .0012, lg - .0012, d.y)); c = mix(c, mix(ho, az * vec3(.86, 1.05, .9), .58), smoothstep(pt + .0012, pt - .0012, d.y)); c = mix(c, ho, smoothstep(.02, -.004, d.y) * .75); }
        if (uDominio.w > 0.) c = dominioV(d, normalize(uAlvo - cameraPosition)); ceu_ = true; gl_FragColor = vec4(leis(c, cameraPosition + d * 420., 0.), 1.);
        #include <colorspace_fragment>
      }` });
  const ceu = new T.Mesh(g, mat); ceu.frustumCulled = false; ceu.renderOrder = 90; cena.add(ceu);
  const luz = {
    sol, amb, ceu, inicio: .30, // fração do dia em que a partida começa (0,25 = nascer, 0,5 = meio-dia)
    // foco: ponto que a sombra acompanha. tu: segundos do universo. ceu: segundos a mais do Made in Heaven no lugar de quem olha. dt: real.
    atualizar({ foco, tu = 0, ceu = 0, dt = 1 / 60, apagado = 0 }) {
      // Entrou ou saiu do círculo: o céu de lá está noutra hora. O sol corre até ela pelo caminho mais curto, em vez de pular.
      if (tAnt !== null && (ceu < cAnt - .5 || cAnt === 0 && ceu > 5)) { const p = ceu - cAnt; tAnt += p; vira -= p; vira -= Math.round(vira / DIA) * DIA; } cAnt = ceu; tu += ceu;
      if (tAnt > 7 && tu < .5) { tAnt = null; taxa = vira = 0; } // partida nova: o relógio recomeçou, o sol não correu
      if (tAnt !== null) { const v = Math.abs(tu - tAnt) / DIA / Math.max(dt, 1e-3); taxa += (Math.min(v, 9) - taxa) * Math.min(1, dt * 5); } U.uTu.value = tAnt === null ? tu % 1e5 : U.uTu.value + Math.max(-9, Math.min(9, tu - tAnt)); tAnt = tu; // nuvens: o número do céu pode ficar enorme, o do desenho não
      const faixa = lisa(.05, .35, taxa), h = (((tu + (vira *= Math.exp(-dt * 2.6))) / DIA + luz.inicio) % 1 + 1) % 1, a = (h - .25) * 6.28318, alt = Math.sin(a), incl = .42; U.uFaixa.value = faixa;
      const D = U.uSolDir.value.set(Math.cos(a), alt * Math.cos(incl), alt * Math.sin(incl)).normalize(); U.uEixo.value.set(0, -Math.sin(incl), Math.cos(incl)); mat.uniforms.uLua.value.copy(D).negate();
      const noite = lisa(.06, -.16, alt) * (1 - faixa) + faixa * .25, tarde = lisa(.42, .05, alt) * lisa(-.2, .02, alt) * (1 - faixa); U.uNoite.value = noite;
      U.uZenite.value.copy(DIAZ).lerp(TARDZ, tarde * .8).lerp(NOIZ, noite); U.uHorizonte.value.copy(DIAH).lerp(TARDH, tarde).lerp(NOIH, noite); U.uSolCor.value.copy(SOL).lerp(SOLT, tarde).multiplyScalar(1 - noite * .8);
      U.uNuvem.value.set('#ffffff').lerp(A.set('#ffd9c0'), tarde).lerp(B.set('#3a4a86'), noite); U.uNuvemS.value.set('#a9c4ee').lerp(A.set('#b06a90'), tarde).lerp(B.set('#1a2250'), noite);
      // de noite quem ilumina é a lua, do outro lado do céu; no meio da troca as duas estão apagadas
      const L = A.copy(SOL).lerp(SOLT, tarde).lerp(LUA, noite > .5 ? 1 : 0), forca = noite > .5 ? .95 * lisa(.5, .9, noite) : 2.7 * (1 - lisa(.05, .5, noite)); sol.color.copy(L); sol.intensity = Math.max(forca, faixa * 2) * (1 - apagado * .7);
      const dir = faixa > .5 ? B.setRGB(.25, .93, .28) : null, s = noite > .5 ? -1 : 1, dx = dir ? dir.r : D.x * s, dy = Math.max(.24, dir ? dir.g : D.y * s), dz = dir ? dir.b : D.z * s, l = Math.hypot(dx, dy, dz);
      amb.color.copy(U.uHorizonte.value).lerp(B.set('#ffffff'), .45); amb.groundColor.set('#a596a8').lerp(B.set('#2a2c5a'), noite); amb.intensity = 1.75 - noite * .75;
      // a sombra anda em passos do tamanho de um ponto dela: assim a borda não treme
      const p = lado * 2 / Math.max(1, sol.shadow.mapSize.x), f = v => Math.round(v / (p * 4)) * p * 4; sol.target.position.set(f(foco.x), f(foco.y), f(foco.z)); sol.position.set(sol.target.position.x + dx / l * 90, sol.target.position.y + dy / l * 90, sol.target.position.z + dz / l * 90);
      sol.shadow.autoUpdate = false; if (quadro++ % pula === 0) sol.shadow.needsUpdate = true;
    },
    ajustar(q) { qual = q; const t = [1024, 1536, 2048][q]; lado = [22, 30, 42][q]; pula = q < 2 ? 2 : 1; Object.assign(cam, { left: -lado, right: lado, top: lado, bottom: -lado, near: 1, far: 190 }); cam.updateProjectionMatrix(); if (sol.shadow.mapSize.x !== t) { sol.shadow.mapSize.set(t, t); sol.shadow.map?.dispose(); sol.shadow.map = null; } sol.shadow.bias = -.0006; sol.shadow.normalBias = .035; sol.shadow.radius = [1, 1.8, 2.4][q]; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; mat.uniforms.uDetalhe.value = q > 0 ? 1 : 0; },
    hora: () => ((tAnt || 0) / DIA + luz.inicio) % 1, get taxa() { return taxa; },
    descartar() { cena.remove(sol, sol.target, amb, ceu); g.dispose(); mat.dispose(); sol.shadow.map?.dispose(); },
  };
  luz.ajustar(1); return luz;
}
