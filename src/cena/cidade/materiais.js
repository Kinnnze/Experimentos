// Os materiais da cidade: um toon do three com o nosso desenho por cima. `tratar` (Efeitos) ainda passa por todos.
import * as T from 'three';
const GLSL = `
float c_h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float c_r(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(c_h(i), c_h(i + vec2(1., 0.)), f.x), mix(c_h(i + vec2(0., 1.)), c_h(i + 1.), f.x), f.y); }
vec3 c_lin(vec3 c) { return c * c * (c * .305 + .695) ; }
float c_faixa(float a, float b, float x, float s) { return smoothstep(a - s, a + s, x) - smoothstep(b - s, b + s, x); }`;
// Janela: devolve cor; .a = 1 opaco (caixilho, cortina), menos = vidro. q: posição no vidro em bloquinhos; t: tamanho.
const VIDRO = `
uniform float cNoite, cTempo;
vec4 c_vidro(float tipo, vec2 q, vec2 t, float h, vec3 p, vec3 n, vec3 olhar, out vec3 brilho) {
  brilho = vec3(0.); vec2 b = min(q, t - q); float s = max(fwidth(q.x) + fwidth(q.y), .02) * .7, e = min(b.x, b.y), acesa = step(.42, fract(h * 7.13)) * cNoite;
  vec3 cx = vec3(.96, .93, .87), vd = vec3(.40, .66, .86), luz = mix(vec3(1., .74, .36), vec3(1., .88, .66), fract(h * 3.7)); float fr = 0., al = .34, refl = 1.; vec2 c = q / t;
  if (tipo < .5) { fr = 1. - smoothstep(.10, .10 + s, e); fr = max(fr, c_faixa(t.x * .5 - .07, t.x * .5 + .07, q.x, s)); fr = max(fr, c_faixa(t.y * .62 - .04, t.y * .62 + .04, q.y, s)); float ab = .16 + .2 * fract(h * 5.1), pr = .5 + .5 * sin(q.x * 22.); float ct = step(fract(h * 11.), .72) * (1. - smoothstep(ab - .01, ab + .01, min(c.x, 1. - c.x)));
    vec3 cc = mix(vec3(1., .95, .88), h < .33 ? vec3(1., .72, .72) : h < .66 ? vec3(.7, .86, 1.) : vec3(1., .9, .6), .6) * (.8 + .2 * pr); vd = mix(vd, cc, ct); al = max(al, ct * .96); refl = 1. - ct * .7; }
  else if (tipo < 1.5) { cx = vec3(.98, .94, .86); fr = 1. - smoothstep(.11, .11 + s, e); fr = max(fr, c_faixa(t.x * .5 - .08, t.x * .5 + .08, q.x, s)); fr = max(fr, max(c_faixa(t.y * .36 - .04, t.y * .36 + .04, q.y, s), c_faixa(t.y * .70 - .04, t.y * .70 + .04, q.y, s))); vd = vec3(.32, .52, .66); float ct = step(fract(h * 11.), .5) * step(c.y, .45); vd = mix(vd, vec3(1., .96, .9) * (.84 + .16 * sin(q.x * 26.)), ct); al = max(.4, ct * .9); }
  else if (tipo < 2.5 || (tipo > 2.5 && tipo < 3.5) || tipo > 10.5 && tipo < 11.5 || tipo > 12.5) { // cortina de vidro
    float gx = abs(fract(q.x / 3. + .5) - .5) * 3., gy = min(b.y, 9.); fr = 1. - smoothstep(.07, .07 + s, min(gx, gy)); cx = tipo > 10.5 && tipo < 11.5 ? vec3(.55, .36, .22) : tipo > 12.5 ? vec3(.86, .9, .96) : vec3(.86, .92, .98);
    vd = tipo < 2.5 ? vec3(.26, .56, .88) : tipo < 3.5 ? vec3(.22, .70, .66) : tipo < 11.5 ? vec3(.86, .56, .28) : vec3(.60, .78, .90); float id = c_h(vec2(floor(q.x / 3. + .5), floor(h * 91.) + floor(p.y / 3.5))); vd *= .82 + .3 * id; float pers = step(.68, id) * step(1. - fract(id * 13.) * .8, c.y); vd = mix(vd, vec3(.93, .93, .96) * (.86 + .14 * step(.3, fract(q.y * 5.))), pers * .75); al = tipo > 12.5 ? .3 : .62; acesa = step(.5, id) * cNoite; luz = mix(vec3(1., .86, .6), vec3(.75, .9, 1.), step(.75, id)); }
  else if (tipo < 4.5) { fr = 1. - smoothstep(.12, .12 + s, e); float gx = abs(fract(q.x / 4. + .5) - .5) * 4.; fr = max(fr, 1. - smoothstep(.05, .05 + s, gx)); cx = vec3(.36, .33, .45); vd = vec3(.62, .82, .92); al = .20; acesa = cNoite; luz = vec3(1., .9, .68); }
  else if (tipo < 5.5) { cx = vec3(.52, .30, .18); vec2 g = abs(fract((mat2(.707, .707, -.707, .707) * q) * 1.9) - .5); fr = max(1. - smoothstep(.2, .2 + s, e), 1. - smoothstep(.10, .10 + s * 2., min(g.x, g.y))); vd = vec3(.20, .13, .14); al = .35; refl = .15; luz = vec3(1., .6, .22); }
  else if (tipo < 6.5) { cx = vec3(.42, .25, .16); vec2 g = abs(fract(q * vec2(1., 1.) + .5) - .5); fr = max(1. - smoothstep(.12, .12 + s, e), 1. - smoothstep(.04, .04 + s, min(g.x, g.y))); vd = vec3(1., .97, .90); al = .97; refl = .1; acesa = cNoite; luz = vec3(1., .82, .5); }
  else if (tipo < 7.5) { cx = vec3(.22, .19, .26); vec2 k = q * 1.4, i = floor(k); vec2 f = fract(k); float d1 = 1e3, d2 = 1e3; vec2 id = i; for (int a = -1; a <= 1; a++) for (int o = -1; o <= 1; o++) { vec2 g = vec2(a, o), r = g + vec2(c_h(i + g), c_h(i + g + 17.)) - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; id = i + g; } else if (d < d2) d2 = d; } fr = max(1. - smoothstep(.15, .15 + s, e), 1. - smoothstep(.03, .08 + s, sqrt(d2) - sqrt(d1))); float m = c_h(id + 3.); vd = m < .25 ? vec3(.95, .25, .30) : m < .5 ? vec3(.20, .45, .95) : m < .75 ? vec3(1., .78, .20) : vec3(.22, .75, .45); al = .85; brilho = vd * .25 * (1. - fr); refl = .3; luz = vd; acesa = cNoite * 1.3; }
  else if (tipo < 10.5) { // telões: imagem viva, com pontos de luz
    vec2 g = c * vec2(t.x / t.y, 1.); vec2 pt = fract(q * 6.) - .5; float tt = floor(cTempo * 24.) / 24., cena = mod(floor(tt / 6.) + tipo, 4.), u = fract(tt / 6.); vec3 k = vec3(0.); vec2 z = c - .5; z.x *= t.x / t.y;
    vec3 A = cena < .5 ? vec3(1., .22, .52) : cena < 1.5 ? vec3(.12, .72, 1.) : cena < 2.5 ? vec3(1., .74, .10) : vec3(.42, .25, 1.), B = cena < .5 ? vec3(1., .85, .25) : cena < 1.5 ? vec3(.95, 1., 1.) : cena < 2.5 ? vec3(1., .3, .2) : vec3(.3, 1., .8);
    float an = atan(z.y, z.x), r = length(z);
    if (cena < .5) { k = mix(A, B, step(.5, fract(an * 1.9099 + tt * .3))); float bo = smoothstep(.31, .30, length(z - vec2(sin(tt * 2.) * .12, abs(sin(tt * 4.)) * .12 - .06))); k = mix(k, vec3(1.), bo); vec2 y = z - vec2(sin(tt * 2.) * .12, abs(sin(tt * 4.)) * .12 - .06); k = mix(k, vec3(.12, .08, .2), max(smoothstep(.045, .035, length((y - vec2(-.10, .04)) * vec2(1., .6))), smoothstep(.045, .035, length((y - vec2(.10, .04)) * vec2(1., .6))))); k = mix(k, vec3(1., .5, .55), smoothstep(.05, .04, length((y - vec2(0., -.10)) * vec2(.7, 1.3)))); }
    else if (cena < 1.5) { k = mix(A, B, step(.5, fract((z.x + z.y) * 3. - tt * .8))); float sx = floor(c.x * 14.), al2 = .15 + .75 * c_h(vec2(sx, floor(tt * 6.))); k = mix(k, vec3(.1, .08, .3), step(c.y, al2) * step(.15, fract(c.x * 14.))); }
    else if (cena < 2.5) { float sw = step(.0, sin(an * 6. - r * 26. + tt * 5.)); k = mix(A, B, sw); float es = abs(fract(an * 5. / 6.2832 + tt * .1) - .5); k = mix(k, vec3(1.), smoothstep(.02, .0, r - .16 - .20 * es)); }
    else { k = mix(A * .5, B, pow(.5 + .5 * sin(z.y * 24. + sin(z.x * 7. + tt * 3.) * 3.), 3.)); float bo = smoothstep(.02, .0, abs(r - fract(tt * .6) * .7)); k += bo; }
    k *= .82 + .18 * smoothstep(.0, .12, u); fr = 0.; vd = vec3(.04); al = 1.; refl = .0; brilho = k * (1.15 - .5 * smoothstep(.2, .5, max(abs(pt.x), abs(pt.y))) * smoothstep(.12, .03, s)) * mix(.80, .52, cNoite); }
  else { fr = 1. - smoothstep(.1, .1 + s, e); cx = vec3(.24, .22, .32); vd = vec3(.14, .16, .26); al = .8; }
  float fz = pow(1. - abs(dot(n, olhar)), 3.); vec3 rr = reflect(-olhar, n); float nuv = smoothstep(.45, .75, c_r(rr.xz / (abs(rr.y) + .35) * 2.2)); vec3 ceu = mix(mix(vec3(.62, .82, 1.), vec3(.30, .58, .95), clamp(rr.y * 1.4, 0., 1.)), vec3(1.), nuv * .55) * (1. - cNoite * .85);
  float faixa = c_faixa(.0, .22, fract((q.x + q.y * .8) / 5. + h), s) * .16 + c_faixa(.28, .33, fract((q.x + q.y * .8) / 5. + h), s) * .12;
  vec3 v = mix(vd, ceu, clamp((.26 + .6 * fz) * refl, 0., 1.)) + faixa * refl * (1. - cNoite * .8); brilho += luz * acesa * (1. - fr) * mix(1., .55, smoothstep(.2, 1., c.y)) * .95; al = clamp(al + fz * .5 * refl + faixa + acesa * .5, 0., 1.);
  return vec4(mix(v, cx, fr), mix(al, 1., fr));
}`;
const PV = `attribute vec4 a1, a2; varying vec3 cLP, cLN, cMP; varying vec4 cQ, cDados; flat varying vec4 cC1, cC2; flat varying vec3 cTipo; uniform sampler2D cPal;`;
const PF = `varying vec3 cLP, cLN, cMP; varying vec4 cQ, cDados; flat varying vec4 cC1, cC2; flat varying vec3 cTipo; uniform mediump sampler2DArray cTex;`;
const PRE = `mat4 cM = getBatchingMatrix(getIndirectIndex(gl_DrawID)); mat4 batchingMatrix = mat4(1.0);`;
const VERT = `vec3 transformed = (cM * vec4(position, 1.)).xyz; cMP = transformed; cLP = position / 32.; cLN = normal; cQ = a2;
  int cv = int(a1.x + .5); float cb = floor(a1.y + .5), cAo = mod(cb, 4.), cLz = mod(floor(cb / 4.), 4.), cDn = floor(cb / 16.); cC1 = texelFetch(cPal, ivec2(cv, 0), 0); cC2 = texelFetch(cPal, ivec2(cv, 1), 0); cDados = vec4(cAo / 3., cLz / 3., cDn, a1.w); cTipo = vec3(float(cv & 15), float(cv >> 4), a1.z / 255.);`;
function vestir(mat, un, chave, vert, frag, extra, tratar, opc) {
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vert.pre).replace('#include <batching_vertex>', vert.lote || '#include <batching_vertex>').replace('#include <beginnormal_vertex>', vert.normal || '#include <beginnormal_vertex>').replace('#include <begin_vertex>', vert.pos)
      .replace('#include <project_vertex>', '#include <project_vertex>\n if (abs(gl_Position.w) < .03) gl_Position.w = .03;'); // canto de parede bem no plano da câmera: dividir por zero pintava a parede inteira de preto
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + frag.pre).replace('#include <map_fragment>', frag.cor).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (frag.luz || '')).replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + (frag.sombra || '')); extra?.(s); };
  mat.customProgramCacheKey = () => 'cidade-' + chave; tratar?.(mat, opc); return mat;
}
// Sombra própria (luz que entra, quinas) vale mais para a luz do céu que para a do sol.
const SOMBRA = `reflectedLight.indirectDiffuse *= cEsc; reflectedLight.directDiffuse *= mix(1., cEsc, .55);`;
export function criarMateriais(tx, un, tratar) {
  const base = { gradientMap: tx.tons }, U = { cPal: { value: tx.pal }, cTex: { value: tx.pilha }, ...un };
  const normalLote = 'vec3 objectNormal = normalize(mat3(cM) * normal);';
  const predio = vestir(new T.MeshToonMaterial(base), U, 'predio', { pre: PV, lote: PRE, normal: normalLote, pos: VERT }, { pre: PF + GLSL + VIDRO, cor: `
    vec3 cn = abs(cLN), cGl = vec3(0.); vec2 cu = cn.y > .75 ? cLP.xz : cn.x > cn.z ? cLP.zy : cLP.xy; float cEsc = 1., cLon = length(vViewPosition);
    if (cTipo.x == 3. && cn.y > .2) cu = cn.x > cn.z ? vec2(cLP.z, cLN.x > 0. ? -cLP.x : cLP.x) : vec2(cLP.x, cLN.z > 0. ? -cLP.z : cLP.z);
    if (cTipo.x == 1.) { vec3 nn = normalize(cross(dFdx(cMP), dFdy(cMP))); vec4 g = c_vidro(cTipo.y, cQ.xy, cQ.zw, cTipo.z, cMP, nn, normalize(cameraPosition - cMP), cGl); diffuseColor.rgb = g.rgb * g.rgb; }
    else {
      vec4 t = texture(cTex, vec3(cu * 16. / (cC2.a * 255.), cC1.a * 255. + .1)); vec3 a = cC1.rgb, b = cC2.rgb; float interno = cDados.y < .9 && cn.y < .5 && (cTipo.x == 5. || cTipo.x == 6. || cTipo.x == 4. && cTipo.y != 10. && cTipo.y != 11.) ? 1. : 0.; // por dentro, parede clara
      a = mix(a, vec3(1., .95, .87), interno * .72); b = mix(b, vec3(.95, .87, .78), interno * .8); vec3 c = mix(a, b, t.g); c *= mix(1., .5 + t.r, .9); c = c_lin(c);
      float gr = c_r(cu * .23 + cTipo.x); c *= .93 + .14 * gr; // desbotado largo
      if (cTipo.x > 3.5 && cTipo.x < 6.5 && cn.y < .5 && interno < .5) { float pe = smoothstep(1.5, .3, cLP.y); c *= 1. - .16 * pe * (.6 + .8 * c_r(vec2(cu.x * 1.3, 0.))); c *= 1. - .10 * smoothstep(.62, .9, c_r(vec2(cu.x * 2.1, cu.y * .16))); }
      if (cTipo.x == 8. && cn.y > .5) c *= 1.05;
      if (cTipo.x == 6. && cLN.y > .5 && cDados.y > .9 && cTipo.y != 7. && cTipo.y != 8.) { float po = c_r(cu * .42 + 3.), li = c_r(cu * 1.6); c *= vec3(.80, .81, .84) * (1. - .16 * smoothstep(.52, .60, po) * smoothstep(.2, .5, li)); vec2 jt = abs(fract(cu / 5.) - .5) * 5.; c *= 1. - .16 * smoothstep(.05, .0, min(jt.x, jt.y) - .01); } // laje de cobertura: menos branca, com manchas de chuva e emendas
      // quina viva: fio de luz e contorno fino
      int bo = int(cDados.w + .5); if ((bo & 15) != 0 && cLon < 60.) { vec2 d0 = cQ.xy, d1 = cQ.zw - cQ.xy; float e = 9.; if ((bo & 1) != 0) e = min(e, d0.x); if ((bo & 2) != 0) e = min(e, d1.x); if ((bo & 4) != 0) e = min(e, d0.y); if ((bo & 8) != 0) e = min(e, d1.y); float s = fwidth(e) + .015; e += (t.r - .5) * .06; float f = smoothstep(60., 25., cLon); c = mix(c, c * 1.22 + .05, (1. - smoothstep(.12, .12 + s, e)) * f * .75); c *= 1. - (1. - smoothstep(.028, .028 + s, e)) * f * .38; }
      if (cDados.z > .5) { float r = texture(cTex, vec3(cu * .5, 20.1)).r * .75 + texture(cTex, vec3(cu * 1.1 + .3, 20.1)).r * step(1.5, cDados.z) * .75; float l = cDados.z > 2.5 ? 1. : cDados.z > 1.5 ? .85 : .6; c *= 1. - clamp(r, 0., 1.) * .72 * l; c *= 1. - .08 * cDados.z; }
      if ((bo & 16) != 0) c *= .90 + .2 * c_h(floor(cu * 9.));
      diffuseColor.rgb = c; float ao = cDados.x; cEsc = mix(.42, 1., ao * ao * .5 + ao * .5) * mix(.62, 1., cDados.y); if (cTipo.x == 7. && cTipo.y == 15.) cGl = a * (.35 + 1.1 * cNoite);
      cGl += c * vec3(1., .80, .52) * (1. - cDados.y) * cNoite * .55 * ao; }`, luz: 'totalEmissiveRadiance += cGl;', sombra: SOMBRA }, null, tratar, { fura: true });
  const vidro = vestir(new T.MeshToonMaterial({ ...base, transparent: true, depthWrite: false, side: T.DoubleSide }), U, 'vidro', { pre: PV, lote: PRE, normal: normalLote, pos: VERT }, { pre: PF + GLSL + VIDRO, cor: `
    vec3 cGl = vec3(0.); float cEsc = 1.; vec3 nn = normalize(cross(dFdx(cMP), dFdy(cMP))); vec4 g = c_vidro(cTipo.y, cQ.xy, cQ.zw, cTipo.z, cMP, nn, normalize(cameraPosition - cMP), cGl); diffuseColor = vec4(g.rgb * g.rgb, g.a);
    if (cDados.z > .5) { float r = texture(cTex, vec3(cQ.xy * .22, 20.1)).r + texture(cTex, vec3(cQ.xy * .5, 20.1)).r * step(1.5, cDados.z); diffuseColor.rgb += r * .6; diffuseColor.a = clamp(diffuseColor.a + r * .7, 0., 1.); }`, luz: 'totalEmissiveRadiance += cGl;' }, null, tratar, { fura: true });
  // ---------- chão ----------
  const chao = vestir(new T.MeshToonMaterial(base), U, 'chao', { pre: 'attribute vec4 a1, a2; varying vec3 cMP;', lote: PRE, normal: normalLote, pos: 'vec3 transformed = (cM * vec4(position, 1.)).xyz; cMP = transformed;' }, { pre: `varying vec3 cMP; uniform mediump sampler2DArray cTex; uniform sampler2D cSup, cAlt, cLuz; uniform float cLado, cNoite;` + GLSL + `
    vec2 c_s(vec2 p) { return floor(texelFetch(cSup, ivec2(clamp(p, vec2(0.), vec2(cLado - 1.))), 0).rg * 255. + .5); }
    bool c_nat(float s) { return s == 0. || s == 3. || s == 4. || s == 11.; }
    vec4 c_t(vec2 u, float per, float cam) { return texture(cTex, vec3(u / per, cam + .1)); }
    vec3 c_m(vec3 a, vec3 b, vec4 t, float f) { return c_lin(mix(a, b, t.g) * mix(1., .5 + t.r, f)); }`, cor: `
    vec2 p = cMP.xz; float cEsc = 1.; vec3 c; vec2 so = c_s(p); float gr = c_r(p * .11), gr2 = c_r(p * .43 + 7.), lon = length(vViewPosition);
    if (c_nat(so.x)) { vec2 j = (vec2(c_r(p * 1.7), c_r(p * 1.7 + 31.)) - .5) * 1.5 + (vec2(c_r(p * 6.), c_r(p * 6. + 9.)) - .5) * .4; vec2 s2 = c_s(p + j); if (c_nat(s2.x)) so = s2; }
    float s = so.x; vec2 f = fract(p);
    if (s == 0.) { vec4 t = mix(c_t(p, 2.6, 12.), c_t(p.yx + 3., 7.3, 12.), .4); c = c_m(mix(vec3(.56, .87, .42), vec3(.72, .92, .42), gr2 * .7 + gr * .3), vec3(.32, .72, .36), t, .9); c *= .84 + .3 * gr; float fl = c_h(floor(p * 3.)); if (fl > .985 && lon < 40.) { vec2 q = fract(p * 3.) - .5; c = mix(c, fl > .993 ? vec3(1., .85, .9) : vec3(1., .85, .3), smoothstep(.2, .12, length(q))); } }
    else if (s == 1. || s == 6. || s == 7.) { vec4 t = c_t(p, 5., 13.); c = c_m(vec3(.47, .46, .58), vec3(.40, .39, .5), t, .8) * (.9 + .18 * gr2); vec3 tin = vec3(.98, .97, .93); float gas = smoothstep(.62, .3, c_r(p * 5.3)) * .3 + .7, w = fwidth(p.x) + fwidth(p.y), m = 0.;
      if (s == 6.) { float u = so.y < .5 ? p.y : so.y < 1.5 ? p.x : so.y < 2.5 ? (p.x + p.y) * .707 : (p.x - p.y) * .707; float k = fract(u * .9); m = c_faixa(.22, .78, k, clamp(w * .7, .01, .3)); if (so.y > 1.5) m *= .9; }
      if (s == 7.) { float u = so.y < .5 ? f.y : f.x, l = so.y < .5 ? p.x : p.y; m = c_faixa(.41, .59, u, clamp(w * .5, .01, .2)) * step(fract(l / 6.), .55); tin = vec3(1., .86, .42); }
      c = mix(c, tin, m * gas * .92); }
    else if (s == 2. || s == 12. || s == 8. || s == 10.) { vec4 t; if (s == 2.) { t = c_t(p, 2., 7.); c = c_m(vec3(.86, .84, .88), vec3(.66, .63, .72), t, .8); } else if (s == 12.) { t = c_t(p, 4., 23.); c = c_m(vec3(.86, .76, .67), vec3(.74, .55, .50), t, .9) * (.90 + .16 * gr) * mix(vec3(1.), vec3(.93, .95, 1.03), step(.5, fract((floor(p.x / 16.) + floor(p.y / 16.)) * .5))); } else if (s == 8.) { t = c_t(p, 2., 14.); c = c_m(vec3(.84, .78, .78), vec3(.56, .50, .58), t, .95); } else { t = c_t(p, 2., 3.); c = c_m(vec3(.80, .58, .38), vec3(.55, .36, .22), t, .9); } c *= .90 + .18 * gr2;
      vec2 e = vec2(.17, 0.); float g = 0.; for (int k = 0; k < 4; k++) { vec2 q = c_s(p + (k == 0 ? e.xy : k == 1 ? -e.xy : k == 2 ? e.yx : -e.yx)); if (q.x == 1. || q.x == 6. || q.x == 7.) g = 1.; } if (g > .5) c = vec3(.80, .78, .84) * (.92 + .1 * step(.04, fract((p.x + p.y)))); // meio-fio
      }
    else if (s == 3.) { vec4 t = c_t(p, 3., 16.); c = c_m(vec3(.80, .60, .43), vec3(.62, .43, .32), t, .95) * (.9 + .2 * gr); }
    else if (s == 4.) { vec4 t = c_t(p, 5., 15.); c = c_m(vec3(.98, .88, .66), vec3(.88, .73, .50), t, .9) * (.92 + .16 * gr); float mo = smoothstep(1., .2, cMP.y); c = mix(c, c * vec3(.62, .60, .66), mo); }
    else if (s == 5.) { vec4 t = c_t(p, 5., 15.); c = c_m(vec3(.62, .74, .66), vec3(.42, .58, .58), t, .8); }
    else if (s == 9.) { vec4 t = c_t(p, 2., 25.); c = c_m(vec3(.66, .61, .66), vec3(.47, .42, .50), t, 1.); float a = so.y + f.y, w = fwidth(p.y) + .01; float d = c_faixa(.0, .45, fract(p.x / .8), .03) * step(.2, a) * step(a, 2.8); vec4 v = c_t(p.yx, 1., 22.); c = mix(c, c_m(vec3(.56, .40, .32), vec3(.4, .28, .22), v, 1.), d); float r = max(c_faixa(.72, .86, a, w), c_faixa(2.14, 2.28, a, w)); c = mix(c, vec3(.80, .82, .90) * (.7 + .3 * c_faixa(.76, .82, fract(a), w)), r); }
    else { vec4 t = c_t(p, 2., 19.); c = c_m(vec3(.56, .46, .44), vec3(.36, .28, .30), t, 1.); }
    vec2 hz = texture(cAlt, (p + .5) / (cLado + 1.)).rg; cEsc = 1. - hz.g * .62; c *= 1. - hz.g * .12; diffuseColor.rgb = c; float lp = texture(cLuz, p / cLado).r; vec3 cGl = c * vec3(1.5, 1.12, .60) * lp * cNoite;`, luz: 'totalEmissiveRadiance += cGl;', sombra: SOMBRA }, null, tratar, {});
  // ---------- água ----------
  const agua = vestir(new T.MeshToonMaterial({ ...base, transparent: true }), U, 'agua', { pre: 'varying vec3 cMP;', pos: 'vec3 transformed = position; cMP = (modelMatrix * vec4(position, 1.)).xyz;' }, { pre: `varying vec3 cMP; uniform sampler2D cAlt; uniform float cLado, cTempo, cNoite;` + GLSL, cor: `
    vec2 p = cMP.xz; float t = cTempo, dentro = step(0., p.x) * step(0., p.y) * step(p.x, cLado) * step(p.y, cLado); float raso = mix(3., -(texture(cAlt, (p + .5) / (cLado + 1.)).r * 40. - 8.), dentro), fundo = max(raso, -.05), lon = length(vViewPosition);
    vec2 q = p * .55; float n1 = c_r(q + vec2(t * .22, t * .13)), n2 = c_r(q * 1.9 - vec2(t * .19, -t * .25) + n1 * 1.5), o = abs(n1 + n2 - 1.); vec3 c = mix(vec3(.36, .86, .86), vec3(.10, .46, .80), smoothstep(.1, 2.6, fundo)); c = mix(c, vec3(.06, .32, .66), smoothstep(2.5, 6., fundo) * .6);
    float teia = smoothstep(.075, .02, o) * smoothstep(70., 12., lon); c = mix(c, vec3(.78, .98, 1.), teia * .55); float ond = sin(fundo * 9. - t * 1.6 + n1 * 5.); float esp = smoothstep(.38, .12, fundo + (n2 - .5) * .22) + smoothstep(.55, .9, ond) * smoothstep(.75, .25, fundo) * .7; c = mix(c, vec3(1.), clamp(esp, 0., 1.) * .9);
    vec3 v = normalize(cameraPosition - cMP); float fz = pow(1. - max(v.y, 0.), 4.); c = mix(c, vec3(.62, .84, 1.), fz * .55); float cint = step(.93, c_h(floor(p * 2.2) + floor(t * 1.4))) * smoothstep(.72, .9, n2); c += cint * .5 * smoothstep(90., 20., lon);
    diffuseColor = vec4(c * c * (1. - .1 * cNoite), clamp(.62 + smoothstep(.0, 1.6, fundo) * .30 + esp * .3 + fz * .3, 0., 1.)); float cEsc = 1.; vec3 cGl = c * c * .10 * (1. - cNoite);`, luz: 'totalEmissiveRadiance += cGl;' }, null, tratar, {});
  return { predio, vidro, chao, agua, GLSL, vestir };
}
