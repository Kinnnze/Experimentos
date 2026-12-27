// Entrada da física. Aqui: as bolinhas andando, pulando, subindo degraus e batendo. O resto fica em fisicaBase (dano, corpos),
// fisicaQuebra (blocos, explosão, golpe, apagar), fisicaCorpos (rígidos e choques), fisicaTiros e desabar.
import { DT, G, VOX, RAIO, VIDA, TAU, limitar, girarPara } from './base.js';
import { leis, podeTocar } from './leis.js';
import { MAT } from './materiais.js';
import { alturaEm, superficieEm, solidoEm, SUP, aqui, noLugar } from './voxel.js';
import { fato, sistemas } from './mundo.js';
import { ferir, culpado, esferaGrade, Q } from './fisicaBase.js';
import { baterBloco, baterProp, propsPerto, medidasProp } from './fisicaQuebra.js';
import { ests, juntarEsts, moverCorpos, chocarTodos, naAgua, nivelAgua, escalar } from './fisicaCorpos.js';
import { moverTiros } from './fisicaTiros.js';
import { passoDesabar } from './desabar.js';

export const ANDAR = 5, CORRER = 9, PULO = 1.3; // m/s, m/s, m
const DEGRAU = .55, ESCALA = 1.5; // m: sobe andando; sobe sozinho com um impulso, quando empurra contra
// Peso do próprio pulo: sobe firme, cai um pouco mais depressa, e soltar o botão encurta. Só enquanto cai devagar: queda longa é a de sempre.
const SOBE = 1.15, SOLTA = 2.1, CAI = 1.5, V_PULO = Math.sqrt(2 * G * SOBE * PULO) + G * SOBE * DT / 2;
const PERNA = { sai: 66, para: 78, firma: 58, vira: 100, contra: 40, escorrega: 24, tonto: 7, ar: 32, arRapido: 14, sobe: 50, agua: 14 }; // m/s² que as pernas dão em cada caso
const ADIANTA = .14, BEIRA = .15; // s: aperto guardado antes de tocar o chão; pulo ainda aceito depois da beirada
export const ESQUIVA = { v: 11.5, max: 16, dura: .26, recarga: 2.6 }; // m/s; m/s que o impulso muda no máximo; s; s
const ADER = { [SUP.grama]: 1, [SUP.areia]: .75, [SUP.terra]: .9, [SUP.cratera]: .85 };
const livre = (x, y, z, r) => { for (const e of ests) if (esferaGrade(e, x - e.x, y - e.y, z - e.z, r)) return false; return true; };

// Um poder já está levando o corpo (rolar, passo, patins, arranque): a esquiva não soma por cima.
const levado = l => { const d = l.stand?.d; return !!d && (d.rola > 0 || !!d.passo || d.patins > 0 || d.passa > 0); };
// Falta menos de `t` segundos para tocar em algo embaixo?
const rente = (w, l, t) => { const pe = l.y - l.r + Math.min(0, l.vy) * t - .12, q = l.r * .6; if (l.vy > 1) return false; if (pe <= alturaEm(w, l.x, l.z)) return true; for (let y = l.y - l.r - .05; y > pe - .2; y -= .2) for (const [a, b] of [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]]) if (solidoEm(w, l.x + a, Math.max(y, pe), l.z + b)) return true; return false; };
// Empurrando de frente contra algo estreito ou perto da quina: o corpo rola para o lado livre em vez de parar.
function contornar(l, tx, tz, v, q) { const a = l.vx * tx + l.vz * tz; if (a < v) { const k = (v - a) * Math.min(1, 30 * q); l.vx += tx * k; l.vz += tz * k; } }

/* Campos da física num lutador: chao; salto (no ar por um pulo próprio); pediu (s que o aperto do pulo ainda vale); esquiva (s que faltam para poder de novo); esq (s que restam do impulso); ar (s fora do chão); giro3; sobreV (velocidade do que está pisando);
   agil (multiplica a velocidade, padrão 1); baixo {x,y,z} (para onde a gravidade dele aponta, se um poder mudou); leve (fração da gravidade, padrão 1); semChao: true ignora comandos e chão não prende. */
// Os campos nascem juntos e na mesma ordem: objetos de forma igual custam menos de ler.
const NASCE = { ar: 0, pes: 0, pulou: false, preme: false, pediu: 0, salto: false, esquiva: 0, esq: 0, andou: 0, topo: null, escalou: 0, sobreV: null, molhado: false, giro3: null };
function moverLutador(w, l, h) {
  if (l.andou === undefined) for (const k in NASCE) l[k] ??= NASCE[k];
  const c = l.cmd, solto = !(l.tonto > 0), agua = naAgua(w, l), a = { x: 0, y: -G * (l.leve ?? 1), z: 0 }; for (const f of leis.forca) f(w, l, a);
  // vontade
  let mx = solto ? c.mx || 0 : 0, mz = solto ? c.mz || 0 : 0; const mm = Math.hypot(mx, mz); if (mm > 1) { mx /= mm; mz /= mm; } const anda = mm > .05;
  const bx = l.chao && l.sobreV ? l.sobreV.x : 0, bz = l.chao && l.sobreV ? l.sobreV.z : 0, sup = superficieEm(w, l.x, l.z), ader = l.chao ? ADER[sup] ?? 1 : 1;
  const pleno = (.6 + .4 * ader) * (l.agil ?? 1) * (agua ? .45 : 1); let vmax = (c.corre ? CORRER : ANDAR) * pleno; if (anda && l.chao) { const s = alturaEm(w, l.x + mx * .4, l.z + mz * .4) - alturaEm(w, l.x, l.z); if (Math.abs(s) > .02 && l.y - l.r < alturaEm(w, l.x, l.z) + .05) vmax *= s > 0 ? 1 / (1 + s * 1.2) : 1 + Math.min(.18, -s * 1.5); } // morro acima custa, morro abaixo embala de leve
  const tx = mx * vmax + bx, tz = mz * vmax + bz, dx = tx - l.vx, dz = tz - l.vz, dv = Math.hypot(dx, dz), ux = l.vx - bx, uz = l.vz - bz, vh = Math.hypot(ux, uz), veloz = vh > Math.max(vmax, CORRER * pleno) * 1.12 + .3 || l.stand?.d?.rola > 0, volta = anda && ux * mx + uz * mz < vh * .3; // volta: o dedo pede outro rumo
  l.andou = anda ? .3 : Math.max(0, (l.andou || 0) - h); const minha = anda || l.andou > 0; // parar a própria corrida é rápido; quem está parado e leva um empurrão escorrega
  if (dv > 1e-4) { // pernas têm força limitada; rápido demais, só escorrega; no ar, corrige menos
    const P = PERNA, ac = l.chao ? !solto ? P.tonto * ader : (veloz ? volta ? P.contra : P.escorrega : !anda ? minha ? P.para : vh > ANDAR * 1.18 ? P.escorrega : P.firma : volta ? P.vira : P.sai) * ader : agua ? P.agua : !solto || !anda || l.esq > 0 ? 0 : l.escalou > w.t ? P.sobe : veloz ? P.arRapido : P.ar;
    const k = Math.min(1, ac * h / dv); l.vx += dx * k; l.vz += dz * k;
  }
  // pulo: o aperto vale um instante antes do chão e um instante depois da beirada; segurado, repete depois de tocar o chão. No ar, outro aperto é a esquiva
  l.ar = (l.ar || 0) + h; l.pes = l.chao ? (l.pes || 0) + h : 0; if (l.esquiva > 0) l.esquiva = Math.max(0, l.esquiva - h); if (l.esq > 0) l.esq = Math.max(0, l.esq - h); if (l.pediu > 0) l.pediu -= h;
  const aperta = c.pulo && !l.preme; l.preme = !!c.pulo; if (!c.pulo) l.pulou = false; if (aperta) l.pediu = ADIANTA; if (!solto) { l.salto = false; l.pediu = 0; }
  if (solto && l.ar < BEIRA && (l.pediu > 0 || c.pulo && (!l.pulou || l.pes > .25))) { const p = V_PULO * Math.sqrt(l.agil ?? 1), b = l.baixo; if (b) { l.vx -= b.x * p; l.vy -= b.y * p; l.vz -= b.z * p; } else { l.vy = Math.max(l.vy, p + (l.escalou > w.t ? 0 : limitar(l.vy, 0, 4))); l.salto = true; } l.chao = false; l.ar = 1; l.pulou = true; l.pes = l.pediu = 0; l.topo = null; fato(w, 'pulou', { x: l.x, y: l.y - l.r, z: l.z, quem: l.id }); }
  else if (aperta && solto && !agua && !l.baixo && !(l.esquiva > 0) && !levado(l) && !(l.topo != null && l.escalou > w.t) && !rente(w, l, ADIANTA)) {
    let ex = mx, ez = mz; if (!anda) { const m = Math.hypot(l.vx, l.vz); if (m > 2) { ex = l.vx / m; ez = l.vz / m; } else { ex = Math.sin(l.olhar); ez = Math.cos(l.olhar); } } const m = Math.hypot(ex, ez) || 1; ex /= m; ez /= m;
    const v = Math.max(ESQUIVA.v * Math.min(1.5, l.agil ?? 1), Math.min(l.vx * ex + l.vz * ez, 30)), ix = ex * v - l.vx, iz = ez * v - l.vz, k = Math.min(1, ESQUIVA.max / (Math.hypot(ix, iz) || 1)); l.vx += ix * k; l.vz += iz * k; if (l.vy < 1.6) l.vy += Math.min(1.6 - l.vy, 3);
    l.esquiva = ESQUIVA.recarga; l.esq = ESQUIVA.dura; l.pediu = 0; l.pulou = true; l.salto = false; l.topo = null; fato(w, 'esquivou', { x: l.x, y: l.y, z: l.z, quem: l.id, dx: ex, dz: ez });
  }
  if (l.topo != null && l.y - l.r > l.topo + .02) { l.vy = Math.min(l.vy, .9); l.topo = null; } // passou da beirada
  if (l.salto && !l.baixo && !agua) { if (l.vy > 0) a.y -= G * (l.leve ?? 1) * ((l.preme ? SOBE : SOLTA) - 1); else if (l.vy > -6.5) a.y -= G * (l.leve ?? 1) * (CAI - 1); }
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
      if (ny > .55 && ny < .98 && eraChao && solto && !l.salto && l.vy <= 0 && vh < 13 && !l.baixo) { l.y += pen / ny; l.vy = 0; chao = blocoChao = true; continue; } // rolando por cima da beirada de um degrau: sobe sem perder o embalo
      if (ny < .7) { // parede: dá para subir?
        const rumo = anda ? (mx * -nx + mz * -nz) / Math.min(1, mm) : 0, S = e.nx * e.nz; let t = i; while (t + S < e.mat.length && e.mat[t + S]) t += S; const topo = e.y + ((t / S | 0) + 1) * VOX, alto = topo - (l.y - l.r), max = DEGRAU + (Math.hypot(l.vx, l.vz) > 6 ? .2 : 0);
        if (solto && rumo > .25 && ny > -.2) {
          const px = l.x - nx * .35, pz = l.z - nz * .35;
          if (alto > .01 && alto <= max && (eraChao || l.ar < .15 || agua) && livre(px, topo + l.r + .02, pz, l.r * .9) && livre(l.x + nx * pen, l.y + .12, l.z + nz * pen, l.r - .02)) { if (!sobe) { l.y += Math.min(alto + .01, Math.max(7.5, vh * 1.1) * q); sobe = true; } if (l.vy < 0) l.vy = 0; l.x += nx * pen; l.z += nz * pen; l.y += Math.max(0, ny * pen); chao = true; blocoChao = true; const w0 = l.vx * nx + l.vz * nz; if (w0 < -8) { l.vx -= (w0 + 8) * nx; l.vz -= (w0 + 8) * nz; } continue; }
          if (alto > max && alto < (eraChao ? 1.2 : ESCALA) && l.vy < 3.2 && l.vy > -7 && (!eraChao || rumo > .6) && livre(px, topo + l.r + .02, pz, l.r * .9)) escalar(w, l, topo, alto);
          else if (rumo > .82 && alto > max) { // de cara na parede: há passagem a menos de meio corpo para um dos lados?
            const ax = -nz, az = nx, lado = l.vx * ax + l.vz * az + (mx * ax + mz * az) * 4 < 0 ? -1 : 1; for (const [g, d] of [[lado, .28], [-lado, .28], [lado, .55], [-lado, .55]]) { const x = l.x + nx * pen + ax * g * d, z = l.z + nz * pen + az * g * d; if (livre(x - nx * .5, l.y + .06, z - nz * .5, l.r * .94) && livre(x + nx * .04, l.y + .06, z + nz * .04, l.r * .94)) { contornar(l, ax * g, az * g, vmax * .75, q); break; } }
          }
        }
      }
      l.x += nx * pen; l.y += ny * pen; l.z += nz * pen; if (vn < 0) { const k = 1 + (vi > folga ? .15 : 0); l.vx -= vn * nx * k; l.vy -= vn * ny * k; l.vz -= vn * nz * k; if (ny > .05 && eraChao && solto && l.vy > 0 && !l.salto && !(l.escalou > w.t) && vh < 13) l.vy = 0; } if (l.baixo ? nx * l.baixo.x + ny * l.baixo.y + nz * l.baixo.z < -.6 : ny > .6) { chao = true; blocoChao = true; }
    }
    const g = alturaEm(w, l.x, l.z) + l.r; // chão; descendo rampa, continua colado
    if (l.y <= g || eraChao && !blocoChao && l.vy <= 0 && l.y - g < .16 && l.ar < .1 && !agua) { if (l.vy < -folga) queda += .5 * l.m * (l.vy + folga) ** 2; l.y = g; if (l.vy < 0) l.vy = 0; chao = true; }
  }
  if (!chao && eraChao && l.vy <= 0 && solto && !agua && !l.baixo && l.ar < .1 && vh < 13) { // descendo degrau ou meio-fio: o corpo acompanha em vez de saltar
    const g = l.y - l.r - alturaEm(w, l.x, l.z); let d = 0, f = DEGRAU; if (!livre(l.x, l.y - f, l.z, l.r)) for (let k = 0; k < 6; k++) { const m = (d + f) / 2; if (livre(l.x, l.y - m, l.z, l.r)) d = m; else f = m; } else d = g <= f ? g : -1;
    if (d >= 0) { l.y -= Math.min(d, Math.max(0, g), Math.max(4.5, vh * 1.1) * h); l.vy = 0; chao = true; }
  }
  propsPerto(w, l.x, l.z, l.r, (p, i) => { // tronco, poste, hidrante
    const ex = l.x - p.x, ez = l.z - p.z, longe = l.r + (p.r ?? 1) * (p.escala || 1); if (ex * ex + ez * ez >= longe * longe) return; // nenhum tipo passa de 1 m de raio
    const m = medidasProp(p); if (l.y - l.r > p.y + m.h - .05 || l.y + l.r < p.y) return; const d = Math.hypot(ex, ez), R = l.r + m.r; if (d >= R) return; const nx = d > 1e-5 ? ex / d : 1, nz = d > 1e-5 ? ez / d : 0, vi = -(l.vx * nx + l.vz * nz), E = .5 * l.m * Math.max(0, vi - (m.E < 450 ? 4 : folga)) ** 2;
    if (l.y - l.r > p.y + m.h - .3 && l.vy <= 0) { l.y = p.y + m.h + l.r; l.vy = 0; chao = true; return; }
    if (vi > 0 && E > m.E) { baterProp(w, i, E, -nx, .1, -nz, l.y, l.id); const u = Math.sqrt(Math.max(0, vi * vi - 2 * m.E / l.m)); l.vx += nx * (vi - u); l.vz += nz * (vi - u); dano += m.E; return; }
    l.x += nx * (R - d); l.z += nz * (R - d); if (vi > 0) { l.vx += nx * vi; l.vz += nz * vi; dano += E; } const rumo = anda ? -(mx * nx + mz * nz) / Math.min(1, mm) : 0, topo = p.y + m.h, alto = topo - (l.y - l.r); if (!solto || rumo < .6) return;
    if (alto > .01 && alto < 1.2 && m.r > .42 && l.vy < 3.2 && l.vy > -7 && livre(l.x - nx * .35, topo + l.r + .02, l.z - nz * .35, l.r * .9)) escalar(w, l, topo, alto); else if (rumo > .8) { const g = l.vx * -nz + l.vz * nx + (mx * -nz + mz * nx) * 4 < 0 ? -1 : 1; contornar(l, -nz * g, nx * g, vmax * .8, h); }
  });
  if (!aqui()) { l.x = limitar(l.x, l.r, w.lado - l.r); l.z = limitar(l.z, l.r, w.lado - l.r); } if (chao) { if (l.ar > .35 && !eraChao) fato(w, 'pousou', { x: l.x, y: l.y - l.r, z: l.z, quem: l.id, E: queda }); l.ar = 0; l.salto = false; l.topo = null; } else l.sobreV = null; l.chao = chao;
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
