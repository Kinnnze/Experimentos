// O material das bolinhas: toon com ossos próprios, estampas e um rosto desenhado por contas (nada de imagem),
// então olho, pálpebra, sobrancelha e boca se movem de verdade e ficam nítidos de qualquer distância.
import * as T from 'three';
export const NROSTO = 12;
let degraus; const tons = () => { if (!degraus) { degraus = new T.DataTexture(new Uint8Array([120, 120, 205, 205, 255, 255, 255, 255]), 8, 1, T.RedFormat); degraus.minFilter = degraus.magFilter = T.LinearFilter; degraus.needsUpdate = true; } return degraus; };

const VERT = n => `
attribute vec4 cor, cor2, atr, osso;
uniform vec4 uO[${n * 3}]; uniform float uTinta;
varying vec3 vCor, vCor2; varying vec4 vAtr; varying vec2 vPad; varying float vBorda;
mat4 ossoM(float a) { int i = int(a + .5) * 3; vec4 x = uO[i], y = uO[i + 1], z = uO[i + 2]; return mat4(x.x, y.x, z.x, 0., x.y, y.y, z.y, 0., x.z, y.z, z.z, 0., x.w, y.w, z.w, 1.); }
mat4 pele() { float w = osso.z / 255.; mat4 m = ossoM(osso.x); if (w > .002) m = m * (1. - w) + ossoM(osso.y) * w; return m; }`;
const FRAG = `
varying vec3 vCor, vCor2; varying vec4 vAtr; varying vec2 vPad; varying float vBorda;
uniform vec4 uR[${NROSTO}], uFlash, uAura; uniform float uSome, uRelogio, uHora, uVulto;
float aa(float d) { float w = fwidth(d) * .75 + 1e-4; return 1. - smoothstep(-w, w, d); }
float LW = .01; float ab_(float d) { return 1. - smoothstep(-LW, LW, d); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, l = b - a; return length(q - l * clamp(dot(q, l) / dot(l, l), 0., 1.)); }
float ruido(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float pont(vec2 p) { return fract(52.9829189 * fract(dot(floor(p), vec2(.06711056, .00583715)))); }
float estr(vec2 p, float r) { float a = atan(p.x, p.y), k = 6.2831853 / 5.; a = abs(mod(a + k * .5, k) - k * .5); vec2 q = length(p) * vec2(sin(a), cos(a)); vec2 A = vec2(0., r), B = vec2(sin(k * .5), cos(k * .5)) * r * .48; vec2 e = B - A, n = vec2(e.y, -e.x) / length(e); return -dot(q - A, n); }
// Um olho. q em unidades do olho (x para fora). Devolve a cor por cima da pele.
vec3 olho(vec3 c, vec2 p, float s) {
  vec4 g = uR[0], f = uR[3]; vec2 q = vec2(p.x * s - f.z, p.y - uR[8].x); float ct = cos(f.w), st = sin(f.w); q = mat2(ct, -st, st, ct) * q; vec2 e = q / f.xy;
  float tipo = uR[8].y, k = uR[8].z, estado = uR[8].w, x2 = clamp(1. - e.x * e.x, 0., 1.), arco = pow(x2, k), ab = s > 0. ? g.z : uR[9].w, fel = uR[10].x;
  float topo = mix(-.28, 1., clamp(ab, 0., 1.25)) * arco, base = mix(-arco, arco * .55 - .1, fel); topo = mix(topo, arco * .75, fel);
  float dentro = step(abs(e.x), 1.) * ab_((e.y - topo) * f.y) * ab_((base - e.y) * f.y), soq = uR[10].y;
  if (soq > 0.) c = mix(c, uR[11].rgb, soq * ab_((length(vec2(e.x * .78, e.y * .8 - .05)) - 1.12) * f.y));
  vec3 tinta = vec3(.022, .010, .024);
  if (estado > .5) { // 1 tonto (espiral), 2 apagado (xis)
    float L; if (estado > 1.5) L = min(seg(e, vec2(-.75), vec2(.75)), seg(e, vec2(-.75, .75), vec2(.75, -.75))) * f.x - .035;
    else { float r = length(e * vec2(1., f.y / f.x)); L = (abs(fract(r * 2.1 - atan(e.y, e.x) / 6.2832 * s + uHora * 1.3) - .5) - .17) * -.12; c = mix(c, vec3(.95), ab_((r - 1.05) * f.x)); L = max(L, (r - 1.05) * f.x); }
    return mix(c, tinta, ab_(L));
  }
  vec2 ol = e - vec2(g.x * s * .42, g.y * .36 + .02); float ri = uR[4].w, rr = length(ol * vec2(1., f.y / f.x * .82)) / ri; vec3 iris = uR[4].rgb, w = uR[9].rgb;
  vec3 d = w * (1. - .32 * smoothstep(-.1, .1, e.y - topo + .42));
  if (tipo < 1.5) { vec3 ir = mix(iris * 1.9 + .06, iris * .32, smoothstep(-.9, .8, ol.y / ri)); ir = mix(ir, iris * .16, smoothstep(.74, .86, rr)); ir += iris * .8 * smoothstep(.5, .0, length(ol - vec2(0., -.5 * ri)) / ri);
    float pu = tipo < .5 ? length(ol * vec2(1., f.y / f.x * .82)) - ri * .42 : length(vec2(ol.x * 3.6, ol.y * .78)) - ri * .72; ir = mix(ir, tinta, ab_(pu * f.x)); d = mix(d, ir, ab_((rr - 1.) * ri * f.x));
    vec2 b = ol - vec2(-.34 * s, .42) * ri; d = mix(d, vec3(1.), ab_((length(b * vec2(1., .8)) - .27 * ri) * f.x)); d = mix(d, vec3(1.), .9 * ab_((length(ol - vec2(.36 * s, -.42) * ri) - .13 * ri) * f.x)); }
  else if (tipo < 2.5) d = iris * (1.1 + .5 * e.y); // aceso, sem pupila
  else if (tipo < 3.5) { d = uR[11].rgb; float L = (rr - 1.) * ri * f.x; d = mix(d, iris * (1.25 - .5 * rr), ab_(L)); d = mix(d, iris * .12, ab_((abs(rr - .98) - .1) * ri * f.x)); float fr = abs(fract(atan(ol.y, ol.x) / 1.5708) - .5); d = mix(d, tinta, ab_((length(ol) - ri * .34) * f.x) * step(.12, fr)); } // íris solta, sem branco, pupila partida
  else if (tipo > 4.5) { d = iris * (1.35 - .4 * e.y); d = mix(d, vec3(1., .93, .75), ab_((min(abs(ol.x), abs(ol.y * f.y / f.x)) - .09) * f.x) * step(length(ol), .85)); } // olho aceso com cruz
  else { d = iris; d = mix(d, iris * .3, ab_((abs(fract(e.x * 2.2 + .5) - .5) - .07) * f.x / 2.2)); } // olho segmentado
  c = mix(c, d, dentro);
  float inc = 1.6 * abs(e.x) * arco / max(x2, .08) * k, lx = max(0., abs(e.x) - 1.), esp = uR[5].w * (1. + .55 * e.x);
  float cil = (abs(e.y - topo) * f.y) / sqrt(1. + inc * inc * f.y * f.y / f.x / f.x) + lx * f.x - esp; c = mix(c, tinta, ab_(cil));
  if (uR[10].z > .5 && fel < .5 && ab > .25) { float a = 1.; for (int i = 0; i < 3; i++) { float x = .55 + float(i) * .24, y = topo; a = min(a, seg(e, vec2(x, pow(max(0., 1. - x * x), k)* clamp(ab,0.,1.)), vec2(x + .28, pow(max(0., 1. - x * x), k) * clamp(ab,0.,1.) + .32)) * f.x - esp * .45); } c = mix(c, tinta, ab_(a)); }
  if (fel < .5) c = mix(c, tinta, .75 * ab_(abs(e.y - base) * f.y * .8 + max(0., abs(e.x) - .8) * f.x - esp * .22) * step(0., e.x));
  return c;
}
vec3 rosto(vec3 c, vec2 p) {
  LW = clamp(length(fwidth(p)) * .55, .0015, .12); if (abs(p.x) > 1.45 || abs(p.y) > 1.3) return c; vec4 b = uR[1], m = uR[2]; vec3 tinta = vec3(.022, .010, .024);
  float bl = uR[7].x, ox = abs(p.x); vec2 bo = (vec2(ox, p.y) - vec2(uR[3].z + uR[3].x * .75, uR[8].x - uR[3].y * 1.05)) / vec2(.17, .1); c = mix(c, uR[7].yzw, bl * smoothstep(1.1, .2, length(bo)));
  float s = p.x < 0. ? -1. : 1.; if (uR[3].x > .001) c = olho(c, p, s);
  if (b.z > .001) { vec2 q = vec2(ox - uR[3].z, p.y - uR[8].x - uR[3].y * 1.12 - b.y - (s < 0. ? uR[10].w : 0.)); float a = b.x, ca = cos(a), sa = sin(a); q = mat2(ca, -sa, sa, ca) * q; float w = uR[3].x * b.w, x = clamp(q.x / w, -1., 1.); float L = length(vec2(max(0., abs(q.x) - w), q.y + x * x * .045)) - b.z * (1. - .55 * smoothstep(-.4, 1., x)); c = mix(c, uR[5].rgb, ab_(L)); }
  if (m.x > .001) { vec2 q = vec2(p.x, p.y - uR[6].x) / vec2(m.x, 1.); float x2 = clamp(1. - q.x * q.x, 0., 1.), cur = m.z * (q.x * q.x - .5), t = q.y - cur, ab = m.y * pow(x2, .55), topo = ab * .35, bas = -ab * .85, L = max(max(t - topo, bas - t), (abs(q.x) - 1.) * m.x);
    vec3 d = vec3(.16, .012, .03); d = mix(d, vec3(.78, .16, .2), smoothstep(.02, -.02, length(vec2(q.x * .9, (t + ab * .95) / max(m.y, .01))) - .55)); float dt = m.w;
    if (dt > .5) d = mix(d, vec3(.93), ab_(dt > 1.5 ? L : (topo - .3 * m.y - .02 - t))); if (dt > 1.5) { d = mix(d, tinta, .8 * ab_((abs(fract(q.x * 3.5) - .5) - .06) * m.x / 3.5)); d = mix(d, tinta, .8 * ab_(abs(t + .02) - .008)); }
    if (m.y > .004) c = mix(c, d, ab_(L)); c = mix(c, tinta, ab_(abs(L) - uR[6].y));
    if (uR[6].z > .5) { vec2 z = q - vec2(uR[6].z > 1.5 ? -sign(q.x) * -.55 : .5, 0.); float y = t - topo; float F = max(abs(z.x) * m.x * 1.7 + (-y) * .55 - .034, y); c = mix(c, vec3(.96), ab_(F)); c = mix(c, tinta, ab_(abs(F) - .007) * step(y, .004)); } }
  float mk = uR[6].w; if (mk > .5) { if (mk < 1.5) { for (int i = 0; i < 3; i++) { vec2 k = vec2(.30 + float(i) * .085, uR[8].x - uR[3].y * 1.12 - mod(float(i), 2.) * .05); c = mix(c, c * vec3(.62, .42, .32), ab_(length(vec2(ox, p.y) - k) - .016)); } }
    else if (mk < 2.5) c = mix(c, vec3(.42, .10, .10), max(ab_(seg(p, vec2(.30, .42), vec2(.46, -.26)) - .014), ab_(min(seg(p, vec2(.32, .24), vec2(.44, .28)), seg(p, vec2(.38, -.16), vec2(.50, -.12))) - .011)));
    else if (mk < 3.5) { vec2 q = mat2(.92, -.39, .39, .92) * (p - vec2(-.52, -.24)); float L = max(abs(q.x) - .15, abs(q.y) - .055); c = mix(c, vec3(.86, .62, .42), ab_(L)); c = mix(c, vec3(.96, .85, .7), ab_(max(abs(q.x) - .05, abs(q.y) - .05))); }
    else if (mk < 4.5) c = mix(c, tinta, ab_(length(p - vec2(.34, uR[6].x + .1)) - .02));
    else if (mk < 5.5) { for (int i = 0; i < 2; i++) { float y = uR[8].x - uR[3].y - .1 - float(i) * .085; c = mix(c, uR[11].rgb, ab_(seg(vec2(ox, p.y), vec2(.42, y), vec2(.74, y + .05)) - .02)); } }
    else if (mk < 6.5) c = mix(c, uR[11].rgb, ab_(estr(p - vec2(.5, uR[8].x - uR[3].y - .13), .13)));
    else c = mix(c, uR[11].rgb, ab_(max(abs(p.y - uR[8].x + uR[3].y + .11) - .05, ox - .75))); }
  return c;
}
vec3 estampa(vec3 c, vec3 d, int pad, vec2 u, float k, inout float som) {
  if (pad < 8 || pad == 10) k = max(1., floor(k * 6.2832 + .5)) / 6.2832; // a estampa fecha a volta sem emenda
  if (pad == 1) return mix(c, d, aa((abs(fract(u.y * k) - .5) - .25) / k));
  if (pad == 2) return mix(c, d, aa((abs(fract(u.x * k) - .5) - .25) / k));
  if (pad == 3) { vec2 q = u * k; q.x += .5 * mod(floor(q.y), 2.); return mix(c, d, aa((length(fract(q) - .5) - .24) / k)); }
  if (pad == 4) { vec2 q = step(.5, fract(u * k * .5)); return mix(c, mix(c, d, .55), q.x) * mix(vec3(1.), d * .5 + .45, q.y); }
  if (pad == 5) { vec2 q = vec2(u.x + u.y * 1.05, u.x - u.y * 1.05) * k, a = abs(fract(q) - .5); float l = .5 - max(a.x, a.y), L = (l - .085) / k; som = smoothstep(.2, .09, l) * .55 + 0.; vec3 g = d * (.72 + .45 * smoothstep(.085, .0, l)); c = mix(c * (1. - .5 * smoothstep(.17, .08, l)), g, aa(L)); return c; }
  if (pad == 6) { float y = fract(u.y * k), L = abs(abs(u.x) - .035 - .05 * y) - .013; c = mix(c, d * .55, aa(abs(u.x) - .014)); return mix(c, d, aa(max(L, abs(y - .5) / k * .8 - .33 / k))); }
  if (pad == 7) { vec2 q = u * k; q.x += .5 * mod(floor(q.y), 2.); return mix(c, d, aa(estr(fract(q) - .5, .36) / k)); }
  if (pad == 8) { float y = fract(u.y * k), L = (abs(y - .5) - .5) + .12; return mix(c * (.78 + .35 * sin(y * 3.1416)), d, smoothstep(-.03, .05, L)); }
  if (pad == 9) { vec2 q = u * vec2(k * .6, k); q.x += .5 * mod(floor(q.y), 2.); q = fract(q) - .5; float L = length(vec2(max(0., abs(q.x) - .22) * 1.6, q.y)) - .1; c = mix(c, d, aa(L / k)); return mix(c, c * 1.35, aa((abs(L) - .04) / k) * step(q.y, 0.)); }
  if (pad == 10) { vec2 q = vec2(u.x + u.y, u.x - u.y) * k, a = abs(fract(q) - .5); float l = .5 - max(a.x, a.y); return mix(d, c, smoothstep(.0, .16, l)) * (.82 + .3 * smoothstep(.1, .5, l)); }
  if (pad == 11) { float L = 1.; for (int i = 0; i < 3; i++) { float y = -.5 + float(i) * .5; L = min(L, length(vec2(abs(u.x) - .48 + .18 * abs(y), u.y - y)) - .17); } L = min(L, abs(u.x) - .035); L = min(L, .62 - u.y + .0 * u.x); return mix(c, d, aa(L)); }
  if (pad == 12) return mix(d, c, smoothstep(-.6, .5, u.y * k));
  if (pad == 13) { vec2 q = u * k; q.x += ruido(vec2(floor(q.y), 1.)) * 3.; float n = ruido(floor(q)); q = fract(q) - .5; return mix(c, d, step(.45, n) * aa(max(abs(q.x + q.y * .5) - .28, abs(q.y) - .12) / k)); }
  if (pad == 14) { float r = length(u), a = atan(u.x, u.y); c = mix(d, c, aa(r - .8)); float n = a / 6.2832 * 12.; float tq = max(abs(fract(n + .5) - .5) * r * .52 - .022, abs(r - .66) - .09); c = mix(c, vec3(.05, .05, .09), aa(tq)); float w = uRelogio * k; vec2 h = vec2(sin(w), cos(w)); c = mix(c, vec3(.05, .05, .09), aa(seg(u, -h * .12, h * .58) - .05)); vec2 h2 = vec2(sin(w * .0833 + 2.), cos(w * .0833 + 2.)); c = mix(c, vec3(.7, .1, .12), aa(seg(u, vec2(0.), h2 * .4) - .06)); return mix(c, d, aa(r - .09)); }
  if (pad == 15) { float r = length(u), a = atan(u.y, u.x); return mix(c, d, aa((abs(fract(log(max(r, .01)) * .9 + a / 6.2832) - .5) - .13) * r) * step(r, .95)); }
  if (pad == 16) { vec2 q = abs(fract(u * k) - .5); return mix(c, d, aa((.47 - max(q.x, q.y)) / k)); }
  if (pad == 17) { float n = ruido(floor(u * k * 3.)); return c * (.93 + .1 * n); }
  if (pad == 19) { float z = abs(fract(u.x * 5.) - .5) * .12, y = abs(u.y - k + z), n = ruido(vec2(floor(u.x * 7.6394), 3.)); c = mix(c, d, .22 * n * smoothstep(1.35, .7, u.y)); return mix(c * (1. - .22 * smoothstep(k + .2, k + .9, u.y)), d, smoothstep(.075, .03, y)); } // fios em tons e a faixa de luz
  if (pad == 22) { float l = .5 + .5 * cos(u.x), y = abs(u.y - .42 + .07 * abs(fract(u.x * .9549) - .5)); c *= 1.06 - .26 * smoothstep(.35, 1., u.y); return mix(c, d, (.75 * smoothstep(.12, .07, y) + .22) * smoothstep(.45, .8, l)); } // mecha: luz no lombo, ponta mais escura
  if (pad == 21) { float y = u.y * k, l = floor(y); y = fract(y) - .5; c = mix(c, d, aa((.45 - abs(y)) / k)); if (mod(l, 2.) < .5) { float x = u.x * k * .62 + l * .37, n = mod(floor(x), 4.); vec2 q = vec2((fract(x) - .5) * 1.5, y); float L, t = .055;
    if (n < .5) L = min(max(abs(length(q) - .27) - t, q.x - .12), seg(q, vec2(.06, -.03), vec2(.26, -.03)) - t); else if (n < 1.5) L = min(min(seg(q, vec2(-.28, -.26), vec2(.28, -.26)), seg(q, vec2(-.28, -.26), vec2(0., .28))), seg(q, vec2(.28, -.26), vec2(0., .28))) - t; else if (n < 2.5) L = max(abs(length(q) - .27) - t, q.x - .12); else L = min(seg(q, vec2(-.26, .26), vec2(.26, .26)), seg(q, vec2(0., .26), vec2(0., -.28))) - t; c = mix(c, d, aa(L / k)); } return c; }
  if (pad == 18) { float y = u.y * 2. + .35 * abs(fract(u.x * k) - .5) * 4.; return mix(d, c, smoothstep(-.03, .03, y - .35)); }
  return c;
}`;
// Troca os trechos do three. Também serve ao material de sombra (só a parte dos ossos).
function injetar(s, un, n, sombra) {
  Object.assign(s.uniforms, un);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT(n));
  if (sombra) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = osso.w > .5 ? vec3(0.) : (pele() * vec4(position, 1.)).xyz; vCor = vec3(0.); vCor2 = vCor; vAtr = atr; vPad = uv; vBorda = 0.;'); return; }
  s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'mat4 pM = pele(); vec3 objectNormal = normalize(mat3(pM) * normal);')
    .replace('#include <begin_vertex>', `vec3 transformed = (pM * vec4(position, 1.)).xyz; vBorda = step(.5, osso.w);
      if (vBorda > .5) { vec4 vv = modelViewMatrix * vec4(transformed, 1.); transformed += objectNormal * osso.w * .00016 * uTinta * clamp(-vv.z * .16, .55, 3.4); }
      vCor = pow(cor.rgb, vec3(2.2)); vCor2 = pow(cor2.rgb, vec3(2.2)); vAtr = vec4(atr.x / 255., atr.y / 255., atr.z, atr.w * .1); vPad = uv;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + FRAG)
    .replace('#include <map_fragment>', `if (uVulto > .5 && (vBorda > .5 || pont(gl_FragCoord.xy) < .42 + .3 * dot(normalize(vNormal), normalize(vViewPosition)))) discard;
      if (uSome > 0. && pont(gl_FragCoord.xy) < uSome) discard;
      float som_ = 0.; vec3 base_ = vCor; int pad_ = int(vAtr.z + .5); if (vBorda < .5) { if (pad_ == 20) base_ = rosto(vCor, vPad); else if (pad_ > 0) base_ = estampa(vCor, vCor2, pad_, vPad, vAtr.w, som_); } diffuseColor.rgb = base_;`)
    .replace('#include <opaque_fragment>', `
      if (vBorda > .5) outgoingLight = vCor * .11 + vec3(.012, .004, .016);
      else { vec3 n_ = normalize(vNormal), v_ = normalize(vViewPosition); float f_ = 1. - clamp(dot(n_, v_), 0., 1.);
        vec3 l_ = normalize(vec3(-.45, .75, .55)); float h_ = max(0., dot(n_, normalize(l_ + v_))), br = vAtr.x;
        float esp = smoothstep(.86, .93, h_) * .35 + smoothstep(.965, .985, h_) * .9; float ceu = smoothstep(.15, .5, n_.y) * .18 - smoothstep(.0, -.35, n_.y) * .22;
        float faixa = smoothstep(.0, .06, n_.y + .1 * n_.x) * smoothstep(.2, .1, n_.y + .1 * n_.x);
        float cel = smoothstep(-.02, .05, dot(n_, l_) + .12) * (1. - .55 * smoothstep(-.35, -.75, n_.y)); outgoingLight *= mix(vec3(.66, .58, .78), vec3(1.), cel); esp *= cel;
        outgoingLight = outgoingLight * (1. + br * (ceu * 2. - .1 + faixa * .35)) + (base_ * .6 + .25) * esp * br * (.35 + .65 * dot(outgoingLight, vec3(.33)));
        outgoingLight *= 1. + max(0., br - .55) * (.55 * smoothstep(.72, .8, sin(n_.y * 6.5 + n_.x * 1.2 + 1.2)) - .62 * smoothstep(.55, .62, sin(n_.y * 6.5 + n_.x * 1.2 + 3.9)));
        outgoingLight += base_ * smoothstep(.62, .8, f_) * .22 * smoothstep(-.3, .4, n_.y);
        outgoingLight = mix(outgoingLight, base_ * 1.35, vAtr.y); }
      outgoingLight += uAura.rgb * uAura.a * pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.5) * (1. - vBorda);
      outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.a * (1. - vBorda));
      if (uVulto > .5) outgoingLight = vec3(.05, .04, .09) + .10 * pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.);
      #include <opaque_fragment>`);
}
// Junta o nosso shader com o que `tratar` (Efeitos) puser: cada um altera a sua parte.
function vestir(mat, un, n, tratar, livre, sombra) {
  tratar?.(mat, { livre }); const deles = Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null, chave = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? mat.customProgramCacheKey() : '';
  mat.onBeforeCompile = (s, r) => { injetar(s, un, n, sombra); deles?.(s, r); }; mat.customProgramCacheKey = () => 'boneco' + n + (sombra ? 's' : '') + chave; return mat;
}
export function criarMaterial(n, { tratar, livre = { value: 0 } } = {}) {
  const un = { uO: { value: new Float32Array(n * 12) }, uR: { value: new Float32Array(NROSTO * 4) }, uFlash: { value: new T.Vector4(1, 1, 1, 0) }, uAura: { value: new T.Vector4(0, 0, 0, 0) }, uSome: { value: 0 }, uRelogio: { value: 0 }, uHora: { value: 0 }, uVulto: { value: 0 }, uTinta: { value: 1 }, uLivreBoneco: livre };
  const mat = vestir(new T.MeshToonMaterial({ gradientMap: tons() }), un, n, tratar, livre);
  const sombra = vestir(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), un, n, null, livre, true);
  return { mat, sombra, un, livre };
}
