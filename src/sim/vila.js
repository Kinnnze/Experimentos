// Vila pequena para testes: um prédio oco, uma casa e chão plano.
import { criarMundo, criarLutador } from './mundo.js';
import { criarEstrutura, ind } from './voxel.js';
import { bloco } from './materiais.js';
export function caixaOca(w, x, z, lx, ly, lz, parede = bloco('tijolo', 1), laje = bloco('concreto')) {
  const nx = lx * 2, ny = ly * 2, nz = lz * 2, e = criarEstrutura(w, { x, y: 0, z, nx, ny, nz });
  for (let y = 0; y < ny; y++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const borda = !i || !k || i === nx - 1 || k === nz - 1, piso = y % 6 === 5;
    if (piso) e.mat[ind(e, i, y, k)] = laje; else if (borda) e.mat[ind(e, i, y, k)] = y % 6 > 1 && y % 6 < 4 && (i + k) % 5 > 2 ? bloco('vidro') : parede;
    if (y < 4 && !k && Math.abs(i - (nx >> 1)) < 2) e.mat[ind(e, i, y, k)] = 0;
  }
  return e;
}
export function criarVila(semente = 1, n = 2) {
  const w = criarMundo({ semente, lado: 128 }); caixaOca(w, 70, 60, 10, 12, 10); caixaOca(w, 40, 40, 8, 3, 6, bloco('madeira', 2), bloco('telha', 3));
  for (let i = 0; i < n; i++) criarLutador(w, { x: 60 + i * 4, y: 0.45, z: 52, nome: 'L' + i, bot: true });
  return w;
}
