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
      else { float n = rv2(vec2(vD.x * 3., vD.y * 3.)); a *= smoothstep(1., .4, x) * smoothstep(.2, .6, n + .35); }
      if (a < .004) discard; c = leis(c, vMundo, vD.w > 1.5 ? 1. : 0.); float soma = mod(vD.w, 2.); gl_FragColor = vec4(c * a, a * (1. - soma));
      #include <colorspace_fragment>
    }` });
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 25; cena.add(m); const olho = new T.Vector3();
  return {
    comecar(camera) { v = k = 0; olho.setFromMatrixPosition(camera.matrixWorld); },
    // pts: [x,y,z, x,y,z, ...]. larg(u), cor(u) => [r,g,b,a] ou valores fixos. estilo 0 lisa, 1 luz, 2 com contorno, 3 falhada
    por(pts, larg, cor, { estilo = 1, soma = 1, livre = 0, a = 1 } = {}) {
      const q = pts.length / 3; if (q < 2 || v + q * 2 > n || k + (q - 1) * 6 > I.length) return; const c0 = typeof cor === 'string' ? rgb(cor) : null, b = v;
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

export const ESF = { rastro: 0, aura: 1, casca: 2, nucleo: 3, punho: 4 };
export function criarEsferas(cena, n = 64) {
  const g = new T.InstancedBufferGeometry(), b0 = new T.IcosahedronGeometry(1, 5); g.setAttribute('position', b0.attributes.position); g.setAttribute('normal', b0.attributes.position); const L = [];
  const at = ['a0', 'a1', 'a2'].map(k => { const b = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const mat = new T.ShaderMaterial({ uniforms: U, ...PREMULT,
    vertexShader: `attribute vec4 a0, a1, a2; varying vec3 vN, vMundo, vP; varying vec4 vC, vD; ${UNI}${LEIS}
      void main() { vec3 p = position; int t = int(a2.x + .5); if (t == 1) { float h = max(0., p.y + .35), l = rv3(vec3(p.x * 3.2, p.y * 2. - uT * 3.2, p.z * 3.2) + a2.y * 9.); p *= 1. + h * h * l * .75; p.y += h * l * l * .9; } vP = position; vN = normal; vMundo = a0.xyz + p * a0.w; vC = a1; vD = a2; gl_Position = projectionMatrix * viewMatrix * vec4(vMundo, 1.); }`,
    fragmentShader: `varying vec3 vN, vMundo, vP; varying vec4 vC, vD; ${UNI}${LEIS}
      void main() { int t = int(vD.x + .5); vec3 v = normalize(cameraPosition - vMundo), n = normalize(vN), c = vC.rgb; float f = 1. - abs(dot(n, v)), a = vC.a, soma = 1.;
        if (t == 0) { // vulto translúcido de onde alguém vai estar, com o olhar virado para onde vai
          float ol = 0.; vec3 fr = vec3(sin(vD.z), 0., cos(vD.z)), ld = vec3(fr.z, 0., -fr.x); vec3 q = vec3(dot(n, ld), n.y, dot(n, fr)); if (q.z > 0.) { vec2 e = vec2(abs(q.x) - .32, q.y - .12) / vec2(.11, .19); ol = smoothstep(1.05, .85, length(e)); }
          float faixas = .75 + .25 * sin(vMundo.y * 60. - uT * 5.); a *= (.35 + 1.1 * pow(f, 1.8)) * faixas + ol; c = mix(c, vec3(1., .85, .7), ol); soma = .85; }
        else if (t == 1) { float h = vP.y * .5 + .5, m = rv3(vec3(vP.x * 4., vP.y * 3. - uT * 4., vP.z * 4.) + vD.y * 9.); a *= pow(f, 1.4) * smoothstep(1.05, .2, h * .75 + m * .5) * 1.5; c = mix(c, c * 1.6 + .12, smoothstep(.45, .8, m)); }
        else if (t == 2) a *= pow(f, 3.);
        else if (t == 4) { float lz = dot(n, uSolDir); c *= lz > .1 ? 1.15 : .62; c += .5 * step(.93, dot(n, normalize(uSolDir + v))); c = mix(c, vec3(.02, .006, .02), step(.72, f)); soma = 0.; }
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
