// Desabamento. Uma construção que perdeu bloquinhos é conferida: o que se desligou do chão cai, o que ficou com peso demais
// em pouco apoio esmaga, o que ficou com o centro de massa fora da base tomba. O que cai vira `pedaco`, um corpo rígido feito
// dos mesmos bloquinhos, e racha de novo quando bate.
import { VOX, sorteio } from './base.js';
import { MAT } from './materiais.js';
import { alturaEm, abalar, criarEstrutura, removerEstrutura, tirarBlocos, solidoEm, perto } from './voxel.js';
import { fato, criarMundo } from './mundo.js';
import { criarCorpo, tirarCorpo, matriz, RA, congelar } from './fisicaBase.js';
import { quebrarLista, noMundo, derrubarProp, propsPerto, blocosPerto, naGrade, anunciar } from './fisicaQuebra.js';
import { impactos } from './fisicaCorpos.js';

export const MAX_ATIVOS = 26, MAX_ENTULHO = 110, MAX_PROPS = 40;
const ESPERA = 4, FATIA = 40000, FOLEGO = 260000, SOLTA = 20000; // instantes entre o abalo e a conferência; células pesadas por instante; células de ligação por instante; células que se soltam por instante
// Quantas vezes a carga de projeto cada material suporta, e o vão (em bloquinhos) que ele vence sem apoio.
const MASSA = Float64Array.from({ length: 16 }, (_, i) => MAT[i]?.massa || 0);
const FOLGA = [0, .6, 3.2, 2.2, 2.6, 4, 6, 14, 2, .2, 5], VAO = [0, 2, 9, 4, 4, 5, 12, 26, 2, 3, 7];
const PISO = [0, 300, 4000, 1500, 2000, 9000, 16000, 60000, 1500, 60, 12000]; // kg que um bloquinho segura sempre

// ---------- rascunho reaproveitado (nada aqui guarda estado entre conferências) ----------
let marca = new Uint8Array(0), pilha = new Int32Array(0), lista = pilha, dist = new Uint16Array(0), pai = new Int32Array(0), carga = new Float32Array(0);
function preparar(N, S) { if (marca.length < N) { marca = new Uint8Array(N); pilha = new Int32Array(N); lista = new Int32Array(N); } else marca.fill(0, 0, N); if (carga.length < S) { carga = new Float32Array(S); dist = new Uint16Array(S); pai = new Int32Array(S); } }
// Marca com `v` tudo que se liga ao que já está na pilha (n primeiros), de faixa em faixa ao longo de x. `c`: só atravessa células de valor c (0: qualquer
// uma ocupada). Com `junta`, as células novas vão para `lista`; devolve quantas são.
function espalhar(e, a, n, v, c = 0, junta = false) {
  const { nx, ny, nz } = e, S = nx * nz, N = S * ny, m = marca, P = pilha, T = lista; let topo = n, q = 0;
  while (topo) {
    const i = P[--topo], y = i / S | 0, z = (i - y * S) / nx | 0, r0 = y * S + z * nx, r1 = r0 + nx; let l = i, r = i + 1;
    if (c) { while (l > r0 && a[l - 1] === c && !m[l - 1]) m[--l] = v; while (r < r1 && a[r] === c && !m[r]) m[r++] = v; } else { while (l > r0 && a[l - 1] && !m[l - 1]) m[--l] = v; while (r < r1 && a[r] && !m[r]) m[r++] = v; }
    if (junta) for (let j = l; j < r; j++) T[q++] = j;
    for (let t = 0; t < 4; t++) {
      let d; if (t === 0) { if (!z) continue; d = -nx; } else if (t === 1) { if (z === nz - 1) continue; d = nx; } else if (t === 2) { if (!y) continue; d = -S; } else { if (y === ny - 1) continue; d = S; }
      for (let j = l + d, f = r + d, dentro = false; j < f; j++) if (!m[j] && (c ? a[j] === c : a[j] !== 0)) { if (!dentro) { m[j] = v; P[topo++] = j; dentro = true; } } else dentro = false; // uma semente por faixa
    }
  }
  return q;
}
// Percorre as camadas de cima para baixo levando o peso até o chão. Quem não tem nada embaixo passa a carga para o apoio mais
// próximo da mesma camada (parte) e para a laje toda (resto). `ver(y, sup, n, massa, mx, mz)` recebe cada camada pronta.
// raso: por coluna, quantas camadas estão ancoradas (null: só a primeira). Vai em fatias: `st` é onde parou (null: começo), `celulas` o quanto
// andar agora. Devolve onde parou, congelado (dado puro, vai nas fotos), ou null se chegou ao chão.
function cargas(e, mat, raso, ver, st = null, celulas = Infinity) {
  const { nx, ny, nz } = e, S = nx * nz; if (st) carga.set(st.carga); else carga.fill(0, 0, S); let massa = st ? st.massa : 0, mx = st ? st.mx : 0, mz = st ? st.mz : 0, y = st ? st.y : ny - 1; const sup = [], solto = [], fila = [];
  for (let feito = 0; y >= 0; y--, feito += S) {
    if (feito && feito + S > celulas) return Object.freeze({ y, carga: carga.slice(0, S), massa, mx, mz });
    const o = y * S; sup.length = solto.length = fila.length = 0; let cel = 0;
    for (let k = 0; k < S; k++) { const v = mat[o + k]; if (!v) { carga[k] = 0; continue; } cel++; const m = MASSA[v & 15]; massa += m; mx += m * (k % nx + .5); mz += m * ((k / nx | 0) + .5); carga[k] += m; dist[k] = 0; pai[k] = -1; if (y < (raso ? raso[k] : 1) || y && mat[o - S + k]) sup.push(k); else { solto.push(k); dist[k] = 65535; } }
    if (!cel) continue; let vao = 0;
    if (solto.length && sup.length) {
      for (let q = 0; q < sup.length; q++) fila.push(sup[q]); let geral = 0;
      for (let q = 0; q < fila.length; q++) { const k = fila[q], x = k % nx, d = dist[k] + 1; if (d > vao + 1) vao = d - 1; for (let t = 0; t < 4; t++) { const j = t === 0 ? (x ? k - 1 : -1) : t === 1 ? (x < nx - 1 ? k + 1 : -1) : t === 2 ? k - nx : k + nx; if (j >= 0 && j < S && dist[j] === 65535 && mat[o + j]) { dist[j] = d; pai[j] = pai[k] < 0 ? k : pai[k]; fila.push(j); } } }
      for (const k of solto) if (pai[k] >= 0) { carga[pai[k]] += carga[k] * .4; geral += carga[k] * .6; } else geral += carga[k]; const g = geral / sup.length; for (const k of sup) carga[k] += g;
    }
    ver(y, sup, solto, cel, massa, mx / massa, mz / massa, vao); for (const k of solto) carga[k] = 0;
  }
  return null;
}
// Centro de massa dentro do contorno dos apoios? Olha 12 direções. Devolve quanto passa do limite (> 0: tomba).
const DIR = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)]);
function foraDaBase(todos, nx, cx, cz) {
  const sup = []; let ult = -1, fim = -1; for (const k of todos) { const z = k / nx | 0; if (z !== ult) { if (fim >= 0) sup.push(fim); sup.push(k); ult = z; } fim = k; } sup.push(fim); // só as pontas de cada fila importam
  let pior = -1e9; for (const [a, b] of DIR) { let m = -1e9; for (const k of sup) { const p = (k % nx + .5) * a + ((k / nx | 0) + .5) * b; if (p > m) m = p; } m += .5 * (Math.abs(a) + Math.abs(b)); const f = cx * a + cz * b - m; if (f > pior) pior = f; } return pior; }
// Como a construção era antes do primeiro dano: carga média por apoio, pico e vão de cada camada. Só depende de `e.orig`, que nunca muda:
// `e.parcial` pode ficar fora das fotos. Anda até ter visto `ate` células.
function projetar(e, ate = Infinity) {
  if (e.projeto) return; const q = e.parcial ||= { feito: 0, st: null, P: { media: new Float32Array(e.ny), pico: new Float32Array(e.ny), n: new Int32Array(e.ny), torto: new Uint8Array(e.ny), vao: 0, noAr: false } }; if (q.feito >= ate) return;
  preparar(1, e.nx * e.nz); const mat = e.orig || e.mat, P = q.P;
  q.st = cargas(e, mat, null, (y, sup, solto, cel, massa, cx, cz, vao) => {
    let t = 0; for (const k of sup) t += carga[k]; const m = P.media[y] = t / Math.max(1, sup.length); let p = 1; for (const k of sup) { const r = carga[k] / Math.max(1, Math.max(PISO[mat[y * e.nx * e.nz + k] & 15], m * FOLGA[mat[y * e.nx * e.nz + k] & 15])); if (r > p) p = r; }
    P.pico[y] = p; P.n[y] = sup.length; if (!sup.length) P.noAr = true; // andar inteiro sem nada embaixo: já nasceu solto
    if (vao > P.vao) P.vao = vao; if (sup.length && foraDaBase(sup, e.nx, cx, cz) > 0) P.torto[y] = 1;
  }, q.st, ate - q.feito);
  if (q.st) q.feito = (e.ny - 1 - q.st.y) * e.nx * e.nz; else { e.projeto = P; e.orig = e.parcial = null; }
}
// Junta em listas as células com marca 0, ligadas entre si. `lado` (0: vazio): não atravessa de um lado para outro.
function grupos(e, mat, lado = null) {
  const L = [], N = mat.length, a = lado || mat, m = marca; for (let i = 0; i < N; i++) if (a[i] && !m[i]) { m[i] = 2; pilha[0] = i; L.push(lista.slice(0, espalhar(e, a, 1, 2, lado ? lado[i] : 0, true))); } return L;
}

// ---------- construção fixa ----------
// Por coluna, quantas camadas estão ancoradas: encostadas no chão, enterradas ou em cima de outra construção.
function rasoEm(w, e, x, z) { const X = e.x + (x + .5) * VOX, Z = e.z + (z + .5) * VOX; let t = Math.min(e.ny, Math.floor((alturaEm(w, X, Z) + .35 - e.y) / VOX) + 1); if (t < 1 && e.mat[z * e.nx + x] && solidoEm(w, X, e.y - .1, Z)) t = 1; return Math.max(0, t); }
function ancorar(w, e) { const { nx, nz } = e, raso = new Int16Array(nx * nz); for (let z = 0, k = 0; z < nz; z++) for (let x = 0; x < nx; x++) raso[k++] = rasoEm(w, e, x, z); return raso; }
// Basta olhar em volta do buraco? Se tudo que encostava nele continua ligado entre si ali mesmo, nada se soltou do resto.
const MARGEM = 5;
function ligadoPerto(e, c, raso) {
  const { nx, ny, nz, mat } = e, S = nx * nz; for (let z = c[2]; z <= c[5]; z++) for (let x = c[0]; x <= c[3]; x++) if (raso(x, z) > c[1]) return false; // sumiu apoio de chão
  const x0 = Math.max(0, c[0] - MARGEM), y0 = Math.max(0, c[1] - MARGEM), z0 = Math.max(0, c[2] - MARGEM), X = Math.min(nx - 1, c[3] + MARGEM) - x0 + 1, Y = Math.min(ny - 1, c[4] + MARGEM) - y0 + 1, Z = Math.min(nz - 1, c[5] + MARGEM) - z0 + 1, L = X * Z, N = L * Y; if (N > 20000) return false;
  preparar(N, 1); const m = marca, P = pilha; let ini = -1, topo = 0; const em = i => mat[((i / L | 0) + y0) * S + (((i / X | 0) % Z) + z0) * nx + i % X + x0];
  const cada = f => { for (let y = Math.max(y0, c[1] - 1); y <= Math.min(y0 + Y - 1, c[4] + 1); y++) for (let z = Math.max(z0, c[2] - 1); z <= Math.min(z0 + Z - 1, c[5] + 1); z++) for (let x = Math.max(x0, c[0] - 1); x <= Math.min(x0 + X - 1, c[3] + 1); x++) if (mat[(y * nz + z) * nx + x] && f(((y - y0) * Z + z - z0) * X + x - x0) === false) return false; return true; };
  cada(i => { ini = i; return false; }); if (ini < 0) return true; m[ini] = 1; P[topo++] = ini;
  while (topo) { const i = P[--topo], x = i % X, k = i % L; for (let t = 0; t < 6; t++) { const j = t === 0 ? (x ? i - 1 : -1) : t === 1 ? (x < X - 1 ? i + 1 : -1) : t === 2 ? (k >= X ? i - X : -1) : t === 3 ? (k < L - X ? i + X : -1) : t === 4 ? i - L : i + L; if (j >= 0 && j < N && !m[j] && em(j)) { m[j] = 1; P[topo++] = j; } } }
  return cada(i => m[i] === 1);
}
// Os grupos que não se ligam mais ao chão.
function conferirLigacao(w, e) {
  const { nx, ny, nz, mat } = e, S = nx * nz, N = S * ny; preparar(N, S); const raso = ancorar(w, e); let n = 0;
  for (let k = 0; k < S; k++) for (let y = 0; y < raso[k]; y++) { const i = y * S + k; if (mat[i] && !marca[i]) { marca[i] = 1; pilha[n++] = i; } }
  espalhar(e, mat, n, 1); return grupos(e, mat);
}
// O que continua ligado aguenta o próprio peso? Esmaga apoios, corta lajes com vão demais, tomba o que perdeu a base.
// Em fatias, de cima para baixo: `s` é onde parou. Devolve o novo ponto, { cai: grupos } para soltar, ou null se terminou.
function conferirPeso(w, e, autor, s, celulas) {
  const { nx, ny, nz, mat } = e, S = nx * nz; preparar(1, S); const raso = s ? s.raso : ancorar(w, e), P = e.projeto, moidos = s ? s.moidos.slice() : [], lim = Math.max(6, P.vao * 1.25 + 2); let corte = s ? s.corte : -1, apoio = s ? s.apoio : null;
  const st = cargas(e, mat, raso, (y, sup, solto, cel, massa, cx, cz, vao) => {
    const o = y * S; if (!sup.length) return; const m = P.media[y], pico = P.pico[y] > 1 ? P.pico[y] * 1.2 : 1;
    for (const k of sup) { if (y < raso[k] - 1) continue; const i = o + k, v = mat[i] & 15, c = Math.max(PISO[v], m * FOLGA[v]) * pico * (e.dano ? 1 - e.dano[i] / 320 : 1); if (carga[k] > c) moidos.push(i); }
    if (vao > lim) { const ate = Math.floor(lim * .6), longe = new Set(); let algum = false; for (const k of solto) if (dist[k] !== 65535 && dist[k] > Math.max(ate, VAO[mat[o + k] & 15])) { longe.add(k); if (dist[k] > lim) algum = true; } if (algum) for (const k of longe) if (dist[k] === ate + 1 || !longeViz(longe, k, nx, S)) moidos.push(o + k); }
    if (!P.torto[y] && sup.length < P.n[y] * .72 && foraDaBase(sup, nx, cx, cz) > .3) { corte = y; apoio = sup.map(k => o + k); }
  }, s, celulas);
  if (st) return Object.freeze({ ...st, raso, moidos, corte, apoio });
  if (corte >= 0) { // dessa camada para cima se solta inteiro, ainda encostado no que sobrou da base
    preparar(S * ny, S); marca.fill(1, 0, corte * S); return { cai: grupos(e, mat), apoio };
  }
  const vale = moidos.filter(i => mat[i]); if (!vale.length) return null; const passo = Math.max(1, Math.ceil(vale.length / 500)), q = passo > 1 ? vale.filter((_, i) => i % passo === 0) : vale;
  quebrarLista(w, e, q, { autor, vy: -1, fatos: 24, cacos: 6 }, null); fato(w, 'estalo', { x: e.x + nx / 4, y: e.y, z: e.z + nz / 4, est: e.id, n: q.length }); avisarVizinhos(w, e, autor); return null;
}
// Quem se apoiava nesta construção também é conferido.
function avisarVizinhos(w, e, autor) { perto(w, e.x + e.nx * VOX / 2, e.z + e.nz * VOX / 2, Math.max(e.nx, e.nz) * VOX / 2, o => { if (o !== e && o.y > e.y + .4 && o.y <= e.y + e.ny * VOX + .1) abalar(w, o, autor); }); }
const longeViz = (s, k, nx, S) => { const x = k % nx; return (x === 0 || s.has(k - 1)) && (x === nx - 1 || s.has(k + 1)) && (k < nx || s.has(k - nx)) && (k + nx >= S || s.has(k + nx)); };
function soltarProps(w, e, autor) { // props presos numa construção caem quando o piso some
  if (!w.props.length) return; const cx = e.x + e.nx * VOX / 2, cz = e.z + e.nz * VOX / 2;
  propsPerto(w, cx, cz, Math.max(e.nx, e.nz) * VOX / 2, (p, i) => { if (p.est !== undefined || p.x < e.x - .6 || p.z < e.z - .6 || p.x > e.x + e.nx * VOX + .6 || p.z > e.z + e.nz * VOX + .6 || p.y < alturaEm(w, p.x, p.z) + .3) return; for (const [a, b] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]]) if (solidoEm(w, p.x + a, p.y - .2, p.z + b) || solidoEm(w, p.x + a, p.y + .2, p.z + b)) return; derrubarProp(w, i, 0, 0, 0, null, autor); });
}

// ---------- pedaço ----------
// Laços pesados em funções pequenas e separadas: é o que o motor de JavaScript otimiza melhor. Respostas em R_.
const R_ = new Float64Array(11);
function somar(mat, nx, ny, nz) {
  let m = 0, x = 0, y = 0, z = 0, n = 0, a0 = nx, a1 = 0, b0 = ny, b1 = 0, d0 = nz, d1 = 0, i = 0;
  for (let iy = 0; iy < ny; iy++) for (let iz = 0; iz < nz; iz++) { let ql = 0; for (let ix = 0; ix < nx; ix++, i++) { const v = mat[i]; if (v === 0) continue; const q = MASSA[v & 15]; n++; ql += q; x += q * ix; if (ix < a0) a0 = ix; if (ix > a1) a1 = ix; } if (ql > 0) { m += ql; y += ql * iy; z += ql * iz; if (iy < b0) b0 = iy; if (iy > b1) b1 = iy; if (iz < d0) d0 = iz; if (iz > d1) d1 = iz; } }
  R_[0] = m; R_[1] = x; R_[2] = y; R_[3] = z; R_[4] = n; R_[5] = a0; R_[6] = a1; R_[7] = b0; R_[8] = b1; R_[9] = d0; R_[10] = d1;
}
function extremos(mat, nx, nz, x, y, z, a0, a1, b0, b1, d0, d1, K0, K1, K2, melhor, qual) {
  const A = a1 - a0 + 1, B = b1 - b0 + 1, C = d1 - d0 + 1; let xx = 0, yy = 0, zz = 0, rb = 0;
  for (let iy = b0; iy <= b1; iy++) for (let iz = d0; iz <= d1; iz++) {
    const t = iy - y, s = iz - z, ts = t * t + s * s, k0 = (((iy - b0) * K1 / B | 0) * K2 + ((iz - d0) * K2 / C | 0)) * K0; let ql = 0, i = (iy * nz + iz) * nx + a0;
    for (let ix = a0; ix <= a1; ix++, i++) { const v = mat[i]; if (v === 0) continue; const q = MASSA[v & 15], u = ix - x, d = u * u + ts, k = k0 + ((ix - a0) * K0 / A | 0); ql += q; xx += q * u * u; if (d > rb) rb = d; if (d > melhor[k]) { melhor[k] = d; qual[k] = i; } }
    yy += ql * t * t; zz += ql * s * s;
  }
  R_[0] = xx; R_[1] = yy; R_[2] = zz; R_[3] = rb;
}
function limites(L, nx, S) { let a0 = nx, a1 = 0, b0 = 1e9, b1 = 0, d0 = 1e9, d1 = 0; for (let q = 0; q < L.length; q++) { const i = L[q], y = i / S | 0, k = i - y * S, z = k / nx | 0, x = k - z * nx; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; if (z < d0) d0 = z; if (z > d1) d1 = z; } R_[0] = a0; R_[1] = a1; R_[2] = b0; R_[3] = b1; R_[4] = d0; R_[5] = d1; }
function copiar(L, de, para, nx, S, a0, b0, d0, X, Z) { for (let q = 0; q < L.length; q++) { const i = L[q], y = i / S | 0, r = i - y * S, z = r / nx | 0; para[((y - b0) * Z + z - d0) * X + r - z * nx - a0] = de[i]; } }
function dividir(mat, nx, ny, nz, pl, ruga, lado) { // de que lado de cada plano fica cada bloquinho; `ruga` deixa o corte áspero
  const n = pl.length / 4; let i = 0;
  for (let iy = 0; iy < ny; iy++) { const Y = (iy + .5) * VOX, hy = Math.imul((Y * 1.3 | 0) + ruga, 19349663); for (let iz = 0; iz < nz; iz++) { const Z = (iz + .5) * VOX, hyz = hy ^ Math.imul((Z * 1.3 | 0) + ruga, 83492791); for (let ix = 0; ix < nx; ix++, i++) {
    if (mat[i] === 0) continue; const X = (ix + .5) * VOX, r = ((Math.imul((X * 1.3 | 0) + ruga, 73856093) ^ hyz) >>> 0) % 100 / 100 * .9; let l = 1; for (let k = 0; k < n; k++) if (pl[k * 4] * X + pl[k * 4 + 1] * Y + pl[k * 4 + 2] * Z + r > pl[k * 4 + 3]) l |= 2 << k; lado[i] = l;
  } } }
}
// Massa, centro, inércia e pontos de contato a partir dos bloquinhos. Escreve em c (dado puro). false se não sobrou nada.
export function medir(e, c) {
  const { nx, ny, nz, mat } = e, S = nx * nz; somar(mat, nx, ny, nz); const [m, sx, sy, sz, n, a0, a1, b0, b1, d0, d1] = R_; if (!n) return false;
  const x = sx / m, y = sy / m, z = sz / m, L = [a1 - a0 + 1, b1 - b0 + 1, d1 - d0 + 1], K = L.map(v => v <= 2 ? 1 : v <= 6 ? 2 : v <= 26 ? 3 : 4), melhor = new Float32Array(K[0] * K[1] * K[2]).fill(-1), qual = new Int32Array(melhor.length);
  extremos(mat, nx, nz, x, y, z, a0, a1, b0, b1, d0, d1, K[0], K[1], K[2], melhor, qual); const [xx, yy, zz, rb] = R_;
  const V2 = VOX * VOX, b = m * V2 / 6, pts = []; c.m = m; c.n = n; c.I = [(yy + zz) * V2 + b, (xx + zz) * V2 + b, (xx + yy) * V2 + b]; c.c = [(x + .5) * VOX, (y + .5) * VOX, (z + .5) * VOX]; c.rb = Math.sqrt(rb) * VOX + .45; c.dim = [a0, b0, d0, a1 + 1, b1 + 1, d1 + 1].map(v => v * VOX); c.r = Math.max(.25, Math.cbrt(n * .125 * .24));
  if (n <= 3) for (let k = 0; k < 8; k++) pts.push((k & 1 ? 1 : -1) * L[0] * VOX / 2, (k & 2 ? 1 : -1) * L[1] * VOX / 2, (k & 4 ? 1 : -1) * L[2] * VOX / 2);
  else {
    const fino = L.map(v => v <= 2); // laje ou parede fina: cada ponto vale nas duas faces
    for (let k = 0; k < qual.length; k++) { if (melhor[k] < 0) continue; const i = qual[k], u = i % nx, t = i / S | 0, s = (i / nx | 0) % nz, P = [[u, x, 0], [t, y, 1], [s, z, 2]].map(([p, q, a]) => fino[a] ? [((a ? a === 1 ? b0 : d0 : a0) - q - .5) * VOX, ((a ? a === 1 ? b1 : d1 : a1) - q + .5) * VOX] : [(p - q + (p >= q ? .5 : -.5)) * VOX]); for (const X of P[0]) for (const Y of P[1]) for (const Z of P[2]) if (pts.length < 240) pts.push(X, Y, Z); }
  }
  c.pts = pts.map(v => Math.round(v * 1e4) / 1e4); return true;
}
const ativos = w => { let n = 0; for (const c of w.corpos) if (c.tipo === 'pedaco' && !c.parado && !c.trem) n++; return n; };
// Tira a lista de células de `e` e faz delas um corpo. b: corpo de onde saem, se `e` já era um pedaço.
function soltar(w, e, b, L, autor, apoio) {
  const { nx, nz } = e, S = nx * nz, n = L.length, cheio = ativos(w), sobra = cheio >= MAX_ATIVOS;
  if (n < 3 || sobra && n < 80 || cheio >= MAX_ATIVOS + 10) { quebrarLista(w, e, L, { autor, abala: false, vx: b ? b.vx * .7 : 0, vy: b ? b.vy * .4 : -1, vz: b ? b.vz * .7 : 0, fatos: 20, cacos: 4 }, b); return null; }
  limites(L, nx, S); const a0 = R_[0], a1 = R_[1], b0 = R_[2], b1 = R_[3], d0 = R_[4], d1 = R_[5];
  const X = a1 - a0 + 1, Y = b1 - b0 + 1, Z = d1 - d0 + 1, novo = criarEstrutura(w, { x: 0, y: 0, z: 0, nx: X, ny: Y, nz: Z, tipo: 'pedaco', solta: true, info: { de: e.info?.de ?? e.id } }); if (e.dano) novo.dano = new Uint8Array(X * Y * Z);
  copiar(L, e.mat, novo.mat, nx, S, a0, b0, d0, X, Z); if (e.dano) copiar(L, e.dano, novo.dano, nx, S, a0, b0, d0, X, Z);
  const p = { tipo: 'pedaco', est: novo.id, autor, quica: .08, origemEst: e.info?.de ?? e.id }; medir(novo, p); const ox = a0 * VOX + p.c[0], oy = b0 * VOX + p.c[1], oz = d0 * VOX + p.c[2];
  if (b) { matriz(b.q, RA); const u = ox - b.c[0], v = oy - b.c[1], t = oz - b.c[2], rx = RA[0] * u + RA[1] * v + RA[2] * t, ry = RA[3] * u + RA[4] * v + RA[5] * t, rz = RA[6] * u + RA[7] * v + RA[8] * t; Object.assign(p, { x: b.x + rx, y: b.y + ry, z: b.z + rz, q: b.q.slice(), vx: b.vx + b.wy * rz - b.wz * ry, vy: b.vy + b.wz * rx - b.wx * rz, vz: b.vz + b.wx * ry - b.wy * rx, wx: b.wx, wy: b.wy, wz: b.wz, autor: autor ?? b.autor, camada: b.camada }); if (p.camada === undefined) delete p.camada; }
  else { p.x = e.x + ox; p.y = e.y + oy; p.z = e.z + oz; if (apoio) { const s = Math.max(1, Math.ceil(apoio.length / 12)); for (let k = 0; k < apoio.length; k += s) { const i = apoio[k], x = i % nx - a0, z = (i / nx | 0) % nz - d0; for (const [f, g] of [[0, 0], [1, 1], [0, 1], [1, 0]]) p.pts.push((x + f) * VOX - p.c[0], ((i / S | 0) - b0) * VOX - p.c[1], (z + g) * VOX - p.c[2]); } } }
  tirarBlocos(w, e, L, autor, false); const c = criarCorpo(w, p); if (n > 40) fato(w, 'desabou', { x: c.x, y: c.y, z: c.z, corpo: c.id, est: e.id, m: c.m, n }); return c;
}
// Pedaço que perdeu bloquinhos: mede de novo e separa o que se desligou.
function conferirSolta(w, e, autor) {
  const b = w.corpos.find(c => c.est === e.id); if (!b) return; preparar(e.mat.length, 1); const L = grupos(e, e.mat); if (!L.length) { tirarCorpo(w, b); return; }
  if (L.length > 1) { L.sort((p, q) => q.length - p.length || p[0] - q[0]); if (e.mat.length > SOLTA) { enfileirar(w, e, L.slice(1), autor); return; } for (let k = 1; k < L.length; k++) soltar(w, e, b, L[k], autor); }
  if (L[0].length < 3) { pulverizar(w, b, autor); return; } ajustar(w, e, b);
}
function ajustar(w, e, b) { // o centro de massa andou: a posição e a velocidade acompanham
  const a = b.c; if (!medir(e, b)) { tirarCorpo(w, b); return; } congelar(b); matriz(b.q, RA); const u = b.c[0] - a[0], v = b.c[1] - a[1], t = b.c[2] - a[2], rx = RA[0] * u + RA[1] * v + RA[2] * t, ry = RA[3] * u + RA[4] * v + RA[5] * t, rz = RA[6] * u + RA[7] * v + RA[8] * t;
  b.x += rx; b.y += ry; b.z += rz; b.vx += b.wy * rz - b.wz * ry; b.vy += b.wz * rx - b.wx * rz; b.vz += b.wx * ry - b.wy * rx; if (b.parado) { b.parado = false; b.sono = 0; }
}
function pulverizar(w, b, autor) { const e = w.est.get(b.est), l = []; for (let i = 0; i < e.mat.length; i++) if (e.mat[i]) { const p = noMundo(e, b, i % e.nx, i / (e.nx * e.nz) | 0, (i / e.nx | 0) % e.nz); l.push(e.mat[i], p.x, p.y, p.z, b.vx * .4, Math.abs(b.vy) * .15 + 1, b.vz * .4); } anunciar(w, l, autor ?? b.autor, 24, 7); tirarCorpo(w, b); }
// Batida forte: mói perto do ponto e racha por um plano. Quanto mais energia por quilo, mais partes.
function rachar(w, { b, E, x, y, z, autor }) {
  const e = w.est.get(b.est); if (!e || b.fim || w.abalados?.[b.est]?.p === 3) return; const passou = Math.max(0, w.t - (b.esfT ?? -9)); b.esf = (b.esf || 0) * Math.exp(-passou * 5) + Math.min(E / b.m, 800); b.esfT = w.t; const porKg = b.esf * Math.max(1, Math.cbrt(b.n / 60)); autor ??= b.autor; // quanto maior, mais frágil para o próprio peso
  if (porKg < 2.5 || b.racha > w.t) return; b.racha = w.t + .12; b.esf *= .3;
  if (b.n < 14 && porKg > 14 || b.n < 6 && porKg > 5) { pulverizar(w, b, autor); return; }
  const ponto = naGrade(b, x, y, z), max = Math.min(b.n * .2, 90, E * .25 / 1200), moi = blocosPerto(e, ...ponto, Math.min(4, 1 + Math.cbrt(max * .3))).slice(0, Math.ceil(max)).map(q => q[1]); if (moi.length) quebrarLista(w, e, moi, { autor, abala: false, vx: b.vx * .3, vy: 2.5, vz: b.vz * .3, fatos: 16, cacos: 5 }, b);
  if (porKg < 7 || b.n < 10) { abalar(w, e, autor); return; }
  // plano de corte: atravessa o lado mais comprido, inclinado ao acaso, passando entre o centro e a batida
  const { nx, ny, nz, mat } = e, d = [nx, ny, nz], maior = d.indexOf(Math.max(...d)), cortes = b.n < 60 || porKg < 16 ? 1 : porKg < 50 ? 2 : 3, lado = new Uint8Array(mat.length), pl = [];
  for (let k = 0; k < cortes; k++) { const v = [sorteio(w) - .5, sorteio(w) - .5, sorteio(w) - .5]; v[(maior + k) % 3] += v[(maior + k) % 3] < 0 ? -1.3 : 1.3; const f = sorteio(w) * .7; pl.push([...v, v[0] * (b.c[0] + (ponto[0] - b.c[0]) * f) + v[1] * (b.c[1] + (ponto[1] - b.c[1]) * f) + v[2] * (b.c[2] + (ponto[2] - b.c[2]) * f)]); }
  const ruga = sorteio(w) * 1000 | 0;
  dividir(mat, nx, ny, nz, Float64Array.from(pl.flat()), ruga, lado);
  preparar(mat.length, 1); const L = grupos(e, mat, lado); if (L.length < 2) { ajustar(w, e, b); return; } L.sort((p, q) => q.length - p.length || p[0] - q[0]);
  const abre = Math.min(2.5, Math.sqrt(porKg) * .15); if (mat.length > SOLTA) { enfileirar(w, e, L.slice(1), autor, abre); fato(w, 'rachou', { x, y, z, m: b.m, E, corpo: b.id }); return; }
  const cx = b.x, cy = b.y, cz = b.z; for (let k = 1; k < L.length; k++) lasca(w, e, b, L[k], autor, abre, k, cx, cy, cz);
  ajustar(w, e, b); fato(w, 'rachou', { x, y, z, m: b.m, E, corpo: b.id });
}
// Etapas de uma construção abalada: lembrar como ela era, soltar o que se desligou, pesar o que ficou. As grandes levam vários instantes.
// Quanto cada etapa demora só depende do tamanho dela, nunca do que já estava pronto: assim refazer o tempo dá o mesmo resultado.
function conferir(w) {
  const A = w.abalados, fila = []; for (const id in A) { if (!w.est.has(+id)) delete A[id]; else if (w.tick - A[id].t >= ESPERA) fila.push(id); } if (!fila.length) return;
  if (fila.length > 1) fila.sort((a, b) => A[a].t - A[b].t || a - b); let pesa = FATIA, liga = FOLEGO, solta = SOLTA;
  const denovo = (id, v, p) => { if (v.n) A[id] = { t: w.tick, a: v.a, b: v.b, p, y: 0, s: null, n: false }; else delete A[id]; };
  for (const id of fila) {
    const v = A[id], e = w.est.get(+id); if (!v || !e) continue; const N = e.mat.length;
    if (v.p === 3) { // ainda se desfazendo
      if (solta <= 0) continue; const q = v.s; solta -= desfiar(w, e, v, solta); if (v.y < q.L.length || !A[id]) continue; v.y = 0; v.s = null;
      if (e.solta) { const b = w.corpos.find(c => c.est === e.id); denovo(id, v, 0); if (b) ajustar(w, e, b); } else { avisarVizinhos(w, e, v.a); if (q.volta === 2) { v.p = 2; soltarProps(w, e, v.a); } else denovo(id, v, 1); } continue;
    }
    if (e.solta) { if (liga < FOLEGO && N > liga) continue; liga -= N + 2000; delete A[id]; conferirSolta(w, e, v.a); continue; }
    if (v.p === 0) { if (pesa <= 0) continue; const n = Math.max(1, Math.min(pesa, N - v.y)); v.y += n; pesa -= n; projetar(e, v.y >= N ? Infinity : v.y); if (v.y >= N) { v.p = 1; v.y = 0; } continue; }
    if (v.p === 1) {
      if (!e.projeto) projetar(e); const perto = v.b && !e.projeto.noAr && ligadoPerto(e, v.b, (x, z) => rasoEm(w, e, x, z)), custo = perto ? 3000 : N; if (liga < FOLEGO && custo > liga) continue; liga -= custo; v.p = 2; v.b = [];
      const L = perto ? [] : conferirLigacao(w, e); if (L.length) { enfileirar(w, e, L, v.a, 0, null, 2); continue; } soltarProps(w, e, v.a); continue;
    }
    if (pesa <= 0) continue; const s = v.s, n = Math.max(1, Math.min(pesa, N)); pesa -= Math.min(n, s ? (s.y + 1) * e.nx * e.nz : N); if (!e.projeto) projetar(e);
    const r = v.s = conferirPeso(w, e, v.a, s, n); if (r?.cai) enfileirar(w, e, r.cai, v.a, 0, r.apoio); else if (!r) denovo(id, v, 1);
  }
}
// Um lado de um pedaço rachado se afasta dos outros. Do oitavo em diante vira só estilhaço.
function lasca(w, e, b, g, autor, abre, k, cx, cy, cz) {
  if (k > 7) { quebrarLista(w, e, g, { autor, abala: false, fatos: 6, cacos: 1 }, b); return; } const c = soltar(w, e, b, g, autor); if (!c) return;
  const u = c.x - cx, v = c.y - cy, t = c.z - cz, l = Math.hypot(u, v, t) || 1; c.vx += u / l * abre; c.vy += v / l * abre * .4; c.vz += t / l * abre; c.racha = w.t + .1;
}
// Coisa grande se separa em vários instantes: a lista do que ainda vai sair fica em `w.abalados`, congelada (dado puro).
function enfileirar(w, e, L, autor, abre = 0, apoio = null, volta = null) { const v = w.abalados[e.id] ||= { t: 0, a: autor, b: null, p: 0, y: 0, s: null, n: false }; v.t = Math.min(v.t, w.tick - ESPERA); v.p = 3; v.y = 0; v.s = Object.freeze({ L, abre, apoio, volta }); }
// Solta os próximos da fila, até o orçamento. Devolve quantas células gastou.
function desfiar(w, e, v, pode) {
  const q = v.s, b = e.solta ? w.corpos.find(c => c.est === e.id) : null; let gasto = 0;
  while (v.y < q.L.length && (gasto === 0 || gasto + q.L[v.y].length <= pode)) { let g = q.L[v.y++]; gasto += g.length + 500; for (let k = 0; k < g.length; k++) if (!e.mat[g[k]]) { g = g.filter(i => e.mat[i]); break; } if (!g.length) continue; if (q.abre) lasca(w, e, b, g, v.a, q.abre, v.y, b.x, b.y, b.z); else soltar(w, e, b, g, v.a, q.apoio); }
  return gasto;
}
// Uma vez por instante: racha o que bateu e confere o que foi abalado, até o orçamento.
export function passoDesabar(w) {
  if (impactos.length) { const L = impactos.splice(0).filter(i => !i.b.fim); L.sort((a, b) => b.E - a.E || (a.b.id < b.b.id ? -1 : 1)); let custo = 0; for (const i of L) { if (custo > 60000) break; const e = w.est.get(i.b.est); custo += 3000 + (e ? e.mat.length : 0); rachar(w, i); } }
  conferir(w);
  if (w.tick % 30 === 0) limparEntulho(w);
}
// Entulho parado quase não custa, mas tem limite: some primeiro o pequeno, velho e longe de todo mundo.
function limparEntulho(w) {
  const nota = c => { let d = 1e9; for (const l of w.lutadores) if (!l.morto) d = Math.min(d, Math.hypot(l.x - c.x, l.z - c.z)); return Math.min(d, 120) + (w.t - c.nasceu) * .5 - Math.min(c.n || 0, 400) * .2; };
  for (const [tipo, max] of [['pedaco', MAX_ENTULHO], ['prop', MAX_PROPS]]) {
    const T = w.corpos.filter(c => c.tipo === tipo); let extra = T.length - max; if (extra <= 0) continue;
    for (const [, c] of T.filter(c => c.parado).map(c => [nota(c), c]).sort((a, b) => b[0] - a[0] || (a[1].id < b[1].id ? -1 : 1))) { if (extra-- <= 0) break; fato(w, 'sumiu', { x: c.x, y: c.y, z: c.z, corpo: c.id }); tirarCorpo(w, c); }
  }
}
// Ensaio: derruba umas construções num mundo de mentira durante o carregamento, para o primeiro desabamento da partida não engasgar
// enquanto o navegador ainda está aprendendo este código. Não toca em nenhum mundo de verdade.
let ensaiado = false;
export function ensaiar() {
  if (ensaiado) return; ensaiado = true; const guarda = impactos.splice(0), w = criarMundo({ lado: 64, semente: 7 });
  for (let r = 0; r < 2; r++) {
    const nx = 40, ny = 36, nz = 40, S = nx * nz, e = criarEstrutura(w, { x: 10, y: 0, z: 10, nx, ny, nz }), corta = [];
    for (let y = 0, i = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++, i++) if (y % 6 === 5 || x === 0 || z === 0 || x === nx - 1 || z === nz - 1 || x % 13 === 0 && z % 13 === 0) e.mat[i] = 2 + (x + y & 1);
    for (let k = 0; k < S; k++) { const i = 12 * S + k; if (e.mat[i] && (r % 2 || k % nx > 6)) corta.push(i); } tirarBlocos(w, e, corta);
    for (let t = 0; t < 40; t++) { w.eventos.length = 0; for (const b of w.corpos) if (t % 6 === 5 && b.est) impactos.push({ b, E: b.m * 60, x: b.x, y: b.y - 1, z: b.z }); passoDesabar(w); w.tick++; w.t += 1 / 60; }
    for (const b of w.corpos.slice()) tirarCorpo(w, b); if (w.est.has(e.id)) removerEstrutura(w, e); w.abalados = {};
  }
  impactos.length = 0; impactos.push(...guarda);
}
