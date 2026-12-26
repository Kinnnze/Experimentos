// Peças e montagem. Cada boneco é uma malha só: cor, brilho, estampa e ossos vão por vértice,
// e o contorno de tinta é uma segunda pele virada do avesso dentro da mesma malha.
// Medidas em raios do corpo. A frente é +z, o alto é +y e a direita de quem olha de frente é −x.
import * as T from 'three';
const { PI, sin, cos, sqrt, max, min, round, hypot } = Math, TAU = PI * 2;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// Estampas do shader (material.js).
export const PAD = { liso: 0, listraH: 1, listraV: 2, bolinha: 3, xadrez: 4, losango: 5, costura: 6, estrela: 7, anel: 8, sulco: 9, acolchoado: 10, joaninha: 11, degrade: 12, risco: 13, cabelo: 19, mecha: 22, dna: 21, relogio: 14, espiral: 15, quadro: 16, couro: 17, chama: 18, rosto: 20 };

// ---------- formas: { P, N, U, I } ----------
const forma = () => ({ P: [], N: [], U: [], I: [] });
function malha(f, a, b, base = 0, vira = false) { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const p = base + j * (a + 1) + i, q = p + a + 1; vira ? f.I.push(p, p + 1, q, q, p + 1, q + 1) : f.I.push(p, q, p + 1, q, q + 1, p + 1); } }
// Ponto da bola: az gira a partir da frente para +x, el sobe a partir do equador.
export const naBola = (az, el, r = 1) => V(cos(el) * sin(az) * r, sin(el) * r, cos(el) * cos(az) * r);
export function bola(S = 16, { az0 = -PI, az1 = PI, el0 = -PI / 2, el1 = PI / 2, R = max(3, round(S / 2)) } = {}) {
  const f = forma(); for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const az = az0 + (az1 - az0) * i / S, el = el0 + (el1 - el0) * j / R, p = naBola(az, el); f.P.push(p.x, p.y, p.z); f.N.push(p.x, p.y, p.z); f.U.push(az, el); }
  malha(f, S, R, 0, true); return f;
}
// Casca da bola entre duas linhas de altura (números ou funções do azimute). Serve para cabelo, roupa, capuz, elmo.
export function casca(S, R, elA, elB, r = 1, az0 = -PI, az1 = PI) {
  const f = forma(), fn = q => typeof q === 'function' ? q : () => q, A = fn(elA), B = fn(elB), Q = fn(r);
  for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const az = az0 + (az1 - az0) * i / S, a = A(az), el = a + (B(az) - a) * j / R, p = naBola(az, el, Q(az, el, j / R)); f.P.push(p.x, p.y, p.z); f.N.push(0, 0, 0); f.U.push(az, el); }
  malha(f, S, R, 0, true); return normais(f, az1 - az0 > TAU - .01 ? S : 0);
}
// Normais pela média das faces; costura: colunas que fecham a volta.
export function normais(f, costura = 0) {
  const N = f.N.fill(0), a = V(), b = V(), c = V(), g = (v, i) => v.set(f.P[i * 3], f.P[i * 3 + 1], f.P[i * 3 + 2]);
  for (let i = 0; i < f.I.length; i += 3) { const [x, y, z] = [f.I[i], f.I[i + 1], f.I[i + 2]]; g(a, x); g(b, y).sub(a); g(c, z).sub(a); b.cross(c); for (const q of [x, y, z]) { N[q * 3] += b.x; N[q * 3 + 1] += b.y; N[q * 3 + 2] += b.z; } }
  if (costura) for (let k = 0; k + costura < N.length / 3; k += costura + 1) for (let q = 0; q < 3; q++) N[k * 3 + q] = N[(k + costura) * 3 + q] = N[k * 3 + q] + N[(k + costura) * 3 + q];
  for (let i = 0; i < N.length; i += 3) { let l = hypot(N[i], N[i + 1], N[i + 2]); if (l < 1e-9) { N[i] = f.P[i]; N[i + 1] = f.P[i + 1]; N[i + 2] = f.P[i + 2]; l = hypot(N[i], N[i + 1], N[i + 2]) || 1; } N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return f;
}
// Perfil [[raio, y], ...] de baixo para cima, girado em volta de y.
export function rev(perfil, S = 16, az0 = -PI, az1 = PI) {
  const f = forma(), n = perfil.length;
  for (let j = 0; j < n; j++) { const a = perfil[max(0, j - 1)], b = perfil[min(n - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = hypot(dr, dy) || 1; for (let i = 0; i <= S; i++) { const az = az0 + (az1 - az0) * i / S; f.P.push(sin(az) * perfil[j][0], perfil[j][1], cos(az) * perfil[j][0]); f.N.push(sin(az) * dy / l, -dr / l, cos(az) * dy / l); f.U.push(az, perfil[j][1]); } }
  malha(f, S, n - 1, 0, true); return f;
}
// Tubo por uma lista de pontos, com raio em cada um. ach: achata na direção `cima`.
let curvas = false; // ligado enquanto se monta o detalhe de perto: tubos com 3 pontos ou mais ganham curva
export function tubo(pts, raios, S = 8, { ach = 1, cima = null, tampa = true } = {}) {
  let P = pts.map(p => p.isVector3 ? p : V(...p)), Rr = typeof raios === 'number' ? P.map(() => raios) : raios;
  if (curvas && P.length > 2 && P.length < 9) { const N = [], Q = [], m = P.length, cr = (a, b, c, d) => (-a + 9 * b + 9 * c - d) / 16; for (let i = 0; i < m; i++) { N.push(P[i]); Q.push(Rr[i]); if (i < m - 1) { const A = i ? P[i - 1] : P[0].clone().multiplyScalar(2).sub(P[1]), D = i < m - 2 ? P[i + 2] : P[m - 1].clone().multiplyScalar(2).sub(P[m - 2]); N.push(V(cr(A.x, P[i].x, P[i + 1].x, D.x), cr(A.y, P[i].y, P[i + 1].y, D.y), cr(A.z, P[i].z, P[i + 1].z, D.z))); Q.push(max(.002, (Rr[i] + Rr[i + 1]) / 2 + (i ? (Rr[i] - Rr[i - 1]) / 16 : 0) - (i < m - 2 ? (Rr[i + 2] - Rr[i + 1]) / 16 : 0))); } } P = N; Rr = Q; }
  const f = forma(), n = P.length, r = i => Rr[i], t = V(), a = V(), b = V();
  const fr = typeof cima === 'function' ? cima : null; let ref = cima && !fr ? (cima.isVector3 ? cima.clone() : V(...cima)) : null; const comp = [0]; for (let i = 1; i < n; i++) comp[i] = comp[i - 1] + P[i].distanceTo(P[i - 1]);
  for (let i = 0; i < n; i++) {
    t.subVectors(P[min(n - 1, i + 1)], P[max(0, i - 1)]).normalize(); if (fr) ref = fr(P[i], i); if (!ref) ref = Math.abs(t.y) > .9 ? V(0, 0, 1) : V(0, 1, 0);
    a.copy(ref).addScaledVector(t, -ref.dot(t)); if (a.lengthSq() < 1e-6) a.set(1, 0, 0).addScaledVector(t, -t.x); a.normalize(); if (!cima) ref = a.clone(); b.crossVectors(t, a);
    const q = r(i), dr = (r(min(n - 1, i + 1)) - r(max(0, i - 1))) / (comp[min(n - 1, i + 1)] - comp[max(0, i - 1)] || 1);
    for (let k = 0; k <= S; k++) { const w = k / S * TAU, c = cos(w), s = sin(w), nx = c / ach; f.P.push(P[i].x + a.x * c * q * ach + b.x * s * q, P[i].y + a.y * c * q * ach + b.y * s * q, P[i].z + a.z * c * q * ach + b.z * s * q); const l = hypot(nx, s, dr); f.N.push((a.x * nx + b.x * s - t.x * dr) / l, (a.y * nx + b.y * s - t.y * dr) / l, (a.z * nx + b.z * s - t.z * dr) / l); f.U.push(w, comp[i] / comp[n - 1]); }
  }
  malha(f, S, n - 1, 0, true);
  if (tampa) for (const [i, s] of [[0, -1], [n - 1, 1]]) if (r(i) > .012) { const c = f.P.length / 3, m = i * (S + 1); t.subVectors(P[i], P[i ? i - 1 : 1]).normalize(); f.P.push(P[i].x, P[i].y, P[i].z); f.N.push(t.x, t.y, t.z); f.U.push(0, i ? 1 : 0); for (let k = 0; k < S; k++) s > 0 ? f.I.push(c, m + k, m + k + 1) : f.I.push(c, m + k + 1, m + k); }
  return f;
}
export function aro(R = 1, r = .1, S = 24, s = 6, arco = TAU) { // eixo em z
  const f = forma(); for (let j = 0; j <= s; j++) for (let i = 0; i <= S; i++) { const a = i / S * arco, b = j / s * TAU; f.P.push((R + r * cos(b)) * cos(a), (R + r * cos(b)) * sin(a), r * sin(b)); f.N.push(cos(b) * cos(a), cos(b) * sin(a), sin(b)); f.U.push(a, b); }
  malha(f, S, s, 0, true); return f;
}
// Recorte fofo: contorno [[x,y],...] no sentido anti-horário, com o meio saltado h e lateral de espessura e.
export function recorte(cont, h = .08, e = .06) {
  const f = forma(), n = cont.length; let mx = 0, my = 0, area = 0; cont.forEach((c, i) => { const d = cont[(i + 1) % n]; area += c[0] * d[1] - d[0] * c[1]; }); if (area < 0) cont = [...cont].reverse(); for (const c of cont) { mx += c[0] / n; my += c[1] / n; }
  for (let i = 0; i < n; i++) { const a = cont[i], b = cont[(i + 1) % n], N = V(b[0] - a[0], b[1] - a[1], 0).cross(V(mx - a[0], my - a[1], h)).normalize(), k = f.P.length / 3;
    f.P.push(a[0], a[1], 0, b[0], b[1], 0, mx, my, h); f.N.push(N.x, N.y, N.z, N.x, N.y, N.z, N.x, N.y, N.z); f.U.push(a[0], a[1], b[0], b[1], mx, my); f.I.push(k, k + 1, k + 2);
    if (e) { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; f.P.push(a[0], a[1], -e, b[0], b[1], -e, b[0], b[1], 0, a[0], a[1], 0); for (let q = 0; q < 4; q++) f.N.push(nx, ny, 0); f.U.push(0, 0, 0, 0, 0, 0, 0, 0); f.I.push(k + 3, k + 4, k + 5, k + 3, k + 5, k + 6); } }
  return f;
}
export const estrela = (r = 1, dentro = .48, pontas = 5) => Array.from({ length: pontas * 2 }, (_, i) => { const a = PI / 2 + i * PI / pontas, q = i % 2 ? r * dentro : r; return [cos(a) * q, sin(a) * q]; });
export const coracao = (r = 1, n = 14) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU; return [r * sin(t) ** 3, r * .062 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))]; });
export function disco(S = 16) { const f = forma(); f.P.push(0, 0, 0); f.N.push(0, 0, 1); f.U.push(0, 0); for (let i = 0; i <= S; i++) { const a = i / S * TAU; f.P.push(cos(a), sin(a), 0); f.N.push(0, 0, 1); f.U.push(cos(a), sin(a)); if (i) f.I.push(0, i, i + 1); } return f; }
export function caixa(x = 1, y = 1, z = 1, q = .82) { // caixa chanfrada: 8 cantos cortados
  const f = forma(), h = [x / 2, y / 2, z / 2], b = min(...h) * (1 - q) * 2;
  const face = (e, s) => { const u = (e + 1) % 3, v = (e + 2) % 3, k = f.P.length / 3; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0], n = [0, 0, 0]; p[e] = s * h[e]; p[u] = i * (h[u] - b); p[v] = j * (h[v] - b); n[e] = s; n[u] = i * .35; n[v] = j * .35; const l = hypot(...n); f.P.push(...p); f.N.push(...n.map(q => q / l)); f.U.push(i, j); } s > 0 ? f.I.push(k, k + 1, k + 2, k, k + 2, k + 3) : f.I.push(k, k + 2, k + 1, k, k + 3, k + 2); };
  for (let e = 0; e < 3; e++) { face(e, 1); face(e, -1); }
  // chanfros: liga cantos vizinhos de faces diferentes
  const id = (e, s, i, j) => (e * 2 + (s > 0 ? 0 : 1)) * 4 + (j < 0 ? (i < 0 ? 0 : 1) : (i > 0 ? 2 : 3)), canto = (e, c) => id(e, c[e], c[(e + 1) % 3], c[(e + 2) % 3]);
  const tri = (a, b, c, n) => { const p = i => V(f.P[i * 3], f.P[i * 3 + 1], f.P[i * 3 + 2]); p(b).sub(p(a)).cross(p(c).sub(p(a))).dot(n) > 0 ? f.I.push(a, b, c) : f.I.push(a, c, b); };
  for (let e = 0; e < 3; e++) for (const i of [-1, 1]) for (const j of [-1, 1]) { const u = (e + 1) % 3, v = (e + 2) % 3, c0 = [0, 0, 0], c1 = [0, 0, 0]; c0[e] = -1; c1[e] = 1; c0[u] = c1[u] = i; c0[v] = c1[v] = j; const n = V(...c0.map((q, k) => k === e ? 0 : q)); tri(canto(u, c0), canto(u, c1), canto(v, c1), n); tri(canto(u, c0), canto(v, c1), canto(v, c0), n); }
  for (const a of [-1, 1]) for (const b2 of [-1, 1]) for (const c of [-1, 1]) { const q = [a, b2, c]; tri(canto(0, q), canto(1, q), canto(2, q), V(a, b2, c)); }
  return f;
}
// Junta formas já transformadas numa só.
export function mover(f, { p = [0, 0, 0], r = [0, 0, 0], e = 1, m = null } = {}) {
  const M = m ? m.clone() : new T.Matrix4(); const L = new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(e) ? V(...e) : V(e, e, e)); M.multiply(L);
  const NM = new T.Matrix3().getNormalMatrix(M), v = V(), g = { P: [], N: [], U: f.U.slice(), I: [] };
  for (let i = 0; i < f.P.length; i += 3) { v.set(f.P[i], f.P[i + 1], f.P[i + 2]).applyMatrix4(M); g.P.push(v.x, v.y, v.z); v.set(f.N[i], f.N[i + 1], f.N[i + 2]).applyMatrix3(NM).normalize(); g.N.push(v.x, v.y, v.z); }
  if (M.determinant() < 0) for (let i = 0; i < f.I.length; i += 3) g.I.push(f.I[i], f.I[i + 2], f.I[i + 1]); else g.I = f.I.slice(); return g;
}
export function juntar(...fs) { const g = forma(); for (const f of fs) { const b = g.P.length / 3; for (const k of ['P', 'N', 'U']) for (const x of f[k]) g[k].push(x); for (const i of f.I) g.I.push(i + b); } return g; }
// Matriz de quem está pousado na bola: +z sai da superfície, +y aponta para cima.
export function pousado(az, el, r = 1, giro = 0) { const n = naBola(az, el), M = new T.Matrix4(), up = Math.abs(n.y) > .98 ? V(0, 0, n.y > 0 ? -1 : 1) : V(0, 1, 0), x = V().crossVectors(up, n).normalize(), y = V().crossVectors(n, x); M.makeBasis(x, y, n).setPosition(n.clone().multiplyScalar(r)); return giro ? M.multiply(new T.Matrix4().makeRotationZ(giro)) : M; }

// ---------- montagem ----------
const srgb = c => { c = new T.Color(c); return [c.getHex(T.SRGBColorSpace) >> 16 & 255, c.getHex(T.SRGBColorSpace) >> 8 & 255, c.getHex(T.SRGBColorSpace) & 255]; };
export class Molde {
  // det: 1 perto, ~0,55 meio, ~0,3 longe (sem contorno e sem miudezas)
  constructor(det = 1) { curvas = det > .75; this.det = det; this.pecas = []; this.ossos = []; this.nome = {}; this.info = {}; }
  q(n, m = 3) { return max(m, round(n * this.det)); }
  get miudo() { return this.det > .75; } get medio() { return this.det > .4; }
  osso(nome, pai, x = 0, y = 0, z = 0) { const p = pai === null ? null : this.ossos[this.nome[pai]]; this.nome[nome] = this.ossos.length; this.ossos.push({ nome, pai: p ? this.nome[pai] : -1, x, y, z, lx: x - (p ? p.x : 0), ly: y - (p ? p.y : 0), lz: z - (p ? p.z : 0) }); }
  // o: { osso | cadeia:[...], u: qual eixo do uv percorre a cadeia, cor2, pad, esc, brilho, emis, cont, p, r, e, m }
  por(f, cor, o = {}) { if (o.p || o.r || o.e || o.m) f = mover(f, o); this.pecas.push({ f, cor: srgb(cor), cor2: srgb(o.cor2 ?? cor), o }); return this; }
  // Repete nos dois lados. f(s) recebe +1 (esquerda do boneco, +x) e −1.
  lados(f) { f(1); f(-1); return this; }
  fechar() {
    let nv = 0, ni = 0; const cont = this.det > .4;
    for (const p of this.pecas) { p.nv = p.f.P.length / 3; p.dup = cont && (p.o.cont ?? 1) > 0; nv += p.nv * (p.dup ? 2 : 1); ni += p.f.I.length * (p.dup ? 2 : 1); }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Float32Array(nv * 2), C = new Uint8Array(nv * 4), D = new Uint8Array(nv * 4), A = new Uint8Array(nv * 4), O = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
    const osso = x => { const i = typeof x === 'number' ? x : this.nome[x]; if (i === undefined) throw new Error('osso ' + x); return i; };
    for (const { f, cor, cor2, o, nv: n, dup } of this.pecas) {
      let liso = null; if (dup) { const m = new Map(); liso = new Float32Array(n * 3); const ch = i => round(f.P[i * 3] * 400) + ',' + round(f.P[i * 3 + 1] * 400) + ',' + round(f.P[i * 3 + 2] * 400); for (let i = 0; i < n; i++) { const c = ch(i); let s = m.get(c); if (!s) m.set(c, s = [0, 0, 0]); s[0] += f.N[i * 3]; s[1] += f.N[i * 3 + 1]; s[2] += f.N[i * 3 + 2]; } for (let i = 0; i < n; i++) { const s = m.get(ch(i)), l = hypot(...s) || 1; for (let q = 0; q < 3; q++) liso[i * 3 + q] = s[q] / l; } }
      const cad = o.cadeia?.map(osso), um = cad ? 0 : osso(o.osso ?? 'corpo');
      for (let c = 0; c < (dup ? 2 : 1); c++) {
        const b = v; for (let i = 0; i < n; i++, v++) {
          P.set([f.P[i * 3], f.P[i * 3 + 1], f.P[i * 3 + 2]], v * 3); const S = c ? liso : f.N; N.set([S[i * 3] * 127, S[i * 3 + 1] * 127, S[i * 3 + 2] * 127, 0], v * 4); U.set([f.U[i * 2], f.U[i * 2 + 1]], v * 2);
          C.set([...cor, 255], v * 4); D.set([...cor2, 255], v * 4); A.set([(o.brilho || 0) * 255, (o.emis || 0) * 255, o.pad || 0, min(255, (o.esc ?? 1) * 10)], v * 4);
          let a = um, a2 = um, w = 0; if (cad) { const t = o.peso ? o.peso(f.P[i * 3], f.P[i * 3 + 1], f.P[i * 3 + 2], f.U[i * 2], f.U[i * 2 + 1]) : f.U[i * 2 + 1], q = min(cad.length - 1, max(0, t * cad.length - .5)), j = min(cad.length - 1, q | 0); a = cad[j]; a2 = cad[min(cad.length - 1, j + 1)]; w = q - j; w = w * w * (3 - 2 * w); }
          O.set([a, a2, w * 255, c ? min(255, (o.cont ?? 1) * 100) : 0], v * 4);
        }
        for (let i = 0; i < f.I.length; i += 3) { I[k++] = b + f.I[i]; I[k++] = b + f.I[i + (c ? 2 : 1)]; I[k++] = b + f.I[i + (c ? 1 : 2)]; }
      }
    }
    const g = new T.BufferGeometry(), at = (n, a, s, z) => g.setAttribute(n, new T.BufferAttribute(a, s, z));
    at('position', P, 3); at('normal', N, 4, true); at('uv', U, 2); at('cor', C, 4, true); at('cor2', D, 4, true); at('atr', A, 4); at('osso', O, 4); g.setIndex(new T.BufferAttribute(I, 1));
    g.boundingSphere = new T.Sphere(V(), 4); this.pecas = null;
    return { geo: g, ossos: this.ossos, nome: this.nome, info: this.info, tri: ni / 3 };
  }
}
