// Pós-efeito em um passe só. A cena vai para um alvo do tamanho da tela; o brilho sai das cópias reduzidas dele
// (mipmaps), sem passes extras. Qualidade 0 pula o alvo e desenha só o véu por cima.
import * as T from 'three';
import { U, RUIDO } from './glsl.js';
export const NLENTE = 5;
export const V = { // o que a tela inteira sente
  tela: { value: null }, uTam: { value: new T.Vector2(1, 1) }, uBloom: { value: .5 }, uAber: { value: 0 }, uVinheta: { value: .22 }, uSat: { value: 1.08 },
  uLente: { value: Array.from({ length: NLENTE }, () => new T.Vector4()) }, uLenteT: { value: new Float32Array(NLENTE) }, // x, y (0..1), raio (altura = 1), força. tipo 0 puxa, 1 anel que passa
  uRiscos: { value: 0 }, uCorte: { value: 0 }, uTunel: { value: 0 }, uRelogio: { value: new T.Vector2() }, // túnel que suga de volta (Bites the Dust); ponteiro e força (Mandom)
  uInverte: { value: 0 }, uClarao: { value: new T.Vector4(1, 1, 1, 0) }, uFoco: { value: new T.Vector4(.5, .5, 0, 0) }, uBorda: { value: new T.Vector4(0, 0, 0, 0) },
};
const VEU = `
uniform float uRiscos, uT, uTunel; uniform vec2 uRelogio; uniform vec4 uClarao, uFoco, uBorda; uniform vec2 uTam;
vec4 por(vec4 a, vec4 b) { return vec4(b.rgb + a.rgb * (1. - b.a), b.a + a.a * (1. - b.a)); }
vec4 veu(vec2 uv) { vec4 s = vec4(0.); vec2 p = (uv - .5) * vec2(uTam.x / uTam.y, 1.); float r = length(p);
  if (uBorda.a > .001) { float b = smoothstep(.35, 1.05, r + rv2(vec2(atan(p.y, p.x) * 4., uT * .7)) * .22) * uBorda.a; s = vec4(uBorda.rgb * b, b); }
  if (uFoco.z > .001) { vec2 q = (uv - uFoco.xy) * vec2(uTam.x / uTam.y, 1.); float A = atan(q.y, q.x) / 6.2832 * 170., i = floor(A), fr = floor(uT * 9.), h = h21(vec2(i, fr)), f = abs(fract(A) - .5) * 2., R = .40 + .42 * h; float a = step(.5, h21(vec2(i, fr + 7.))) * smoothstep(1., .55, f + .35 * (1. - smoothstep(R, R + .5, length(q)))) * smoothstep(R, R + .05, length(q)) * uFoco.z * .75; s = por(s, vec4(vec3(uFoco.w) * a, a)); }
  if (uRiscos > .001) { // riscos à mão: tortos, falhados, cada um com a sua grossura
    for (int i = 0; i < 7; i++) { float fi = float(i), fr = floor(uT * 7. + fi * .37), h = h21(vec2(fi, fr)), g = h21(vec2(fr, fi + 5.)), k = h21(vec2(fi + 9., fr)); if (k < .35) continue; float x = uv.x - g, L = .06 + .30 * k * k, y = uv.y - h - (rv2(vec2(uv.x * 5. + fi * 7., fr)) - .5) * .035 - x * (g - .5) * .10; float w = (.0008 + .0022 * k) * (1. - min(1., abs(x) / L)); float a = smoothstep(w + .0012, w * .5, abs(y)) * step(abs(x), L) * smoothstep(.34, .52, rv2(vec2(uv.x * 38., fi + fr * 3.))) * min(1., uRiscos * 1.3); s = por(s, vec4(mix(vec3(1., .02, .22), vec3(1., .55, .5), k * k) * a, a * .5)); } }
  if (uTunel > .001) { // riscos magenta e brancos correndo para o fundo
    float A = atan(p.y, p.x) / 6.2832, z = 1. / (r + .05), pa = A * 90., i = floor(pa), h = h21(vec2(i, 4.)), g = fract(z * (.10 + .10 * h) + uT * (1.2 + h) + h * 7.), k = step(.25, h21(vec2(i, 9.))) * smoothstep(0., .35, g) * smoothstep(1., .8, g) * smoothstep(.5, .2, abs(fract(pa) - .5)); float on = rv2(p / (r + .02) * 3. + vec2(z * .5 + uT * 3., 0.));
    vec3 t = mix(vec3(.16, .0, .12), vec3(.85, .02, .42), smoothstep(.3, .8, on)); t = mix(t, h > .55 ? vec3(1.) : vec3(1., .35, .75), k); t = mix(t, vec3(1.), smoothstep(5., 13., z)); float a = smoothstep(1.05 - uTunel * 1.25, 1.25 - uTunel * 1.25, r + .12 * on); s = por(s, vec4(t * a, a)); }
  if (uRelogio.y > .001) { vec2 q = p / .20; float R = length(q), an = atan(q.x, q.y) / 6.2832, tg = abs(fract(an * 12. + .5) - .5) / 12. * 6.283 * R, tq = abs(fract(an * 60. + .5) - .5) / 60. * 6.283 * R; float x = max(smoothstep(.05, .028, abs(R - .96)), max(smoothstep(.02, .010, tg) * step(.76, R), smoothstep(.009, .004, tq) * step(.87, R)) * step(R, .94)); vec2 u = vec2(sin(uRelogio.x), cos(uRelogio.x)); float al = dot(q, u); x = max(x, smoothstep(.026, .014, abs(dot(q, vec2(u.y, -u.x))) * (1. + max(0., al))) * step(-.2, al) * step(al, .84)); x = max(x, smoothstep(.055, .04, R)); s = por(s, vec4(vec3(1., .74, .22) * x, x) * uRelogio.y); }
  if (uClarao.a > .001) s = por(s, vec4(uClarao.rgb * uClarao.a, uClarao.a));
  return s; }`;
const FRAG = `
varying vec2 vU; uniform sampler2D tela; uniform float uBloom, uAber, uVinheta, uSat, uCorte, uInverte; uniform vec4 uLente[${NLENTE}]; uniform float uLenteT[${NLENTE}];
${RUIDO}${VEU}
void main() { vec2 uv = vU, asp = vec2(uTam.x / uTam.y, 1.); float ab = uAber;
  for (int i = 0; i < ${NLENTE}; i++) { vec4 l = uLente[i]; if (l.w == 0. || l.z <= 0.) continue; vec2 q = (uv - l.xy) * asp; float r = length(q) + 1e-4;
    if (uLenteT[i] < .5) { float k = r / l.z; float o = l.w * l.z * .5 / (k * k * 3. + .35) * smoothstep(2.6, .9, k) * smoothstep(.30, .62, k); uv -= q / r / asp * clamp(o, -.6 * r, .6 * r); } // o miolo fica nítido, o que está em volta é que entorta
    else if (uLenteT[i] > 1.5) { float k = r / l.z; uv.x += sin(uv.y * uTam.y * .22 + uT * 34.) * l.w * .02 * smoothstep(1., .25, k); } // a imagem treme em faixas
    else { float k = (r - l.z) / (.10 * l.z + .02), o = exp(-k * k); uv -= q / r / asp * l.w * o; ab += abs(l.w) * o * .25; } }
  if (uCorte > .001) { float y = floor(uv.y * 14. + 3. * h21(vec2(floor(uT * 20.), 1.))), h = h21(vec2(y, floor(uT * 20.))); uv.x += (h - .5) * .16 * uCorte * step(.45, h21(vec2(y, 5.))); ab += .006 * uCorte; }
  vec3 c; vec2 da = (uv - .5) * ab * 2. + vec2(ab, 0.);
  if (ab > .0002) c = vec3(texture2D(tela, uv + da).r, texture2D(tela, uv).g, texture2D(tela, uv - da).b); else c = texture2D(tela, uv).rgb;
  if (uBloom > .01) { vec3 b = vec3(0.); vec2 e = 1. / uTam; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., (i == 0 || i == 2) ? -1. : 1.); b += textureLod(tela, uv + o * e * 6., 3.5).rgb * .5 + textureLod(tela, uv + o.yx * e * 22., 5.3).rgb * .5; } b *= .25; float l = max(b.r, max(b.g, b.b)); c += b * smoothstep(.55, 1.25, l) * uBloom; }
  float l = dot(c, vec3(.25, .6, .15)); c = mix(vec3(l), c, uSat); vec2 q = (vU - .5) * vec2(1., .9); c *= 1. - uVinheta * smoothstep(.12, .62, dot(q, q) * 1.35);
  if (uInverte > .001) { float n = 1. - smoothstep(.12, .46, l); c = mix(c, vec3(n), uInverte); } vec4 v = veu(vU); c = c * (1. - v.a) + v.rgb; c = max(c, 0.); c = mix(c, 1. - exp(-c * 1.35), smoothstep(.7, 1.6, l) * .5);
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
      if (!qual) { renderer.setRenderTarget(null); renderer.render(cena, camera); if (V.uRiscos.value + V.uClarao.value.w + V.uFoco.value.z + V.uBorda.value.w + V.uTunel.value + V.uRelogio.value.y > .004) { m.material = so; renderer.autoClear = false; renderer.render(sc, cam); } }
      else { renderer.setRenderTarget(alvo); renderer.render(cena, camera); renderer.setRenderTarget(null); m.material = cheio; const sa = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.render(sc, cam); renderer.shadowMap.autoUpdate = sa; }
      renderer.autoClear = ac;
    },
    descartar() { alvo?.dispose(); tri.dispose(); cheio.dispose(); so.dispose(); },
  };
}
