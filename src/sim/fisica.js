// Corpos, choques, dano e quebra. VERSÃO INICIAL: o contrato é este, a implementação completa é da Física.
import { DT, G, VOX, VIDA, limitar } from './base.js';
import { leis, podeTocar } from './leis.js';
import { MAT } from './materiais.js';
import { alturaEm, perto, ind, mexerBloco } from './voxel.js';
import { fato, vivos } from './mundo.js';

export const LIMIAR = 200, POR_J = 1 / 100; // vida perdida = (energia − 200 J) / 100
// Tira vida. d: { E, autor, tipo, x, y, z } em joules, ou { dano } direto. Quem está com ritmo 0 só sente depois.
export function ferir(w, alvo, d) {
  if (alvo.morto) return 0; d.dano ??= Math.max(0, (d.E - LIMIAR) * POR_J); d.alvo = alvo.id;
  for (const f of leis.dano) f(w, alvo, d);
  if (!(d.dano > 0)) return 0;
  if (alvo.ritmo === 0) { (alvo.guardado ||= []).push({ ...d }); return 0; }
  alvo.vida -= d.dano; alvo.ultimo = { autor: d.autor, t: w.t, tipo: d.tipo };
  fato(w, 'dano', { x: alvo.x, y: alvo.y, z: alvo.z, alvo: alvo.id, autor: d.autor, n: d.dano, tipo: d.tipo });
  if (alvo.vida <= 0) morrer(w, alvo, d);
  return d.dano;
}
export function morrer(w, l, d = {}) {
  l.vida = 0; l.morto = true; l.mortoEm = w.t; const a = w.lutadores.find(q => q.id === d.autor); if (a && a !== l) a.abates++;
  fato(w, 'morreu', { x: l.x, y: l.y, z: l.z, alvo: l.id, autor: d.autor, tipo: d.tipo, m: l.m });
}
// Impulso em kg·m/s. Com ritmo 0 a velocidade guarda o impulso e ele aparece quando o tempo volta.
export function empurrar(w, o, ix, iy, iz) { o.vx += ix / o.m; o.vy += iy / o.m; o.vz += iz / o.m; if (iy > 0) o.chao = false; if (o.parado) o.parado = false; }
// Energia que chega a um bloquinho. Devolve a energia que sobrou depois de quebrar.
export function baterBloco(w, e, i, E, info = {}) {
  const v = e.mat[i]; if (!v) return E; const A = MAT[v & 15].aguenta, d = (e.dano ? e.dano[i] / 255 : 0) + E / A;
  if (d < 1) { if (E > A * 0.04) mexerBloco(w, e, i, v, Math.min(254, d * 255) | 0); return 0; }
  mexerBloco(w, e, i, 0); e.abalo = true;
  const ix = i % e.nx, iz = (i / e.nx | 0) % e.nz, iy = i / (e.nx * e.nz) | 0;
  fato(w, 'quebrou', { x: e.x + (ix + .5) * VOX, y: e.y + (iy + .5) * VOX, z: e.z + (iz + .5) * VOX, mat: v, vx: info.vx || 0, vy: info.vy || 0, vz: info.vz || 0 });
  return Math.max(0, E - A * (1 - (d - E / A)));
}
// Explosão de E joules num ponto: a energia se espalha numa esfera, empurra, fere e quebra. info: { autor, tipo }
export function explodir(w, x, y, z, E, info = {}) {
  const R = Math.min(14, Math.sqrt(E * 0.25 / (4 * Math.PI * 300)));
  perto(w, x, z, R, e => {
    for (let iy = Math.max(0, Math.floor((y - R - e.y) / VOX)); iy < Math.min(e.ny, (y + R - e.y) / VOX); iy++) for (let iz = Math.max(0, Math.floor((z - R - e.z) / VOX)); iz < Math.min(e.nz, (z + R - e.z) / VOX); iz++) for (let ix = Math.max(0, Math.floor((x - R - e.x) / VOX)); ix < Math.min(e.nx, (x + R - e.x) / VOX); ix++) {
      const i = ind(e, ix, iy, iz); if (!e.mat[i]) continue; const dx = e.x + (ix + .5) * VOX - x, dy = e.y + (iy + .5) * VOX - y, dz = e.z + (iz + .5) * VOX - z, d = Math.max(.5, Math.hypot(dx, dy, dz)); if (d < R) baterBloco(w, e, i, E * .25 / (4 * Math.PI * d * d), { vx: dx / d * 9, vy: dy / d * 9 + 3, vz: dz / d * 9 });
    }
  });
  for (const o of [...vivos(w), ...w.corpos]) { const dx = o.x - x, dy = o.y - y, dz = o.z - z, d = Math.max(.6, Math.hypot(dx, dy, dz)), e = E * .3 * Math.min(1, Math.PI * o.r * o.r / (4 * Math.PI * d * d)); if (e < 20) continue; const v = Math.sqrt(2 * e / o.m); empurrar(w, o, dx / d * v * o.m, (dy / d * v + v * .3) * o.m, dz / d * v * o.m); if (o.tipo === 'lutador') ferir(w, o, { E: e, autor: info.autor, tipo: info.tipo || 'explosao', x, y, z }); }
  fato(w, 'explosao', { x, y, z, E, R, autor: info.autor, tipo: info.tipo });
}
// Move `o` por d, com paredes e chão. Devolve a normal da batida, se houve.
function encostar(w, o, dt) {
  const c = alturaEm(w, o.x, o.z) + o.r; o.chao = false;
  if (o.y <= c) { if (o.vy < 0) { if (o.vy < -9 && o.tipo === 'lutador') ferir(w, o, { E: .5 * o.m * (o.vy + 9) ** 2, tipo: 'queda' }); o.vy *= -(o.quica || 0); } o.y = c; o.chao = true; }
  perto(w, o.x, o.z, o.r, e => {
    const a = v => Math.floor(v / VOX);
    for (let iy = Math.max(0, a(o.y - o.r - e.y)); iy <= Math.min(e.ny - 1, a(o.y + o.r - e.y)); iy++) for (let iz = Math.max(0, a(o.z - o.r - e.z)); iz <= Math.min(e.nz - 1, a(o.z + o.r - e.z)); iz++) for (let ix = Math.max(0, a(o.x - o.r - e.x)); ix <= Math.min(e.nx - 1, a(o.x + o.r - e.x)); ix++) {
      const i = ind(e, ix, iy, iz); if (!e.mat[i]) continue; const X = e.x + ix * VOX, Y = e.y + iy * VOX, Z = e.z + iz * VOX, px = limitar(o.x, X, X + VOX), py = limitar(o.y, Y, Y + VOX), pz = limitar(o.z, Z, Z + VOX); let dx = o.x - px, dy = o.y - py, dz = o.z - pz, d = Math.hypot(dx, dy, dz);
      if (d >= o.r) continue; if (d < 1e-6) { dy = 1; d = 1; o.y = Y + VOX + o.r; } else { o.x += dx / d * (o.r - d); o.y += dy / d * (o.r - d); o.z += dz / d * (o.r - d); }
      dx /= d; dy /= d; dz /= d; const vn = o.vx * dx + o.vy * dy + o.vz * dz; if (vn < 0) { const E = .5 * o.m * vn * vn; if (vn < -9) { baterBloco(w, e, i, E); if (o.tipo === 'lutador') ferir(w, o, { E: E * .3, tipo: 'batida' }); } const k = 1 + (o.quica || 0); o.vx -= vn * dx * k; o.vy -= vn * dy * k; o.vz -= vn * dz * k; } if (dy > .6) o.chao = true;
    }
  });
}
export function moverTudo(w, dt) {
  for (const o of [...vivos(w), ...w.corpos, ...w.tiros]) {
    const h = dt * o.ritmo; if (!h) continue;
    if (o.guardado) { const g = o.guardado; delete o.guardado; for (const d of g) ferir(w, o, d); if (o.morto) continue; }
    const a = { x: 0, y: -G * (o.leve ?? 1), z: 0 }; for (const f of leis.forca) f(w, o, a);
    o.vx += a.x * h; o.vy += a.y * h; o.vz += a.z * h;
    const n = Math.max(1, Math.ceil(Math.hypot(o.vx, o.vy, o.vz) * h / (o.r * .8)));
    for (let i = 0; i < n; i++) { const d = { x: o.vx * h / n, y: o.vy * h / n, z: o.vz * h / n }; for (const f of leis.espaco) f(w, o, d); o.x += d.x; o.y += d.y; o.z += d.z; encostar(w, o, h / n); }
  }
}
export { podeTocar, VIDA, DT };
