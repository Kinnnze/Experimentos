// Tiros: cada um varre o caminho inteiro do instante, perde energia no que atravessa e para quando ela acaba.
import { G, VOX, limitar } from './base.js';
import { leis, podeTocar, mesmaCamada } from './leis.js';
import { MAT, M } from './materiais.js';
import { raio, aqui, noLugar, lugarDe } from './voxel.js';
import { fato, novoId } from './mundo.js';
import { ferir, empurrarEm, esferaRigido, matriz, RB, Q } from './fisicaBase.js';
import { baterBloco, baterProp, bloquear, girarLutador, lancar, medidasProp, propsPerto, blocosPerto, naGrade, explodir, pessoa } from './fisicaQuebra.js';

/* t: { tipo, x,y,z, vx,vy,vz, r, m, vida (s), leve (fração da gravidade), deStand, camada, wx,wy,wz (giro, rad/s),
   explode: J ao bater, fura: J que gasta para atravessar uma pessoa, dano: vida tirada direto em vez de por energia, d: dados do poder } */
export function atirar(w, dono, t) {
  const l = typeof dono === 'object' && dono ? dono : w.lutadores.find(q => q.id === dono);
  const o = { id: novoId(w, 't'), tipo: 'bala', dono: pessoa(dono), vx: 0, vy: 0, vz: 0, r: .03, m: .01, vida: 3, leve: 1, idade: 0, ritmo: 1, wx: 0, wy: 0, wz: 0, furou: [], ...t };
  if (l?.camada !== undefined && o.camada === undefined) o.camada = l.camada; if (o.camada === undefined && aqui()) o.camada = aqui().id; o.origem ??= { x: o.x, y: o.y, z: o.z }; w.tiros.push(o);
  fato(w, 'tiro', { x: o.x, y: o.y, z: o.z, tipo: o.tipo, dono: o.dono, id: o.id, vx: o.vx, vy: o.vy, vz: o.vz, ...(o.deStand ? { deStand: true } : {}) }); return o;
}
const energia = t => { const k = t.ritmo || 1; return .5 * t.m * (t.vx * t.vx + t.vy * t.vy + t.vz * t.vz) * k * k; };
const giroJ = t => .5 * .4 * t.m * t.r * t.r * ((t.wx || 0) ** 2 + (t.wy || 0) ** 2 + (t.wz || 0) ** 2);
// Encontro com lutador, Stand (l.s) ou corpo. c = { x,y,z, nx,ny,nz } opcional. Devolve a energia que sobra no tiro (0: parou), ou −1 se não se tocam.
export function acertar(w, t, a, c = {}) {
  const v = Math.hypot(t.vx, t.vy, t.vz) || 1e-6, dx = t.vx / v, dy = t.vy / v, dz = t.vz / v, E0 = energia(t), Eg = giroJ(t), stand = a.tipo === 'stand', gente = a.tipo === 'lutador';
  c = { x: t.x, y: t.y, z: t.z, nx: dx, ny: dy, nz: dz, vrel: v * (t.ritmo || 1), tipo: t.tipo, ...c, E: E0 + Eg }; if (!podeTocar(w, t, a, c)) return -1;
  const total = c.E, fica = Math.min(total, t.fura ?? (t.r < .1 ? 2500 : Infinity)), resta = total - fica, k = Math.sqrt(resta / Math.max(1e-6, total)), p = t.m * v * (1 - k), tipo = t.tipo;
  const l = stand ? w.lutadores.find(q => q.id === a.dono) : a, d = { autor: t.dono, tipo, x: c.x, y: c.y, z: c.z, origem: t.origem, tiro: t.id };
  if (stand || gente) {
    const passa = bloquear(w, l, fica, dx, dz) / Math.max(1e-6, fica); lancar(w, a, dx * p, dy * p, dz * p);
    if (gente && Eg > 0) { const I = .4 * a.m * a.r * a.r, L = .4 * t.m * t.r * t.r / I * passa; girarLutador(a, { x: t.wx * L, y: t.wy * L, z: t.wz * L }); }
    if (t.dano !== undefined) d.dano = t.dano * passa * (stand ? .7 : 1); else d.E = fica * passa * (stand ? .7 : 1); ferir(w, l, d);
  } else {
    if (a.I) empurrarEm(w, a, dx * p, dy * p, dz * p, c.x, c.y, c.z); else lancar(w, a, dx * p, dy * p, dz * p); a.autor = t.dono ?? a.autor; if (a.tipo === 'carro') a.casco += fica;
    if (a.est) { const e = w.est.get(a.est), b = blocosPerto(e, ...naGrade(a, c.x + dx * .1, c.y + dy * .1, c.z + dz * .1), .6)[0]; if (b) baterBloco(w, e, b[1], fica, { autor: t.dono, vx: dx * 4, vy: dy * 4 + 1, vz: dz * 4 }); }
  }
  fato(w, 'acertou', { x: c.x, y: c.y, z: c.z, alvo: l.id, dono: t.dono, tiro: t.id, tipo, E: fica, stand, ...(t.deStand ? { deStand: true } : {}) });
  t.vx *= k; t.vy *= k; t.vz *= k; return resta;
}
// Primeira vez que o segmento p + d·s (0 ≤ s ≤ L) entra na esfera; −1 se não entra.
export function entrada(px, py, pz, dx, dy, dz, L, x, y, z, R) {
  const ex = px - x, ey = py - y, ez = pz - z, b = ex * dx + ey * dy + ez * dz, c = ex * ex + ey * ey + ez * ez - R * R; if (c <= 0) return 0; if (b >= 0) return -1; const q = b * b - c; if (q < 0) return -1; const s = -b - Math.sqrt(q); return s <= L ? s : -1;
}
const FURA = { [M.vidro]: .15, [M.madeira]: .5, [M.tecido]: .1, [M.telha]: .8 }; // fração do bloquinho que um projétil fino precisa vencer
function andar(w, t, dx, dy, dz) {
  let L = Math.hypot(dx, dy, dz); if (L < 1e-9) return true; dx /= L; dy /= L; dz /= L; const pula = [];
  for (let volta = 0; volta < 10 && L > 1e-6; volta++) {
    const b = raio(w, t.x, t.y, t.z, dx, dy, dz, L + t.r); let s = b ? Math.min(L, Math.max(0, b.d - t.r)) : L, alvo = null, prop = -1, py = 0;
    for (const l of w.lutadores) {
      if (l.morto || !mesmaCamada(t, l) || l.id === t.dono) continue;
      if (!pula.includes(l) && !t.furou?.includes(l.id)) { const q = entrada(t.x, t.y, t.z, dx, dy, dz, L, l.x, l.y, l.z, l.r + t.r); if (q >= 0 && q <= s) { s = q; alvo = l; prop = -1; } }
      const S = l.s; if (S && S.fora > .5 && (t.deStand || S.pose === 'proteger') && !pula.includes(S) && !t.furou?.includes(l.id + 's')) { const q = entrada(t.x, t.y, t.z, dx, dy, dz, L, S.x, S.y, S.z, S.r + t.r); if (q >= 0 && q < s) { S.tipo = 'stand'; S.dono = l.id; s = q; alvo = S; prop = -1; } }
    }
    for (const c of w.corpos) {
      if (pula.includes(c) || t.furou?.includes(c.id) || !mesmaCamada(t, c) || c.tipo === 'caco') continue; const R = c.rb || c.r, q0 = entrada(t.x, t.y, t.z, dx, dy, dz, L, c.x, c.y, c.z, R + t.r); if (q0 < 0 || q0 > s) continue;
      if (!c.I) { s = q0; alvo = c; prop = -1; continue; }
      matriz(c.q, RB); for (let q = q0; q < Math.min(s, q0 + 2 * R); q += .2) if (esferaRigido(w, c, RB, t.x + dx * q, t.y + dy * q, t.z + dz * q, Math.max(.05, t.r))) { s = q; alvo = c; prop = -1; break; }
    }
    propsPerto(w, t.x + dx * L / 2, t.z + dz * L / 2, L / 2 + 1, (p, i) => { const m = medidasProp(p), q = entrada(t.x, 0, t.z, dx, 0, dz, L, p.x, 0, p.z, m.r + t.r); const y = t.y + dy * q; if (q >= 0 && q < s && y > p.y && y < p.y + m.h && !pula.includes(p)) { s = q; prop = i; alvo = null; py = y; } });
    t.x += dx * s; t.y += dy * s; t.z += dz * s; L -= s;
    if (alvo) {
      const R = acertar(w, t, alvo); if (R < 0) { pula.push(alvo); continue; } if (t.explode || R < 1) return parar(w, t, alvo.tipo === 'stand' ? alvo.dono : alvo.id, 0);
      (t.furou ||= []).push(alvo.tipo === 'stand' ? alvo.dono + 's' : alvo.id); continue;
    }
    if (prop >= 0) { const E = energia(t), r = baterProp(w, prop, E, dx, .1, dz, py, t.dono); if (t.explode || r < 1) return parar(w, t, null, 0); const k = Math.sqrt(r / E); t.vx *= k; t.vy *= k; t.vz *= k; continue; }
    if (!b) return true;
    // cenário
    const E = energia(t), nv = -(dx * b.nx + dy * b.ny + dz * b.nz), m = b.chao ? M.terra : b.e.mat[b.i] & 15, duro = m === M.aco || m === M.concreto || m === M.marmore;
    if (t.explode) return parar(w, t, null, m);
    if (duro && nv > 0 && nv < .35 && t.r < .1 && E > 5) { // raspou em algo duro: desvia e segue
      const v = Math.hypot(t.vx, t.vy, t.vz), k = .75; dx += 2 * nv * b.nx; dy += 2 * nv * b.ny; dz += 2 * nv * b.nz; t.vx = dx * v * k; t.vy = dy * v * k; t.vz = dz * v * k; L *= k; t.x += b.nx * .01; t.y += b.ny * .01; t.z += b.nz * .01;
      baterBloco(w, b.e, b.i, E * nv * .4, { autor: t.dono }); fato(w, 'ricochete', { x: b.x, y: b.y, z: b.z, mat: m, tiro: t.id, tipo: t.tipo }); continue;
    }
    if (b.chao) return parar(w, t, null, m);
    const area = limitar(t.r * t.r / .04, .08, 1), A = MAT[m].aguenta, fino = area < 1 ? (FURA[m] ?? 2.5) * area * 4 : 1, custo = Math.min(A, A * fino), sai = saida(t, b, dx, dy, dz);
    if (m === M.vidro && E > 8 || m === M.tecido) baterBloco(w, b.e, b.i, A, { autor: t.dono, vx: dx * 5, vy: 1, vz: dz * 5 }); else baterBloco(w, b.e, b.i, Math.min(E, custo) * (area < 1 ? .5 : 1), { autor: t.dono, vx: dx * 5, vy: dy * 5 + 1, vz: dz * 5 });
    if (E <= custo) return parar(w, t, null, m); const k = Math.sqrt((E - custo) / E); t.vx *= k; t.vy *= k; t.vz *= k; fato(w, 'furou', { x: b.x, y: b.y, z: b.z, mat: m, tiro: t.id });
    const anda = Math.min(sai + t.r + .01, L); t.x += dx * anda; t.y += dy * anda; t.z += dz * anda; L -= anda;
  }
  return true;
}
// Quanto falta para sair do bloquinho batido.
function saida(t, b, dx, dy, dz) { const e = b.e, X = e.x + b.i % e.nx * VOX, Y = e.y + (b.i / (e.nx * e.nz) | 0) * VOX, Z = e.z + (b.i / e.nx | 0) % e.nz * VOX, f = (p, d, a) => d > 1e-9 ? (a + VOX - p) / d : d < -1e-9 ? (a - p) / d : Infinity; return Math.max(0, Math.min(f(t.x, dx, X), f(t.y, dy, Y), f(t.z, dz, Z))); }
function parar(w, t, alvo, mat) { fato(w, 'cravou', { x: t.x, y: t.y, z: t.z, tiro: t.id, tipo: t.tipo, dono: t.dono, alvo, mat, vx: t.vx, vy: t.vy, vz: t.vz, ...(t.deStand ? { deStand: true } : {}) }); if (t.explode) explodir(w, t.x - t.vx * 1e-3, t.y, t.z - t.vz * 1e-3, t.explode, { autor: t.dono, tipo: t.tipo, camada: t.camada || 0, stand: t.deStand }); return false; }
export function moverTiros(w, dt) {
  for (const t of w.tiros.slice()) {
    const h = dt * t.ritmo; if (!h || !w.tiros.includes(t)) continue; const a = { x: 0, y: -G * (t.leve ?? 1), z: 0 }; for (const f of leis.forca) f(w, t, a);
    t.vx += a.x * h; t.vy += a.y * h; t.vz += a.z * h; t.idade = (t.idade || 0) + h; t.vida -= h; let segue = t.vida > 0;
    // onde alguma lei dobra o espaço, o caminho é feito em passos curtos para ela agir ao longo dele
    const n = leis.espaco.length ? limitar(Math.ceil(Math.hypot(t.vx, t.vy, t.vz) * h), 1, 24) : 1;
    for (let i = 0; i < n && segue; i++) { const d = { x: t.vx * h / n, y: t.vy * h / n, z: t.vz * h / n }; segue = noLugar(w, t, () => { for (const f of leis.espaco) f(w, t, d); return andar(w, t, d.x, d.y, d.z); }); }
    if (!segue || t.y > 600 || !lugarDe(w, t) && (t.x < 0 || t.z < 0 || t.x > w.lado || t.z > w.lado)) { const i = w.tiros.indexOf(t); if (i >= 0) w.tiros.splice(i, 1); }
  }
}
