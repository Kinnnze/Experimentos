// Entrada da física. Aqui: as bolinhas andando, pulando, subindo degraus e batendo. O resto fica em fisicaBase (dano, corpos),
// fisicaQuebra (blocos, explosão, golpe, apagar), fisicaCorpos (rígidos e choques), fisicaTiros e desabar.
import { DT, G, VOX, RAIO, VIDA, TAU, limitar, girarPara } from './base.js';
import { leis, podeTocar } from './leis.js';
import { MAT } from './materiais.js';
import { alturaEm, superficieEm, SUP, aqui, noLugar } from './voxel.js';
import { fato, sistemas } from './mundo.js';
import { ferir, culpado, esferaGrade, Q } from './fisicaBase.js';
import { baterBloco, baterProp, propsPerto, medidasProp } from './fisicaQuebra.js';
import { ests, juntarEsts, moverCorpos, chocarTodos, naAgua, nivelAgua } from './fisicaCorpos.js';
import { moverTiros } from './fisicaTiros.js';
import { passoDesabar } from './desabar.js';

export const ANDAR = 5, CORRER = 9, PULO = 1.3; // m/s, m/s, m
const V_PULO = Math.sqrt(2 * G * PULO) + G * DT / 2, DEGRAU = .55;
const ADER = { [SUP.grama]: 1, [SUP.areia]: .75, [SUP.terra]: .9, [SUP.cratera]: .85 };
const livre = (x, y, z, r) => { for (const e of ests) if (esferaGrade(e, x - e.x, y - e.y, z - e.z, r)) return false; return true; };

/* Campos da física num lutador: chao; ar (s fora do chão); giro3; sobreV (velocidade do que está pisando);
   agil (multiplica a velocidade, padrão 1); baixo {x,y,z} (para onde a gravidade dele aponta, se um poder mudou); leve (fração da gravidade, padrão 1); semChao: true ignora comandos e chão não prende. */
function moverLutador(w, l, h) {
  const c = l.cmd, solto = !(l.tonto > 0), agua = naAgua(w, l), a = { x: 0, y: -G * (l.leve ?? 1), z: 0 }; for (const f of leis.forca) f(w, l, a);
  // vontade
  let mx = solto ? c.mx || 0 : 0, mz = solto ? c.mz || 0 : 0; const mm = Math.hypot(mx, mz); if (mm > 1) { mx /= mm; mz /= mm; } const anda = mm > .05;
  const bx = l.chao && l.sobreV ? l.sobreV.x : 0, bz = l.chao && l.sobreV ? l.sobreV.z : 0, sup = superficieEm(w, l.x, l.z), ader = l.chao ? ADER[sup] ?? 1 : 1;
  let vmax = (c.corre ? CORRER : ANDAR) * (l.agil ?? 1) * (.6 + .4 * ader) * (agua ? .45 : 1); if (anda && l.chao) { const s = alturaEm(w, l.x + mx * .4, l.z + mz * .4) - alturaEm(w, l.x, l.z); if (s > .02 && l.y - l.r < alturaEm(w, l.x, l.z) + .05) vmax /= 1 + s * 1.2; }
  const tx = mx * vmax + bx, tz = mz * vmax + bz, dx = tx - l.vx, dz = tz - l.vz, dv = Math.hypot(dx, dz), veloz = Math.hypot(l.vx - bx, l.vz - bz) > vmax * 1.12 + .3;
  if (dv > 1e-4) { // pernas têm força limitada; rápido demais, só escorrega; no ar, só corrige um pouco
    let ac = l.chao ? solto ? (veloz ? 24 : 58) * ader : 7 * ader : agua ? 14 : solto && anda ? (veloz ? 7 : 15) : 0; const k = Math.min(1, ac * h / dv); l.vx += dx * k; l.vz += dz * k;
  }
  // pulo: vale até 0,1 s depois de sair do chão; segurado, repete depois de tocar o chão
  l.ar = (l.ar || 0) + h; l.pes = l.chao ? (l.pes || 0) + h : 0; if (!c.pulo) l.pulou = false;
  if (solto && c.pulo && l.ar < .1 && (!l.pulou || l.pes > .25)) { const p = V_PULO * Math.sqrt(l.agil ?? 1), b = l.baixo; if (b) { l.vx -= b.x * p; l.vy -= b.y * p; l.vz -= b.z * p; } else l.vy = Math.max(l.vy, 0) + p; l.chao = false; l.ar = 1; l.pulou = true; l.pes = 0; fato(w, 'pulou', { x: l.x, y: l.y - l.r, z: l.z, quem: l.id }); }
  if (agua) { const alvo = solto && c.pulo ? 2.4 : l.y < nivelAgua(w) - .1 ? -.5 : -.2; l.vy += (alvo - l.vy) * Math.min(1, 5 * h); if (!l.molhado) { l.molhado = true; fato(w, 'mergulhou', { x: l.x, y: nivelAgua(w), z: l.z, quem: l.id }); } a.y += G * (l.leve ?? 1); } else l.molhado = false;
  l.vx += a.x * h; l.vy += a.y * h; l.vz += a.z * h; if (l.vy < -90) l.vy = -90;
  // para onde olha
  if (solto) { const m = c.mira; const alvo = m ? Math.atan2(m.x - l.x, m.z - l.z) : anda ? Math.atan2(mx, mz) : null; if (alvo !== null) l.olhar = girarPara(l.olhar, alvo, Math.min(1, (m ? 22 : 12) * h)); if (m) l.mira = Math.atan2(m.y - l.y, Math.hypot(m.x - l.x, m.z - l.z)); }
  if (l.giro3) { const g = l.giro3, k = Math.max(0, 1 - (l.chao ? 3 : .4) * h); g.x *= k; g.y *= k; g.z *= k; if (g.x * g.x + g.y * g.y + g.z * g.z < .01) l.giro3 = null; }

  const eraChao = l.chao, v = Math.hypot(l.vx, l.vy, l.vz), n = limitar(Math.ceil(v * h / .3), 1, 24), q = h / n; juntarEsts(w, l.x, l.y, l.z, l.r + v * h + .7); let chao = false, dano = 0, queda = 0, blocoChao = false; const folga = solto ? 9.6 : 4;
  for (let s = 0; s < n; s++) {
    const d = { x: l.vx * q, y: l.vy * q, z: l.vz * q }; for (const f of leis.espaco) f(w, l, d); l.x += d.x; l.y += d.y; l.z += d.z; let sobe = false;
    if (ests.length) for (let k = 0; k < 6; k++) {
      // o contato mais fundo entre todas as construções próximas
      let e = null, pen = 0, nx = 0, ny = 0, nz = 0, i = 0; for (const o of ests) if (esferaGrade(o, l.x - o.x, l.y - o.y, l.z - o.z, l.r) && Q.pen > pen) { e = o; pen = Q.pen; nx = Q.nx; ny = Q.ny; nz = Q.nz; i = Q.i; } if (!e) break;
      const vn = l.vx * nx + l.vy * ny + l.vz * nz, vi = -vn, m = e.mat[i] & 15, A = MAT[m].aguenta * (1 - (e.dano ? e.dano[i] / 255 : 0));
      if (vi > 3) { // bate: o corpo amortece até onde dá, o resto vai para o bloquinho e para a pessoa
        const E = MAT[m].aguenta < 100 ? .5 * l.m * vi * vi * .15 : .5 * l.m * Math.max(0, vi - folga) ** 2;
        if (E > A) { const u = Math.sqrt(Math.max(0, vi * vi - 2 * A / l.m)); baterBloco(w, e, i, A + 1, { autor: culpado(w, l) ?? l.id, vx: l.vx * .5, vy: l.vy * .3 + 1, vz: l.vz * .5 }); l.vx += nx * (vi - u); l.vy += ny * (vi - u); l.vz += nz * (vi - u); if (A > 100) dano += A; continue; }
        if (E > 60) { baterBloco(w, e, i, E, { autor: l.id }); if (ny > .6) queda += E; else dano += E; }
      }
      if (ny < .7) { // parede: dá para subir?
        const rumo = mx * -nx + mz * -nz, S = e.nx * e.nz; let t = i; while (t + S < e.mat.length && e.mat[t + S]) t += S; const topo = e.y + ((t / S | 0) + 1) * VOX, alto = topo - (l.y - l.r), max = DEGRAU + (Math.hypot(l.vx, l.vz) > 6 ? .2 : 0);
        if (solto && rumo > .25 && alto > .01 && alto < 1.35 && ny > -.2) {
          const px = l.x - nx * .35, pz = l.z - nz * .35;
          if (alto <= max && (eraChao || l.ar < .15 || agua) && livre(px, topo + l.r + .02, pz, l.r * .9) && livre(l.x + nx * pen, l.y + .12, l.z + nz * pen, l.r - .02)) { if (!sobe) { l.y += Math.min(alto + .01, 7.5 * q); sobe = true; } if (l.vy < 0) l.vy = 0; l.x += nx * pen; l.z += nz * pen; l.y += Math.max(0, ny * pen); chao = true; blocoChao = true; const w0 = l.vx * nx + l.vz * nz; if (w0 < -3) { l.vx -= (w0 + 3) * nx; l.vz -= (w0 + 3) * nz; } continue; }
          if (alto > max && !eraChao && l.vy < 3.2 && l.vy > -7 && livre(px, topo + l.r + .02, pz, l.r * .9)) { const u = Math.min(5.2, Math.sqrt(2 * G * (alto + .12))); if (l.vy < u) { if (!(l.escalou > w.t)) fato(w, 'escalou', { x: l.x, y: topo, z: l.z, quem: l.id }); l.escalou = w.t + .6; l.vy = u; } }
        }
      }
      l.x += nx * pen; l.y += ny * pen; l.z += nz * pen; if (vn < 0) { const k = 1 + (vi > folga ? .15 : 0); l.vx -= vn * nx * k; l.vy -= vn * ny * k; l.vz -= vn * nz * k; } if (l.baixo ? nx * l.baixo.x + ny * l.baixo.y + nz * l.baixo.z < -.6 : ny > .6) { chao = true; blocoChao = true; }
    }
    const g = alturaEm(w, l.x, l.z) + l.r; // chão; descendo rampa, continua colado
    if (l.y <= g || eraChao && !blocoChao && l.vy <= 0 && l.y - g < .16 && l.ar < .1 && !agua) { if (l.vy < -folga) queda += .5 * l.m * (l.vy + folga) ** 2; l.y = g; if (l.vy < 0) l.vy = 0; chao = true; }
  }
  propsPerto(w, l.x, l.z, l.r, (p, i) => { // tronco, poste, hidrante
    const m = medidasProp(p); if (l.y - l.r > p.y + m.h - .05 || l.y + l.r < p.y) return; const ex = l.x - p.x, ez = l.z - p.z, d = Math.hypot(ex, ez), R = l.r + m.r; if (d >= R) return; const nx = d > 1e-5 ? ex / d : 1, nz = d > 1e-5 ? ez / d : 0, vi = -(l.vx * nx + l.vz * nz), E = .5 * l.m * Math.max(0, vi - (m.E < 450 ? 4 : folga)) ** 2;
    if (l.y - l.r > p.y + m.h - .3 && l.vy <= 0) { l.y = p.y + m.h + l.r; l.vy = 0; chao = true; return; }
    if (vi > 0 && E > m.E) { baterProp(w, i, E, -nx, .1, -nz, l.y, l.id); const u = Math.sqrt(Math.max(0, vi * vi - 2 * m.E / l.m)); l.vx += nx * (vi - u); l.vz += nz * (vi - u); dano += m.E; return; }
    l.x += nx * (R - d); l.z += nz * (R - d); if (vi > 0) { l.vx += nx * vi; l.vz += nz * vi; dano += E; }
  });
  if (!aqui()) { l.x = limitar(l.x, l.r, w.lado - l.r); l.z = limitar(l.z, l.r, w.lado - l.r); } if (chao) { if (l.ar > .35 && !eraChao) fato(w, 'pousou', { x: l.x, y: l.y - l.r, z: l.z, quem: l.id, E: queda }); l.ar = 0; } else l.sobreV = null; l.chao = chao;
  if (queda > LIM) ferir(w, l, { E: queda, autor: culpado(w, l), tipo: 'queda', x: l.x, y: l.y - l.r, z: l.z }); if (dano > LIM && !l.morto) ferir(w, l, { E: dano * .5, autor: culpado(w, l), tipo: 'batida', x: l.x, y: l.y, z: l.z });
}
const LIM = 200;
export function moverTudo(w, dt) {
  for (const l of w.lutadores.slice()) {
    if (l.morto) continue; const h = dt * l.ritmo; if (!h) continue; if (!sistemas.agir && l.tonto > 0) l.tonto = Math.max(0, l.tonto - h);
    if (l.guardado) { const g = l.guardado; l.guardado = null; for (const d of g) ferir(w, l, d); if (l.morto) continue; }
    const n = limitar(Math.ceil(l.ritmo - .01), 1, 12); for (let i = 0; i < n && !l.morto; i++) noLugar(w, l, () => moverLutador(w, l, h / n));
  }
  moverCorpos(w, dt); chocarTodos(w, dt); moverTiros(w, dt); passoDesabar(w);
}
export { podeTocar, VIDA, DT, RAIO, TAU };
export { LIMIAR, POR_J, ferir, morrer, empurrar, empurrarEm, acordar, criarCorpo, tirarCorpo, criarCaixa, criarCarro, criarCaco, culpado, qGiro, matriz, TANQUE } from './fisicaBase.js';
export { baterBloco, quebrarLista, blocosPerto, anunciar, corpoDaGrade, naGrade, explodir, socar, apagarEsfera, cratera, derrubarProp, baterProp, propsPerto, medidasProp, PROPS, noMundo, lancar, bloquear, girarLutador } from './fisicaQuebra.js';
export { atirar, acertar } from './fisicaTiros.js';
export { chocar, naAgua, nivelAgua } from './fisicaCorpos.js';
export { medir, ensaiar } from './desabar.js';
