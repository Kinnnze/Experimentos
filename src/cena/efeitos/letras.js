// Onomatopeias no espaço, desenhadas a pincel como no mangá. Não dependem de fonte do aparelho.
import * as T from 'three';
import { U, UNI, LEIS, SAIDA } from './glsl.js';
import { PREMULT, rgb, acaso } from './particulas.js';
// Traços em uma caixa de 0 a 100 (y para baixo): [x1,y1,x2,y2,...]. O pincel afina na ponta.
const TEN = [[70, 2, 78, 18], [86, 0, 95, 15]];
const F = {
  'ゴ': [[12, 24, 80, 20], [80, 20, 78, 86], [8, 86, 90, 80], ...TEN.map(t => t.map((v, i) => i % 2 ? v - 2 : v + 4))],
  'ド': [[34, 4, 34, 98], [36, 40, 76, 62], [64, 8, 71, 26], [82, 4, 91, 20]],
  'バ': [[30, 28, 8, 84], [58, 22, 88, 84], ...TEN], 'キ': [[10, 32, 84, 24], [6, 62, 92, 52], [40, 4, 58, 98]], 'ガ': [[8, 34, 76, 30], [76, 30, 64, 92], [64, 92, 50, 82], [42, 6, 14, 92], ...TEN],
  'ッ': [[20, 50, 27, 66], [44, 46, 51, 62], [80, 44, 44, 94]], 'ン': [[14, 18, 34, 34], [88, 24, 20, 90]], 'オ': [[8, 34, 92, 30], [62, 4, 62, 94], [62, 94, 48, 84], [60, 34, 12, 82]], 'ラ': [[22, 12, 78, 10], [10, 40, 86, 36], [86, 36, 34, 96]],
  'ズ': [[14, 24, 72, 20], [72, 20, 10, 90], [48, 52, 84, 88], ...TEN], 'ウ': [[48, 2, 48, 20], [14, 24, 14, 50], [14, 24, 86, 22], [86, 22, 34, 96]], 'カ': [[8, 34, 84, 30], [84, 30, 70, 92], [70, 92, 54, 82], [44, 6, 14, 92]], 'チ': [[74, 6, 22, 18], [6, 46, 94, 42], [52, 14, 26, 96]],
  'ー': [[8, 52, 94, 46]], '〜': [[6, 60, 30, 40], [30, 40, 66, 62], [66, 62, 94, 38]], '！': [[50, 2, 48, 68], [48, 86, 49, 94]], 'ザ': [[6, 36, 78, 34], [26, 10, 26, 62], [62, 10, 32, 96], ...TEN], 'ワ': [[14, 16, 14, 46], [14, 16, 86, 14], [86, 14, 34, 96]], 'ル': [[30, 14, 8, 90], [56, 10, 56, 86], [56, 86, 94, 56]], 'シ': [[16, 14, 36, 28], [10, 42, 30, 56], [92, 26, 18, 94]],
  'ヲ': [[12, 18, 86, 16], [86, 16, 30, 96], [20, 48, 76, 46]], 'ロ': [[16, 20, 16, 90], [14, 20, 86, 18], [84, 18, 84, 90], [14, 88, 88, 86]], '見': [[26, 6, 26, 60], [24, 6, 76, 6], [74, 6, 74, 60], [26, 24, 74, 24], [26, 42, 74, 42], [26, 60, 76, 60], [40, 62, 10, 98], [60, 62, 60, 92], [60, 92, 94, 88]], 'イ': [[80, 6, 14, 54], [52, 34, 52, 98]], 'ヘ': [[6, 60, 40, 26], [40, 26, 94, 74]], 'ブ': [[10, 22, 80, 20], [80, 20, 28, 96], ...TEN],
  'ム': [[48, 6, 14, 82], [14, 82, 86, 78], [66, 48, 92, 96]], 'ダ': [[36, 4, 8, 52], [32, 24, 80, 22], [80, 22, 22, 96], [34, 46, 66, 70], [74, 0, 81, 12], [88, 0, 95, 10]], 'メ': [[76, 6, 14, 94], [24, 32, 82, 84]], 'ジ': [[16, 18, 36, 32], [10, 46, 30, 60], [92, 32, 18, 96], ...TEN], 'ヤ': [[6, 36, 90, 24], [90, 24, 66, 54], [30, 6, 52, 98]], 'ァ': [[24, 38, 84, 36], [84, 36, 60, 60], [50, 48, 32, 96]], 'ギ': [[10, 32, 78, 26], [6, 62, 90, 54], [38, 6, 56, 98], ...TEN], 'ュ': [[24, 46, 70, 44], [70, 44, 66, 90], [12, 92, 92, 88]], 'リ': [[24, 10, 24, 60], [76, 6, 76, 50], [76, 50, 40, 98]], 'ォ': [[20, 54, 86, 52], [62, 34, 62, 96], [60, 56, 26, 90]], 'ゥ': [[50, 34, 50, 46], [22, 50, 22, 68], [22, 50, 80, 48], [80, 48, 40, 98]], 'ス': [[16, 16, 80, 14], [80, 14, 10, 92], [50, 52, 90, 92]], 'タ': [[40, 4, 10, 54], [36, 26, 86, 24], [86, 24, 26, 96], [38, 48, 70, 72]], 'ミ': [[22, 10, 78, 26], [20, 42, 76, 56], [14, 74, 86, 96]], 'コ': [[12, 24, 82, 22], [82, 22, 80, 86], [8, 88, 92, 84]], 'ア': [[8, 20, 90, 16], [90, 16, 60, 46], [48, 34, 22, 96]],
};
const LADO = 8, CEL = 128;
export function criarLetras(cena, n = 72) {
  const cv = document.createElement('canvas'); cv.width = cv.height = LADO * CEL; const c = cv.getContext('2d', { willReadFrequently: false }), casa = new Map(), tex = new T.CanvasTexture(cv); tex.generateMipmaps = true; tex.anisotropy = 2;
  // vermelho: letra cheia; verde: letra com contorno. O shader colore cada um.
  function pincel(t, w) { const m = t.length / 2; for (let i = 0; i + 1 < m; i++) { const [x, y, X, Y] = [t[i * 2], t[i * 2 + 1], t[i * 2 + 2], t[i * 2 + 3]], l = Math.hypot(X - x, Y - y) || 1, a = -(Y - y) / l, b = (X - x) / l, f = l < 26 ? .95 : .52, ex = (X - x) / l * w * .35, ey = (Y - y) / l * w * .35;
    c.beginPath(); c.moveTo(x - ex + a * w * .62, y - ey + b * w * .62); c.lineTo(X + ex + a * w * f, Y + ey + b * w * f); c.lineTo(X + ex * 1.5 - a * w * f * .3, Y + ey * 1.5 - b * w * f * .3); c.lineTo(x - ex * .4 - a * w * .62, y - ey * .4 - b * w * .62); c.closePath(); c.fill(); } }
  function achar(ch) {
    if (casa.has(ch)) return casa.get(ch); if (casa.size >= LADO * LADO) return 0; const i = casa.size; casa.set(ch, i); const ox = (i % LADO) * CEL, oy = (i / LADO | 0) * CEL; c.save(); c.beginPath(); c.rect(ox, oy, CEL, CEL); c.clip(); c.translate(ox + 20, oy + 20); c.scale(.88, .88);
    const t = F[ch]; c.globalCompositeOperation = 'lighter'; c.lineJoin = 'miter'; c.font = '900 82px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = c.strokeStyle = '#0f0'; c.lineWidth = 15; if (t) for (const q of t) { pincel(q, 15); c.stroke(); } else { c.strokeText(ch, 50, 54); c.fillText(ch, 50, 54); }
    c.fillStyle = c.strokeStyle = '#f00'; if (t) for (const q of t) pincel(q, 15); else { c.lineWidth = 5; c.fillText(ch, 50, 54); c.strokeText(ch, 50, 54); }
    c.restore(); tex.needsUpdate = true; return i;
  }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const at = ['a0', 'a1', 'a2', 'a3', 'a4'].map(k => { const b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; }); let j = 0, novo = false, acorda = -1, acordaT = -1;
  const mat = new T.ShaderMaterial({ uniforms: { ...U, atlas: { value: tex } }, ...PREMULT,
    vertexShader: `attribute vec4 a0, a1, a2, a3, a4; varying vec2 vU; varying vec4 vC, vD; varying float vK, vR; varying vec3 vMundo; ${UNI}
      void main() { float t = (a2.w > .5 ? uT : uTp) - a0.w, u = t / a1.w; if (u < 0. || u >= 1. || a1.w <= 0.) { gl_Position = vec4(2.); return; } float C = cos(a2.y), S = sin(a2.y), surge = 1. + 1.3 * exp(-t * 16.), some = smoothstep(1., .78, u);
        vec2 c = position.xy; c.x += c.y * .16; vec2 treme = vec2(sin(t * 31. + a2.z * 20.), cos(t * 27. + a2.z * 9.)) * .035 * a4.w; vec4 q = viewMatrix * vec4(a0.xyz + vec3(0., a1.z * t, 0.), 1.); q.xy += ((mat2(C, S, -S, C) * c * surge + treme) * a2.x + a1.xy) * clamp(-q.z / 5., .2, 1.); q.z += .3;
        vU = (vec2(mod(a4.x, ${LADO}.), floor(a4.x / ${LADO}.)) + vec2(position.x * .5 + .5, .5 - position.y * .5)) / ${LADO}.; vC = vec4(a3.rgb, some); vD = vec4(a4.y); vK = position.y; vR = a2.w; vMundo = a0.xyz; gl_Position = projectionMatrix * q; }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC, vD; varying float vK, vR; varying vec3 vMundo; uniform sampler2D atlas; ${UNI}${LEIS}
      void main() { vec2 uv = vec2(vU.x, 1. - vU.y); vec4 q = texture2D(atlas, uv); float fora = smoothstep(.35, .6, q.g), dentro = smoothstep(.4, .6, q.r), a = max(fora, dentro) * step(pontos(gl_FragCoord.xy), vC.a * 1.05 - .02); if (a < .02) discard;
        vec3 cor = mix(vC.rgb, vC.rgb * .5, smoothstep(.1, -.7, vK) * vD.x); vec3 tinta = dot(vC.rgb, vec3(.33)) < .04 ? vec3(.95) : vec3(.018, .006, .022); vec3 c = leis(mix(tinta, cor, dentro), vMundo, vR); gl_FragColor = vec4(c * a, a);
        ${SAIDA}
      }` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 40; cena.add(m);
  // o: { tam, cor, vida, giro, treme, sobe, real, dx, dy, vertical }
  function escrever(txt, x, y, z, o = {}) {
    if (!api.escala) return; acorda = Math.max(acorda, U.uTp.value + (o.vida || .8) + 2); acordaT = U.uT.value + (o.vida || .8) + 2; const L = [...txt], tam = (o.tam || .5) * api.escala, passo = tam * 1.72, k = rgb(o.cor || '#ffffff'), giro = o.giro ?? (acaso() - .5) * .3;
    L.forEach((ch, q) => { if (ch === ' ') return; const i = j * 4, e = (q - (L.length - 1) / 2) * passo, [a, b, c, d, f] = at.map(p => p.array), cg = Math.cos(giro), sg = Math.sin(giro), dx = o.vertical ? (q % 2 ? .12 : -.12) * tam : e, dy = o.vertical ? -e : (acaso() - .5) * tam * .3;
      a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = (o.real ? U.uT.value : U.uTp.value) + q * (o.atraso || 0); b[i] = (o.dx || 0) + dx * cg - dy * sg; b[i + 1] = (o.dy || 0) + dx * sg + dy * cg; b[i + 2] = o.sobe || 0; b[i + 3] = o.vida || .8; c[i] = tam * (.9 + acaso() * .22); c[i + 1] = giro + (acaso() - .5) * .16; c[i + 2] = acaso(); c[i + 3] = o.real ? 1 : 0; d[i] = k[0]; d[i + 1] = k[1]; d[i + 2] = k[2]; d[i + 3] = 1; f[i] = achar(ch); f[i + 1] = o.liso ? 0 : 1; f[i + 3] = U.calmo ? 0 : o.treme ?? 1; j = (j + 1) % n; }); novo = true;
  }
  const api = { escala: 1, escrever, esquecer(t, o) { const [a, b, c] = at.map(q => q.array); if (t < -1e8) acorda = acordaT = -1; for (let i = 0; i < n * 4; i += 4) if (a[i + 3] > t && !(o && Math.hypot(a[i] - o.x, a[i + 2] - o.z) > o.r) && (c[i + 3] < .5 || t < -1e8)) { b[i + 3] = 0; novo = true; } }, enviar() { m.visible = U.uTp.value < acorda || U.uT.value < acordaT; if (novo) { novo = false; for (const b of at) b.needsUpdate = true; } }, descartar() { cena.remove(m); g.dispose(); mat.dispose(); tex.dispose(); } };
  return api;
}
