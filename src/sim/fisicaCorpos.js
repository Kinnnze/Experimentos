// Corpos rígidos (carros, pedaços de prédio, props) e cacos: movimento, contato com o cenário e choques entre corpos.
import { G, VOX, limitar } from './base.js';
import { leis, podeTocar, mesmaCamada } from './leis.js';
import { MAT } from './materiais.js';
import { alturaEm, superficieEm, estsPerto, SUP, aqui, noLugar } from './voxel.js';
import { fato } from './mundo.js';
import { Mapa } from './mapa.js';
import { matriz, girarInv, rodar, T, RA, RB, Q, S_, sairDoBloco, esferaGrade, pisoLiso, doLiso, esferaRigido, tirarCorpo, ferir, culpado, acordar, TANQUE } from './fisicaBase.js';
import { baterBloco, cratera, explodir, baterProp, propsPerto, medidasProp } from './fisicaQuebra.js';
import { guiarTrem } from './cidade/trem.js';

// Batidas fortes em pedaços neste instante: desabar.js decide se eles racham. Vive só dentro de um passo.
export const impactos = [];
const anota = (b, E, x, y, z, autor) => { if (b.tipo !== 'pedaco') return; const i = impactos.find(q => q.b === b); if (!i) impactos.push({ b, E, pico: E, x, y, z, autor }); else { i.E += E; if (E > i.pico) { i.pico = E; i.x = x; i.y = y; i.z = z; } } };
const aderencia = [.75, .85, .8, .7, .65, .2, .85, .85, .8, .7, .6, .7, .8];
export const nivelAgua = w => w.nivelAgua ?? w.cidade?.nivelAgua ?? 0; // a água fica nesta altura onde o chão (SUP.agua) está abaixo dela
export const naAgua = (w, o) => superficieEm(w, o.x, o.z) === SUP.agua && o.y < nivelAgua(w) + .15;

// Impulso j ao longo de n no ponto r (a partir do centro), para um corpo com matriz R.
function aplicar(b, R, j, nx, ny, nz, rx, ry, rz) {
  b.vx += j * nx / b.m; b.vy += j * ny / b.m; b.vz += j * nz / b.m; girarInv(b, R, (ry * nz - rz * ny) * j, (rz * nx - rx * nz) * j, (rx * ny - ry * nx) * j); b.wx += T[0]; b.wy += T[1]; b.wz += T[2];
}
function inversa(b, R, nx, ny, nz, rx, ry, rz) { // 1/massa que o ponto sente na direção n
  const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx; girarInv(b, R, cx, cy, cz); return 1 / b.m + (T[1] * rz - T[2] * ry) * nx + (T[2] * rx - T[0] * rz) * ny + (T[0] * ry - T[1] * rx) * nz;
}
const C = { E: 0, quebrou: false };
// Contato de um ponto com algo parado (chão ou bloquinho). Se o bloquinho cede, o corpo só perde a energia gasta.
function pontoParado(w, b, R, rx, ry, rz, nx, ny, nz, e, i, mu) {
  const ux = b.vx + b.wy * rz - b.wz * ry, uy = b.vy + b.wz * rx - b.wx * rz, uz = b.vz + b.wx * ry - b.wy * rx, vn = ux * nx + uy * ny + uz * nz; C.E = 0; C.quebrou = false; if (vn >= 0) return;
  const inv = inversa(b, R, nx, ny, nz, rx, ry, rz), vi = -vn - .7;
  if (vi > 0) {
    const E = .5 * vi * vi / inv; C.E = E;
    if (e) { const A = MAT[e.mat[i] & 15].aguenta * (1 - (e.dano ? e.dano[i] / 255 : 0)); if (vi > 1 && E * .5 > A) { baterBloco(w, e, i, A + 1, { autor: b.autor, vx: ux * .4, vy: uy * .3 + 1, vz: uz * .4 }); const j = (-vn - Math.sqrt(Math.max(0, vn * vn - 2 * A * inv))) / inv; aplicar(b, R, j, nx, ny, nz, rx, ry, rz); C.E = A; C.quebrou = true; return; } else if (vi > 2) baterBloco(w, e, i, E * .3, { autor: b.autor }); }
  }
  const j = (-vn * (1 + (vi > 1 ? b.quica : 0))) / inv; aplicar(b, R, j, nx, ny, nz, rx, ry, rz);
  atrito(b, R, j, mu, nx, ny, nz, rx, ry, rz);
}
function atrito(b, R, j, mu, nx, ny, nz, rx, ry, rz) {
  let ux = b.vx + b.wy * rz - b.wz * ry, uy = b.vy + b.wz * rx - b.wx * rz, uz = b.vz + b.wx * ry - b.wy * rx; const k = ux * nx + uy * ny + uz * nz; ux -= k * nx; uy -= k * ny; uz -= k * nz;
  if (b.tipo === 'carro' && (b.motor || !b.freio) && R[4] > .5) { const f = ux * R[2] + uy * R[5] + uz * R[8]; ux -= f * R[2]; uy -= f * R[5]; uz -= f * R[8]; } // roda gira para a frente, mas não escorrega de lado
  const v = Math.hypot(ux, uy, uz); if (v < 1e-4) return; ux /= v; uy /= v; uz /= v; aplicar(b, R, -Math.min(mu * j, v / inversa(b, R, ux, uy, uz, rx, ry, rz)), ux, uy, uz, rx, ry, rz);
}

const ests = []; // construções perto do corpo da vez
function juntarEsts(w, x, y, z, r) { ests.length = 0; estsPerto(w, x, y, z, r, ests); }
export { ests, juntarEsts };

const K = new Float64Array(64 * 6); let nK = 0; // contatos do instante: r e normal, para repassar até assentarem
const guardarK = (rx, ry, rz, nx, ny, nz) => { if (nK < 64) { const o = nK++ * 6; K[o] = rx; K[o + 1] = ry; K[o + 2] = rz; K[o + 3] = nx; K[o + 4] = ny; K[o + 5] = nz; } };
function assentar(b, voltas) {
  for (let v = 0; v < voltas; v++) for (let q = 0; q < nK; q++) { // ida e volta, para nenhum lado ficar por último
    const o = (v & 1 ? nK - 1 - q : q) * 6, rx = K[o], ry = K[o + 1], rz = K[o + 2], nx = K[o + 3], ny = K[o + 4], nz = K[o + 5], vn = (b.vx + b.wy * rz - b.wz * ry) * nx + (b.vy + b.wz * rx - b.wx * rz) * ny + (b.vz + b.wx * ry - b.wy * rx) * nz;
    if (vn < 0) { const j = -vn / inversa(b, RA, nx, ny, nz, rx, ry, rz); aplicar(b, RA, j, nx, ny, nz, rx, ry, rz); atrito(b, RA, j, .7, nx, ny, nz, rx, ry, rz); }
  }
}
function moverRigido(w, b, h) {
  const a = { x: 0, y: -G * (b.leve ?? 1), z: 0 }; for (const f of leis.forca) f(w, b, a); b.vx += a.x * h; b.vy += a.y * h; b.vz += a.z * h; const agua = naAgua(w, b);
  if (agua) { const k = Math.max(0, 1 - 2.5 * h), leve = b.tipo === 'prop' ? 1.1 : .55; b.vx *= k; b.vy *= k; b.vz *= k; b.wx *= k; b.wy *= k; b.wz *= k; b.vy += G * leve * h; }
  let v = Math.hypot(b.vx, b.vy, b.vz); if (v > 340) { const k = 340 / v; b.vx *= k; b.vy *= k; b.vz *= k; v = 340; } // nada pesado passa do som: sem isto, pedaços se empurrando podiam somar velocidade até congelar
  const giro = Math.hypot(b.wx, b.wy, b.wz), gm = 30 / Math.max(1, b.rb); if (giro > gm) { b.wx *= gm / giro; b.wy *= gm / giro; b.wz *= gm / giro; }
  const n = limitar(Math.ceil((v + Math.min(giro, gm) * b.rb * .7) * h / .35), 1, 10), q = h / n; juntarEsts(w, b.x, b.y, b.z, b.rb + Math.min(v * h, 24) + .2); let toque = false, Etot = 0, Epico = 0, hx = 0, hy = 0, hz = 0, noChao = 0, Echao = 0;
  for (let s = 0; s < n; s++) {
    const d = { x: b.vx * q, y: b.vy * q, z: b.vz * q }; for (const f of leis.espaco) f(w, b, d); b.x += d.x; b.y += d.y; b.z += d.z; rodar(b.q, b.wx, b.wy, b.wz, q); matriz(b.q, RA);
    nK = 0; let xp = 0, xn = 0, yp = 0, yn = 0, zp = 0, zn = 0; const P = b.pts, sup = superficieEm(w, b.x, b.z), mu = aderencia[sup] ?? .7, c0 = b.y - b.rb < alturaEm(w, b.x, b.z) + 4;
    for (let k = 0; k < P.length; k += 3) {
      const rx = RA[0] * P[k] + RA[1] * P[k + 1] + RA[2] * P[k + 2], ry = RA[3] * P[k] + RA[4] * P[k + 1] + RA[5] * P[k + 2], rz = RA[6] * P[k] + RA[7] * P[k + 1] + RA[8] * P[k + 2], x = b.x + rx, y = b.y + ry, z = b.z + rz; let pen, nx = 0, ny = 1, nz = 0;
      if (c0 && (pen = alturaEm(w, x, z) - y) > 0) {
        nx = alturaEm(w, x - .5, z) - alturaEm(w, x + .5, z); nz = alturaEm(w, x, z - .5) - alturaEm(w, x, z + .5); const g = 1 / Math.sqrt(nx * nx + nz * nz + 1); nx *= g; ny = g; nz *= g;
        pontoParado(w, b, RA, rx, ry, rz, nx, ny, nz, null, 0, mu); guardarK(rx, ry, rz, nx, ny, nz); toque = true; noChao++; Echao += C.E; Etot += C.E; if (C.E > Epico) { Epico = C.E; hx = x; hy = y; hz = z; } if (pen > yp) yp = pen; continue;
      }
      for (let m = 0; m < ests.length; m++) {
        const e = ests[m], X = (x - e.x) / VOX, Y = (y - e.y) / VOX, Z = (z - e.z) / VOX; if (X < 0 || Y < 0 || Z < 0 || X >= e.nx || Y >= e.ny || Z >= e.nz) continue; const ix = X | 0, iy = Y | 0, iz = Z | 0; let i = (iy * e.nz + iz) * e.nx + ix, curva = false; if (e.liso) { Q.pen = 0; curva = pisoLiso(e, x - e.x, y - e.y, z - e.z, 0); if (curva) i = Q.i; else if (doLiso(e, ix, iy, iz)) continue; } if (!e.mat[i]) continue;
        const u = b.vx + b.wy * rz - b.wz * ry, vv = b.vy + b.wz * rx - b.wx * rz, t = b.vz + b.wx * ry - b.wy * rx;
        if (curva) { nx = Q.nx; ny = Q.ny; nz = Q.nz; pen = Q.pen; } else if (sairDoBloco(e, ix, iy, iz, (X - ix) * VOX, (Y - iy) * VOX, (Z - iz) * VOX)) { nx = S_.x; ny = S_.y; nz = S_.z; pen = S_.d; } else { pen = .2; nx = ny = nz = 0; if (Math.abs(vv) >= Math.abs(u) && Math.abs(vv) >= Math.abs(t)) ny = vv > 0 ? -1 : 1; else if (Math.abs(u) > Math.abs(t)) nx = u > 0 ? -1 : 1; else nz = t > 0 ? -1 : 1; }
        pontoParado(w, b, RA, rx, ry, rz, nx, ny, nz, e, i, .7); toque = true; Etot += C.E; if (C.E > Epico) { Epico = C.E; hx = x; hy = y; hz = z; } if (C.quebrou) break; guardarK(rx, ry, rz, nx, ny, nz);
        const px = nx * pen, py = ny * pen, pz = nz * pen; if (px > xp) xp = px; if (px < xn) xn = px; if (py > yp) yp = py; if (py < yn) yn = py; if (pz > zp) zp = pz; if (pz < zn) zn = pz; break;
      }
    }
    if (nK > 1) assentar(b, 3);
    const f = p => Math.max(0, p - .015) * .6; b.x += f(xp) - f(-xn); b.y += f(yp) - f(-yn); b.z += f(zp) - f(-zn);
  }
  b.x = limitar(b.x, .5, w.lado - .5); b.z = limitar(b.z, .5, w.lado - .5);
  if (b.tipo === 'carro') { dirigir(b, h, noChao); b.casco += Math.max(0, Etot - 3000) * .5; }
  if (Epico > 0) { anota(b, Etot, hx, hy, hz, b.autor); if (Epico > 3000 && Etot > b.m * .6) fato(w, 'baque', { x: hx, y: hy, z: hz, E: Etot, corpo: b.id, m: b.m }); if (Echao > 2e5 && w.t - (b.crat || -9) > 1) { b.crat = w.t; cratera(w, hx, hz, Math.min(Echao * .15, 3e5), b.autor); } }
  // props no caminho
  if (v > .5) { matriz(b.q, RA); propsPerto(w, b.x, b.z, b.rb, (p, i) => { const m = medidasProp(p); if (b.idProp === p.id && b.tipo === 'prop') return; const y = limitar(b.y, p.y, p.y + m.h); if (!esferaRigido(w, b, RA, p.x, y, p.z, m.r)) return; const nx = Q.nx, nz = Q.nz, g = Math.hypot(nx, nz) || 1, vn = (b.vx * nx + b.vz * nz) / g; if (vn <= 0) return; const E = .5 * b.m * vn * vn; if (E > m.E) { baterProp(w, i, Math.min(E, m.E * 1.8), nx / g, .15, nz / g, y, b.autor); const k = vn - Math.sqrt(Math.max(0, vn * vn - 2 * m.E / b.m)); b.vx -= nx / g * k; b.vz -= nz / g * k; } else { b.vx -= nx / g * vn * 1.1; b.vz -= nz / g * vn * 1.1; b.x -= nx / g * Math.min(.1, Q.pen); b.z -= nz / g * Math.min(.1, Q.pen); } }); }
  if (toque || b.toque) { const k = Math.max(0, 1 - 1.2 * h); b.wx *= k; b.wy *= k; b.wz *= k; b.tocou = true; } else b.tocou = false;
  dormir(w, b); b.toque = false;
}
// Dorme quem está encostado em algo e quase não saiu do lugar em 0,3 s. `anc`: onde estava quando a conta começou.
// Coisa solta longe de todo mundo (70 m) dorme na metade do tempo e com o dobro da folga. Pedaço de prédio não: começa a tombar devagar e congelaria em pé.
function longeDeTodos(w, b) { for (const l of w.lutadores) if (!l.morto && Math.abs(l.x - b.x) < 70 && Math.abs(l.z - b.z) < 70) return false; return true; }
function dormir(w, b) {
  const a = b.anc, longe = b.sono > 8 && !b.est && longeDeTodos(w, b), tol = (.07 + limitar((w.t - b.nasceu) * .02, 0, .2)) * (longe ? 2 : 1); if (!b.tocou || b.motor) { b.sono = 0; return; }
  if (!a || b.sono === 0 || Math.abs(b.x - a[0]) + Math.abs(b.y - a[1]) + Math.abs(b.z - a[2]) > tol || Math.abs(b.q[0] * a[3] + b.q[1] * a[4] + b.q[2] * a[5] + b.q[3] * a[6]) < 1 - .5 * tol * tol / (b.rb * b.rb)) { b.anc = [b.x, b.y, b.z, ...b.q]; b.sono = 1; return; }
  if (++b.sono > (longe ? 9 : 18)) { b.parado = true; b.sono = 0; b.anc = null; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; }
}
// `motor`: { v: velocidade desejada (m/s), dir: rumo (rad) }. Só vale com as rodas no chão.
function dirigir(b, h, noChao) {
  if (!b.motor || noChao < 2) return; matriz(b.q, RA); if (RA[4] < .6) return; const f = b.vx * RA[2] + b.vz * RA[8], a = limitar(b.motor.v - f, -9 * h, 5 * h); b.vx += RA[2] * a; b.vz += RA[8] * a;
  const giro = Math.atan2(RA[2], RA[8]), e = Math.atan2(Math.sin(b.motor.dir - giro), Math.cos(b.motor.dir - giro)); b.wy += (limitar(e * 3, -1.6, 1.6) * Math.min(1, Math.abs(f) / 3) - b.wy) * Math.min(1, 8 * h);
}
function moverSolto(w, c, h) { // esfera livre: caco ou o que os poderes criarem
  const a = { x: 0, y: -G * (c.leve ?? 1), z: 0 }; for (const f of leis.forca) f(w, c, a); c.vx += a.x * h; c.vy += a.y * h; c.vz += a.z * h; if (naAgua(w, c)) { const k = Math.max(0, 1 - 3 * h); c.vx *= k; c.vy *= k; c.vz *= k; }
  const v = Math.hypot(c.vx, c.vy, c.vz), n = limitar(Math.ceil(v * h / .3), 1, 16), q = h / n; let toque = false; juntarEsts(w, c.x, c.y, c.z, c.r + Math.min(v * h, 60) + .1);
  for (let s = 0; s < n; s++) {
    const d = { x: c.vx * q, y: c.vy * q, z: c.vz * q }; for (const f of leis.espaco) f(w, c, d); c.x += d.x; c.y += d.y; c.z += d.z;
    const g = alturaEm(w, c.x, c.z) + c.r; if (c.y < g) { c.y = g; toque = true; if (c.vy < 0) c.vy = c.vy < -1.2 ? -c.vy * c.quica : 0; }
    for (const e of ests) if (esferaGrade(e, c.x - e.x, c.y - e.y, c.z - e.z, c.r)) {
      const { nx, ny, nz, pen, i } = Q, vn = c.vx * nx + c.vy * ny + c.vz * nz; toque = true; if (vn < 0) { const E = .5 * c.m * vn * vn, A = MAT[e.mat[i] & 15].aguenta; if (E > 30) { const R = baterBloco(w, e, i, E, { autor: c.autor, vx: c.vx * .4, vy: 1, vz: c.vz * .4 }); if (R > 0 || E > A && !e.mat[i]) { const k = Math.sqrt(R / E); c.vx *= k; c.vy *= k; c.vz *= k; continue; } } const k = 1 + (vn < -1.2 ? c.quica : 0); c.vx -= vn * nx * k; c.vy -= vn * ny * k; c.vz -= vn * nz * k; } c.x += nx * pen; c.y += ny * pen; c.z += nz * pen;
    }
  }
  if (!aqui()) { c.x = limitar(c.x, .2, w.lado - .2); c.z = limitar(c.z, .2, w.lado - .2); } if (c.q && !c.parado) rodar(c.q, c.wx, c.wy, c.wz, h);
  if (toque || c.toque) { const k = Math.max(0, 1 - 5 * h); c.vx *= k; c.vz *= k; c.wx *= k; c.wy *= k; c.wz *= k; if (c.vx * c.vx + c.vy * c.vy + c.vz * c.vz < .06) { if (++c.sono > 10) { c.parado = true; c.vx = c.vy = c.vz = c.wx = c.wy = c.wz = 0; } } else c.sono = 0; } c.toque = false;
}
// Um corpo parado ainda tem em que se apoiar? Se nem ele nem o cenário em volta mudaram desde a última resposta, a resposta é a mesma.
const firmes = new WeakMap();
function apoiado(w, b) {
  if (b.sobre) { const o = w.corpos.find(c => c.id === b.sobre); if (o && (o.parado || o.sono > 3)) return true; b.sobre = null; } // antes do atalho: ele não pode mudar o que fica guardado no corpo
  juntarEsts(w, b.x, b.y, b.z, (b.rb || b.r) + .3); let v = w.terreno.ver; for (const e of ests) v += e.ver; const f = firmes.get(b); if (f && f[0] === v && f[1] === b.x && f[2] === b.y && f[3] === b.z) return true;
  const r = apoiadoAgora(w, b); if (r === 1) firmes.set(b, [v, b.x, b.y, b.z]); return !!r;
}
// 1: no cenário; 2: em outro corpo, que pode sair dali; 0: em nada.
function apoiadoAgora(w, b) {
  if (!b.I) return +(b.y - b.r < alturaEm(w, b.x, b.z) + .12 || ests.some(e => esferaGrade(e, b.x - e.x, b.y - e.y, b.z - e.z, b.r + .1)));
  matriz(b.q, RA); const P = b.pts; let ok = 0, dx = 0, dz = 0;
  for (let k = 0; k < P.length; k += 3) { const rx = RA[0] * P[k] + RA[1] * P[k + 1] + RA[2] * P[k + 2], rz = RA[6] * P[k] + RA[7] * P[k + 1] + RA[8] * P[k + 2], x = b.x + rx, y = b.y + RA[3] * P[k] + RA[4] * P[k + 1] + RA[5] * P[k + 2], z = b.z + rz; if (y < alturaEm(w, x, z) + .12 || ests.some(e => esferaGrade(e, x - e.x, y - e.y, z - e.z, .12))) { ok++; dx |= rx < 0 ? 1 : 2; dz |= rz < 0 ? 1 : 2; } }
  if (ok >= 2 || ok && dx === 3 && dz === 3) return 1; if (b.tipo !== 'pedaco') return 0;
  const A = caixaDe(b); // no meio de um monte, um segura o outro
  for (const o of w.corpos) { if (o === b || !o.I || !(o.parado || o.sono > 3) || Math.abs(o.x - b.x) > o.rb + b.rb || Math.abs(o.z - b.z) > o.rb + b.rb) continue; const B = caixaDe(o); if (B[1] < A[1] + .3 && B[4] > A[1] - .1 && B[0] < A[3] && B[3] > A[0] && B[2] < A[5] && B[5] > A[2]) return 2; }
  return 0;
}
export function moverCorpos(w, dt) {
  const temForca = leis.forca.length > 0; caixas.clear();
  for (const b of w.corpos.slice()) {
    if (b.fim) continue; const h0 = dt * b.ritmo; if (!h0) continue;
    if (b.vida !== undefined && (b.vida -= h0) <= 0) { tirarCorpo(w, b); continue; }
    if (b.parado) {
      const vez = w.tick + (b.fase || 0); if (temForca && vez % 4 === 0) { // dormindo, só confere de vez em quando se algo o puxa
        const a = { x: 0, y: 0, z: 0 }; for (const f of leis.forca) f(w, b, a); if (a.x * a.x + a.y * a.y + a.z * a.z > 9) acordar(b); }
      if (b.parado && (b.motor || b.vx || b.vy || b.vz || b.wx || b.wy || b.wz)) acordar(b); // alguém mexeu na velocidade direto
      if (b.parado && vez % 16 === 0 && !(b.camada ? noLugar(w, b, () => apoiado(w, b)) : apoiado(w, b))) acordar(b); if (b.parado) continue;
    }
    const n = limitar(Math.ceil(b.ritmo - .01), 1, 10); if (b.trem && guiarTrem(w, b, h0)) continue; const anda = b.I ? moverRigido : moverSolto; for (let i = 0; i < n && !b.fim && !b.parado; i++) if (b.camada) noLugar(w, b, () => anda(w, b, h0 / n)); else anda(w, b, h0 / n);
    if (b.tipo === 'carro' && !b.queimado) { if (b.casco > TANQUE && !(b.pavio > 0)) b.pavio = .05 + b.casco % 7 * .05; if (b.pavio > 0 && (b.pavio -= h0) <= 0) { b.queimado = true; b.casco = 0; b.motor = null; b.freio = true; explodir(w, b.x, b.y, b.z, 6e5, { autor: b.autor, tipo: 'explosao', camada: b.camada || 0 }); b.vy += 4; } }
  }
}

// ---------- choques ----------
const N = { pen: 0, nx: 0, ny: 0, nz: 0 };
const controlado = l => l.tipo === 'lutador' && !(l.tonto > 0) && !l.morto;
// Dois corpos se encostam em (x,y,z), com n de b para a. Troca momento; o que se perde vira dano e rachadura.
export function chocar(w, a, b, nx, ny, nz, pen, x, y, z, Ra, Rb) {
  if (a.I && b.I && !leis.contato.length && pen <= .015) { const f = velocidadeN(a, b, nx, ny, nz, x, y, z); if (f >= 0) { if (f < 1) a.toque = b.toque = true; return true; } } // só encostado: nada a trocar
  const pa = a.ritmo || 1, pb = b.ritmo || 1, ax = x - a.x, ay = y - a.y, az = z - a.z, bx = x - b.x, by = y - b.y, bz = z - b.z;
  let ux = a.vx * pa - b.vx * pb, uy = a.vy * pa - b.vy * pb, uz = a.vz * pa - b.vz * pb; if (a.I) { ux += a.wy * az - a.wz * ay; uy += a.wz * ax - a.wx * az; uz += a.wx * ay - a.wy * ax; } if (b.I) { ux -= b.wy * bz - b.wz * by; uy -= b.wz * bx - b.wx * bz; uz -= b.wx * by - b.wy * bx; }
  const vn = ux * nx + uy * ny + uz * nz; let ia = a.I ? inversa(a, Ra, nx, ny, nz, ax, ay, az) : 1 / a.m, ib = b.I ? inversa(b, Rb, nx, ny, nz, bx, by, bz) : 1 / b.m;
  // quem dorme só acorda com pancada de verdade; enquanto dorme, é chão
  if (a.parado) { if (vn < 0 && -vn / (ia + ib) / a.m > .4) acordar(a); else ia = 0; } if (b.parado) { if (vn < 0 && -vn / (ia + ib) / b.m > .4) acordar(b); else ib = 0; } if (!ia && !ib) return true;
  const inv = ia + ib, E = vn < 0 ? .5 * vn * vn / inv : 0, c = { E, nx, ny, nz, x, y, z, vrel: -vn, tipo: 'choque' };
  if (!podeTocar(w, a, b, c)) return false; const la = a.tipo === 'lutador', lb = b.tipo === 'lutador';
  if (vn < 0) {
    const e = Math.max(a.quica || 0, b.quica || 0) * (vn < -1.5 ? .7 : 0), j = -vn * (1 + e) / inv;
    if (la || lb) for (const [f, o, s] of [[a, b, 1], [b, a, -1]]) if (f.tipo === 'lutador') { // o corpo amortece a própria corrida, não a pancada dos outros
      const minha = Math.max(0, -(f.vx * nx + f.vy * ny + f.vz * nz) * s) * (f.ritmo || 1), preso = f.chao && ny * s < -.4, folga = preso ? 1 : controlado(f) ? 4 + Math.min(9.5, minha) : 3.5, vi = -vn - folga; if (vi <= 0 || o.r < .12 && o.m < 1) continue;
      let me = 1 / inv; if (preso) me = Math.min(o.m, 5 * f.m); // entre o chão e o que cai, não dá para ceder
      const autor = o.tipo === 'lutador' ? culpado(w, o) ?? (controlado(o) ? o.id : undefined) : culpado(w, o); ferir(w, f, { E: .5 * me * vi * vi * Math.min(1, c.E / Math.max(1, E)), autor: autor === f.id ? undefined : autor, tipo: o.tipo === 'lutador' ? 'choque' : preso ? 'esmagado' : o.tipo, x, y, z, origem: { x: o.x, y: o.y, z: o.z } }); if (!f.morto && vi > 4) f.tonto = Math.max(f.tonto || 0, Math.min(1, vi * .05));
    }
    const Ei = vn < -.8 ? .5 * (vn + .8) ** 2 / inv : 0; if (Ei > 400) { for (const o of [a, b]) { if (o.tipo === 'carro') o.casco += Math.max(0, Ei - 2500) * .5; else anota(o, Ei * .5, x, y, z, culpado(w, o === a ? b : a)); } if (Ei > 2500) fato(w, 'baque', { x, y, z, E, corpo: a.id, m: Math.min(a.m, b.m) }); }
    const dva = j / a.m, dvb = j / b.m;
    if (!a.parado) { if (a.I) aplicar(a, Ra, j, nx, ny, nz, ax, ay, az); else { a.vx += dva * nx / pa; a.vy += dva * ny / pa; a.vz += dva * nz / pa; } }
    if (!b.parado) { if (b.I) aplicar(b, Rb, -j, nx, ny, nz, bx, by, bz); else { b.vx -= dvb * nx / pb; b.vy -= dvb * ny / pb; b.vz -= dvb * nz / pb; } }
    // atrito no contato: arrasta e passa giro de um para o outro
    let tx = ux - vn * nx, ty = uy - vn * ny, tz = uz - vn * nz; const ga = giroDe(a), gb = giroDe(b); if (ga) { tx -= (ga.y * nz - ga.z * ny) * a.r; ty -= (ga.z * nx - ga.x * nz) * a.r; tz -= (ga.x * ny - ga.y * nx) * a.r; } if (gb) { tx -= (gb.y * nz - gb.z * ny) * b.r; ty -= (gb.z * nx - gb.x * nz) * b.r; tz -= (gb.x * ny - gb.y * nx) * b.r; }
    const vt = Math.hypot(tx, ty, tz); if (vt > .05 && !(la && ny > .5) && !(lb && ny < -.5)) {
      tx /= vt; ty /= vt; tz /= vt; const jt = Math.min(.4 * j, vt / inv * .28);
      if (!a.parado) { if (a.I) aplicar(a, Ra, -jt, tx, ty, tz, ax, ay, az); else { a.vx -= jt * tx / a.m; a.vy -= jt * ty / a.m; a.vz -= jt * tz / a.m; rolar(a, -nx * a.r, -ny * a.r, -nz * a.r, -jt * tx, -jt * ty, -jt * tz, gb); } }
      if (!b.parado) { if (b.I) aplicar(b, Rb, jt, tx, ty, tz, bx, by, bz); else { b.vx += jt * tx / b.m; b.vy += jt * ty / b.m; b.vz += jt * tz / b.m; rolar(b, nx * b.r, ny * b.r, nz * b.r, jt * tx, jt * ty, jt * tz, ga); } }
    }
  }
  const fixoA = a.parado || a.ritmo === 0, fixoB = b.parado || b.ritmo === 0, p = Math.max(0, pen - .01) * (a.I && b.I ? .35 : .8); if (p > 0 && !(fixoA && fixoB)) { const k = fixoA ? 0 : fixoB ? 1 : la && !lb && b.m > 200 ? 1 : lb && !la && a.m > 200 ? 0 : b.m / (a.m + b.m); a.x += nx * p * k; a.y += ny * p * k; a.z += nz * p * k; b.x -= nx * p * (1 - k); b.y -= ny * p * (1 - k); b.z -= nz * p * (1 - k); }
  if (vn > -1 && vn < 1) a.toque = b.toque = true; // encostado, não só esbarrado
  if (b.I && a.I) { if (ny > .3) a.sobre = b.id; if (ny < -.3) b.sobre = a.id; } else if (!la && !lb) { if (ny > .3) a.sobre = b.id; if (ny < -.3) b.sobre = a.id; }
  if (la && b.I && ny < .45 && ny > -.3 && controlado(a)) trepar(w, a, b, Rb, nx, nz); else if (lb && a.I && ny > -.45 && ny < .3 && controlado(b)) trepar(w, b, a, Ra, -nx, -nz);
  if (la && ny > .45) pisar(a, b, bx, by, bz, pb); if (lb && ny < -.45) pisar(b, a, ax, ay, az, pa);
  if (la && ny < -.6 && a.chao || lb && ny > .6 && b.chao) { const f = la ? a : b, o = la ? b : a, dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz) || 1; f.x += dx / d * .06; f.z += dz / d * .06; } // preso embaixo: escorrega para fora
  return true;
}
// Impulso para subir numa beirada: rápido na subida, e o corpo se assenta assim que passa dela (`topo`, em moverLutador).
export function escalar(w, l, topo, alto) { const u = Math.min(6.4, 1.3 * Math.sqrt(2 * G * (alto + .12))); if (l.vy >= u) return; if (!(l.escalou > w.t)) fato(w, 'escalou', { x: l.x, y: topo, z: l.z, quem: l.id }); l.escalou = w.t + .6; l.topo = topo; l.salto = false; l.ar = Math.max(l.ar || 0, .2); l.vy = u; }
// Carro parado, caixote, entulho: quem empurra contra ele e alcança o topo sobe, como em mureta.
function trepar(w, l, o, R, nx, nz) {
  const c = l.cmd, m = Math.hypot(c.mx || 0, c.mz || 0), n = Math.hypot(nx, nz); if (m < .05 || n < .5 || -(c.mx * nx + c.mz * nz) < .6 * m * n || Math.hypot(o.vx, o.vy, o.vz) > 3 || l.vy > 3.2 || l.vy < -7 || l.baixo) return;
  const x = l.x - nx / n * .35, z = l.z - nz / n * .35, r = l.r * .9; R ||= matriz(o.q, RB); let a = 0, b = 1.68; if (!esferaRigido(w, o, R, x, l.y, z, r) || esferaRigido(w, o, R, x, l.y + b, z, r)) return;
  for (let k = 0; k < 5; k++) { const h = (a + b) / 2; if (esferaRigido(w, o, R, x, l.y + h, z, r)) a = h; else b = h; } if (b > .1) { l.chao = false; escalar(w, l, l.y - l.r + b, b); }
}
function velocidadeN(a, b, nx, ny, nz, x, y, z) { const ax = x - a.x, ay = y - a.y, az = z - a.z, bx = x - b.x, by = y - b.y, bz = z - b.z; return (a.vx + a.wy * az - a.wz * ay - b.vx - b.wy * bz + b.wz * by) * nx + (a.vy + a.wz * ax - a.wx * az - b.vy - b.wz * bx + b.wx * bz) * ny + (a.vz + a.wx * ay - a.wy * ax - b.vz - b.wx * by + b.wy * bx) * nz; }
const giroDe = o => o.I ? null : o.tipo === 'lutador' ? o.giro3 : o.wx !== undefined && (o.wx || o.wy || o.wz) ? { x: o.wx, y: o.wy, z: o.wz } : null;
function rolar(o, rx, ry, rz, jx, jy, jz, gira) { const I = .4 * o.m * o.r * o.r, x = (ry * jz - rz * jy) / I, y = (rz * jx - rx * jz) / I, z = (rx * jy - ry * jx) / I; if (o.tipo === 'lutador') { if (!o.giro3 && gira && x * x + y * y + z * z > 1) o.giro3 = { x: 0, y: 0, z: 0 }; if (o.giro3) { o.giro3.x += x; o.giro3.y += y; o.giro3.z += z; } } else { o.wx = (o.wx || 0) + x; o.wy = (o.wy || 0) + y; o.wz = (o.wz || 0) + z; } }
function pisar(l, o, rx, ry, rz, p) { l.chao = true; l.ar = 0; if (l.vy < o.vy) l.vy = o.vy; l.sobreV = { x: (o.vx + (o.I ? o.wy * rz - o.wz * ry : 0)) * p, z: (o.vz + (o.I ? o.wx * ry - o.wy * rx : 0)) * p }; }

// ponto do mundo dentro do corpo b (matriz R)? normal saindo de b, em N
function dentro(w, b, R, x, y, z) {
  const dx = x - b.x, dy = y - b.y, dz = z - b.z, a = R[0] * dx + R[3] * dy + R[6] * dz, c = R[1] * dx + R[4] * dy + R[7] * dz, d = R[2] * dx + R[5] * dy + R[8] * dz; let n0 = 0, n1 = 0, n2 = 0;
  if (b.est) {
    const e = w.est.get(b.est); if (!e) return false; const X = (a + b.c[0]) / VOX, Y = (c + b.c[1]) / VOX, Z = (d + b.c[2]) / VOX; if (X < 0 || Y < 0 || Z < 0 || X >= e.nx || Y >= e.ny || Z >= e.nz) return false; const ix = X | 0, iy = Y | 0, iz = Z | 0;
    if (!e.mat[(iy * e.nz + iz) * e.nx + ix]) return false; if (sairDoBloco(e, ix, iy, iz, (X - ix) * VOX, (Y - iy) * VOX, (Z - iz) * VOX)) { n0 = S_.x; n1 = S_.y; n2 = S_.z; N.pen = S_.d; } else { const l = Math.hypot(a, c, d) || 1; n0 = a / l; n1 = c / l; n2 = d / l; N.pen = .2; }
  } else { const fx = b.h[0] - Math.abs(a), fy = b.h[1] - Math.abs(c), fz = b.h[2] - Math.abs(d); if (fx < 0 || fy < 0 || fz < 0) return false; if (fy <= fx && fy <= fz) { n1 = c < 0 ? -1 : 1; N.pen = fy; } else if (fx <= fz) { n0 = a < 0 ? -1 : 1; N.pen = fx; } else { n2 = d < 0 ? -1 : 1; N.pen = fz; } }
  N.nx = R[0] * n0 + R[1] * n1 + R[2] * n2; N.ny = R[3] * n0 + R[4] * n1 + R[5] * n2; N.nz = R[6] * n0 + R[7] * n1 + R[8] * n2; return true;
}
// Caixa reta que envolve o corpo agora. Calculada uma vez por instante de choques.
let caixas = new Map();
function caixaDe(b) {
  let c = caixas.get(b); if (c) return c; matriz(b.q, RA); c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let u, v, t, U, V, T2;
  if (b.est && b.dim) { const d = b.dim; u = d[0] - b.c[0]; v = d[1] - b.c[1]; t = d[2] - b.c[2]; U = d[3] - b.c[0]; V = d[4] - b.c[1]; T2 = d[5] - b.c[2]; } else { U = b.h[0]; V = b.h[1]; T2 = b.h[2]; u = -U; v = -V; t = -T2; }
  const mx = (u + U) / 2, my = (v + V) / 2, mz = (t + T2) / 2, hx = (U - u) / 2, hy = (V - v) / 2, hz = (T2 - t) / 2, p = [b.x, b.y, b.z];
  for (let k = 0; k < 3; k++) { const o = k * 3, m = p[k] + RA[o] * mx + RA[o + 1] * my + RA[o + 2] * mz, h = Math.abs(RA[o]) * hx + Math.abs(RA[o + 1]) * hy + Math.abs(RA[o + 2]) * hz + .05; c[k] = m - h; c[k + 3] = m + h; }
  caixas.set(b, c); return c;
}
function rigidoRigido(w, a, b) {
  const D = a.rb + b.rb; if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2 > D * D) return; const A = caixaDe(a), B = caixaDe(b); for (let k = 0; k < 3; k++) if (A[k] > B[k + 3] || B[k] > A[k + 3]) return;
  matriz(a.q, RA); matriz(b.q, RB); let n = 0;
  for (const [p, o, s, Rp, Ro, V] of [[a, b, 1, RA, RB, B], [b, a, -1, RB, RA, A]]) {
    const P = p.pts; for (let k = 0; k < P.length && n < 14; k += 3) {
      const x = p.x + Rp[0] * P[k] + Rp[1] * P[k + 1] + Rp[2] * P[k + 2], y = p.y + Rp[3] * P[k] + Rp[4] * P[k + 1] + Rp[5] * P[k + 2], z = p.z + Rp[6] * P[k] + Rp[7] * P[k + 1] + Rp[8] * P[k + 2]; if (x < V[0] || y < V[1] || z < V[2] || x > V[3] || y > V[4] || z > V[5]) continue;
      if (dentro(w, o, Ro, x, y, z)) { n++; if (!chocar(w, a, b, N.nx * s, N.ny * s, N.nz * s, N.pen, x, y, z, RA, RB)) return; }
    }
  }
}
const ordens = new WeakMap(), quietos = new Mapa(), acordados = [], vizinhos = []; let ini = new Float64Array(64), raioDe = new Float64Array(64); // rascunho, refeito a cada instante
const leveVez = (c, par) => ((c.fase || 0) & 1) !== par;
// Dois corpos próximos podem se encostar? Caco é leve: não bate em caco, e contra corpo grande, um instante sim, outro não.
function talvez(w, a, b, R, par, dt) {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z; if (dx > R || dx < -R || dz > R || dz < -R || dy > R + 2 || dy < -R - 2 || a.fim || b.fim || a.morto || b.morto) return;
  if (a.tipo === 'caco' ? b.I ? leveVez(a, par) : b.tipo === 'caco' : b.tipo === 'caco' && a.I && leveVez(b, par)) return; if (a.semChoque || b.semChoque || !mesmaCamada(a, b)) return;
  if (a.camada) noLugar(w, a, () => cruzar(w, a, b, dt)); else cruzar(w, a, b, dt);
}
const alcanceDe = (o, dt) => (o.rb || o.r) + Math.min((Math.abs(o.vx) + Math.abs(o.vz)) * dt * (o.ritmo || 0), 6);
// Quem se mexe é cruzado entre si, em ordem de x, e com quem está quieto pelo mapa. Dois quietos não se cruzam.
export function chocarTodos(w, dt) {
  caixas.clear(); const par = w.tick & 1, L = acordados; L.length = 0; quietos.limpar(); for (const l of w.lutadores) if (!l.morto) if (l.ritmo === 0) quietos.por(l); else L.push(l); for (const c of w.corpos) if (c.parado || c.ritmo === 0) quietos.por(c); else L.push(c);
  const n = L.length, ord = new Uint16Array(n); if (ini.length < n) { ini = new Float64Array(n * 2); raioDe = new Float64Array(n * 2); } for (let i = 0; i < n; i++) { const o = L[i]; raioDe[i] = alcanceDe(o, dt); ini[i] = o.x - raioDe[i]; ord[i] = i; }
  // parte da ordem do instante anterior, que quase não muda; o resultado é sempre a mesma ordem única
  const velha = ordens.get(w); if (velha?.length === n) ord.set(velha); for (let i = 1; i < n; i++) { const p = ord[i], v = ini[p]; let k = i - 1; while (k >= 0 && (ini[ord[k]] > v || ini[ord[k]] === v && ord[k] > p)) { ord[k + 1] = ord[k]; k--; } ord[k + 1] = p; } ordens.set(w, ord);
  for (let i = 0; i < n; i++) {
    const p = ord[i], a = L[p], R = raioDe[p], fim = a.x + R; if (a.fim) continue; for (let k = i + 1; k < n; k++) { const q = ord[k]; if (ini[q] > fim) break; talvez(w, a, L[q], R + raioDe[q], par, dt); }
    quietos.perto(a.x, a.z, R, vizinhos); for (let k = 0; k < vizinhos.length; k++) { const b = vizinhos[k]; talvez(w, a, b, R + (b.rb || b.r), par, dt); }
  }
  acordados.length = 0; quietos.limpar();
  for (const l of w.lutadores) if (!l.morto && l.ritmo !== 0) noLugar(w, l, () => { const g = alturaEm(w, l.x, l.z) + l.r; if (l.y < g) l.y = g; }); // coisa pesada apoiada em cima não enterra ninguém no piso
}
function cruzar(w, a, b, dt) { if (a.I && b.I) rigidoRigido(w, a, b); else if (a.I) esferaCorpo(w, b, a, dt); else if (b.I) esferaCorpo(w, a, b, dt); else esferas(w, a, b, dt); }
function esferas(w, a, b, dt) {
  const R = a.r + b.r, dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, d = Math.hypot(dx, dy, dz); if (d < R) { if (d < 1e-6) chocar(w, a, b, 1, 0, 0, R, a.x, a.y, a.z); else chocar(w, a, b, dx / d, dy / d, dz / d, R - d, b.x + dx / d * b.r, b.y + dy / d * b.r, b.z + dz / d * b.r); return; }
  // passou por dentro no meio do instante?
  const ux = (a.vx * a.ritmo - b.vx * b.ritmo) * dt, uy = (a.vy * a.ritmo - b.vy * b.ritmo) * dt, uz = (a.vz * a.ritmo - b.vz * b.ritmo) * dt, u2 = ux * ux + uy * uy + uz * uz; if (u2 < R * R * .5) return; const s = limitar((dx * ux + dy * uy + dz * uz) / u2, 0, 1), ex = dx - ux * s, ey = dy - uy * s, ez = dz - uz * s; if (ex * ex + ey * ey + ez * ez >= R * R) return;
  const q = Math.sqrt(R * R - (ex * ex + ey * ey + ez * ez)) / Math.sqrt(u2), t = Math.min(1, s + q), nx = (dx - ux * t) / R, ny = (dy - uy * t) / R, nz = (dz - uz * t) / R, va = { x: a.vx, y: a.vy, z: a.vz }, vb = { x: b.vx, y: b.vy, z: b.vz };
  if (chocar(w, a, b, nx, ny, nz, 0, b.x + nx * b.r, b.y + ny * b.r, b.z + nz * b.r)) { const k = t * dt; a.x -= va.x * a.ritmo * k; a.y -= va.y * a.ritmo * k; a.z -= va.z * a.ritmo * k; b.x -= vb.x * b.ritmo * k; b.y -= vb.y * b.ritmo * k; b.z -= vb.z * b.ritmo * k; }
}
function esferaCorpo(w, f, b, dt) {
  if (f.tipo === 'caco' && f.vx * f.vx + f.vz * f.vz + f.vy * f.vy < 1 && b.parado) { if (!f.parado) f.toque = f.toque || false; }
  const ux = (f.vx * f.ritmo - b.vx * b.ritmo) * dt, uy = (f.vy * f.ritmo - b.vy * b.ritmo) * dt, uz = (f.vz * f.ritmo - b.vz * b.ritmo) * dt, u = Math.hypot(ux, uy, uz), n = Math.min(8, Math.ceil(u / .4)) || 1; if (Math.hypot(f.x - b.x, f.y - b.y, f.z - b.z) > b.rb + f.r + u) return; matriz(b.q, RB);
  for (let i = n; i > 0; i--) { const k = (i - 1) / n; if (!esferaRigido(w, b, RB, f.x - ux * k, f.y - uy * k, f.z - uz * k, f.r)) continue; const nx = Q.nx, ny = Q.ny, nz = Q.nz, pen = Q.pen; if (k > 0) { f.x -= ux * k; f.y -= uy * k; f.z -= uz * k; } chocar(w, f, b, nx, ny, nz, pen, f.x - nx * (f.r - pen), f.y - ny * (f.r - pen), f.z - nz * (f.r - pen), RA, RB); if (f.ritmo !== 0 && !f.fim) { matriz(b.q, RB); if (esferaRigido(w, b, RB, f.x, f.y, f.z, f.r) && Q.pen > .02) { f.x += Q.nx * Q.pen; f.y += Q.ny * Q.pen; f.z += Q.nz * Q.pen; } } return; }
}

