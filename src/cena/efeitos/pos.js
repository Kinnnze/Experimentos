// Pós-efeito em um passe só. A cena vai para um alvo do tamanho da tela; o brilho sai das cópias reduzidas dele
// (mipmaps), sem passes extras. Qualidade 0 pula o alvo e desenha só o véu por cima.
import * as T from 'three';
import { U, RUIDO } from './glsl.js';
export const NLENTE = 5;
export const V = { // o que a tela inteira sente
  tela: { value: null }, uTam: { value: new T.Vector2(1, 1) }, uBloom: { value: .5 }, uAber: { value: 0 }, uVinheta: { value: .22 }, uSat: { value: 1.08 },
  uLente: { value: Array.from({ length: NLENTE }, () => new T.Vector4()) }, uLenteT: { value: new Float32Array(NLENTE) }, // x, y (0..1), raio (altura = 1), força. tipo 0 puxa, 1 anel que passa
  uRiscos: { value: 0 }, uCorte: { value: 0 }, uClarao: { value: new T.Vector4(1, 1, 1, 0) }, uFoco: { value: new T.Vector4(.5, .5, 0, 0) }, uBorda: { value: new T.Vector4(0, 0, 0, 0) },
};
const VEU = `
uniform float uRiscos, uT; uniform vec4 uClarao, uFoco, uBorda; uniform vec2 uTam;
vec4 por(vec4 a, vec4 b) { return vec4(b.rgb + a.rgb * (1. - b.a), b.a + a.a * (1. - b.a)); }
vec4 veu(vec2 uv) { vec4 s = vec4(0.); vec2 p = (uv - .5) * vec2(uTam.x / uTam.y, 1.); float r = length(p);
  if (uBorda.a > .001) { float b = smoothstep(.35, 1.05, r + rv2(vec2(atan(p.y, p.x) * 4., uT * .7)) * .22) * uBorda.a; s = vec4(uBorda.rgb * b, b); }
  if (uFoco.z > .001) { vec2 q = (uv - uFoco.xy) * vec2(uTam.x / uTam.y, 1.); float A = atan(q.y, q.x) / 6.2832 * 110., i = floor(A), fr = floor(uT * 9.), h = h21(vec2(i, fr)), f = abs(fract(A) - .5) * 2., R = .40 + .42 * h; float a = step(.5, h21(vec2(i, fr + 7.))) * smoothstep(1., .55, f + .35 * (1. - smoothstep(R, R + .5, length(q)))) * smoothstep(R, R + .05, length(q)) * uFoco.z; s = por(s, vec4(vec3(uFoco.w) * a, a)); }
  if (uRiscos > .001) { float fr = floor(uT * 10.), y = floor(uv.y * 90.), h = h21(vec2(y, fr)), x = h21(vec2(y, fr + 3.)); float a = step(.945, h) * smoothstep(.5, .0, abs(uv.x - x) - .15 - .35 * h21(vec2(y, 9.))) * uRiscos; s = por(s, vec4(vec3(1., .01, .30) * a * .9, a * .55)); }
  if (uClarao.a > .001) s = por(s, vec4(uClarao.rgb * uClarao.a, uClarao.a));
  return s; }`;
const FRAG = `
varying vec2 vU; uniform sampler2D tela; uniform float uBloom, uAber, uVinheta, uSat, uCorte; uniform vec4 uLente[${NLENTE}]; uniform float uLenteT[${NLENTE}];
${RUIDO}${VEU}
void main() { vec2 uv = vU, asp = vec2(uTam.x / uTam.y, 1.); float ab = uAber;
  for (int i = 0; i < ${NLENTE}; i++) { vec4 l = uLente[i]; if (l.w == 0. || l.z <= 0.) continue; vec2 q = (uv - l.xy) * asp; float r = length(q) + 1e-4;
    if (uLenteT[i] < .5) { float k = r / l.z; uv -= q / r / asp * l.w * l.z * .5 / (k * k * 3. + .35) * smoothstep(2.6, .9, k); }
    else { float k = (r - l.z) / (.10 * l.z + .02), o = exp(-k * k); uv -= q / r / asp * l.w * o; ab += abs(l.w) * o * .25; } }
  if (uCorte > .001) { float y = floor(uv.y * 14. + 3. * h21(vec2(floor(uT * 20.), 1.))), h = h21(vec2(y, floor(uT * 20.))); uv.x += (h - .5) * .16 * uCorte * step(.45, h21(vec2(y, 5.))); ab += .006 * uCorte; }
  vec3 c; vec2 da = (uv - .5) * ab * 2. + vec2(ab, 0.);
  if (ab > .0002) c = vec3(texture2D(tela, uv + da).r, texture2D(tela, uv).g, texture2D(tela, uv - da).b); else c = texture2D(tela, uv).rgb;
  if (uBloom > .01) { vec3 b = vec3(0.); vec2 e = 1. / uTam; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.); b += textureLod(tela, uv + o * e * 6., 3.5).rgb * .5 + textureLod(tela, uv + o.yx * e * 22., 5.3).rgb * .5; } b *= .25; float l = max(b.r, max(b.g, b.b)); c += b * smoothstep(.55, 1.25, l) * uBloom; }
  float l = dot(c, vec3(.25, .6, .15)); c = mix(vec3(l), c, uSat); vec2 q = (vU - .5) * vec2(1., .9); c *= 1. - uVinheta * smoothstep(.12, .62, dot(q, q) * 1.35);
  vec4 v = veu(vU); c = c * (1. - v.a) + v.rgb; c = max(c, 0.); c = mix(c, 1. - exp(-c * 1.35), smoothstep(.7, 1.6, l) * .5);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
export function criarPos(renderer) {
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const vs = 'varying vec2 vU; void main() { vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', un = { ...V, uT: U.uT };
  const cheio = new T.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: FRAG, depthTest: false, depthWrite: false }), so = new T.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: `varying vec2 vU; ${RUIDO}${VEU} void main() { vec4 v = veu(vU); if (v.a < .004) discard; gl_FragColor = v;\n#include <colorspace_fragment>\n}`, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const m = new T.Mesh(tri, cheio), sc = new T.Scene(), cam = new T.Camera(); m.frustumCulled = false; sc.add(m); let alvo = null, qual = 1; const t = new T.Vector2();
  function preparar() {
    renderer.getDrawingBufferSize(t); V.uTam.value.copy(t); if (!qual) { alvo?.dispose(); alvo = null; return; } const s = qual > 1 ? 4 : 2; if (alvo && alvo.width === t.x && alvo.height === t.y && alvo.samples === s) return; alvo?.dispose();
    alvo = new T.WebGLRenderTarget(Math.max(1, t.x), Math.max(1, t.y), { samples: s, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false }); alvo.texture.colorSpace = T.SRGBColorSpace; V.tela.value = alvo.texture;
  }
  return {
    ajustar(q) { qual = q; preparar(); },
    desenhar(cena, camera) {
      preparar(); const ac = renderer.autoClear; renderer.autoClear = true;
      if (!qual) { renderer.setRenderTarget(null); renderer.render(cena, camera); if (V.uRiscos.value + V.uClarao.value.w + V.uFoco.value.z + V.uBorda.value.w > .004) { m.material = so; renderer.autoClear = false; renderer.render(sc, cam); } }
      else { renderer.setRenderTarget(alvo); renderer.render(cena, camera); renderer.setRenderTarget(null); m.material = cheio; const sa = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.render(sc, cam); renderer.shadowMap.autoUpdate = sa; }
      renderer.autoClear = ac;
    },
    descartar() { alvo?.dispose(); tri.dispose(); cheio.dispose(); so.dispose(); },
  };
}
