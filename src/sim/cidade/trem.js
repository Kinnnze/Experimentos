// Trens: um corpo rígido como outro qualquer, só que preso ao trilho. Enquanto está inteiro e o trilho existe, o maquinista
// manda no x e o trilho no resto; saiu do trilho, quebrou demais ou levou um tranco grande, vira pedaço solto e a Física cuida.
/* Tudo o que muda fica no corpo (`b.trem`), então vale tempo parado, acelerado e a volta no tempo sem regra própria:
   x: canto de trás (menor x) da grade; a, b: onde esse canto para em cada ponta; s: sentido; v: m/s; espera: s que faltam na parada; preso: s de linha tapada; n: bloquinhos de quando saiu.
   w.cidade.passagens: [{ x0, x1, z0, z1 }]; w.cidade.trilhoY[linha]: altura do trilho a cada metro, a partir de `trilhoX`. */
import { criarEstrutura, alturaEm } from '../voxel.js';
import { criarCorpo, congelar } from '../fisicaBase.js';
import { limitar } from '../base.js';
import { leis } from '../leis.js';
import { medir } from '../desabar.js';
const VMAX = 11, ACEL = 1.1, FREIO = 1.6, PARADA = 14, AVISO = 6; // m/s; m/s²; m/s²; s; s que a cancela fecha antes
export function criarTrem(w, o, linha, a, b, s, espera) {
  const e = criarEstrutura(w, { x: 0, y: 0, z: 0, nx: o.nx, ny: o.ny, nz: o.nz, mat: o.mat, tipo: 'trem', solta: true, info: {} }), c = { tipo: 'pedaco', est: e.id, quica: .05 }; medir(e, c); congelar(c);
  c.trem = { linha, z: w.cidade.trilhos[linha][2] - o.nz / 4, a, b, x: s > 0 ? a : b, s, v: 0, espera, preso: 0, n: c.n }; assentar(w, c); return criarCorpo(w, c);
}
const perfil = (w, l, x) => { const P = w.cidade.trilhoY[l], t = limitar(x - w.cidade.trilhoX, 0, P.length - 1.001), i = t | 0; return P[i] + (P[i + 1] - P[i]) * (t - i); };
const comprido = (w, b) => w.est.get(b.est).nx / 2;
function assentar(w, b) { // o corpo no lugar que o trilho manda
  const t = b.trem, L = comprido(w, b), p = perfil(w, t.linha, t.x + 1), q = perfil(w, t.linha, t.x + L - 1), an = Math.atan2(q - p, L - 2), c = Math.cos(an), s = Math.sin(an), u = b.c[0] - L / 2, v = b.c[1];
  b.x = t.x + L / 2 + c * u - s * v; b.y = (p + q) / 2 + s * u + c * v; b.z = t.z + b.c[2]; b.q = [0, 0, Math.sin(an / 2), Math.cos(an / 2)];
}
const descarrilar = b => { delete b.trem; b.parado = false; b.sono = 0; };
export function guiarTrem(w, b, h) { // true: o trilho mandou neste instante
  const t = b.trem, e = w.est.get(b.est); if (!e) return false; const L = e.nx / 2;
  if (b.n < t.n * .6 || Math.abs(b.vz) > 3 || b.vy > 3.5 || Math.abs(b.vx - t.v * t.s) > 6) { descarrilar(b); return false; }
  for (const x of [t.s > 0 ? t.x + L - 1 : t.x + 1, t.x + L / 2]) { const y = perfil(w, t.linha, x), d = alturaEm(w, x, t.z + e.nz / 4) - y; if (d < -.7 || d > .7) { descarrilar(b); return false; } } // cratera no caminho
  if (t.espera > 0) { t.espera -= h; t.v = 0; if (t.espera <= 0) t.espera = 0; } else {
    const falta = t.s > 0 ? t.b - t.x : t.x - t.a, nariz = t.s > 0 ? t.x + L : t.x; let alvo = Math.min(VMAX, Math.sqrt(2 * FREIO * Math.max(0, falta)) + .12), livre = 1e9;
    for (const o of w.corpos) if (o !== b && o.m > 250 && !o.fim && Math.abs(o.z - b.z) < 1.4 + Math.min(o.rb || o.r, 2.2) && Math.abs(o.y - b.y) < 4) { const d = (o.x - nariz) * t.s - Math.min(o.rb || o.r, 2.4); if (d > -2 && d < livre) livre = d; }
    if (livre < 30) { if (t.v < .3) t.preso += h; alvo = Math.min(alvo, Math.sqrt(2 * FREIO * Math.max(0, livre - 1.5)), VMAX); if (t.preso > 4) alvo = Math.max(alvo, Math.min(2.5, falta)); } else t.preso = 0; // buzina, espera, e então empurra devagar
    t.v = limitar(alvo, t.v - 4 * h, t.v + ACEL * h); const d = { x: t.v * t.s * h, y: 0, z: 0 }; for (const f of leis.espaco) f(w, b, d); t.x = limitar(t.x + limitar(d.x * t.s, 0, t.v * h) * t.s, t.a, t.b);
    if (falta < .06) { t.x = t.s > 0 ? t.b : t.a; t.s = -t.s; t.v = 0; t.espera = PARADA; }
  }
  if (t.v > .5) for (const l of w.lutadores) if (!l.morto && l.ritmo) { const d = (l.x - (t.s > 0 ? t.x + L : t.x)) * t.s, k = l.z - b.z; if (d > -1 && d < l.r + .1 && Math.abs(k) < 1.6 && Math.abs(l.y - b.y) < 2.4) l.vz += (k < 0 ? -1 : 1) * 30 * h; } // o nariz é uma quilha: joga para o lado, não carrega ninguém até a estação
  if (t.v > .5) for (const o of w.corpos) if (o.tipo === 'carro' && !o.fim && o.ritmo) { const d = (o.x - (t.s > 0 ? t.x + L : t.x)) * t.s, k = o.z - b.z; if (d > -1 && d < 2.8 && Math.abs(k) < 3 && Math.abs(o.y - b.y) < 2.4) { o.parado = false; o.sono = 0; o.vz += (k < 0 ? -1 : 1) * 14 * h; } }
  const y = b.y; assentar(w, b); b.vx = t.v * t.s; b.vy = limitar((b.y - y) / h, -1, 1); b.vz = 0; b.wx = b.wy = b.wz = 0; b.toque = false; b.tocou = true; b.sono = 0; return true;
}
// Passagem de nível fechada? Trem em cima, chegando em poucos segundos, ou prestes a sair para cá.
export function passagemFechada(w, p) {
  for (const b of w.corpos) { const t = b.trem; if (!t) continue; const e = w.est.get(b.est); if (!e) continue; const x0 = t.x, x1 = t.x + e.nx / 2; if (x1 > p.x0 - 2 && x0 < p.x1 + 2) return true;
    const d = t.s > 0 ? p.x0 - x1 : x0 - p.x1; if (d > 0 && (t.s > 0 ? t.b > p.x0 : t.a < p.x1) && t.espera < 3 && d < Math.max(t.v, 3.5) * AVISO + 4) return true; }
  return false;
}
