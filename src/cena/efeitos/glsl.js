// Uniformes e trechos de shader que todos os materiais do jogo dividem. Aqui moram as leis visuais do mundo:
// quem escreve nestes uniformes é `poderes.js`, lendo o estado; quem lê é qualquer superfície, partícula ou o céu.
import * as T from 'three';
export const NLUZ = 4;
const v3 = () => new T.Vector3(), v4 = () => new T.Vector4(), cor = c => new T.Color(c);
export const U = {
  uCalmo: { value: 0 },          // menos movimento, sem clarões
  uT: { value: 0 },              // segundos reais, só para o que não pertence ao mundo
  uTp: { value: 0 },             // relógio da poeira: anda com o ritmo do mundo, para e volta com ele
  uTu: { value: 0 },             // relógio do universo (nuvens)
  uOnda: { value: v3() }, uRaio: { value: 0 }, uGrosso: { value: 8 }, // tempo parado: frente esférica que sai de quem parou
  uApaga: { value: 0 }, uApagaC: { value: v3() }, // tempo apagado, visto por quem apagou: a frente também é uma esfera
  uRebobina: { value: 0 },       // Mandom: tudo em dois tons
  uZero: { value: 0 },           // Requiem: o mundo de quem volta ao zero vira nebulosa
  uDominio: { value: v4() },     // Vazio Ilimitado visto de dentro: centro e raio
  uCosmo: { value: 0 },          // Made in Heaven: 0 a 1, quanto o tempo já disparou
  uCamada: { value: 0 },         // olhando de outra dimensão
  uAlvo: { value: v3() }, uFura: { value: 1 },  // buraco pontilhado entre a câmera e quem se controla
  uLuzP: { value: Array.from({ length: NLUZ }, v4) }, uLuzC: { value: Array.from({ length: NLUZ }, v3) }, // luzes dos poderes: posição e alcance; cor
  uVivo: { value: v3().set(1, 1, 0) }, uVultoC: { value: .06 }, // gosto: que cores continuam vivas no tempo parado (dourado, vermelho, azul); quanto do cenário sobra no tempo apagado
  uTinge: { value: v4() }, uTingeC: { value: v3().set(0, 0, 0) }, // um poder enorme toma a luz em volta dele: centro e força; cor que sobra
  uFuro: { value: v3().set(.42, .5, -.76) }, // para que lado fica o horizonte de eventos do Vazio
  uEscuro: { value: 0 },         // o Roxo come a luz da cidade: só o que ele ilumina aparece
  uValaA: { value: [v4(), v4()] }, uValaB: { value: [v4(), v4()] }, // o corte liso que o Roxo deixa: de A (raio em w) até B (quanto ainda brilha em w)
  uEstica: { value: 0 },         // o mundo se estica para longe quando o Vazio engole quem olha
  uPes: { value: Array.from({ length: 4 }, v4) }, uPiso: { value: 0 }, // Vazio: quem pisa no chão sem fim (x, z, raio, velocidade) e a altura dele
  uAbre: { value: 9 },           // s desde que o Vazio engoliu quem olha
  // ar e céu
  uSolDir: { value: v3().set(.4, .8, .3) }, uSolCor: { value: cor('#fff3dc') }, uZenite: { value: cor('#3f8fe0') }, uHorizonte: { value: cor('#cfeaff') },
  uNuvem: { value: cor('#ffffff') }, uNuvemS: { value: cor('#9fb9e6') }, uNoite: { value: 0 }, uFaixa: { value: 0 }, uEixo: { value: v3().set(0, 0, 1) }, uNevoa: { value: .0035 },
};
export const RUIDO = `
float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float rv2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + 1.), f.x), f.y); }
float rv3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y), mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + 1.), f.x), f.y), f.z); }
float pontos(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(.06711056, .00583715)))); }
float estrelas(vec3 d, float n, float dens) { vec3 q = d * n, i = floor(q), f = fract(q) - .5; float s = h31(i); vec3 o = (vec3(h31(i + 7.), h31(i + 13.), h31(i + 29.)) - .5) * .55; return step(1. - dens, s) * smoothstep(.17 * (.4 + .6 * fract(s * 57.)), .02, length(f - o)); }`;
export const UNI = `
uniform float uT, uTp, uTu, uRaio, uGrosso, uApaga, uRebobina, uZero, uCosmo, uCamada, uFura, uNoite, uFaixa, uNevoa, uAbre, uCalmo, uVultoC, uEscuro, uEstica, uPiso;
uniform vec3 uOnda, uApagaC, uAlvo, uSolDir, uSolCor, uZenite, uHorizonte, uNuvem, uNuvemS, uEixo, uVivo, uTingeC, uFuro; uniform vec4 uDominio, uTinge, uValaA[2], uValaB[2], uPes[4];
uniform vec4 uLuzP[${NLUZ}]; uniform vec3 uLuzC[${NLUZ}];`;
// As leis. `livre` = 1 para quem não é atingido por elas. Entrada e saída em luz linear.
export const LEIS = RUIDO + `
// O vazio do King Crimson: preto, estrelas avermelhadas.
vec3 vazioKC(vec3 d) {
  float n = rv3(d * 3.1 + vec3(0., uT * .02, 0.)); vec3 c = mix(vec3(.001, .0, .002), vec3(.05, .001, .012), n * n * n * 1.3);
  return c + vec3(1., .10, .09) * estrelas(d, 30., .20) * 1.2 + vec3(1., .42, .36) * estrelas(d + 3., 17., .14) * 1.3 + vec3(.7, .04, .10) * estrelas(d + 9., 52., .22); }
// Nebulosa do Requiem: roxo, verde e azul no lugar do vazio vermelho.
vec3 nebulosa(vec3 d, float t) {
  vec3 q = d * 2.3 + vec3(t * .05, -t * .03, 0.); float a = rv3(q + rv3(q * 1.7) * 1.4), b = rv3(q * 2.1 + 11. - a), e = rv3(q * 4.3 + b * 1.5);
  vec3 c = mix(vec3(.012, .004, .05), vec3(.22, .03, .42), smoothstep(.3, .8, a)); c = mix(c, vec3(.02, .34, .26), smoothstep(.52, .9, b) * .8); c = mix(c, vec3(.05, .20, .75), smoothstep(.55, .95, e) * .7);
  c += vec3(1., .75, .30) * pow(smoothstep(.55, 1., a * .6 + e * .5), 3.) * .7;
  return c + vec3(1., .95, .85) * (estrelas(d, 24., .12) + .7 * estrelas(d + 5., 43., .12)); }
// Por dentro do Vazio Ilimitado: espaço, disco dourado e ciano em volta do horizonte de eventos.
vec3 infinitoV(vec3 d, float t) {
  vec3 o = normalize(uFuro), x = normalize(cross(o, vec3(0., 1., 0.))), y = cross(x, o); float f = dot(d, o); vec2 p = vec2(dot(d, x), dot(d, y)) / max(f, .12); float r = length(p), R = .25;
  vec2 q = mat2(.94, .34, -.34, .94) * p; float dq = length(q * vec2(1., 3.4)), ang = atan(q.y * 3.4, q.x);
  vec3 dd = normalize(d - (f > 0. ? .10 * (x * p.x + y * p.y) / max(r * r * r * 6., .06) * smoothstep(1.6, .3, r) : vec3(0.)));
  float n = rv3(dd * 2.6 + 4.), m = rv3(dd * 5.5 + n * 2.); vec3 c = mix(vec3(.004, .004, .02), vec3(.05, .03, .20), n * n) + vec3(.02, .16, .30) * pow(m, 4.) * 1.6 + vec3(.24, .03, .30) * pow(rv3(dd * 3.7 + 9.), 4.);
  c += vec3(.85, .95, 1.) * (estrelas(dd, 22., .16) + .8 * estrelas(dd + 2., 39., .16) + .5 * estrelas(dd + 8., 67., .14));
  if (f > 0.) { float fio = rv2(vec2(ang * 1.6 + 4. * log(dq + .05) - t * .5, dq * 9.)), faixa = smoothstep(R * 1.05, R * 1.5, dq) * smoothstep(R * 4.4, R * 1.7, dq);
    vec3 disco = mix(vec3(1.7, .95, .30), vec3(.25, .95, 1.5), smoothstep(R * 1.6, R * 3.8, dq)) * (.35 + 1.1 * fio * fio); float sombra = smoothstep(R * .93, R * .97, r);
    c = c * sombra + vec3(1.8, 1.25, .6) * exp(-abs(r - R) * 42.) + vec3(.35, .8, 1.) * exp(-abs(r - R * 1.18) * 30.) * .5; c += disco * faixa * (q.y < 0. ? 1. : sombra) * .8; }
  return c; }
// Entrar no Vazio: branco, túnel de riscos, e só então o espaço.
vec3 dominioV(vec3 d, vec3 olha) { vec3 c = infinitoV(d, uT); if (uAbre > 1.25) return c;
  vec3 x = normalize(cross(olha, vec3(0., 1., 0.))), y = cross(x, olha); float f = dot(d, olha), an = atan(dot(d, y), dot(d, x)), fu = 1. / max(.05, acos(clamp(f, -1., 1.))); float i = floor(an * 26.), h = h21(vec2(i, 3.)), g = fract(fu * (.12 + .25 * h) + uAbre * (1.6 + h * 2.) + h * 9.);
  float risco = step(.35, h21(vec2(i, 8.))) * smoothstep(.0, .5, g) * smoothstep(1., .9, g) * smoothstep(.5, .1, abs(fract(an * 26.) - .5)); vec3 cr = h < .45 ? vec3(1.) : h < .75 ? vec3(.55, .30, 1.) : vec3(1., .22, .75);
  vec3 tu = vec3(.02, .01, .06) + cr * risco * 1.4 + vec3(1.) * smoothstep(5., 14., fu); c = mix(tu, c, smoothstep(.75, 1.2, uAbre)); return mix(vec3(1.), c, uCalmo > .5 ? 1. : smoothstep(.10, .32, uAbre)); }
vec3 dirDe(vec3 p) { return normalize(p - cameraPosition); }
// Quanto uma cor escapa do cinza: olha só o matiz, com borda macia. Creme, pele e reboco claro não contam.
float vivo(vec3 s) { float M = max(s.r, max(s.g, s.b)), m = min(s.r, min(s.g, s.b)), C = M - m; if (C < .02) return 0.; float h = M == s.r ? (s.g - s.b) / C : M == s.g ? 2. + (s.b - s.r) / C : 4. + (s.r - s.g) / C; float ve = abs(h);
  return smoothstep(.42, .64, C / M) * smoothstep(.10, .22, M) * clamp(uVivo.x * smoothstep(.42, .16, abs(h - .82)) + uVivo.y * smoothstep(.40, .16, abs(h + .06)) + uVivo.z * smoothstep(.5, .2, abs(h - 3.5)), 0., 1.); }
vec3 tons2(vec3 c) { float l = dot(sqrt(max(c, 0.)), vec3(.3, .55, .15)); vec3 k = mix(vec3(.055, .010, .12), vec3(.54, .010, .12), smoothstep(.22, .62, l)); return mix(k, vec3(1., .32, .42), smoothstep(.72, .98, l)); }
vec3 leis2(vec3 c, vec3 p, float livre, float corpo) { // corpo: gente e coisas soltas continuam nítidas no tempo apagado
  if (uTinge.w > .001) { float D = distance(p, uTinge.xyz), l = dot(c, vec3(.3, .55, .15)), k = uTinge.w * (1. - smoothstep(6., 46., D) * .75); c = mix(c, vec3(l) * uTingeC * (1. - .75 * uTinge.w * (1. - corpo)) + uTingeC * .015, k * (corpo > .5 ? .72 : 1.)); }
  if (uEscuro > 0.) c *= 1. - uEscuro * (corpo > .5 ? .72 : 1.);
  float preso = 1. - livre, some_ = preso * (1. - corpo * .8); vec3 d = dirDe(p);
  if (uCosmo > 0.) { float l = dot(c, vec3(.3, .55, .15)); c = mix(c, mix(vec3(l), c, 1.25) * vec3(1.10, .92, 1.16), uCosmo * .7 * preso); }
  if (uCamada > .001) { float l = dot(c, vec3(.3, .55, .15)); c = mix(c, mix(vec3(l), c.gbr * .35 + c * .65, .75) * vec3(.80, .92, 1.12), uCamada * preso); }
  if (uZero > .001) { float k = smoothstep(0., .25, uZero * 1.3 - rv3(p * .8) * .3), b = 1. - abs(k * 2. - 1.); c = mix(c, nebulosa(d, -uT) + c * .10 + vec3(1., .8, .3) * b * .25, k * preso); }
  if (uApaga > .001) { // o cenário se desfaz em cubos a partir de quem apagou
    float D = distance(p, uApagaC), n = h31(floor(p * 2.002 + .01)), q = (uApaga * uApaga * 640. - D) * .16 - n * 1.4, l = dot(c, vec3(.3, .55, .15));
    vec3 v = vazioKC(d) + vec3(.85, .03, .06) * smoothstep(.02, .55, l) * uVultoC * (.25 + 2.2 * exp(-D * .13)); // sobra o vulto do que existia
    float r = 1. - smoothstep(0., .5, abs(q - .5)); c = mix(c, v, step(.5, q) * some_); if (corpo > .5) { float eu = smoothstep(1.3, .9, distance(p, uAlvo)); c = mix(mix(vec3(l), c, .55) * vec3(.80, .42, .46), c * 1.22 + .02, max(eu, livre)); } c += vec3(1., .02, .32) * r * r * some_ * .9 * step(uApaga, .999); }
  if (uRaio > 0. && preso > .5) { float D = distance(p, uOnda); if (D < uRaio) {
    vec3 s = sqrt(clamp(c, 0., 1.)); float l = dot(s, vec3(.3, .55, .15)), a = smoothstep(uRaio - uGrosso, uRaio - uGrosso * .72, D), a2 = smoothstep(uRaio - uGrosso * .5, uRaio - uGrosso * .3, D);
    vec3 inv = 1. - s; inv = mix(inv, vec3(inv.g * .75 + .2, inv.b * .8, inv.r * .4 + .6), a2 * .65); inv = mix(vec3(dot(inv, vec3(.33))), inv, 1.5); vec3 g = vec3(l * .80); g = mix(g, g * g * 1.12, .45) * vec3(.985, .995, 1.02); g = mix(g, min(mix(vec3(l), s, 1.18) * 1.04, 1.), vivo(s));
    s = mix(g, clamp(inv, 0., 1.), a) + vec3(1., .95, .8) * smoothstep(.55, 0., uRaio - D) * step(uRaio, 900.); c = s * s; } }
  if (uRebobina > .001) c = mix(c, tons2(c), uRebobina);
  return c; }
vec3 leis(vec3 c, vec3 p, float livre) { return leis2(c, p, livre, 0.); }
vec3 luzes(vec3 base, vec3 p, vec3 n) { vec3 s = vec3(0.); for (int i = 0; i < ${NLUZ}; i++) { vec4 q = uLuzP[i]; if (q.w <= 0.) continue; vec3 r = q.xyz - p; float d2 = dot(r, r), a = max(0., 1. - d2 / (q.w * q.w)); s += uLuzC[i] * a * a / (1. + d2 * .06) * (.45 + .55 * max(0., dot(n, r) / sqrt(d2 + .01))); } float M = max(s.r, max(s.g, s.b)); s *= 1. / (1. + M * .42) * (1. - .55 * dot(base, vec3(.3, .55, .15))); return base * s; } // a soma tem teto: cor clara não estoura em branco
vec3 valas(vec3 p) { vec3 s = vec3(0.); for (int i = 0; i < 2; i++) { vec4 A = uValaA[i], B = uValaB[i]; if (B.w <= 0.) continue; vec3 ab = B.xyz - A.xyz; float h = clamp(dot(p - A.xyz, ab) / max(.01, dot(ab, ab)), 0., 1.), d = distance(p, A.xyz + ab * h) - A.w, x = 1. - smoothstep(0., .75, abs(d)); s += (vec3(.34, .05, 1.1) * x * x + vec3(1.5, .7, 1.6) * pow(x, 9.)) * B.w; } return s; }
// Cor do ar longe: serve de névoa e de base do céu.
vec3 ar(vec3 d) { float h = max(d.y, 0.), s = max(0., dot(d, uSolDir)); vec3 c = mix(uHorizonte, uZenite, 1. - pow(1. - h, 2.6)); return c + uSolCor * (pow(s, 6.) * .16 + pow(s, 48.) * .25) * (1. - uNoite) * (1. - uFaixa); }
vec3 nevoa(vec3 c, vec3 p) { float D = distance(p, cameraPosition), f = 1. - exp(-pow(D * uNevoa, 1.5)); vec3 d = dirDe(p); d.y = abs(d.y) * .4; return mix(c, ar(normalize(d)), f * (1. - uApaga)); }`;
