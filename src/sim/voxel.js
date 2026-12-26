// Cenário quebrável. Tudo que é construção é uma `estrutura`: uma grade de bloquinhos de 0,5 m.
// O chão é um mapa de alturas de 1 m. Toda mudança passa pelo diário, para o tempo poder voltar.
import { VOX, limitar } from './base.js';
import { MAT } from './materiais.js';

export const SUP = { grama: 0, asfalto: 1, calcada: 2, terra: 3, areia: 4, agua: 5, faixa: 6, linha: 7, pedra: 8, trilho: 9, madeira: 10, cratera: 11, praca: 12 };
export function criarTerreno(lado) { return { n: lado + 1, alt: new Float32Array((lado + 1) ** 2), sup: new Uint8Array(lado * lado), base: null, ver: 0, sujo: new Set() }; }
export function alturaEm(w, x, z) {
  const T = w.terreno, n = T.n, X = limitar(x, 0, n - 1.001), Z = limitar(z, 0, n - 1.001), i = X | 0, j = Z | 0, u = X - i, v = Z - j, k = j * n + i, a = T.alt;
  return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + n] * (1 - u) + a[k + n + 1] * u) * v;
}
export const superficieEm = (w, x, z) => w.terreno.sup[limitar(z | 0, 0, w.lado - 1) * w.lado + limitar(x | 0, 0, w.lado - 1)];
// Diário: [tipo, alvo, índice, valor antigo, dano antigo]
export function mexerAltura(w, i, valor, sup) {
  const T = w.terreno, n = T.n, x = i % n, z = i / n | 0; w.diario.push([1, 0, i, T.alt[i], 0]); T.alt[i] = valor;
  if (sup !== undefined && x < w.lado && z < w.lado) { const k = z * w.lado + x; w.diario.push([2, 0, k, T.sup[k], 0]); T.sup[k] = sup; }
  T.sujo.add((z >> 5) * 4096 + (x >> 5)); T.ver++;
}
const PEDACO = 16; // a grade de busca tem células de 16 m
const chaves = e => { const r = []; for (let i = Math.floor(e.x / PEDACO); i <= Math.floor((e.x + e.nx * VOX) / PEDACO); i++) for (let j = Math.floor(e.z / PEDACO); j <= Math.floor((e.z + e.nz * VOX) / PEDACO); j++) r.push(j * 4096 + i); return r; };
// Estrutura fixa: (x,y,z) é o canto de menor valor. idx = (iy*nz + iz)*nx + ix.
export function criarEstrutura(w, { x, y, z, nx, ny, nz, tipo = 'predio', mat, info = null, solta = false }) {
  const e = { id: w.proxEst = (w.proxEst || 0) + 1, x, y, z, nx, ny, nz, tipo, info, mat: mat || new Uint8Array(nx * ny * nz), dano: null, ver: 0, abalo: false, solta };
  w.est.set(e.id, e); if (!solta) indexar(w, e); return e;
}
export function indexar(w, e) { for (const k of chaves(e)) { let l = w.grade.get(k); if (!l) w.grade.set(k, l = []); l.push(e.id); } }
export const ind = (e, ix, iy, iz) => (iy * e.nz + iz) * e.nx + ix;
export function perto(w, x, z, r, f) { // estruturas fixas que podem tocar o círculo
  const visto = new Set();
  for (let i = Math.floor((x - r) / PEDACO); i <= Math.floor((x + r) / PEDACO); i++) for (let j = Math.floor((z - r) / PEDACO); j <= Math.floor((z + r) / PEDACO); j++) for (const id of w.grade.get(j * 4096 + i) || []) {
    if (visto.has(id)) continue; visto.add(id); const e = w.est.get(id);
    if (e && x + r > e.x && x - r < e.x + e.nx * VOX && z + r > e.z && z - r < e.z + e.nz * VOX) f(e);
  }
}
export function mexerBloco(w, e, i, mat, dano = 0) { w.diario.push([0, e.id, i, e.mat[i], e.dano ? e.dano[i] : 0]); if (dano && !e.dano) e.dano = new Uint8Array(e.mat.length); e.mat[i] = mat; if (e.dano) e.dano[i] = dano; e.ver++; }
export function mexerProp(w, i, vivo) { w.diario.push([3, 0, i, w.props[i].vivo, 0]); w.props[i].vivo = vivo; w.propsVer = (w.propsVer || 0) + 1; }
export function desfazerAte(w, marca) {
  const D = w.diario, T = w.terreno;
  while (D.length > marca) {
    const [t, id, i, v, d] = D.pop();
    if (t === 0) { const e = w.est.get(id); if (e) { e.mat[i] = v; if (e.dano) e.dano[i] = d; e.ver++; } }
    else if (t === 1) { T.alt[i] = v; T.sujo.add(((i / T.n | 0) >> 5) * 4096 + ((i % T.n) >> 5)); T.ver++; }
    else if (t === 2) T.sup[i] = v; else { w.props[i].vivo = v; w.propsVer++; }
  }
}
// Material sólido num ponto (0 = livre). Não considera o chão.
export function solidoEm(w, x, y, z) { let r = 0; perto(w, x, z, 0.01, e => { if (r) return; const i = Math.floor((x - e.x) / VOX), j = Math.floor((y - e.y) / VOX), k = Math.floor((z - e.z) / VOX); if (i >= 0 && j >= 0 && k >= 0 && i < e.nx && j < e.ny && k < e.nz) r = e.mat[ind(e, i, j, k)]; }); return r; }
// Raio até bater em bloco ou chão: { d, x, y, z, e, i } ou null.
export function raio(w, ox, oy, oz, dx, dy, dz, max) {
  const p = 0.2; for (let d = 0; d <= max; d += p) {
    const x = ox + dx * d, y = oy + dy * d, z = oz + dz * d; if (y <= alturaEm(w, x, z)) return { d, x, y, z, chao: true };
    let r = null; perto(w, x, z, 0.01, e => { if (r) return; const i = Math.floor((x - e.x) / VOX), j = Math.floor((y - e.y) / VOX), k = Math.floor((z - e.z) / VOX); if (i >= 0 && j >= 0 && k >= 0 && i < e.nx && j < e.ny && k < e.nz) { const q = ind(e, i, j, k); if (e.mat[q]) r = { d, x, y, z, e, i: q }; } }); if (r) return r;
  }
  return null;
}
export const ve = (w, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1; return !raio(w, a.x, a.y, a.z, dx / d, dy / d, dz / d, d - 0.3); };
export const aguenta = v => MAT[v & 15].aguenta;
