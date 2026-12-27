// Poeira, fogo, faíscas, tinta, cacos e marcas. Cada partícula é uma linha fixa da reserva com posição, velocidade e
// hora de nascer: o lugar dela sai da conta no shader, a partir do relógio da poeira. Por isso ela para com o tempo
// parado, corre com o tempo acelerado e refaz o caminho para trás quando o tempo volta, sem nenhum caso especial.
import * as T from 'three';
import { U, UNI, LEIS, SAIDA } from './glsl.js';
export const P = { fumaca: 0, fogo: 1, faisca: 2, tinta: 3, brilho: 4, estrela: 5, gota: 6, folha: 7, anel: 8, brasa: 9, raio: 10, estouro: 11, fios: 12, risco: 13 };
const COR = new T.Color(); const RGB = new Map();
export const rgb = c => { if (typeof c !== 'string') return c; let r = RGB.get(c); if (!r) { COR.set(c); RGB.set(c, r = [COR.r, COR.g, COR.b]); } return r; };
let sem = 1; export const acaso = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; }; // acaso só de aparência
export const ao = (a, b) => a + acaso() * (b - a);

const VERT = `
attribute vec4 a0, a1, a2, a3, a4, a5; varying vec2 vU; varying vec4 vC, vD; varying vec4 vI; varying vec3 vMundo;
${UNI}
void main() {
  float t = (a3.w > .5 ? uT : uTp) - a0.w, u = t / a1.w; if (u < 0. || u >= 1. || a1.w <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float k = max(a2.z, .02), e = exp(-k * t), s = (1. - e) / k; vec3 p = a0.xyz + a1.xyz * s, v = a1.xyz * e; p.y -= a2.w / k * (t - s); v.y -= a2.w * s;
  if (p.y < a3.z) { p.y = a3.z; v *= .02; }
  float tam = mix(a2.x, a2.y, 1. - (1. - u) * (1. - u)); int tipo = int(a3.x + .5); vec4 q = viewMatrix * vec4(p, 1.); vec2 c = position.xy;
  float ang = a3.y * 6.283 + (tipo == 0 || tipo == 7 ? t * (a3.y - .5) * 3. : 0.); vU = c;
  if (tipo == 2 || tipo == 6 || tipo == 13) { vec3 vv = mat3(viewMatrix) * v; float l = length(vv.xy), g = tipo == 6 ? min(.05 * l, 1.4) : tipo == 13 ? a2.y / max(a2.x, .001) : min(.16 * l, 9.); vec2 d = l > .01 ? vv.xy / l : vec2(0., 1.); if (tipo == 13) tam = a2.x * (1. - u); q.xy += (d * c.y * (1. + g) + vec2(-d.y, d.x) * c.x) * tam; }
  else if (tipo == 8) { vec3 n = normalize(a1.xyz + vec3(0., 1e-4, 0.)), x = normalize(cross(n, abs(n.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), y = cross(n, x); p = a0.xyz; q = viewMatrix * vec4(p + (x * c.x + y * c.y) * tam, 1.); }
  else { float C = cos(ang), S = sin(ang); q.xy += mat2(C, S, -S, C) * c * tam; if (tipo != 0 && tipo != 7) q.z += min(.4, tam * .4); }
  vMundo = p; vC = a4; vD = a5; vI = vec4(u, a3.y, float(tipo), a3.w);
  if (tipo < 2) { // fumaça e fogo abrem caminho para o olho: somem junto da câmera e na linha até quem se controla
    float z = distance(p, cameraPosition), f = smoothstep(tam * .8 + .5, tam * 2.2 + 1.8, z); vec3 ca = uAlvo - cameraPosition; float h = dot(p - cameraPosition, ca) / max(.01, dot(ca, ca)), l = distance(p, cameraPosition + ca * min(h, 1.));
    if (uFura > 0. && h < 1.06) f *= mix(.12, 1., smoothstep(tam * .5 + .2, tam * 1.3 + .8, l)); vD.a *= f; } gl_Position = projectionMatrix * q;
  if (tipo < 2) { vec4 m = projectionMatrix * viewMatrix * vec4(p, 1.); vec2 d = m.xy / max(m.w, .01) * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.); float R = tam * projectionMatrix[1][1] / max(m.w, .5); vD.a *= mix(tipo == 0 ? .22 : .6, 1., smoothstep(R * .35 + .05, R * .9 + .22, length(d))); } // a mira nunca fica tapada
}`;
const FRAG = `
varying vec2 vU; varying vec4 vC, vD, vI; varying vec3 vMundo;
${UNI}${LEIS}
float ponta(vec2 p, float n, float s, float fundo) { float a = atan(p.y, p.x) / 6.2832 * n, i = floor(a), f = abs(fract(a) - .5) * 2., R = mix(1., .55, h21(vec2(i, s * 91.))); return length(p) - mix(fundo, R, pow(1. - f, 1.6)); }
void main() {
  float u = vI.x, s = vI.y, r = length(vU); int tipo = int(vI.z + .5); vec3 c = vC.rgb; float a = 0., soma = vC.a; vec2 p = vU;
  if (tipo == 0) { // fumaça em bolas, sombreada em dois tons como desenho
    float n = rv2(p * 2.3 + s * 40.) * .5 + rv2(p * 5.1 + s * 80. + u) * .25, R = .62 + n * .5; if (r > R) discard;
    float corr = rv2(p * 3.4 + s * 17. - u * .7); if (corr < u * 1.35 - .42) discard;
    vec3 N = normalize(vec3(p + (n - .35) * .5, sqrt(max(.02, 1. - r * r)))), l = normalize(mat3(viewMatrix) * uSolDir); float lu = dot(N, l) + (n - .35) * .9;
    c = mix(vD.rgb, mix(vD.rgb, vC.rgb, .6), smoothstep(-.42, -.30, lu)); c = mix(c, vC.rgb, smoothstep(.0, .12, lu)); c = mix(c, min(vC.rgb * 1.22 + .07, 1.), smoothstep(.48, .58, lu)); c = mix(c, uSolCor * .95, smoothstep(R - .20, R - .03, r) * smoothstep(-.1, .5, lu) * .75);
    c *= 1. - uNoite * .62; c += vec3(1.3, .42, .07) * step(1.5, vC.a) * exp(-u * 6.) * smoothstep(.75, .1, lu + r * .4); c += luzes(vC.rgb, vMundo, vec3(0.)) * .8;
    a = vD.a * smoothstep(R, R - .16, r) * smoothstep(0., .06, u) * (1. - .45 * u); soma = 0.;
  } else if (tipo == 1) { // fogo: amarelo no miolo, laranja, vermelho, e vira fumaça escura
    float n = rv2(p * 2.6 + s * 40. + vec2(0., -u * 2.)) * .6 + rv2(p * 6. + s * 80.) * .3, R = .6 + n * .5; if (r > R || rv2(p * 3. + s * 33.) < u * 1.5 - .55) discard; float q = r / R + u * 1.15 + (n - .4) * .7;
    c = q < .55 ? vec3(1., .93, .55) : q < .95 ? vec3(1., .58, .06) : q < 1.35 ? vec3(.86, .16, .015) : mix(vec3(.46, .30, .28), vec3(.70, .60, .58), smoothstep(1.35, 1.8, q)); a = vD.a * (q < 1.35 ? 1. : .72); soma = q < 1.35 ? .35 : 0.; c *= q < .95 ? 1.25 : 1.;
  } else if (tipo == 2) { a = smoothstep(1., .1, abs(p.x)) * smoothstep(1., .55, abs(p.y)) * (1. - u * u); c = mix(c, vec3(1., .97, .85), smoothstep(.55, 0., abs(p.x)) * .8); }
  else if (tipo == 3) { float R = ponta(p, 13., s, .30); if (R > 0.) discard; float w = fwidth(R); c = mix(vC.rgb, vD.rgb, step(-.1, R)); a = step(u * 1.3 - .3, rv2(p * 5. + s * 9.)); soma = 0.; }
  else if (tipo == 4) { a = pow(max(0., 1. - r), 2.2) * (1. - u); }
  else if (tipo == 5) { float q = abs(p.x) * abs(p.y) * 26. + r * 1.15; a = smoothstep(1., .55, q) * sin(3.1416 * u); c = mix(c, vec3(1.), smoothstep(.5, .1, q)); }
  else if (tipo == 6) { // gota de tinta: cor chapada, contorno grosso, um brilho só
    if (r > .95) discard; c = r > .66 ? vec3(.030, .002, .008) : vC.rgb; c = mix(c, vec3(1., .72, .70), step(length(p - vec2(-.22, .26)), .15)); a = 1.; soma = 0.; }
  else if (tipo == 7) { float q = max(abs(p.x) * 1.9 + p.y * p.y * .8, abs(p.y)); if (q > .85) discard; c = mix(vC.rgb, vC.rgb * .6, step(0., p.x)) * (1. - uNoite * .7); a = 1.; soma = 0.; }
  else if (tipo == 8) { float g = mix(.22, .03, u); a = smoothstep(1., .94, r) * smoothstep(1. - g - .16, 1. - g * .4, r) * (1. - u) * vD.a; }
  else if (tipo == 9) { if (max(abs(p.x), abs(p.y)) > .8) discard; c = mix(vec3(1., .75, .25), mix(vC.rgb, vec3(.02), .6), smoothstep(.1, .8, u)); a = 1.; soma = .6 * (1. - u); }
  else if (tipo == 10) { float y = p.y * 3., x = p.x + (rv2(vec2(y * 2. + s * 50., floor(uT * 12.))) - .5) * 1.1 * (1. - p.y * p.y); float d = abs(x); a = smoothstep(.16, .03, d) * (1. - u); a += smoothstep(.5, 0., d) * .25 * (1. - u); a *= smoothstep(1., .8, abs(p.y)); c = mix(vC.rgb, vD.rgb, smoothstep(.09, .02, d)); }
  else if (tipo == 11) { // impacto: miolo branco, borda da cor de quem bateu, contorno de tinta
    float R = ponta(p, 9., s, .34 + .1 * u); if (R > 0. || r < u * u * .85) discard; c = R > -.07 ? vec3(.02, .006, .02) : R > -.24 ? vC.rgb : vec3(1., .98, .90); a = 1.; soma = 0.; }
  else if (tipo == 12) { float A = atan(p.y, p.x) / 6.2832 * 46., i = floor(A), h = h21(vec2(i, s * 77.)), f = abs(fract(A) - .5); float R0 = .35 + .4 * h + u * .4; a = step(.42, h) * smoothstep(.42, .1, f * (1.4 - r * .4) + .25) * smoothstep(R0, R0 + .12, r) * smoothstep(1., .75, r) * (1. - u); }
  else { a = smoothstep(1., .2, abs(p.x)) * smoothstep(1., -.3, p.y) * smoothstep(-1., -.9, p.y) * (1. - u); }
  if (a < .004) discard; c = leis(c, vMundo, vI.w); a *= tipo == 0 || tipo == 4 ? smoothstep(.25, 1.6, distance(vMundo, cameraPosition)) : 1.;
  gl_FragColor = vec4(c * a, a * (1. - soma));
  ${SAIDA}
}`;
const quadro = () => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
export const PREMULT = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };

// Reserva sem nada vivo não é desenhada: no celular fraco, chamada vazia também custa
class Reserva { // linhas fixas, reescritas em roda
  constructor(geo, n, campos) { this.n = n; this.i = 0; this.a = 0; this.ate = this.ateT = -1; this.at = []; geo.instanceCount = n; for (const c of campos) { const b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(T.DynamicDrawUsage); geo.setAttribute(c, b); this.at.push(b); } }
  acorda(vida) { this.ate = Math.max(this.ate, U.uTp.value + vida); this.ateT = Math.max(this.ateT, U.uT.value + vida); }
  get viva() { return U.uTp.value < this.ate || U.uT.value < this.ateT; }
  linha() { const i = this.i; this.i = (i + 1) % this.n; this.a++; return i; }
  // O futuro foi desfeito: some tudo que nasceu depois de `t`. nasce, real, vida: [atributo, posição]
  esquecer(t, nasce, real, vida, a = null) { // a: só dentro deste círculo
    if (t < -1e8) this.ate = this.ateT = -1; const N = this.at[nasce[0]].array, V = this.at[vida[0]], R = real && this.at[real[0]].array; let n = 0; const O = this.at[0].array; for (let i = 0; i < this.n * 4; i += 4) if (N[i + nasce[1]] > t && !(a && Math.hypot(O[i] - a.x, O[i + 2] - a.z) > a.r) && !(R && R[i + real[1]] > .5) && V.array[i + vida[1]]) { V.array[i + vida[1]] = 0; n++; } if (n) { V.clearUpdateRanges(); V.needsUpdate = true; } if (n) this.a = this.n; }
  enviar() { if (!this.a) return; const m = Math.min(this.a, this.n), ini = (this.i - m + this.n) % this.n; for (const b of this.at) { if (b.updateRanges.length > 12) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); } else if (ini + m <= this.n) b.addUpdateRange(ini * 4, m * 4); else { b.addUpdateRange(ini * 4, (this.n - ini) * 4); b.addUpdateRange(0, (ini + m - this.n) * 4); } b.needsUpdate = true; } this.a = 0; }
}
const NADA = [0, 0, 0];
export const FARTURA = { n: 1 }; // qualidade: quanto da fumaça existe. A que fica cresce um pouco para o volume não murchar
export function criarParticulas(cena, n = 1400) {
  const mat = new T.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, ...PREMULT }), camadas = [];
  for (const [ordem, q] of [[20, n * .45 | 0], [30, n * .55 | 0]]) { const g = quadro(), m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = ordem; cena.add(m); camadas.push({ m, r: new Reserva(g, q, ['a0', 'a1', 'a2', 'a3', 'a4', 'a5']) }); }
  // o: { v:[x,y,z], vida, tam, fim, freio, peso, cor, cor2, op, soma, chao, real, semente, t }
  function por(tipo, x, y, z, o) {
    const poupa = tipo === P.fumaca && FARTURA.n < 1; if (poupa && acaso() > FARTURA.n) return;
    const { r } = camadas[tipo === P.fumaca || tipo === P.folha ? 0 : 1], i = r.linha() * 4, v = o.v || NADA, c = rgb(o.cor || '#ffffff'), d = rgb(o.cor2 || o.cor || '#ffffff'), [a, b, e, f, g, h] = r.at.map(q => q.array);
    a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = o.t ?? (o.real ? U.uT.value : U.uTp.value); b[i] = v[0]; b[i + 1] = v[1]; b[i + 2] = v[2]; b[i + 3] = o.vida || 1; r.acorda((o.vida || 1) + Math.max(0, o.t === undefined ? 0 : 6));
    e[i] = o.tam || .2; e[i + 1] = (o.fim ?? e[i]) * (poupa ? 1.18 : 1); e[i + 2] = o.freio || 0; e[i + 3] = o.peso || 0; f[i] = tipo; f[i + 1] = o.semente ?? acaso(); f[i + 2] = o.chao ?? -1e4; f[i + 3] = o.real ? 1 : 0;
    g[i] = c[0]; g[i + 1] = c[1]; g[i + 2] = c[2]; g[i + 3] = o.soma ?? 1; h[i] = d[0]; h[i + 1] = d[1]; h[i + 2] = d[2]; h[i + 3] = o.op ?? 1;
  }
  return { por, enviar() { for (const c of camadas) { c.m.visible = c.r.viva; c.r.enviar(); } }, esquecer(t, a) { for (const c of camadas) c.r.esquecer(t, [0, 3], [3, 3], [1, 3], a); }, limpar() { for (const c of camadas) { c.r.ate = c.r.ateT = -1; for (const b of c.r.at) { b.array.fill(0); b.clearUpdateRanges(); b.needsUpdate = true; } } }, descartar() { for (const c of camadas) { cena.remove(c.m); c.m.geometry.dispose(); } mat.dispose(); } };
}

// Fragmentos sólidos: voam, giram, batem no chão, quicam uma vez e param. Tudo é conta fechada no shader.
export function criarFragmentos(cena, tratar, n = 700) {
  const base = new T.BoxGeometry(1, 1, 1).toNonIndexed(), p = base.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .55 * Math.sin(x * 12.9 + y * 7.3 + z * 4.1) * .6; p.setXYZ(i, x * k, y * k * .8, z * k); } base.computeVertexNormals();
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); const r = new Reserva(g, n, ['a0', 'a1', 'a2', 'a3']);
  const corpo = `
    float t = uTp - a0.w, u = t / a1.w, tam = u < 0. || u >= 1. ? 0. : a2.x * smoothstep(1., .85, u); vec3 vv = a1.xyz, pp = a0.xyz; float ch = a2.z, g = 9.8;
    float gira = t; float t1 = (vv.y + sqrt(max(0., vv.y * vv.y + 2. * g * max(0., pp.y - ch)))) / g;
    if (t < t1) pp += vv * t - vec3(0., .5 * g * t * t, 0.);
    else { pp += vv * t1; float v2 = (g * t1 - vv.y) * .32, t2 = 2. * v2 / g, q = min(t - t1, t2); pp.xz += vv.xz * .45 * q; pp.y = ch + v2 * q - .5 * g * q * q; gira = t1 + q * .6; }
    vec3 ex = normalize(vec3(sin(a2.y * 91.), cos(a2.y * 57.), sin(a2.y * 23.)) + .01); float an = gira * (4. + 14. * fract(a2.y * 7.)) + a2.y * 40., C = cos(an), S = sin(an);
    mat3 RR = mat3(C + ex.x * ex.x * (1. - C), ex.y * ex.x * (1. - C) + ex.z * S, ex.z * ex.x * (1. - C) - ex.y * S, ex.x * ex.y * (1. - C) - ex.z * S, C + ex.y * ex.y * (1. - C), ex.z * ex.y * (1. - C) + ex.x * S, ex.x * ex.z * (1. - C) + ex.y * S, ex.y * ex.z * (1. - C) - ex.x * S, C + ex.z * ex.z * (1. - C));`;
  const pecas = '\nattribute vec4 a0, a1, a2, a3; uniform float uTp; varying vec3 vCorF;';
  const mat = new T.MeshLambertMaterial(); mat.onBeforeCompile = s => {
    s.uniforms.uTp = U.uTp; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + pecas).replace('#include <beginnormal_vertex>', corpo + 'vec3 objectNormal = RR * normal; vCorF = a3.rgb;').replace('#include <begin_vertex>', 'vec3 transformed = pp + RR * (position * tam * vec3(1., .6 + a3.w * .7, 1.));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCorF;').replace('#include <color_fragment>', 'diffuseColor.rgb = vCorF;');
  }; mat.customProgramCacheKey = () => 'fragm'; tratar(mat, {});
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; cena.add(m);
  return {
    por(x, y, z, vx, vy, vz, tam, vida, chao, cor) { const i = r.linha() * 4, [a, b, c, d] = r.at.map(q => q.array); a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = U.uTp.value; b[i] = vx; b[i + 1] = vy; b[i + 2] = vz; b[i + 3] = vida; r.acorda(vida); c[i] = tam; c[i + 1] = acaso(); c[i + 2] = chao + tam * .3; const k = rgb(cor), e = ao(.8, 1.12); d[i] = k[0] * e; d[i + 1] = k[1] * e; d[i + 2] = k[2] * e; d[i + 3] = acaso(); },
    esquecer(t, a) { r.esquecer(t, [0, 3], null, [1, 3], a); }, enviar() { m.visible = r.viva; r.enviar(); }, descartar() { cena.remove(m); g.dispose(); mat.dispose(); },
  };
}

// Marcas no cenário: rachadura de soco, buraco de bala, queimado, sangue.
export const MARCA = { racha: 0, bala: 1, queima: 2, sangue: 3 };
export function criarMarcas(cena, n = 160) {
  const g = quadro(), r = new Reserva(g, n, ['a0', 'a1', 'a2', 'a3']), donos = new Array(n).fill(null); let ronda = 0, mostra = true;
  const mat = new T.ShaderMaterial({ uniforms: U, ...PREMULT, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: `attribute vec4 a0, a1, a2, a3; varying vec2 vU; varying vec4 vC; varying vec3 vI, vMundo; ${UNI}
      void main() { float u = (uTp - a0.w) / a2.y; if (u < 0. || u >= 1. || a2.y <= 0.) { gl_Position = vec4(2.); return; } vec3 N = normalize(a1.xyz), x = normalize(cross(N, abs(N.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), y = cross(N, x); float an = a2.w * 6.283, C = cos(an), S = sin(an); vec2 q = mat2(C, S, -S, C) * position.xy * a2.x; vU = position.xy; vC = a3; vI = vec3(u, a2.w, a2.z); vMundo = a0.xyz + x * q.x + y * q.y + N * .015; gl_Position = projectionMatrix * viewMatrix * vec4(vMundo, 1.); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec3 vI, vMundo; ${UNI}${LEIS}
      void main() { vec2 p = vU; float r = length(p), s = vI.y, a = 0., A = atan(p.y, p.x); vec3 c = vC.rgb; int t = int(vI.z + .5);
        if (t == 0) { float n = 9., k = A / 6.2832 * n + s * 9. + (rv2(p * 5. + s * 50.) - .5) * .9, i = floor(k), L = .45 + .55 * h21(vec2(mod(i, n), s * 77.)); float f = abs(fract(k) - .5) * r; a = smoothstep(.055, .03, f + r * .045 * step(.3, r)) * step(r, L); a = max(a, smoothstep(.045, .02, abs(r - .30 - .06 * rv2(vec2(A * 3., s * 9.)))) * step(.35, h21(vec2(i, s))) ); a = max(a, smoothstep(.2, .12, r) * .85); }
        else if (t == 1) { a = smoothstep(.42, .36, r); a = max(a, .5 * smoothstep(1., .4, r + rv2(vec2(A * 4., s * 40.)) * .4)); }
        else if (t == 2) { a = .8 * smoothstep(1., .25, r + (rv2(p * 4. + s * 30.) - .5) * .7); }
        else { // mancha gráfica: pingos alongados saindo do miolo, chapada e com contorno
          float k = A / 6.2832 * 11. + s * 11., i = floor(k), h = h21(vec2(mod(i, 11.), s * 70.)), f = abs(fract(k) - .5) * 2., R = .34 + .10 * rv2(vec2(cos(A), sin(A)) * 2. + s * 60.) + (.12 + .5 * h * h) * pow(1. - f, 2.4); float d = r - R;
          vec2 g = vec2(cos((i + .5 - s * 11.) / 11. * 6.2832), sin((i + .5 - s * 11.) / 11. * 6.2832)) * (.58 + .5 * h * h * .8); d = min(d, h > .45 ? length(p - g) - .05 - .05 * h : 1.); a = smoothstep(.012, -.012, d); c = mix(c, vec3(.030, .002, .008), smoothstep(-.055, -.035, d)); }
        a *= smoothstep(1., .8, vI.x) * vC.a; if (a < .01) discard; c = leis(nevoa(c * (1. - uNoite * .6), vMundo), vMundo, 0.); gl_FragColor = vec4(c * a, a);
        ${SAIDA}
      }` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; cena.add(m);
  return {
    por(tipo, x, y, z, nx, ny, nz, tam, { vida = 40, cor = '#140a12', op = .9 } = {}) { const i = r.linha(), j = i * 4, [a, b, c, d] = r.at.map(q => q.array), k = rgb(cor); a[j] = x; a[j + 1] = y; a[j + 2] = z; a[j + 3] = U.uTp.value; b[j] = nx; b[j + 1] = ny; b[j + 2] = nz; c[j] = tam; c[j + 1] = vida; r.acorda(vida); c[j + 2] = tipo; c[j + 3] = acaso(); d[j] = k[0]; d[j + 1] = k[1]; d[j + 2] = k[2]; d[j + 3] = op; donos[i] = ny > .7 ? null : [x - nx * .2, y - ny * .2, z - nz * .2]; },
    // A parede atrás sumiu? A marca some junto.
    conferir(solido) { for (let q = 0; q < 6; q++) { const i = ronda = (ronda + 1) % n, d = donos[i]; if (d && !solido(d[0], d[1], d[2])) { donos[i] = null; r.at[2].array[i * 4 + 1] = 0; r.at[2].addUpdateRange(i * 4, 4); r.at[2].needsUpdate = true; } } },
    ver(v) { mostra = v; }, esquecer(t, a) { r.esquecer(t, [0, 3], null, [2, 1], a); }, enviar() { m.visible = mostra && r.viva; r.enviar(); }, descartar() { cena.remove(m); g.dispose(); mat.dispose(); },
  };
}
