// Grafo de navegação: rua, calçada, porta, cômodo, escada, telhado. Vetores tipados, nunca muda durante a partida
// (parede quebrada só abre caminho novo; quem anda confere o que está na frente).
import { VOX, RAIO, limitar } from '../base.js';
import { SUP, alturaEm, solidoEm } from '../voxel.js';
export const NO = { rua: 0, calcada: 1, aberto: 2, porta: 3, dentro: 4, escada: 5, telhado: 6 }; // escada: também as passagens estreitas

// O que há de sólido na altura do corpo, em casas de 0,5 m. Só vive durante a geração.
export function mapaOcupado(w) {
  const n = w.lado * 2, M = new Uint8Array(n * n);
  for (const e of w.est.values()) { if (e.solta) continue;
    const g = alturaEm(w, e.x + e.nx * VOX / 2, e.z + e.nz * VOX / 2), a = Math.max(0, Math.round((g + .1 - e.y) / VOX)), b = Math.min(e.ny, a + 3), X = Math.round(e.x * 2), Z = Math.round(e.z * 2); if (a >= e.ny || (a + 1) * VOX + e.y > g + 2) continue;
    for (let k = 0; k < e.nz; k++) { let p = -1, u = -1; const z = Z + k; if (z < 0 || z >= n) continue; for (let i = 0; i < e.nx; i++) { let s = 0; for (let y = a; y < b; y++) s |= e.mat[(y * e.nz + k) * e.nx + i]; if (s) { if (p < 0) p = i; u = i; if (X + i >= 0 && X + i < n) M[z * n + X + i] = 1; } } if (e.info?.fechado && p >= 0) M.fill(1, z * n + Math.max(0, X + p), z * n + Math.min(n, X + u + 1)); }
  }
  const livre = (x, z, r) => { const i0 = Math.floor((x - r) * 2), i1 = Math.floor((x + r) * 2), j0 = Math.floor((z - r) * 2), j1 = Math.floor((z + r) * 2); if (i0 < 0 || j0 < 0 || i1 >= n || j1 >= n) return false; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (M[j * n + i]) return false; return true; };
  const marcar = (x, z, r) => { for (let j = Math.floor((z - r) * 2); j <= Math.floor((z + r) * 2); j++) for (let i = Math.floor((x - r) * 2); i <= Math.floor((x + r) * 2); i++) if (i >= 0 && j >= 0 && i < n && j < n) M[j * n + i] = 1; };
  return { M, livre, marcar };
}
const CEL = 6;
export function criarNav(w, oc, S) {
  const P = [], lig = [], m = Math.floor(w.lado / CEL), G = new Int32Array(m * m).fill(-1), add = (x, y, z, t, e = 0) => { P.push([x, y, z, t, e]); lig.push([]); return P.length - 1; }, liga = (a, b) => { if (a !== b && !lig[a].includes(b)) { lig[a].push(b); lig[b].push(a); } };
  const molhado = (x, z) => S(x, z) === SUP.agua, desvio = [[0, 0], [0, .8], [0, -.8], [.8, 0], [-.8, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [1.6, 1.6], [-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]], tenta = [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6], [1.6, 1.6], [-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]];
  // caminho reto no chão: sem parede, sem água, sem degrau de terreno
  const reta = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), k = Math.ceil(L / .5); let h = alturaEm(w, ax, az); for (let i = 1; i <= k; i++) { const t = i / k, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (!oc.livre(x, z, .3) || molhado(x, z)) return false; const g = alturaEm(w, x, z); if (Math.abs(g - h) > .55) return false; h = g; } return true; };
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) busca: for (const f of [1.25, .5]) for (const [a, b] of tenta) { // primeiro o meio do caminho, só depois o canto apertado
    const x = (i + .5) * CEL + a, z = (j + .5) * CEL + b; if (x < 14 || z < 14 || x > w.lado - 14 || z > w.lado - 14 || molhado(x, z) || !oc.livre(x, z, f)) continue; const s = S(x, z);
    G[j * m + i] = add(x, alturaEm(w, x, z) + RAIO, z, s === SUP.asfalto || s === SUP.faixa || s === SUP.linha ? 0 : s === SUP.calcada || s === SUP.pedra || s === SUP.areia ? 1 : 2); break busca;
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = G[j * m + i]; if (a < 0) continue; for (const [u, v] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { if (i + u >= m || j + v >= m || j + v < 0) continue; const b = G[(j + v) * m + i + u]; if (b >= 0 && reta(P[a][0], P[a][2], P[b][0], P[b][2])) liga(a, b); } }
  // vizinhos que não se veem por causa de um barril ou de uma quina: tenta um ponto de passagem entre os dois
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const a = G[j * m + i]; if (a < 0) continue; for (const [u, v] of [[1, 0], [0, 1]]) { const b = i + u < m && j + v < m ? G[(j + v) * m + i + u] : -1; if (b < 0 || lig[a].includes(b) || lig[a].some(k => lig[b].includes(k))) continue; const X = (P[a][0] + P[b][0]) / 2, Z = (P[a][2] + P[b][2]) / 2; for (const [p, q] of desvio) { const x = X + p, z = Z + q; if (molhado(x, z) || !oc.livre(x, z, .5) || !reta(P[a][0], P[a][2], x, z) || !reta(x, z, P[b][0], P[b][2])) continue; const k = add(x, alturaEm(w, x, z) + RAIO, z, P[a][3]); liga(a, k); liga(k, b); break; } } }
  const fora = P.length, base = P.length; for (const n of w.cidade.nosInt) add(...n); const fimBase = P.length;
  // dentro dos prédios: o fio só vale se o corpo passa
  const passa = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = Math.max(1, Math.ceil(L / .25)); for (let i = 0; i <= k; i++) { const t = i / k, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t + .1, z = a[2] + (b[2] - a[2]) * t; if (solidoEm(w, x, y, z) || solidoEm(w, x + .3, y, z) || solidoEm(w, x - .3, y, z) || solidoEm(w, x, y, z + .3) || solidoEm(w, x, y, z - .3)) return false; } return true; };
  const cabe = (x, y, z) => !solidoEm(w, x, y, z) && !solidoEm(w, x + .36, y, z) && !solidoEm(w, x - .36, y, z) && !solidoEm(w, x, y, z + .36) && !solidoEm(w, x, y, z - .36);
  for (let q = base; q < fimBase; q++) { const p = P[q]; if (p[3] !== NO.dentro || cabe(p[0], p[1], p[2])) continue; const e = w.est.get(p[4]), X = Math.round((p[0] - e.x) * 2), Z = Math.round((p[2] - e.z) * 2); let md = 99, m = null; for (let k = -5; k <= 5; k++) for (let i = -5; i <= 5; i++) { const d = i * i + k * k, x = e.x + (X + i) / 2, z = e.z + (Z + k) / 2; if (d < md && cabe(x, p[1], z) && solidoEm(w, x, p[1] - .7, z)) { md = d; m = [x, z]; } } if (m) { p[0] = m[0]; p[2] = m[1]; } }
  // móvel no meio: procura a volta no mesmo piso, em quinas de bloquinho (o corpo ocupa 2 × 2), e cria nós só nas curvas
  const W0 = 128, veio = new Int32Array(W0 * W0), fila = new Int32Array(W0 * W0); let desvios = 0;
  const desviar = (a, b) => {
    const A = P[a], B = P[b], e = w.est.get(A[4]); if (Math.abs(A[1] - B[1]) > .3 || !e) return false; const Y = Math.round((A[1] - RAIO - e.y) / VOX), x0 = -4, W = e.nx + 9, H = e.nz + 9; if (W > W0 || H > W0) return false;
    const ch = (i, k, y) => i >= 0 && k >= 0 && i < e.nx && k < e.nz && y >= 0 && y < e.ny && e.mat[(y * e.nz + k) * e.nx + i] !== 0, vago = (i, k) => { for (let c = -1; c <= 0; c++) for (let d = -1; d <= 0; d++) { if (ch(i + c, k + d, Y) || ch(i + c, k + d, Y + 1)) return false; if (i + c >= 0 && k + d >= 0 && i + c < e.nx && k + d < e.nz && Y > 1 && !ch(i + c, k + d, Y - 1)) return false; } return true; };
    const perto = p => { const X = (p[0] - e.x) / VOX, Z = (p[2] - e.z) / VOX; let m = null, md = 3.2; for (let k = Math.round(Z) - 2; k <= Math.round(Z) + 2; k++) for (let i = Math.round(X) - 2; i <= Math.round(X) + 2; i++) { const d = Math.hypot(i - X, k - Z); if (d < md && i >= x0 && k >= x0 && i < x0 + W && k < x0 + H && vago(i, k)) { md = d; m = [i, k]; } } return m; }, s = perto(A), t = perto(B); if (!s || !t) return false;
    veio.fill(-1, 0, W * H); const id = (i, k) => (k - x0) * W + i - x0, alvo = id(...t); let q0 = 0, q1 = 0; fila[q1++] = id(...s); veio[id(...s)] = -2;
    while (q0 < q1 && veio[alvo] === -1) { const c = fila[q0++], i = c % W + x0, k = (c / W | 0) + x0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + u, K = k + v; if (I < x0 || K < x0 || I >= x0 + W || K >= x0 + H) continue; const d = id(I, K); if (veio[d] !== -1 || !vago(I, K)) continue; veio[d] = c; fila[q1++] = d; } }
    if (veio[alvo] === -1) return false; const cam = []; for (let c = alvo; c !== -2; c = veio[c]) cam.push([e.x + (c % W + x0) * VOX, A[1], e.z + ((c / W | 0) + x0) * VOX]); cam.reverse();
    let ant = a, pi = -1; const passos = [A, ...cam, B]; pi = 0; let guarda = 0; while (pi < passos.length - 1 && guarda++ < 24) { let j = passos.length - 1; while (j > pi + 1 && !passa(passos[pi], passos[j])) j--; const no = j === passos.length - 1 ? b : add(...passos[j], NO.escada, e.id); liga(ant, no); ant = no; pi = j; } return true;
  };
  let ruins = 0; for (const [a, b] of w.cidade.fiosInt) { if (passa(P[base + a], P[base + b])) liga(base + a, base + b); else if (desviar(base + a, base + b)) desvios++; else ruins++; }
  // portas, portões e pontas de ponte se ligam ao ar livre
  for (let q = base; q < fimBase; q++) { const [x, y, z, t] = P[q]; if (t !== NO.porta && t !== NO.calcada) continue; const i0 = Math.floor(x / CEL), j0 = Math.floor(z / CEL), c = []; for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) { const g = i >= 0 && j >= 0 && i < m && j < m ? G[j * m + i] : -1; if (g >= 0) { const d = Math.hypot(P[g][0] - x, P[g][2] - z); if (d < 13) c.push([d, g]); } }
    c.sort((a, b) => a[0] - b[0]); let k = 0; for (const [, g] of c) if (Math.abs(P[g][1] - y) < 2 && reta(P[g][0], P[g][2], x, z)) { liga(g, q); if (++k > 3) break; }
    if (k < 2) volta: for (const R of [1.5, 3, 4.5]) for (let a = 0; a < 8; a++) { const X = x + Math.sin(a * .785) * R, Z = z + Math.cos(a * .785) * R; if (!reta(x, z, X, Z)) continue; const v = c.filter(([, g]) => reta(X, Z, P[g][0], P[g][2])).slice(0, 3); if (!v.length) continue; const m = add(X, alturaEm(w, X, Z) + RAIO, Z, NO.calcada); liga(q, m); for (const [, g] of v) liga(m, g); break volta; } }
  { const V = new Map(); for (let q = base; q < P.length; q++) if (P[q][3] === NO.porta) { const k = Math.floor(P[q][2] / 12) * 4096 + Math.floor(P[q][0] / 12); (V.get(k) || V.set(k, []).get(k)).push(q); } for (const l of V.values()) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) if (Math.abs(P[l[a]][1] - P[l[b]][1]) < 1.2 && reta(P[l[a]][0], P[l[a]][2], P[l[b]][0], P[l[b]][2])) liga(l[a], l[b]); }
  // só fica o maior pedaço ligado
  const comp = new Int32Array(P.length).fill(-1); let melhor = 0, tam = 0, nc = 0; for (let s = 0; s < P.length; s++) if (comp[s] < 0) { const f = [s]; comp[s] = nc; for (let i = 0; i < f.length; i++) for (const v of lig[f[i]]) if (comp[v] < 0) { comp[v] = nc; f.push(v); } if (f.length > tam) { tam = f.length; melhor = nc; } nc++; }
  const novo = new Int32Array(P.length).fill(-1); let n = 0, ar = 0, soltos = 0; for (let i = 0; i < P.length; i++) if (comp[i] === melhor) { novo[i] = n++; ar += lig[i].length; } else if (i >= fora) soltos++;
  const N = { n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), tipo: new Uint8Array(n), est: new Uint16Array(n), ini: new Uint32Array(n + 1), viz: new Uint16Array(ar), ruins, desvios, soltos, dentroTotal: P.length - fora, cel: 8, m: Math.ceil(w.lado / 8) }; let p = 0;
  for (let i = 0; i < P.length; i++) { const k = novo[i]; if (k < 0) continue; [N.x[k], N.y[k], N.z[k], N.tipo[k], N.est[k]] = P[i]; N.ini[k] = p; for (const v of lig[i]) N.viz[p++] = novo[v]; } N.ini[n] = p;
  const cont = new Uint32Array(N.m * N.m + 1), cc = i => Math.floor(N.z[i] / 8) * N.m + Math.floor(N.x[i] / 8); for (let i = 0; i < n; i++) cont[cc(i) + 1]++; for (let i = 1; i < cont.length; i++) cont[i] += cont[i - 1]; N.gIni = cont.slice(); N.gNos = new Uint16Array(n); for (let i = 0; i < n; i++) N.gNos[cont[cc(i)]++] = i; return N;
}
export const noDe = (N, i) => ({ x: N.x[i], y: N.y[i], z: N.z[i], tipo: N.tipo[i], est: N.est[i] });
// Nó mais perto de um ponto (andar errado custa caro). −1 se não há nenhum em ~24 m.
export function noPerto(N, x, y, z) {
  const i0 = Math.floor(x / 8), j0 = Math.floor(z / 8); let m = -1, md = 1e9; for (let r = 0; r <= 3; r++) { for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || i < 0 || j < 0 || i >= N.m || j >= N.m) continue; const c = j * N.m + i; for (let k = N.gIni[c]; k < N.gIni[c + 1]; k++) { const q = N.gNos[k], d = Math.hypot(N.x[q] - x, (N.y[q] - y) * 3, N.z[q] - z); if (d < md) { md = d; m = q; } } } if (m >= 0 && md < (r + .5) * 8) break; } return m;
}
// A* entre dois nós: lista de índices, ou null. `peso(i)` opcional soma metros a um nó (perigo, zona).
let g = null, veio, feito, rod = 0, marca, heap = [];
export function rota(N, a, b, { max = 6000, peso } = {}) {
  if (a < 0 || b < 0) return null; if (!g || g.length < N.n) { g = new Float32Array(N.n); veio = new Int32Array(N.n); marca = new Uint32Array(N.n); feito = new Uint32Array(N.n); rod = 0; } rod++;
  const h = i => Math.hypot(N.x[i] - N.x[b], N.y[i] - N.y[b], N.z[i] - N.z[b]); heap.length = 0; const F = heap, sobe = (f, i) => { let k = F.length; F.push(null); while (k) { const p = (k - 1) >> 1; if (F[p][0] <= f) break; F[k] = F[p]; k = p; } F[k] = [f, i]; }, tira = () => { const t = F[0], u = F.pop(); if (F.length) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= F.length) break; if (c + 1 < F.length && F[c + 1][0] < F[c][0]) c++; if (F[c][0] >= u[0]) break; F[k] = F[c]; k = c; } F[k] = u; } return t; };
  g[a] = 0; marca[a] = rod; veio[a] = -1; sobe(h(a), a); let vistos = 0;
  while (F.length) { const [, i] = tira(); if (feito[i] === rod) continue; feito[i] = rod; if (i === b) { const r = []; for (let k = b; k >= 0; k = veio[k]) r.push(k); return r.reverse(); } if (++vistos > max) return null;
    for (let k = N.ini[i]; k < N.ini[i + 1]; k++) { const v = N.viz[k]; if (feito[v] === rod) continue; const c = g[i] + Math.hypot(N.x[v] - N.x[i], (N.y[v] - N.y[i]) * 1.5, N.z[v] - N.z[i]) + (peso ? peso(v) : 0); if (marca[v] !== rod || c < g[v]) { g[v] = c; marca[v] = rod; veio[v] = i; sobe(c + h(v), v); } } } return null;
}
void limitar;
