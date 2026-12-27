// Cenário quebrável. Tudo que é construção é uma `estrutura`: uma grade de bloquinhos de 0,5 m.
// O chão é um mapa de alturas de 1 m. Toda mudança passa pelo diário, para o tempo poder voltar.
import { VOX, limitar } from './base.js';
import { MAT } from './materiais.js';

export const SUP = { grama: 0, asfalto: 1, calcada: 2, terra: 3, areia: 4, agua: 5, faixa: 6, linha: 7, pedra: 8, trilho: 9, madeira: 10, cratera: 11, praca: 12 };
// ---------- camadas sem cenário ----------
/* w.camadas = { [id]: { id, chao: y do chão plano, semCenario: true, porFora?: { x,y,z,r } } }: dado puro, vai nas fotos.
   Enquanto se está `noLugar` de uma coisa que mora numa delas, alturaEm, superficieEm, solidoEm, perto, raio e propsPerto só encontram o chão plano, sem fim;
   corpos, tiros e fatos criados ali nascem nessa camada. `porFora`: por fora ela é uma esfera de raio r, e por dentro não acaba. */
let AQUI = null;
export const aqui = () => AQUI;
export const lugarDe = (w, o) => { const c = o?.camada, L = c && w.camadas ? w.camadas[c] : null; return L?.semCenario ? L : null; };
export function noLugar(w, o, f) { const L = lugarDe(w, o), a = AQUI; if (L === a) return f(); AQUI = L; try { return f(); } finally { AQUI = a; } }
// Onde a coisa está para quem ficou do lado de fora: r_fora = R·tanh(r_dentro / R). Nunca chega à borda.
export function posFora(w, o) { const p = lugarDe(w, o)?.porFora; if (!p) return o; const x = o.x - p.x, y = o.y - p.y, z = o.z - p.z, n = Math.hypot(x, y, z), k = n > 1e-6 ? p.r * Math.tanh(n / p.r) / n : 1; return { x: p.x + x * k, y: p.y + y * k, z: p.z + z * k }; }

export function criarTerreno(lado) { return { n: lado + 1, alt: new Float32Array((lado + 1) ** 2), sup: new Uint8Array(lado * lado), base: null, ver: 0, sujo: new Set() }; }
export function alturaEm(w, x, z) {
  if (AQUI) return AQUI.chao;
  const T = w.terreno, n = T.n, X = limitar(x, 0, n - 1.001), Z = limitar(z, 0, n - 1.001), i = X | 0, j = Z | 0, u = X - i, v = Z - j, k = j * n + i, a = T.alt;
  return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + n] * (1 - u) + a[k + n + 1] * u) * v;
}
export const superficieEm = (w, x, z) => AQUI ? SUP.pedra : w.terreno.sup[limitar(z | 0, 0, w.lado - 1) * w.lado + limitar(x | 0, 0, w.lado - 1)];
// Diário: [tipo, alvo, índice, valor antigo, dano antigo]. 0 bloquinho, 1 altura, 2 superfície, 3 prop, 4 construção criada, 5 removida, 6 lista de bloquinhos, 7 construção recolocada (volta.js)
export function mexerAltura(w, i, valor, sup) {
  const T = w.terreno, n = T.n, x = i % n, z = i / n | 0; w.diario.push([1, 0, i, T.alt[i], 0]); T.alt[i] = valor;
  if (sup !== undefined && x < w.lado && z < w.lado) { const k = z * w.lado + x; w.diario.push([2, 0, k, T.sup[k], 0]); T.sup[k] = sup; }
  T.sujo.add((z >> 5) * 4096 + (x >> 5)); T.ver++;
}
const PEDACO = 16; // a grade de busca tem células de 16 m
const chaves = e => { const r = []; for (let i = Math.floor(e.x / PEDACO); i <= Math.floor((e.x + e.nx * VOX) / PEDACO); i++) for (let j = Math.floor(e.z / PEDACO); j <= Math.floor((e.z + e.nz * VOX) / PEDACO); j++) r.push(j * 4096 + i); return r; };
// Estrutura fixa: (x,y,z) é o canto de menor valor. idx = (iy*nz + iz)*nx + ix.
export function criarEstrutura(w, { x, y, z, nx, ny, nz, tipo = 'predio', mat, info = null, solta = false }) {
  // `ver` começa num valor inédito: um id reaproveitado depois de voltar no tempo nunca parece ser a mesma malha.
  const e = { id: w.proxEst = (w.proxEst || 0) + 1, x, y, z, nx, ny, nz, tipo, info, mat: mat || new Uint8Array(nx * ny * nz), dano: null, ver: (w.serie = (w.serie || 0) + 1) * 1e6, solta };
  w.est.set(e.id, e); w.diario.push([4, e.id, 0, 0, 0]); if (!solta) indexar(w, e); return e;
}
export function removerEstrutura(w, e) { w.diario.push([5, e, 0, 0, 0]); w.est.delete(e.id); if (!e.solta) desindexar(w, e); }
function desindexar(w, e) { for (const k of chaves(e)) { const l = w.grade.get(k), i = l ? l.indexOf(e) : -1; if (i >= 0) l.splice(i, 1); } }
export function indexar(w, e) { for (const k of chaves(e)) { let l = w.grade.get(k); if (!l) w.grade.set(k, l = []); l.push(e); } }
export const ind = (e, ix, iy, iz) => (iy * e.nz + iz) * e.nx + ix;
export function perto(w, x, z, r, f) { // estruturas fixas que podem tocar o círculo
  if (AQUI) return;
  const i0 = Math.floor((x - r) / PEDACO), i1 = Math.floor((x + r) / PEDACO), j0 = Math.floor((z - r) / PEDACO), j1 = Math.floor((z + r) / PEDACO);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const l = w.grade.get(j * 4096 + i); if (!l) continue;
    for (let k = 0; k < l.length; k++) {
      const e = l[k]; if (x + r <= e.x || x - r >= e.x + e.nx * VOX || z + r <= e.z || z - r >= e.z + e.nz * VOX) continue;
      // cada uma aparece em várias células: só vale na primeira que a busca encontra
      if (i !== Math.max(i0, Math.floor(e.x / PEDACO)) || j !== Math.max(j0, Math.floor(e.z / PEDACO))) continue;
      f(e);
    }
  }
}
// O mesmo, numa lista e só na altura pedida: é o que cada corpo pergunta a cada instante.
export function estsPerto(w, x, y, z, r, sai) {
  if (AQUI) return; const i0 = Math.floor((x - r) / PEDACO), i1 = Math.floor((x + r) / PEDACO), j0 = Math.floor((z - r) / PEDACO), j1 = Math.floor((z + r) / PEDACO), uma = i0 === i1 && j0 === j1;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const l = w.grade.get(j * 4096 + i); if (!l) continue; for (let k = 0; k < l.length; k++) { const e = l[k]; if (x + r > e.x && x - r < e.x + e.nx * VOX && z + r > e.z && z - r < e.z + e.nz * VOX && y + r > e.y && y - r < e.y + e.ny * VOX && (uma || !sai.includes(e))) sai.push(e); }
  }
}
// `w.abalados`: estruturas que perderam bloquinhos e ainda não foram conferidas { id: { t: tick, a: autor, b, p, y, s, n } }. Dado puro, vai nas fotos.
// `caixa` [x0,y0,z0,x1,y1,z1]: onde sumiram bloquinhos, em células; sem ela a ligação é conferida inteira. p, y, s: até onde a conferência já andou (desabar.js). n: mudou no meio, confere de novo.
export function abalar(w, e, autor, caixa = null) {
  const A = w.abalados ||= {}, v = A[e.id]; if (!v) { A[e.id] = { t: w.tick, a: autor, b: caixa, p: 0, y: 0, s: null, n: false }; return; } if (autor !== undefined) v.a = autor; if (v.p > 1) v.n = true;
  if (!v.b || !caixa) v.b = null; else if (!v.b.length) v.b = caixa; else if (caixa.some((c, k) => k < 3 ? c < v.b[k] : c > v.b[k])) v.b = v.b.map((c, k) => k < 3 ? Math.min(c, caixa[k]) : Math.max(c, caixa[k]));
}
const caixaDas = (e, L) => { const { nx, nz } = e, S = nx * nz, c = [nx, e.ny, nz, 0, 0, 0]; for (let q = 0; q < L.length; q++) { const i = L[q], y = i / S | 0, k = i - y * S, z = k / nx | 0, x = k - z * nx; if (x < c[0]) c[0] = x; if (x > c[3]) c[3] = x; if (y < c[1]) c[1] = y; if (y > c[4]) c[4] = y; if (z < c[2]) c[2] = z; if (z > c[5]) c[5] = z; } return c; };
// Na primeira mudança guarda como a construção era: é dali que sai a carga que ela foi feita para aguentar.
const primeira = e => { if (!e.solta && !e.orig && !e.projeto) e.orig = e.mat.slice(); };
export function mexerBloco(w, e, i, mat, dano = 0, autor) {
  primeira(e); w.diario.push([0, e.id, i, e.mat[i], e.dano ? e.dano[i] : 0]);
  if (dano && !e.dano) e.dano = new Uint8Array(e.mat.length); if (!mat && e.mat[i]) abalar(w, e, autor, e.solta ? null : caixaDas(e, [i]));
  e.mat[i] = mat; if (e.dano) e.dano[i] = dano; e.ver++;
}
// Tira muitos bloquinhos de uma vez (lista de índices), com um único registro no diário.
export function tirarBlocos(w, e, lista, autor, abala = true) {
  if (!lista.length) return; primeira(e); const L = lista instanceof Int32Array ? lista : Int32Array.from(lista), v = new Uint8Array(L.length), d = e.dano ? new Uint8Array(L.length) : null;
  for (let k = 0; k < L.length; k++) { v[k] = e.mat[L[k]]; e.mat[L[k]] = 0; if (d) { d[k] = e.dano[L[k]]; e.dano[L[k]] = 0; } }
  w.diario.push([6, e.id, L, v, d]); e.ver++; const v0 = w.abalados?.[e.id]; if (abala || v0 && v0.p < 2) abalar(w, e, autor, e.solta ? null : caixaDas(e, L));
}
export function mexerProp(w, i, vivo) { w.diario.push([3, 0, i, w.props[i].vivo, 0]); w.props[i].vivo = vivo; w.propsVer = (w.propsVer || 0) + 1; }
export function desfazerAte(w, marca) {
  const D = w.diario, T = w.terreno;
  const ate = Math.max(0, marca - (w.diarioBase || 0));
  while (D.length > ate) {
    const [t, id, i, v, d] = D.pop();
    if (t === 0) { const e = w.est.get(id); if (e) { e.mat[i] = v; if (e.dano) e.dano[i] = d; e.ver++; } }
    else if (t === 1) { T.alt[i] = v; T.sujo.add(((i / T.n | 0) >> 5) * 4096 + ((i % T.n) >> 5)); T.ver++; }
    else if (t === 2) { T.sup[i] = v; T.sujo.add(((i / w.lado | 0) >> 5) * 4096 + ((i % w.lado) >> 5)); T.ver++; }
    else if (t === 4) { const e = w.est.get(id); if (e) { w.est.delete(id); if (!e.solta) desindexar(w, e); } w.proxEst = id - 1; }
    else if (t === 7) { const e = w.est.get(id); if (e) { w.est.delete(id); if (!e.solta) desindexar(w, e); } }
    else if (t === 5) { w.est.set(id.id, id); if (!id.solta) indexar(w, id); id.ver++; }
    else if (t === 6) { const e = w.est.get(id); if (e) { for (let k = 0; k < i.length; k++) { e.mat[i[k]] = v[k]; if (e.dano) e.dano[i[k]] = d ? d[k] : 0; } e.ver++; } }
    else { w.props[i].vivo = v; w.propsVer++; }
  }
}
// Diário só precisa alcançar a foto mais antiga guardada; o resto é esquecido. `marca` é contada desde o começo da partida.
export const marcaAgora = w => (w.diarioBase || 0) + w.diario.length;
export function esquecerDiario(w, marca) { const n = marca - (w.diarioBase || 0); if (n < 20000) return; w.diario = w.diario.slice(n); w.diarioBase = marca; }
const blocoEm = (e, x, y, z) => { const i = Math.floor((x - e.x) / VOX), j = Math.floor((y - e.y) / VOX), k = Math.floor((z - e.z) / VOX); return i >= 0 && j >= 0 && k >= 0 && i < e.nx && j < e.ny && k < e.nz ? e.mat[(j * e.nz + k) * e.nx + i] : 0; };
// Material sólido num ponto (0 = livre). Não considera o chão nem pedaços soltos.
let ultG = null, ultK = NaN, ultL = null; // a última célula consultada: quem pergunta costuma perguntar de novo ali. As listas nunca são trocadas, só mexidas por dentro
export function solidoEm(w, x, y, z) {
  if (AQUI) return 0;
  const c = Math.floor(z / PEDACO) * 4096 + Math.floor(x / PEDACO); if (c !== ultK || w.grade !== ultG) { const a = w.grade.get(c); if (!a) return 0; ultG = w.grade; ultK = c; ultL = a; } const l = ultL;
  for (let k = 0; k < l.length; k++) {
    const e = l[k], u = (x - e.x) / VOX; if (!(u >= 0 && u < e.nx)) continue; const t = (z - e.z) / VOX; if (!(t >= 0 && t < e.nz)) continue; const v = (y - e.y) / VOX; if (!(v >= 0 && v < e.ny)) continue;
    const m = e.mat[((v | 0) * e.nz + (t | 0)) * e.nx + (u | 0)]; if (m) return m;
  }
  return 0;
}
// Raio dentro de uma grade, bloquinho por bloquinho. A origem é relativa ao canto dela. { d, i, nx, ny, nz } ou null.
export function raioGrade(e, ox, oy, oz, dx, dy, dz, max) {
  let t0 = 0, t1 = max, eixo = -1; const O = [ox, oy, oz], D = [dx, dy, dz], L = [e.nx, e.ny, e.nz];
  for (let a = 0; a < 3; a++) {
    if (Math.abs(D[a]) < 1e-9) { if (O[a] < 0 || O[a] >= L[a] * VOX) return null; continue; }
    let p = -O[a] / D[a], q = (L[a] * VOX - O[a]) / D[a]; if (p > q) { const x = p; p = q; q = x; }
    if (p > t0) { t0 = p; eixo = a; } if (q < t1) t1 = q; if (t0 > t1) return null;
  }
  const c = [0, 0, 0], s = [0, 0, 0], T = [0, 0, 0], P = [0, 0, 0];
  for (let a = 0; a < 3; a++) {
    c[a] = limitar(Math.floor((O[a] + D[a] * t0) / VOX), 0, L[a] - 1); s[a] = D[a] > 0 ? 1 : -1;
    P[a] = Math.abs(D[a]) < 1e-9 ? Infinity : VOX / Math.abs(D[a]); T[a] = P[a] === Infinity ? Infinity : ((c[a] + (s[a] > 0 ? 1 : 0)) * VOX - O[a]) / D[a];
  }
  for (let d = t0; d <= t1;) {
    const i = (c[1] * e.nz + c[2]) * e.nx + c[0];
    if (e.mat[i]) return { d, i, nx: eixo === 0 ? -s[0] : 0, ny: eixo === 1 ? -s[1] : eixo < 0 ? 1 : 0, nz: eixo === 2 ? -s[2] : 0 };
    eixo = T[0] < T[1] ? (T[0] < T[2] ? 0 : 2) : T[1] < T[2] ? 1 : 2;
    d = T[eixo]; T[eixo] += P[eixo]; c[eixo] += s[eixo]; if (c[eixo] < 0 || c[eixo] >= L[eixo]) return null;
  }
  return null;
}
// Raio até bater em bloco fixo ou chão: { d, x, y, z, nx, ny, nz, e, i } ou { ..., chao: true } ou null.
export function raio(w, ox, oy, oz, dx, dy, dz, max) {
  if (AQUI) { const d = oy <= AQUI.chao ? 0 : dy < -1e-9 ? (AQUI.chao - oy) / dy : Infinity; return d <= max ? { d, x: ox + dx * d, y: oy + dy * d, z: oz + dz * d, nx: 0, ny: 1, nz: 0, chao: true } : null; }
  let r = null, lim = max; const vistos = [];
  // anda pelas células de 16 m que o raio cruza
  let ci = Math.floor(ox / PEDACO), cj = Math.floor(oz / PEDACO); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1;
  const pi = Math.abs(dx) < 1e-9 ? Infinity : PEDACO / Math.abs(dx), pj = Math.abs(dz) < 1e-9 ? Infinity : PEDACO / Math.abs(dz);
  let ti = pi === Infinity ? Infinity : ((ci + (si > 0 ? 1 : 0)) * PEDACO - ox) / dx, tj = pj === Infinity ? Infinity : ((cj + (sj > 0 ? 1 : 0)) * PEDACO - oz) / dz;
  for (let d = 0; d <= lim;) {
    const l = w.grade.get(cj * 4096 + ci);
    if (l) for (let k = 0; k < l.length; k++) {
      const e = l[k]; if (vistos.includes(e)) continue; vistos.push(e);
      const b = raioGrade(e, ox - e.x, oy - e.y, oz - e.z, dx, dy, dz, lim); if (b && (!r || b.d < r.d)) { r = b; r.e = e; lim = b.d; }
    }
    if (ti < tj) { d = ti; ti += pi; ci += si; } else { d = tj; tj += pj; cj += sj; }
  }
  // chão: de meio em meio metro e depois afina
  let a = 0; for (let d = 0; ; d = Math.min(lim, d + VOX)) {
    if (oy + dy * d <= alturaEm(w, ox + dx * d, oz + dz * d)) {
      let b = d; for (let k = 0; k < 8 && b > a; k++) { const m = (a + b) / 2; if (oy + dy * m <= alturaEm(w, ox + dx * m, oz + dz * m)) b = m; else a = m; }
      return { d: b, x: ox + dx * b, y: oy + dy * b, z: oz + dz * b, nx: 0, ny: 1, nz: 0, chao: true };
    }
    if (d >= lim) break; a = d;
  }
  if (r) { r.x = ox + dx * r.d; r.y = oy + dy * r.d; r.z = oz + dz * r.d; } return r;
}
export const ve = (w, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1; return !raio(w, a.x, a.y, a.z, dx / d, dy / d, dz / d, d - 0.3); };
export const aguenta = v => MAT[v & 15].aguenta;
