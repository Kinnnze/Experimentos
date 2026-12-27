// Os círculos dos poderes grandes, do jeito que cada pessoa os percebe: onde a lei vale (lido pelos materiais), a parede fina
// na borda, e o instante de atravessá-la. Só lê o mundo; as cores moram em CORES_AREA (glsl.js).
import * as T from 'three';
import { dentroDe, alemDaArea } from '../../sim/area.js';
import { alturaEm, posFora } from '../../sim/voxel.js';
import { U, UNI, LEIS, SAIDA, LUGAR, NAREA } from './glsl.js';
import { V } from './pos.js';
import { P, ao } from './particulas.js';
const SEM = 1e5, ALTO = 96, suave = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
export function criarAreas(cena, { part }) {
  // Uma malha só para as seis paredes: cilindros abertos, um por lugar. Os que não existem agora nem chegam a ter área.
  const N = 96, pos = [], qual = [], ix = []; for (let i = 0; i < NAREA; i++) for (let k = 0; k <= N; k++) { const a = k / N * 6.283185, b = i * (N + 1) * 2 + k * 2; for (const y of [0, 1]) { pos.push(Math.cos(a), y, Math.sin(a)); qual.push(i); } if (k < N) ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(qual, 1)); g.setIndex(ix);
  const mat = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: `attribute float aQ; uniform vec4 uArea[${NAREA}]; uniform vec3 uAreaC[${NAREA}], uAreaD[${NAREA}]; uniform float uAreaY[${NAREA}]; varying vec3 vP, vN, vA, vB; varying float vK, vQ;
      void main() { int i = int(aQ + .5); vec4 A = uArea[i]; vK = A.w; vQ = aQ; vN = vec3(position.x, 0., position.z); vA = uAreaC[i]; vB = uAreaD[i]; if (A.w <= .001 || A.z <= 0. || A.z > 9e3) { vP = vec3(0.); gl_Position = vec4(2., 2., 2., 1.); return; }
        vP = vec3(A.x + position.x * A.z, uAreaY[i] - 8. + position.y * ${ALTO + 8}., A.y + position.z * A.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: `varying vec3 vP, vN, vA, vB; varying float vK, vQ; uniform vec4 uToque; ${UNI}${LEIS}
      void main() { int t = int(vQ + .5); vec3 n = normalize(vN), o = vP - cameraPosition; float D = length(o), raso = 1. - abs(dot(n, o / D)), y = vP.y - uAreaY[t], R = uArea[t].z, an = atan(n.z, n.x) / 6.28318, sobe = exp(-max(y, 0.) / 20.), topo = smoothstep(${ALTO}., ${ALTO * .45}, y); vec3 c = vA; float a = 0., soma = .75, px = D * .0018;
        float vidro = (.05 + .40 * raso * raso) * (.22 + .78 * sobe) + .16 * exp(-max(y, 0.) / 2.2);
        if (t <= 1 || t == 4) { // tempo parado: hastes de um mostrador, imóveis. Na volta elas giram para trás e a imagem corre em faixas
          float s = t == 4 ? uT * 1.5 : 0., m = abs(fract(an * 60. + .5 + s) - .5) / 60. * 6.28318 * R, h = abs(fract(an * 12. + .5 + s * .2) - .5) / 12. * 6.28318 * R;
          a = vidro + smoothstep(.05 + px, px * .3, m) * smoothstep(7., 2., y) * .45 + smoothstep(.07 + px, .02 + px * .3, h) * smoothstep(34., 4., y) * .60; c = mix(vA, vB, sobe * .6);
          if (t == 4) { float f = fract(y * .42 + uT * 2.2), q = rv2(vec2(floor(y * 3. + uT * 13.), 4.)); a += smoothstep(.0, .1, f) * smoothstep(.5, .1, f) * .20 * (.3 + .7 * sobe) + step(.86, q) * .22 * sobe; c = mix(c, vB, smoothstep(.3, .6, f) * .6); }
          else { vec2 q = vec2(an * 6.28318 * R, y) * 1.3, i = floor(q), f = abs(fract(q) - .5); a += step(.955, h21(vec2(mod(i.x, 733.), i.y))) * smoothstep(.16, .10, f.x + f.y) * sobe * .9; } }
        else if (t == 2) { // tempo apagado: a borda é feita de cubos que se soltam
          vec2 q = vec2(an * 6.28318 * R, y) / 1.05, i = floor(q), f = abs(fract(q) - .5); float h = h21(vec2(mod(i.x, 571.), i.y)), on = step(.30 + max(y, 0.) * .028, h) * step(.12, fract(h * 13. + floor(uT * 4. + h * 9.) * .31)), b = max(f.x, f.y); if (on * step(b, .46) < .5) { a = vidro * .8; soma = .4; } else { float bo = smoothstep(.36, .44, b); c = mix(vB, vA, bo); a = mix(.34, .85, bo) * (.35 + .65 * sobe); soma = .3 * bo; } }
        else if (t == 3) { // tempo acelerado: a parede é vento, luz correndo na horizontal
          float s = 0.; for (int k = 0; k < 2; k++) { float fk = float(k), gi = uT * (.55 + .5 * fk), C = cos(gi), S = sin(gi); vec2 r = mat2(C, S, -S, C) * n.xz; float v = rv3(vec3(r * (5. + 4. * fk), y * (1.3 + fk) + fk * 7.)); s += smoothstep(.62, .92, v) * (.65 - .2 * fk); }
          a = vidro * 1.5 + s * (.25 + .75 * sobe) * 1.2; c = mix(vA, vB, smoothstep(.12, .5, s)); soma = .35; }
        else if (t == 5) { a = exp(-max(y, 0.) / .9) * .55 * step(.35, fract(an * 40. + uT * .10)); soma = .5; } // só um rodapé de luz: marca de alcance, não parede
        a *= topo * smoothstep(.5, 5.5, D) * vK;
        if (uToque.w < 1.4) { float d = distance(vP, uToque.xyz), u = uToque.w, w = .25 + u * 1.6, e = (d - .4 - u * 17.) / w, e2 = (d - u * 9.) / w; a += (exp(-e * e) + .6 * exp(-e2 * e2)) * exp(-u * 3.2) * .95 * vK; c = mix(c, vec3(1.), exp(-e * e) * .5); }
        a = min(a, 1.); if (a < .004) discard; gl_FragColor = vec4(c * a, a * (1. - soma)); ${SAIDA} }` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 24; m.visible = false; cena.add(m);
  const est = Object.keys(LUGAR).map(() => ({ id: null, a: null, k: 0, alvo: 0, d: -Infinity })), lado = new Map(); let ultimo = 9;
  const api = {
    est, dentro: 0, // dentro: 0 a 1, quem olha está num tempo parado ou apagado que percebe
    /* Diz que círculo ocupa um lugar neste quadro. k: quanto a borda aparece. Sem r, a lei vale em tudo. A área fica guardada depois que o
       poder acaba, para o efeito ainda ter onde se desfazer. Devolve true se quem olha está dentro. */
    por(w, qual, id, a, eu, k = 1) {
      const n = LUGAR[qual], s = est[n], u = U.uArea.value[n]; s.alvo = a && k; s.usado = true; if (!a) return false;
      const dentro = !eu || dentroDe(w, a, eu); if (s.id !== id) { s.id = id; s.k = qual === 'parado' ? k : 0; s.y = undefined; }
      const fechado = eu && w.camadas?.[eu.camada]?.semCenario; if (fechado || a.r === undefined) { u.set(0, 0, dentro ? SEM : 0, 0); s.a = null; return dentro; } // num lugar fechado não há borda: ou vale, ou não vale
      if (s.y === undefined || Math.hypot(u.x - a.x, u.y - a.z) > .5) s.y = alturaEm(w, a.x, a.z); u.set(a.x, a.z, a.r, u.w); U.uAreaY.value[n] = s.y; s.a = a; return dentro;
    },
    passo(w, dt, eu, camera) {
      U.uToque.value.w = Math.min(9, U.uToque.value.w + dt); let algum = false; ultimo += dt;
      est.forEach((s, n) => {
        if (!s.usado) { s.alvo = 0; if (s.k < .004) s.a = null; } s.usado = false; const u = U.uArea.value[n]; s.k = suave(s.k, s.alvo, dt, s.alvo ? 5 : 7); if (s.k < .004 && !s.alvo) s.k = 0; u.w = u.z > 9e3 || !s.a ? 0 : s.k; if (u.w > 0) algum = true;
        if (!(u.w > .05) || n === LUGAR.marca || !eu) return;
        for (const l of w.lutadores) { // quem atravessa deixa um anel na parede; quem se controla também sente na tela
          if (l.morto) continue; const meu = l.id === eu.id, p = l.camada ? posFora(w, l) : l; if (!meu && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > 70) continue; const c = n + l.id, d = alemDaArea(s.a, p) > 0, q = lado.get(c); lado.set(c, { d, id: s.id, r: s.a.r });
          if (!q || q.id !== s.id || q.d === d || q.r !== s.a.r || ultimo < (meu ? .15 : .5)) continue; const x = p.x - s.a.x, z = p.z - s.a.z, h = Math.hypot(x, z) || 1, X = s.a.x + x / h * s.a.r, Z = s.a.z + z / h * s.a.r; U.uToque.value.set(X, p.y, Z, 0); ultimo = 0; if (meu) api.passou = 1;
          for (let i = 0; i < 14; i++) { const g = ao(0, 6.283), v = ao(2, 6); part.por(P.brilho, X, p.y, Z, { v: [-z / h * Math.cos(g) * v, Math.sin(g) * v, x / h * Math.cos(g) * v], vida: ao(.3, .7), tam: ao(.06, .16), freio: 3, cor: '#' + U.uAreaC.value[n].getHexString(), real: true }); }
        }
      });
      if (api.passou > 0) { V.uAber.value += .0042 * api.passou * (U.uCalmo.value ? .3 : 1); api.passou = Math.max(0, api.passou - dt * 2.6); }
      if (!algum) lado.clear(); m.visible = algum; U.uBordas.value = algum ? 1 : 0;
    },
    passou: 0,
    limpar() { for (const s of est) Object.assign(s, { id: null, a: null, k: 0, alvo: 0, usado: false }); for (const u of U.uArea.value) u.set(0, 0, 0, 0); U.uToque.value.w = 9; lado.clear(); api.passou = api.dentro = U.uBordas.value = 0; m.visible = false; },
    descartar() { cena.remove(m); g.dispose(); mat.dispose(); },
  };
  return api;
}
