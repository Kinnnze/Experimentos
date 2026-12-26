// Fitas (rastros, raios, fios no ar) e esferas de energia. Refeitas a cada quadro a partir do estado do mundo,
// sempre nas mesmas reservas: uma chamada de desenho para todas as fitas e uma para todas as esferas.
import * as T from 'three';
import { U, UNI, LEIS } from './glsl.js';
import { PREMULT, rgb } from './particulas.js';
export function criarFitas(cena, n = 3000) {
  const g = new T.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 4), D = new Float32Array(n * 4), I = new Uint16Array(n * 3); let v = 0, k = 0;
  const at = [['position', P, 3], ['cor', C, 4], ['dado', D, 4]].map(([q, a, s]) => { const b = new T.BufferAttribute(a, s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(q, b); return b; }), ix = new T.BufferAttribute(I, 1); ix.setUsage(T.DynamicDrawUsage); g.setIndex(ix);
  const mat = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, ...PREMULT,
    vertexShader: `attribute vec4 cor, dado; varying vec4 vC, vD; varying vec3 vMundo; void main() { vC = cor; vD = dado; vMundo = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec4 vC, vD; varying vec3 vMundo; ${UNI}${LEIS} void main() { float x = abs(vD.x), a = vC.a; int t = int(vD.z + .5); vec3 c = vC.rgb;
      if (t == 0) a *= smoothstep(1., .55, x); else if (t == 1) { a *= pow(1. - x, 1.6); c = mix(c, vec3(1.), smoothstep(.35, 0., x) * .85); } else if (t == 2) { a *= smoothstep(1., .75, x); c = mix(c, vec3(.015, .005, .02), smoothstep(.55, .72, x)); }
      else if (t == 4) { a *= smoothstep(1., .8, x); c = mix(vec3(.004, 0., .003), c * 1.5, smoothstep(.42, .62, x)); }
      else { float n = rv2(vec2(vD.x * 3., vD.y * 3.)); a *= smoothstep(1., .4, x) * smoothstep(.2, .6, n + .35); }
      if (a < .004) discard; c = leis(c, vMundo, vD.w > 1.5 ? 1. : 0.); float soma = mod(vD.w, 2.); gl_FragColor = vec4(c * a, a * (1. - soma));
      #include <colorspace_fragment>
    }` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 25; cena.add(m); const olho = new T.Vector3();
  return {
    comecar(camera) { v = k = 0; olho.setFromMatrixPosition(camera.matrixWorld); },
    // pts: [x,y,z, x,y,z, ...]. larg(u), cor(u) => [r,g,b,a] ou valores fixos. estilo 0 lisa, 1 luz, 2 com contorno, 3 falhada, 4 preta com borda
    por(pts, larg, cor, { estilo = 1, soma = 1, livre = 0, a = 1 } = {}) {
      const q = pts.length / 3; if (q < 2 || v + q * 2 > n || k + (q - 1) * 6 > I.length) return; const c0 = typeof cor === 'function' ? null : rgb(cor), b = v;
      for (let i = 0; i < q; i++) {
        const u = i / (q - 1), j = i * 3, p = Math.max(0, i - 1) * 3, s = Math.min(q - 1, i + 1) * 3, tx = pts[s] - pts[p], ty = pts[s + 1] - pts[p + 1], tz = pts[s + 2] - pts[p + 2], ex = pts[j] - olho.x, ey = pts[j + 1] - olho.y, ez = pts[j + 2] - olho.z;
        let nx = ty * ez - tz * ey, ny = tz * ex - tx * ez, nz = tx * ey - ty * ex; const l = Math.hypot(nx, ny, nz) || 1, w = (typeof larg === 'number' ? larg : larg(u)) / l; nx *= w; ny *= w; nz *= w; const c = c0 || cor(u);
        for (const e of [-1, 1]) { P[v * 3] = pts[j] + nx * e; P[v * 3 + 1] = pts[j + 1] + ny * e; P[v * 3 + 2] = pts[j + 2] + nz * e; C[v * 4] = c[0]; C[v * 4 + 1] = c[1]; C[v * 4 + 2] = c[2]; C[v * 4 + 3] = (c[3] ?? 1) * a; D[v * 4] = e; D[v * 4 + 1] = u * q; D[v * 4 + 2] = estilo; D[v * 4 + 3] = soma + livre * 2; v++; }
        if (i) { const z = b + i * 2; I[k++] = z - 2; I[k++] = z - 1; I[k++] = z; I[k++] = z; I[k++] = z - 1; I[k++] = z + 1; }
      }
    },
    enviar() { g.setDrawRange(0, k); m.visible = k > 0; if (!k) return; for (const b of at) { b.clearUpdateRanges(); b.addUpdateRange(0, v * b.itemSize); b.needsUpdate = true; } ix.clearUpdateRanges(); ix.addUpdateRange(0, k); ix.needsUpdate = true; },
    descartar() { cena.remove(m); g.dispose(); mat.dispose(); },
  };
}

export const ESF = { rastro: 0, aura: 1, casca: 2, nucleo: 3, dominio: 4, bolha: 5, vao: 6 };
export function criarEsferas(cena, n = 64) {
  const g = new T.InstancedBufferGeometry(), b0 = new T.IcosahedronGeometry(1, 5); g.setAttribute('position', b0.attributes.position); g.setAttribute('normal', b0.attributes.position); const L = [];
  const at = ['a0', 'a1', 'a2'].map(k => { const b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const mat = new T.ShaderMaterial({ uniforms: U, ...PREMULT,
    vertexShader: `attribute vec4 a0, a1, a2; varying vec3 vN, vMundo, vP; varying vec4 vC, vD; ${UNI}${LEIS}
      void main() { vec3 p = position; int t = int(a2.x + .5); if (t == 1) { float h = max(0., p.y + .35), l = rv3(vec3(p.x * 3.2, p.y * 2. - uT * 3.2, p.z * 3.2) + a2.y * 9.); p *= 1. + h * h * l * .75; p.y += h * l * l * .9; } vP = position; vN = normal; vMundo = a0.xyz + p * a0.w; vC = a1; vD = a2; gl_Position = projectionMatrix * viewMatrix * vec4(vMundo, 1.); }`,
    fragmentShader: `varying vec3 vN, vMundo, vP; varying vec4 vC, vD; ${UNI}${LEIS}
      void main() { int t = int(vD.x + .5); vec3 v = normalize(cameraPosition - vMundo), n = normalize(vN), c = vC.rgb; float f = 1. - abs(dot(n, v)), a = vC.a, soma = 1.;
        if (t == 6) { // Love Train: camadas de luz em pé, com vãos pretos entre elas nas beiradas
          float A = atan(n.z, n.x) / 6.28318, y = vP.y; a = 0.; c = vec3(0.); for (int i = 0; i < 2; i++) { float fi = float(i), k = 22. + 13. * fi, g = A * k + uTp * (.35 - .8 * fi), id = floor(g), h = h21(vec2(mod(id, k), fi + 3.)), d = abs(fract(g) - .5) * 2.; float l = smoothstep(.28 + .75 * h * h, .0, d) * step(.3, h) * smoothstep(-1., -.5, y) * smoothstep(1., .1 + .6 * h, y); c += mix(vC.rgb, h > .8 ? vec3(1., .55, .78) : vec3(1.), .35) * l; a += l; }
          a = min(1., a) * (.16 + .75 * f * f) + pow(f, 5.) * .5; c = mix(vC.rgb, c, .6) * 1.25; a *= vC.a; soma = .85; }
        else if (t == 0) { // vulto translúcido de onde alguém vai estar, com o olhar virado para onde vai
          float ol = 0.; vec3 fr = vec3(sin(vD.z), 0., cos(vD.z)), ld = vec3(fr.z, 0., -fr.x); vec3 q = vec3(dot(n, ld), n.y, dot(n, fr)); if (q.z > 0.) { vec2 e = vec2(abs(q.x) - .32, q.y - .12) / vec2(.11, .19); ol = smoothstep(1.05, .85, length(e)); }
          float faixas = .75 + .25 * sin(vMundo.y * 60. - uT * 5.); a *= (.35 + 1.1 * pow(f, 1.8)) * faixas + ol; c = mix(c, vec3(1., .85, .7), ol); soma = .85; }
        else if (t == 1) { float h = vP.y * .5 + .5, m = rv3(vec3(vP.x * 4., vP.y * 3. - uT * 4., vP.z * 4.) + vD.y * 9.); a *= pow(f, 1.4) * smoothstep(1.05, .2, h * .75 + m * .5) * 1.5; c = mix(c, c * 1.6 + .12, smoothstep(.45, .8, m)); }
        else if (t == 2) a *= pow(f, 3.);
        else if (t == 4) { // o Vazio visto de fora: uma esfera preta que não devolve luz
          vec3 co = vP * 2.4 + vec3(uT * .10, -uT * .34, uT * .07); float es = rv3(co + rv3(co * 1.7) * 1.3), bo = pow(f, 4.); vec3 r = normalize(reflect(-v, n) + (es - .5) * .55); // a galáxia de dentro escorre pela casca como óleo
          c = infinitoV(r, uT * .6) * 1.1 + mix(vec3(.05, .24, .95), vec3(.80, .14, 1.0), rv3(co * 1.3 + 5.)) * pow(smoothstep(.38, .74, es), 2.) * 1.1; c = c * (1. - bo * .6) + vec3(.35, .62, 1.3) * bo * (.45 + .8 * es);
          float dn = vD.y, t1 = abs(rv3(vP * 3.1 + 7.) - .5), t2 = abs(rv3(vP * 6.7 + 2.) - .5) * 1.5, z = smoothstep(1.08 - dn * 1.15, 1.22 - dn * 1.15, rv3(vP * 1.7 + 3.) * .8 + .2), ra = smoothstep(.020, .005, min(t1, t2)) * z * step(.01, dn); // rachaduras tomam a casca conforme ela perde força
          c = mix(c, vec3(1.1, 1.6, 2.4), ra) + vec3(.15, .35, .9) * smoothstep(.09, .0, min(t1, t2)) * z * .6; soma = 0.; }
        else if (t == 5) { // bolha: película fina, a cor muda com o ângulo
          vec3 ir = .5 + .5 * cos(6.283 * (f * 1.6 + rv3(vP * 1.8 + uT * .4) * .7 + vec3(0., .33, .67))); vec3 h = normalize(v + normalize(uSolDir)); float br = pow(max(0., dot(n, h)), 90.) + pow(max(0., dot(n, normalize(v + vec3(-.5, .6, .2)))), 60.) * .6; c = mix(ir, vC.rgb, .35); a *= .10 + .75 * pow(f, 2.2) + br; c += br * 2.; soma = .75; }
        else { a *= smoothstep(1., .75, f); c = mix(vec3(1.), c, smoothstep(.0, .55, f)); soma = .3; }
        if (a < .004) discard; c = leis(c, vMundo, vD.w); gl_FragColor = vec4(c * a, a * (1. - soma));
        #include <colorspace_fragment>
      }` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 24; cena.add(m);
  return {
    comecar() { L.length = 0; },
    por(tipo, x, y, z, r, cor, a = 1, { semente = 0, giro = 0, livre = 1 } = {}) { if (L.length < n) L.push([x, y, z, r, tipo, rgb(cor), a, semente, giro, livre, 0]); },
    enviar(camera) {
      m.visible = L.length > 0; g.instanceCount = L.length; if (!L.length) return; const e = camera.matrixWorld.elements; for (const l of L) l[10] = (l[0] - e[12]) ** 2 + (l[1] - e[13]) ** 2 + (l[2] - e[14]) ** 2; L.sort((p, q) => q[10] - p[10]);
      const [a, b, c] = at.map(q => q.array); L.forEach((l, i) => { i *= 4; a[i] = l[0]; a[i + 1] = l[1]; a[i + 2] = l[2]; a[i + 3] = l[3]; b[i] = l[5][0]; b[i + 1] = l[5][1]; b[i + 2] = l[5][2]; b[i + 3] = l[6]; c[i] = l[4]; c[i + 1] = l[7]; c[i + 2] = l[8]; c[i + 3] = l[9]; }); for (const q of at) q.needsUpdate = true;
    },
    descartar() { cena.remove(m); g.dispose(); b0.dispose(); mat.dispose(); },
  };
}

// Placas: um quadrado por coisa, virado para a câmera ou deitado numa superfície, com o desenho todo no shader.
export const PL = { halo: 0, azul: 1, vermelho: 2, roxo: 3, aurea: 4, buraco: 5, unha: 6, anel: 7, clarao: 8, caveira: 9, poca: 10, moldura: 11, relogio: 12, azar: 13 };
export function criarPlacas(cena, n = 72) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const L = [];
  const at = ['a0', 'a1', 'a2', 'a3'].map(k => { const b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const mat = new T.ShaderMaterial({ uniforms: U, side: T.DoubleSide, ...PREMULT, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
    vertexShader: `attribute vec4 a0, a1, a2, a3; varying vec2 vU; varying vec4 vC, vD; varying vec3 vMundo; void main() { vU = position.xy; vC = a2; vD = a3; float C = cos(a1.w), S = sin(a1.w); vec2 q = mat2(C, S, -S, C) * position.xy * a0.w; vec4 m;
      if (dot(a1.xyz, a1.xyz) < .1) { m = viewMatrix * vec4(a0.xyz, 1.); m.xy += q; vMundo = a0.xyz; if (a3.x > .5 && a3.x < 3.5) m.xyz *= 1. - min(.5, a0.w * .45 / max(.1, length(m.xyz))); } else { vec3 N = normalize(a1.xyz), x = normalize(cross(N, abs(N.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), y = cross(N, x); vMundo = a0.xyz + x * q.x + y * q.y; m = viewMatrix * vec4(vMundo, 1.); } gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC, vD; varying vec3 vMundo; ${UNI}${LEIS}
      const float PHI = 1.6180340;
      float espiral(vec2 p, float voltas, float w) { // distância até r = φ^(2θ/π): cada quarto de volta cresce φ vezes
        float r = length(p), th = atan(p.y, p.x), k = 3.14159 / 2. / log(PHI), e = log(max(r, 1e-4)) * k, d = abs(fract((e - th) / 6.28318 + .5) - .5) * 6.28318 / k * r; return smoothstep(w, w * .35, d) * step(e, .0) * step(-voltas * 6.28318, e); }
      void main() { vec2 p = vU; float r = length(p); if (r > 1.) discard; int t = int(vD.x + .5); vec3 c = vC.rgb; float a = 0., soma = 1., q = vD.z, s = vD.y, A = atan(p.y, p.x), tm = uTp;
        if (t == 0) a = pow(1. - r, 2.);
        else if (t == 1) { // Azul: tudo escorre para o centro. O braço da espiral aperta como queda livre
          float R = .30, z = r / R; float br = A + 3.2 * log(r + .04) + tm * 7., f = rv2(vec2(cos(br) * 2.6 + s * 9., sin(br) * 2.6 + r * 3. + tm * 3.)), f2 = rv2(vec2(cos(br * 1. + 2.) * 6., sin(br + 2.) * 6. + r * 9. + tm * 6.));
          float fio = smoothstep(.55, .85, f * .65 + f2 * .45) * smoothstep(1., .35, r); vec3 az = vec3(.006, .045, 1.);
          if (z < 1.) { float n = sqrt(1. - z * z), m = rv3(vec3(p / R * 2.2, n * 2.) + vec3(0., 0., tm * 2.5)); c = mix(az * 1.25, vec3(.10, .42, 1.6), smoothstep(.35, .7, m)); c = mix(c, vec3(1.5, 1.9, 2.1), smoothstep(.72, .16, z + (m - .5) * .25)); c = mix(c, vec3(.0, .004, .10), smoothstep(.86, .98, z) * .85); a = 1.; soma = 0.; }
          else { a = fio * .95 + .30 * exp(-(z - 1.) * 2.2); c = mix(az, vec3(.35, .8, 1.5), fio * smoothstep(.95, .35, r)); soma = .55; } }
        else if (t == 2) { // Vermelho: o mesmo desenho ao contrário, tudo é empurrado para fora
          float R = .26, z = r / R, br = A - 2.4 * log(r + .05) - tm * 9., f = rv2(vec2(cos(br) * 2.4 + s * 9., sin(br) * 2.4 - r * 4. + tm * 9.)), fita = smoothstep(.58, .66, f) * smoothstep(1., .5, r + (1. - f) * .3);
          if (z < 1.) { float m = rv3(vec3(p / R * 2.5, tm * 6.)); c = mix(vec3(1.3, .004, .02), vec3(1.7, .16, .12), smoothstep(.4, .75, m)); c = mix(c, vec3(2., 1.7, 1.5), smoothstep(.6, .12, z)); a = 1.; soma = 0.; }
          else { float bo = smoothstep(.58, .61, f) * (1. - smoothstep(.63, .67, f)); c = mix(vec3(1.2, .008, .03), vec3(.05, 0., .005), bo * .8); a = max(fita * .95, .55 * exp(-(z - 1.) * 2.6)); soma = fita > .3 ? .15 : 1.; } }
        else if (t == 3) { // Roxo: casca violeta, miolo magenta e branco, borda que come a luz
          float R = .60, z = r / R, n = z < 1. ? sqrt(1. - z * z) : 0., m = rv3(vec3(p / R * 1.9, n * 1.9) + vec3(tm * 1.2, -tm * 2.2, tm * 1.7) + s), m2 = rv3(vec3(p / R * 4.6, n * 4.) - vec3(0., tm * 5., 0.));
          if (z < 1.) { c = mix(vec3(.07, .003, .30), vec3(.36, .03, 1.5), smoothstep(.25, .60, m)); c = mix(c, vec3(1.5, .10, 1.8), smoothstep(.50, .72, m * .6 + m2 * .5)); c = mix(c, vec3(2.4, 1.7, 2.6), smoothstep(.68, .15, z + (m2 - .5) * .45)); c += vec3(.55, .08, 1.2) * pow(z, 7.) * 1.3; a = 1.; soma = 0.; }
          else { float e = exp(-(z - 1.) * 4.), l = rv2(vec2(A * 5. + s, tm * 5. - z * 3.)); a = e * (.35 + .75 * smoothstep(.4, .8, l)) * smoothstep(1., .85, r); c = mix(vec3(.17, .01, 1.), vec3(1.1, .10, 1.5), e * l); soma = .6; } }
        else if (t == 4) { // a espiral áurea com os quadrados que a constroem; q = quanto já se fechou
          float w = .035, e = espiral(p, 2.2 * q, .05); vec2 o = vec2(0.); float qd = 0.; vec2 u = p * mat2(.9, .43, -.43, .9);
          for (int i = 0; i < 6; i++) { float R = pow(PHI, -float(i)) * .78; vec2 k = abs(u); float b = abs(max(k.x, k.y / PHI * 1.618) - R * .8); qd = max(qd, smoothstep(.014, .004, b) * step(float(5 - i) / 6., q)); }
          a = max(e, qd * .5) * smoothstep(1., .9, r) * vC.a; float br = pow(max(0., 1. - r), 3.) * q; c = mix(c, vec3(1.5, 1.05, .28), e * .8); a = max(a, br * .8); soma = .7; }
        else if (t == 5) { // buraco: uma vírgula preta que gira, com aros azuis e um fio laranja
          float an = A - q, k = 3.14159 / 2. / log(PHI), e = log(max(r, 1e-3)) * k * 1.1, v = fract((e - an) / 6.28318), nu = smoothstep(.46, .40, r); float braco = smoothstep(.0, .05, v) * smoothstep(.62, .56, v) * smoothstep(.98, .92, r); a = max(nu, braco);
          float bo = (smoothstep(.10, .06, abs(v - .59)) + smoothstep(.06, .03, abs(v - .02))) * step(.36, r) * smoothstep(1., .9, r), fi = smoothstep(.045, .02, abs(v - .80)) * step(.3, r) * smoothstep(.98, .85, r); c = vec3(.004, .003, .010); c = mix(c, vec3(.10, .42, 1.1), bo); c = mix(c, vec3(1.3, .30, .02), fi); a = max(a, max(bo, fi)) * vC.a; float cn = .5 + .5 * sin(e * 3. - an * 3.); c += vec3(.02, .07, .22) * cn * nu * smoothstep(.1, .46, r); soma = 0.; }
        else if (t == 6) { // unha girando: disco fino, com o borrão da ponta
          float b = pow(.5 + .5 * cos(A * 1. - q), 6.) + pow(.5 + .5 * cos(A * 1. - q + 3.14), 6.) * .4, an = smoothstep(.10, .03, abs(r - .82)); a = max(an, smoothstep(.85, .8, r) * (.25 + .75 * b)); c = mix(c, vec3(1.3), max(an * .7, b * .6)); a *= vC.a; soma = .5; }
        else if (t == 7) { float w = .02 + .05 * q; a = smoothstep(w, w * .3, abs(r - .92 + w)) * vC.a * (.55 + .45 * rv2(vec2(A * 3. + s * 9., uT * 2.))); soma = 1.; }
        else if (t == 9) { // a caveira de gato da Killer Queen
          vec2 k = vec2(abs(p.x), p.y + .06); float he = length(k * vec2(1., 1.12)) - .50, or = max(max(dot(k - vec2(.40, .34), normalize(vec2(1., .28))), dot(k - vec2(.40, .34), normalize(vec2(-1., .42))) - .10), k.y - .74 + k.x * .2); or = max(or, -k.y + .1); float ca = max(abs(k.x) - .24, abs(k.y + .50) - .16), f = min(min(he, or), ca);
          float ol = length((k - vec2(.20, .02)) * vec2(1., 1.15)) - .145, na = max(abs(k.x) * 1.4 + k.y + .24, -k.y - .34), de = max(abs(fract(k.x * 8. + .5) - .5) / 8. - .014, abs(k.y + .54) - .09); float dentro = max(f, -min(min(ol, na), de)); a = smoothstep(.09, .06, f); c = mix(vec3(.10, .01, .07), c, smoothstep(.015, -.01, dentro)); soma = .1; }
        else if (t == 10) { // poça: borda viva, bolhas que sobem e estouram
          float bo = .80 + .16 * rv2(vec2(cos(A), sin(A)) * 2.2 + s * 9. + tm * .25) - .05; if (r > bo) discard; vec2 g = p * 6. + s * 7., i = floor(g), f = fract(g) - .5; float h = h21(i), b = fract(tm * (.6 + h) + h * 7.), R = b * .42, an = smoothstep(.09, .02, abs(length(f - (h - .5) * .3) - R)) * step(.45, h) * (1. - b);
          c = mix(c * .55, c, smoothstep(.2, .8, rv2(p * 5. + tm * .5))); c = mix(c, vec3(.95, 1., .8), max(an, smoothstep(bo - .10, bo - .02, r) * .8)); a = .92; soma = 0.; }
        else if (t == 11) { // imagem do Epitaph: moldura rosa, riscos, e o tempo que falta correndo na borda
          vec2 k = abs(p); float m = max(k.x, k.y * 1.25); if (m > .98) discard; float mo = smoothstep(.70, .73, m), li = .75 + .25 * sin(p.y * 90. - uT * 6.), an = fract(atan(p.x, p.y) / 6.28318 + 1.); vec3 ro = vec3(1., .42, .62);
          c = mix(vec3(.10, .0, .02) + vec3(.35, .02, .06) * rv2(p * 3. + vec2(uT * .7, 0.)) * li, mix(vec3(.22, .01, .06), ro, step(an, q)), mo); c = mix(c, vec3(.05, .0, .02), smoothstep(.015, .0, min(abs(m - .71), abs(m - .95)))); a = mix(.5 * li, 1., mo) * smoothstep(.98, .96, m); soma = 0.; }
        else if (t == 12) { // mostrador de relógio: q = ângulo do ponteiro dos segundos
          float d = abs(r - .90), an = A / 6.28318, tq = abs(fract(an * 60. + .5) - .5) / 60. * 6.283 * r, tg = abs(fract(an * 12. + .5) - .5) / 12. * 6.283 * r; float x = max(smoothstep(.05, .02, d), max(smoothstep(.012, .004, tq) * step(.80, r) * step(r, .86), smoothstep(.026, .012, tg) * step(.68, r) * step(r, .86)));
          vec2 u = vec2(sin(q), cos(q)); float al = dot(p, u), la = abs(dot(p, vec2(u.y, -u.x))); x = max(x, smoothstep(.034, .016, la * (1. + max(0., al))) * step(-.18, al) * step(al, .78)); x = max(x, smoothstep(.07, .05, r)); a = x + .16 * smoothstep(1., .2, r); c = mix(c * .5, c * 1.25, x); soma = .55; }
        else if (t == 13) { // azar juntando: três espinhos que se enchem, um por ponto
          float an = fract(A / 6.28318 + .75 + 1.) * 3., i = 2. - floor(an), f = abs(fract(an) - .5) * 2., R = mix(.93, .60, pow(f, .7)), cheio = clamp(q * 3. - i, 0., 1.), d = r - R; float corpo = smoothstep(.03, .0, d) * smoothstep(.30, .33, r), nivel = step((r - .33) / .6, cheio);
          c = mix(vec3(.05, .025, .01), c, nivel * step(d, -.07) * step(.38, r)); a = corpo; float mi = smoothstep(.24, .21, r); c = mix(c, vC.rgb * (.35 + .65 * q), mi * step(r, .17)); c = mix(c, vec3(.05, .025, .01), mi * step(.17, r)); a = max(a, mi); soma = 0.; }
        else { float k = pow(.5 + .5 * cos(A * 4. + s * 6.), 40.) * .8 + pow(.5 + .5 * cos(A * 6. - s * 9.), 60.) * .5; a = min(1., pow(1. - r, 3.) * 2.2 + k * pow(1. - r, 1.5)); c = mix(c, vec3(2.), smoothstep(.5, .1, r)); }
        a = min(a, 1.) * (t >= 4 && t <= 7 ? 1. : vC.a); if (a < .004) discard; c = leis(c, vMundo, vD.w); gl_FragColor = vec4(c * a, a * (1. - soma));
        #include <colorspace_fragment>
      }` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 26; cena.add(m);
  return {
    comecar() { L.length = 0; },
    // n: normal [x,y,z] ou null para olhar a câmera. q: valor próprio de cada tipo
    por(tipo, x, y, z, r, { cor = '#ffffff', a = 1, n: nor = null, giro = 0, semente = 0, q = 0, livre = 0 } = {}) { if (L.length < n && r > 0) L.push([x, y, z, r, nor, giro, rgb(cor), a, tipo, semente, q, livre, 0]); },
    enviar(camera) {
      m.visible = L.length > 0; g.instanceCount = L.length; if (!L.length) return; const e = camera.matrixWorld.elements; for (const l of L) l[12] = (l[0] - e[12]) ** 2 + (l[1] - e[13]) ** 2 + (l[2] - e[14]) ** 2; L.sort((p, q) => q[12] - p[12]);
      const [a, b, c, d] = at.map(q => q.array); L.forEach((l, i) => { i *= 4; a[i] = l[0]; a[i + 1] = l[1]; a[i + 2] = l[2]; a[i + 3] = l[3]; b[i] = l[4]?.[0] || 0; b[i + 1] = l[4]?.[1] || 0; b[i + 2] = l[4]?.[2] || 0; b[i + 3] = l[5]; c[i] = l[6][0]; c[i + 1] = l[6][1]; c[i + 2] = l[6][2]; c[i + 3] = l[7]; d[i] = l[8]; d[i + 1] = l[9]; d[i + 2] = l[10]; d[i + 3] = l[11]; }); for (const q of at) q.needsUpdate = true;
    },
    descartar() { cena.remove(m); g.dispose(); mat.dispose(); },
  };
}
