// Satoru Gojo: Infinito, Azul, Vermelho, Roxo e Vazio Ilimitado. Não tem Stand: o próprio corpo age (semCorpo).
/* Tudo é espaço:
   Infinito = o caminho até ele é ∫ D/s ds, que não tem fim. Azul = poço (a = GM/r²). Vermelho = o sinal trocado, com o dobro da energia.
   Roxo = onde os dois ocupam o mesmo ponto o espaço não tem medida: o que está ali some. Vazio = informação sem fim para quem não toca o Gojo.
   CAMPOS (w.campos)
     infinito { dono, x,y,z, r, D (espessura), presos: {id: {t, x,y,z}}, aberto: {dx,dy,dz,ate} | null, soDe: dono }
     azul     { dono, x,y,z, r, GM, trab, total (J), vida, guiado, deStand }
     vermelho { dono, x,y,z, dx,dy,dz, tiro, E, deStand }       corpo dele é um tiro 'vermelho'
     roxo     { dono, x,y,z, vx,vy,vz, r, E, vida, k (força, 1 a 2), deStand }
     vazio    { dono, x,y,z, r (de fora), camada, desde, ate, vida, total, casca (0 a 1), exp: {id: s} }
              Por fora é uma esfera opaca e sólida em (x,y,z). Quem está dentro mora em w.camadas[camada] = { chao, semCenario, porFora }: só um chão plano, sem fim.
              Mesmas coordenadas dentro e fora; ao fechar cada um volta para R·tanh(d/R) do centro (posFora, em voxel.js).
              Atravessa a casca por fora quem bate com 1500 J ou mais (correr basta). Por fora 6 kJ a quebram.
   l.stand.d: { soco (fase do punho), mao (±1), passo, carga (Roxo, s), queimado (s sem técnica), zona (s de Black Flash), olhos: [{ id, x,y,z, folego, stand, nivel, preparo }] (só dele), D }
   lutador atingido pelo Vazio: l.inundado = w.t do último instante exposto.
   EVENTOS: infinito {quem, ligado} · parouNoAr {quem, alvo, E, dx,dy,dz} · passoAzul {quem, dx,dy,dz, d} · azul / vermelho {quem} · repulsao {E, dx,dy,dz, autor}
            roxoNasceu {r, k, autor} · dominio {quem, fase: 'abre'|'fecha'|'quebra', r} · casca {quem, E, k, nx,ny,nz} (batida por fora) · blackflash {quem, dx,dy,dz} */
import { DT, limitar, sorteio, TAU } from '../sim/base.js';
import { fato, novoId, vivos } from '../sim/mundo.js';
import { leis, lei, distReal, mesmaCamada, podeTocar } from '../sim/leis.js';
import { raio, solidoEm, alturaEm, posFora, noLugar, lugarDe, perto } from '../sim/voxel.js';
import { MAT } from '../sim/materiais.js';
import * as F from '../sim/fisica.js';
import { registrar, rumo, miraDe, moduloDe } from './comum.js';

const D0 = 1.2, D_MAX = 4, SEGURA = 60000, FILTRO = 25, PERTO = 0.12; // m, m, J por fôlego inteiro, J, m de onde nada passa
const GM0 = 150, GM1 = 700, E_AZUL = 30000, E_VERMELHO = 60000, E_ROXO = 2e6, R_ROXO = 1.2, R_VAZIO = 9, CASCA = 60000;
const achar = (w, id) => w.lutadores.find(l => l.id === id);
const campoDe = (w, l, tipo) => w.campos.find(c => c.tipo === tipo && c.dono === l.id);
const tirar = (w, c) => { w.campos = w.campos.filter(q => q !== c); };
const desperto = l => l.stand.nivel >= 1;

// ---------- Infinito ----------
function ligar(w, l) { if (campoDe(w, l, 'infinito')) return; w.campos.push({ id: novoId(w, 'k'), tipo: 'infinito', dono: l.id, quem: l.id, soDe: l.id, x: l.x, y: l.y, z: l.z, r: l.r, D: D0, presos: {}, aberto: null, camada: l.camada || 0 }); fato(w, 'infinito', { x: l.x, y: l.y, z: l.z, quem: l.id, ligado: true, soDe: l.id }); }
function desligar(w, l) { const c = campoDe(w, l, 'infinito'); if (!c) return; tirar(w, c); fato(w, 'infinito', { x: l.x, y: l.y, z: l.z, quem: l.id, ligado: false, soDe: l.id }); }
const noCone = (w, c, x, y, z, n) => c.aberto && w.t < c.aberto.ate && (x * c.aberto.dx + y * c.aberto.dy + z * c.aberto.dz) / n > 0.6;
const giroE = e => e.wx === undefined ? 0 : 0.2 * e.m * e.r * e.r * (e.wx * e.wx + e.wy * e.wy + e.wz * e.wz);
// O passo de quem se aproxima: s' = s·e^(−v·h/D). Nunca chega, em velocidade nenhuma. Quem se afasta anda normal.
lei('espaco', (w, e, d) => {
  for (const c of w.campos) {
    if (c.tipo !== 'infinito' || c.dono === e.id || !mesmaCamada(e, c)) continue; const g = achar(w, c.dono); if (!g) continue;
    const u = Math.hypot(d.x, d.y, d.z); if (u < 1e-7) return; const R = g.r + (e.rb || e.r || 0.05), D = c.D; let rx = e.x - g.x, ry = e.y - g.y, rz = e.z - g.z, n = Math.hypot(rx, ry, rz) || 1e-6; if (n > R + D + u) continue;
    const v2 = e.vx * e.vx + e.vy * e.vy + e.vz * e.vz, E = 0.5 * (e.m || 1) * v2; if (E < FILTRO && giroE(e) < FILTRO) continue; // passo calmo, ar e chão não contam
    const dx = d.x / u, dy = d.y / u, dz = d.z / u; let t = 0;
    if (n > R + D) { const b = rx * dx + ry * dy + rz * dz, q = b * b - (n * n - (R + D) ** 2); if (b >= 0 || q < 0) continue; t = -b - Math.sqrt(q); if (t > u) continue; rx += dx * t; ry += dy * t; rz += dz * t; n = R + D; }
    const cos = -(rx * dx + ry * dy + rz * dz) / n; if (cos < 1e-3 || noCone(w, c, rx, ry, rz, n)) continue;
    const s = Math.max(0, n - R - PERTO), k = (t + s * (1 - Math.exp(-(u - t) * cos / D)) / cos) / u; d.x *= k; d.y *= k; d.z *= k;
    if (s < D * 0.75 && e.id) { const p = c.presos[e.id]; if (!p) { fato(w, 'parouNoAr', { x: e.x, y: e.y, z: e.z, quem: g.id, alvo: e.id, E, dx, dy, dz }); g.folego = Math.max(0, g.folego - Math.min(0.5, (E + giroE(e)) / SEGURA) * (g.stand && desperto(g) ? 0.12 : 1)); } c.presos[e.id] = { t: w.t, x: e.x, y: e.y, z: e.z }; }
  }
});
// Dentro do campo a força também tem de atravessar o espaço esticado: a coisa fica pendurada no ar.
lei('forca', (w, e, a) => { for (const c of w.campos) if (c.tipo === 'infinito' && c.presos[e.id] && w.t - c.presos[e.id].t < 0.05) { const s = Math.max(0, Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z) - c.r - (e.rb || e.r)), k = limitar(s / c.D, 0, 1) * 0.5; a.x *= k; a.y *= k; a.z *= k; } }, 90);
// Comprimento do caminho a → b. De fora para dentro não termina; de dentro para fora é o normal (o golpe dele sai).
lei('metrica', (w, a, b, d) => {
  for (const c of w.campos) {
    if (c.tipo !== 'infinito' || d === Infinity || !mesmaCamada(a, c)) continue; const g = achar(w, c.dono); if (!g || a.id === g.id || a.dono === g.id && a.tipo !== 'caco' && Math.hypot(a.x - g.x, a.y - g.y, a.z - g.z) < g.r + 0.6) continue;
    const ax = a.x - g.x, ay = a.y - g.y, az = a.z - g.z, na = Math.hypot(ax, ay, az) || 1e-6; if (na < g.r * 0.9 || noCone(w, c, ax, ay, az, na)) continue;
    if (b.id === g.id) return Infinity; const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, u2 = ux * ux + uy * uy + uz * uz || 1e-9, t = limitar(-(ax * ux + ay * uy + az * uz) / u2, 0, 1), s = Math.hypot(ax + ux * t, ay + uy * t, az + uz * t) - g.r;
    if (s <= 0.01) return Infinity; if (s < c.D) d += 2 * c.D * Math.log(c.D / s);
  }
  return d;
});
lei('contato', (w, a, b) => {
  for (const c of w.campos) {
    if (c.tipo !== 'infinito') continue; const o = a.id === c.dono ? b : b.id === c.dono ? a : null; if (!o || o.vx === undefined || o.tipo === 'stand' && o.dono === c.dono) continue; const g = o === a ? b : a;
    const x = o.x - g.x, y = o.y - g.y, z = o.z - g.z, n = Math.hypot(x, y, z) || 1e-6, v = -(o.vx * x + o.vy * y + o.vz * z) / n; if (v <= 0 || 0.5 * o.m * v * v < FILTRO && giroE(o) < FILTRO) continue; // quem encosta devagar encosta
    if (distReal(w, o, g) === Infinity) return false;
  }
});
function cuidarInfinito(w, l, h) {
  const d = l.stand.d, c = campoDe(w, l, 'infinito'); if (desperto(l) && !c && !(d.queimado > 0) && l.folego > 0.05) return ligar(w, l); if (!c) return;
  if (l.folego <= 0.005 || d.queimado > 0 || l.tonto > 0.6 && !desperto(l)) return desligar(w, l);
  c.x = l.x; c.y = l.y; c.z = l.z; c.camada = l.camada || 0; l.folego = Math.max(0, l.folego - h * (desperto(l) ? 0.03 : 0.285)); // o corpo repõe 0,22/s
  for (const k in c.presos) if (w.t - c.presos[k].t > 0.1) delete c.presos[k]; if (c.aberto && w.t > c.aberto.ate) c.aberto = null;
  const antes = c.D; if (l.cmd.b.infinito && d.tecla !== undefined) { d.tecla += h; if (d.tecla > 0.3) { c.D = Math.min(D_MAX, c.D + 3.2 * h); l.folego = Math.max(0, l.folego - 0.15 * h); } } else c.D = Math.max(D0, c.D - 6 * h);
  const cresce = c.D - antes; if (c.D <= D0 + 0.05) return; // o campo cresce: a distância até ele é a mesma, então tudo é levado para fora
  for (const o of [...vivos(w), ...w.corpos]) {
    if (o.id === l.id || !mesmaCamada(o, l)) continue; const x = o.x - l.x, y = o.y - l.y, z = o.z - l.z, n = Math.hypot(x, y, z) || 1e-6, s = n - l.r - (o.rb || o.r); if (s > c.D || s < -0.5) continue;
    const q = (1 - limitar(s / c.D, 0, 1)), v = 7 * q + cresce / DT * q, vr = (o.vx * x + o.vy * y + o.vz * z) / n; if (vr < v) F.empurrar(w, o, x / n * (v - vr) * o.m * 0.5, 0, z / n * (v - vr) * o.m * 0.5);
    if (o.tipo === 'lutador' && solidoEm(w, o.x + x / n * (o.r + 0.12), o.y, o.z + z / n * (o.r + 0.12))) { d.aperto = (d.aperto || 0) + h; if (d.aperto > 0.12) { F.ferir(w, o, { E: 200 + 40 * 100 * v * d.aperto * 0.5, autor: l.id, tipo: 'esmagado', x: o.x, y: o.y, z: o.z }); const b = raio(w, o.x, o.y, o.z, x / n, 0, z / n, 1); if (b?.e) F.baterBloco(w, b.e, b.i, 600 * v * d.aperto * 5, { autor: l.id }); d.aperto = 0; } }
  }
}

// ---------- Azul ----------
lei('forca', (w, e, a) => {
  for (const c of w.campos) {
    if (c.tipo !== 'azul' || e.id === c.dono || !mesmaCamada(e, c)) continue; const x = c.x - e.x, y = c.y - e.y, z = c.z - e.z, n2 = x * x + y * y + z * z; if (n2 > c.GM * 1.6) continue; // abaixo de 0,6 m/s² não se nota
    const n = Math.sqrt(n2) || 1e-6, dr = distReal(w, c, e); if (dr === Infinity) continue; const g = Math.min(120, c.GM / (dr * dr + 0.15)); a.x += x / n * g; a.y += y / n * g; a.z += z / n * g;
  }
});
function passoAzul(w, c, dt) {
  const l = achar(w, c.dono); if ((c.vida -= dt) <= 0 || c.trab <= 0) return tirar(w, c);
  if (c.guiado && l && !l.morto && l.stand?.id === 'gojo' && l.cmd.b.azul) { // guiado pela mira enquanto segura
    c.vida = Math.max(c.vida, 2); c.idade += dt; const k = limitar(c.idade / 1.6, 0, 1), GM = GM0 + (GM1 - GM0) * k; if (GM > c.GM) { c.trab += (GM - c.GM) / GM0 * E_AZUL * 0.7; c.total += (GM - c.GM) / GM0 * E_AZUL * 0.7; c.GM = GM; c.r = 0.35 + 0.35 * k; l.folego = Math.max(0, l.folego - 0.45 * dt); }
    const p = alvoAzul(w, l, miraDe(l)), x = p.x - c.x, y = p.y - c.y, z = p.z - c.z, n = Math.hypot(x, y, z), v = Math.min(1, 14 * dt / (n || 1)); c.x += x * v; c.y += y * v; c.z += z * v; if (l.folego <= 0 || c.idade > 4 || l.tonto > 0) c.guiado = false;
  } else c.guiado = false;
  for (const o of [...vivos(w), ...w.corpos]) { // o trabalho que ele faz sai do orçamento, e no centro tudo é prensado
    if (o.id === c.dono || o.parado || !mesmaCamada(o, c)) continue; const x = c.x - o.x, y = c.y - o.y, z = c.z - o.z, n = Math.hypot(x, y, z) || 1e-6; if (n > 9) continue; const g = Math.min(120, c.GM / (n * n + 0.15)), v = (o.vx * x + o.vy * y + o.vz * z) / n; if (v > 0) c.trab -= o.m * g * v * dt * 0.25;
    if (o.tipo === 'lutador' && distReal(w, c, o) < 12) { // mais puxão que peso: os pés saem do chão. Menos que isso, é o próprio lugar que escorre para o centro
      if (g > 9.8) { o.tonto = Math.max(o.tonto, 0.08); if (o.chao && y > -0.5) o.vy = Math.max(o.vy, 1.2); } else { const u = Math.sqrt(c.GM / (n + 0.5)) * 0.4 * dt * (o.ritmo || 0), qx = o.x + x / n * u, qz = o.z + z / n * u; if (!solidoEm(w, qx + Math.sign(x) * o.r, o.y, qz) && !solidoEm(w, qx, o.y, qz + Math.sign(z) * o.r)) { o.x = qx; o.z = qz; } }
    }
    if (n < 1 + (o.rb || o.r) * 0.5) { const k = Math.max(0, 1 - 5 * dt); o.vx *= k; o.vy *= k; o.vz *= k; if (o.tipo === 'lutador' && distReal(w, c, o) < 2 && (c.mordida[o.id] || -9) < w.t - 0.25) { c.mordida[o.id] = w.t; const E = 200 + 450 * Math.sqrt(c.GM / GM0); c.trab -= E; F.ferir(w, o, { E, autor: c.dono, tipo: 'azul', x: c.x, y: c.y, z: c.z }); } }
  }
  // blocos: solta quem tem m·a·0,5 m > o que aguenta. Raios sorteados tiram a casca, camada por camada.
  const lote = []; for (let i = 0; i < 14; i++) {
    const v = sorteio(w) * 2 - 1, a = sorteio(w) * TAU, s = Math.sqrt(1 - v * v), dx = Math.cos(a) * s, dz = Math.sin(a) * s, b = raio(w, c.x, c.y, c.z, dx, v, dz, Math.min(9, Math.sqrt(c.GM * 0.21))); if (!b || b.chao) continue;
    const m = MAT[b.e.mat[b.i] & 15], A = m.aguenta * (1 - (b.e.dano ? b.e.dano[b.i] / 255 : 0)), dr = Math.max(0.5, distReal(w, c, b)); if (m.massa * c.GM / (dr * dr) * 0.5 < A) continue;
    F.baterBloco(w, b.e, b.i, A + 1, { autor: c.dono, vx: -dx * 6, vy: -v * 6, vz: -dz * 6, lote }); c.trab -= A;
  }
  if (lote.length) { if (F.anunciar) F.anunciar(w, lote, c.dono, 14, 4); else for (let i = 0; i < lote.length; i += 7) fato(w, 'quebrou', { mat: lote[i], x: lote[i + 1], y: lote[i + 2], z: lote[i + 3], vx: lote[i + 4], vy: lote[i + 5], vz: lote[i + 6] }); }
}
function alvoAzul(w, l, m) { const r = rumo(l, l, m), n = Math.min(r.d, 14), b = raio(w, l.x, l.y, l.z, r.x, r.y, r.z, n), k = b ? Math.max(0.6, b.d - 0.5) : n; return { x: l.x + r.x * k, y: Math.max(l.y + r.y * k, alturaEm(w, l.x + r.x * k, l.z + r.z * k) + 0.6), z: l.z + r.z * k }; }

// ---------- Vermelho ----------
export function repelir(w, x, y, z, dir, E, autor) {
  F.explodir(w, x, y, z, E * 0.4, { autor, tipo: 'vermelho', stand: true }); const cam = achar(w, autor)?.camada, fonte = { tipo: 'vermelho', dono: autor, x, y, z, vx: 0, vy: 0, vz: 0, r: 0.2, m: 1, camada: cam }, Ec = E * 0.6;
  for (const o of [...vivos(w), ...w.corpos]) { // 60% sai num cone de 45° no rumo do tiro
    if (!mesmaCamada(fonte, o) || o.id === autor) continue; const dx = o.x - x, dy = o.y - y, dz = o.z - z, n = Math.hypot(dx, dy, dz) || 1e-6; if (n > 14 || (dx * dir.x + dy * dir.y + dz * dir.z) / n < 0.7 && n > 0.8) continue;
    const dr = Math.max(0.7, distReal(w, fonte, o)), e = Ec * 0.3 * Math.min(1, o.r * o.r / (4 * dr * dr) / 0.146); if (!(e > 60)) continue; const b = raio(w, x, y, z, dx / n, dy / n, dz / n, n - o.r), c = { E: b && !b.chao ? e * 0.25 : e, nx: dx / n, ny: dy / n, nz: dz / n, x, y, z, vrel: 0, tipo: 'vermelho' }; if (!podeTocar(w, fonte, o, c)) continue;
    const p = Math.sqrt(2 * c.E * o.m); F.empurrar(w, o, dx / n * p, (dy / n + 0.2) * p, dz / n * p); if (o.tipo === 'lutador') { o.tonto = Math.max(o.tonto, Math.min(1.2, p / o.m * 0.06)); F.ferir(w, o, { E: c.E, autor, tipo: 'vermelho', x, y, z, origem: { x, y, z } }); } else if (o.tipo === 'carro') o.casco = (o.casco || 0) + c.E;
  }
  const lote = []; for (let i = 0; i < 26; i++) { // e o cone fura o que estiver à frente
    let qx = dir.x + (sorteio(w) - 0.5) * 1.3, qy = dir.y + (sorteio(w) - 0.5) * 1.3, qz = dir.z + (sorteio(w) - 0.5) * 1.3; const n = Math.hypot(qx, qy, qz) || 1; qx /= n; qy /= n; qz /= n; let resto = Ec * 0.55 / 26, d0 = 0;
    for (let k = 0; k < 6 && resto > 20; k++) { const b = raio(w, x - dir.x * 0.3 + qx * d0, y - dir.y * 0.3 + qy * d0, z - dir.z * 0.3 + qz * d0, qx, qy, qz, 10 - d0); if (!b || b.chao) break; d0 += b.d; resto = F.baterBloco(w, b.e, b.i, resto, { autor, vx: qx * 16, vy: qy * 16 + 2, vz: qz * 16, lote }); }
  }
  if (F.anunciar) F.anunciar(w, lote, autor, 24, 6); fato(w, 'repulsao', { x, y, z, E, dx: dir.x, dy: dir.y, dz: dir.z, autor });
}

// ---------- Roxo ----------
function nascerRoxo(w, x, y, z, vx, vy, vz, k, dono) {
  const c = { id: novoId(w, 'k'), tipo: 'roxo', dono, quem: dono, x, y, z, vx, vy, vz, m: 50, r: R_ROXO * Math.cbrt(k) * (k > 1 ? 1.15 : 1), E: E_ROXO * k, vida: 2.4, k, feriu: {}, deStand: true, camada: achar(w, dono)?.camada || 0 };
  w.campos.push(c); fato(w, 'roxoNasceu', { x, y, z, r: c.r, k, autor: dono }); return c;
}
function passoRoxo(w, c, dt) {
  const v = Math.hypot(c.vx, c.vy, c.vz); if ((c.vida -= dt) <= 0 || c.E <= 0 || !lugarDe(w, c) && (c.x < -5 || c.z < -5 || c.x > w.lado + 5 || c.z > w.lado + 5)) return tirar(w, c);
  if (v < 8) { tirar(w, c); F.apagarEsfera?.(w, c.x, c.y, c.z, c.r * 2, { autor: c.dono }); F.explodir(w, c.x, c.y, c.z, Math.min(3e5, c.E * 0.15), { autor: c.dono, tipo: 'roxo', stand: true }); return; }
  const n = Math.max(1, Math.ceil(v * dt / (c.r * 0.7)));
  for (let i = 0; i < n && c.E > 0; i++) {
    const d = { x: c.vx * dt / n, y: c.vy * dt / n, z: c.vz * dt / n }; for (const f of leis.espaco) f(w, c, d); c.x += d.x; c.y += d.y; c.z += d.z;
    for (const l of vivos(w)) { // conforme a fração do corpo que ele cobre
      if (l.id === c.dono && c.vida > 2.1 || !mesmaCamada(c, l)) continue; const g = Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z), f = limitar((c.r + l.r - g) / (2 * l.r), 0, 1), ja = c.feriu[l.id] || 0; if (f <= ja + 0.02) continue;
      const q = { E: 12500 * f, nx: c.vx / v, ny: c.vy / v, nz: c.vz / v, x: c.x, y: c.y, z: c.z, vrel: v, tipo: 'roxo' }; if (!podeTocar(w, c, l, q)) continue; c.feriu[l.id] = f; F.ferir(w, l, { dano: (q.E - 12500 * ja) / 100, E: q.E, autor: c.dono, tipo: 'roxo', x: c.x, y: c.y, z: c.z });
    }
    if (F.apagarEsfera) c.E -= F.apagarEsfera(w, c.x, c.y, c.z, c.r, { autor: c.dono, camada: c.camada }).n * 1500;
  }
}

// ---------- Vazio Ilimitado ----------
const T_VAZIO = 5, PASSA = 1500; // J para furar a casca com o corpo
const dentro = (c, o) => o.camada === c.camada;
function inundado(w, c, l) { if (l.id === c.dono || l.ritmo === 0 || !dentro(c, l)) return false; const g = achar(w, c.dono); return !(g && !g.morto && Math.hypot(g.x - l.x, g.y - l.y, g.z - l.z) < g.r + l.r + 0.14); }
lei('comando', (w, l, cmd) => { // saber tudo ao mesmo tempo é não conseguir escolher nada
  for (const c of w.campos) if (c.tipo === 'vazio' && inundado(w, c, l)) { cmd.mx = cmd.mz = 0; cmd.pulo = cmd.corre = false; cmd.b = {}; const e = c.exp[l.id] = (c.exp[l.id] || 0) + DT; l.inundado = w.t; l.tonto = Math.max(l.tonto, Math.min(4, 0.1 + e * 1.5)); }
}, 50);
// Muda uma coisa de lugar com tudo que é preso a ela.
function mudar(w, o, camada, p) {
  const dx = p.x - o.x, dy = p.y - o.y, dz = p.z - o.z, por = q => { if (camada) q.camada = camada; else delete q.camada; }; o.x = p.x; o.y = p.y; o.z = p.z; por(o); if (o.parado) F.acordar(o);
  if (o.s) { o.s.x += dx; o.s.y += dy; o.s.z += dz; } if (o.giroInf) { o.giroInf.camada = camada || 0; o.giroInf.x += dx; o.giroInf.y += dy; o.giroInf.z += dz; } if (o.tipo === 'lutador') { o.chao = false; o.sobreV = null; for (const c of w.campos) if (c.dono === o.id && c.camada !== undefined && c.tipo !== 'vazio' && (c.camada || 0) !== (camada || 0)) { c.camada = camada || 0; c.x += dx; c.y += dy; c.z += dz; } }
}
const entrar = (w, c, o) => mudar(w, o, c.camada, { x: o.x, y: Math.max(o.y, w.camadas[c.camada].chao + Math.min(3, o.rb || o.r)), z: o.z });
const solto = o => !(o.m > 30000) && o.tipo !== 'bandeira';
function abrirVazio(w, l) {
  const c = { id: novoId(w, 'k'), tipo: 'vazio', dono: l.id, quem: l.id, x: l.x, y: l.y, z: l.z, r: R_VAZIO, desde: w.t, ate: w.t + T_VAZIO, vida: T_VAZIO, total: T_VAZIO, casca: 1, exp: {} }; c.camada = 'vazio:' + c.id; w.campos.push(c);
  (w.camadas ||= {})[c.camada] = { id: c.camada, chao: c.y - l.r, semCenario: true, porFora: { x: c.x, y: c.y, z: c.z, r: c.r } };
  for (const o of [...vivos(w), ...w.corpos.filter(solto), ...w.tiros]) if (mesmaCamada(o, { camada: 0 }) && Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z) < c.r) entrar(w, c, o);
  fato(w, 'dominio', { x: c.x, y: c.y, z: c.z, r: c.r, quem: l.id, fase: 'abre', camada: 0 });
}
// Lugar livre para uma esfera: a própria posição, depois em volta, e por fim cada vez mais perto do centro.
function livre(w, p, r) {
  if (p.y < alturaEm(w, p.x, p.z) + r - 0.02) return false; const R = r + 0.02; let ok = true;
  perto(w, p.x, p.z, R, e => { if (ok && F.blocosPerto(e, p.x - e.x, p.y - e.y, p.z - e.z, R + 0.45).some(([, i]) => { const f = (v, a) => Math.max(a - v, 0, v - a - 0.5), x = e.x + (i % e.nx) * 0.5, y = e.y + (i / (e.nx * e.nz) | 0) * 0.5, z = e.z + ((i / e.nx | 0) % e.nz) * 0.5; return Math.hypot(f(p.x, x), f(p.y, y), f(p.z, z)) < R; })) ok = false; }); return ok;
}
function lugarLivre(w, c, o, r) {
  const q = posFora(w, o), lim = v => limitar(v, r, w.lado - r), em = (x, y, z) => { x = lim(x); z = lim(z); return { x, y: Math.max(y, alturaEm(w, x, z) + r), z }; };
  for (const k of [1, 0.8, 0.6, 0.4, 0.2, 0]) for (const d of [0, 0.7, 1.4]) for (let i = 0; i < (d ? 8 : 1); i++) for (const h of [0, 0.6, 1.2]) { const a = i * TAU / 8, p = em(c.x + (q.x - c.x) * k + Math.cos(a) * d, c.y + (q.y - c.y) * k + h, c.z + (q.z - c.z) * k + Math.sin(a) * d); if (Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) < c.r && livre(w, p, r)) return p; }
  const p = em(c.x, c.y, c.z); for (let i = 0; i < 400 && !livre(w, p, r); i++) p.y += 0.5; return p; // o centro foi soterrado: sai por cima
}
lei('espaco', (w, e, d) => { // a casca, para quem está do lado de fora
  if (e.camada || e.tipo === 'roxo') return;
  for (const c of w.campos) {
    if (c.tipo !== 'vazio' || !(c.casca > 0)) continue; const rx = e.x - c.x, ry = e.y - c.y, rz = e.z - c.z, r = Math.min(1, e.rb || e.r || 0), R = c.r + r, n = Math.hypot(rx, ry, rz) || 1e-6, u2 = d.x * d.x + d.y * d.y + d.z * d.z, b = rx * d.x + ry * d.y + rz * d.z; if (b >= 0 || u2 < 1e-14 || n > R + Math.sqrt(u2)) continue;
    let t = 0; if (n > R) { const D = b * b - u2 * (n * n - R * R); if (D < 0) continue; t = (-b - Math.sqrt(D)) / u2; if (t > 1) continue; }
    const nx = (rx + d.x * t) / Math.max(n, R), ny = (ry + d.y * t) / Math.max(n, R), nz = (rz + d.z * t) / Math.max(n, R), v = e.vx * nx + e.vy * ny + e.vz * nz, E = v < 0 ? 0.5 * (e.m || 1) * v * v * (e.ritmo || 1) ** 2 : 0;
    if (E > 100) { c.casca -= (E + giroE(e)) * 10 / CASCA; fato(w, 'casca', { x: c.x + nx * c.r, y: c.y + ny * c.r, z: c.z + nz * c.r, E, nx, ny, nz, quem: e.dono ?? e.id, k: Math.max(0, c.casca) }); }
    if (e.explode) { const J = e.explode; e.explode = 0; e.vida = 0; F.explodir(w, c.x + nx * (R + 0.1), c.y + ny * (R + 0.1), c.z + nz * (R + 0.1), J, { autor: e.dono, tipo: e.tipo, stand: e.deStand, camada: 0 }); d.x = d.y = d.z = 0; return; } // granada estoura na casca
    if (E >= PASSA && e.id) { const k = Math.sqrt(1 - PASSA / E * 0.8); e.vx *= k; e.vy *= k; e.vz *= k; e.entraEm = c.camada; d.x *= t; d.y *= t; d.z *= t; return; } // entra no fim do instante
    const fora = Math.max(0, R - Math.hypot(rx + d.x * t, ry + d.y * t, rz + d.z * t)), resto = 1 - t, s = (d.x * nx + d.y * ny + d.z * nz) * resto; d.x += nx * (fora - s); d.y += ny * (fora - s); d.z += nz * (fora - s); if (v < 0) { const q = 1 + (e.tipo === 'lutador' ? 0 : 0.2); e.vx -= nx * v * q; e.vy -= ny * v * q; e.vz -= nz * v * q; }
  }
}, 20);
lei('visivel', (w, obs, o) => { // por fora, uma esfera opaca: o que está atrás dela não se vê
  if (o.x === undefined || o.casca || obs.id === o.id || obs.camada) return undefined;
  for (const c of w.campos) if (c.tipo === 'vazio') { const x = o.x - obs.x, y = o.y - obs.y, z = o.z - obs.z, u2 = x * x + y * y + z * z || 1e-9, k = limitar(((c.x - obs.x) * x + (c.y - obs.y) * y + (c.z - obs.z) * z) / u2, 0, 1); if (Math.hypot(obs.x + x * k - c.x, obs.y + y * k - c.y, obs.z + z * k - c.z) < c.r * 0.97) return false; }
});
function despejar(w, c) { // todos os que estão lá dentro voltam para a cidade, e o lugar acaba
  for (const o of [...vivos(w), ...w.corpos.slice(), ...w.tiros]) if (dentro(c, o)) mudar(w, o, null, lugarLivre(w, c, o, Math.min(1.2, o.rb || o.r || 0.05)));
  for (const z of w.campos) if (z !== c && z.camada === c.camada) { Object.assign(z, posFora(w, z)); z.camada = 0; } for (const o of w.lutadores) if (dentro(c, o)) mudar(w, o, null, posFora(w, o)); delete w.camadas[c.camada];
}
function fecharVazio(w, c, quebrou) {
  despejar(w, c); tirar(w, c); const l = achar(w, c.dono); fato(w, 'dominio', { x: c.x, y: c.y, z: c.z, r: c.r, quem: c.dono, fase: quebrou ? 'quebra' : 'fecha', camada: 0 });
  if (l?.stand?.id === 'gojo') { l.stand.d.queimado = 8; desligar(w, l); }
}
// O lugar só existe enquanto o campo dele existe. Um poder que desfaz atos (o retorno ao zero) pode apagar o campo, ou devolver alguém a um lugar que já acabou.
function recolher(w) {
  for (const k in w.camadas) if (k.startsWith('vazio:') && !w.campos.some(c => c.camada === k && c.tipo === 'vazio')) despejar(w, { ...w.camadas[k].porFora, camada: k });
  for (const o of w.lutadores) if (typeof o.camada === 'string' && o.camada.startsWith('vazio:') && !w.camadas?.[o.camada]) mudar(w, o, null, lugarLivre(w, { x: o.x, y: o.y, z: o.z, r: R_VAZIO }, o, o.r));
}
function passoVazio(w, c, dt) {
  const g = achar(w, c.dono); if (!g || g.morto || g.camada !== c.camada) return fecharVazio(w, c, true); c.vida -= dt; c.ate = w.t + dt + c.vida;
  for (const lista of [w.lutadores, w.corpos, w.tiros]) for (const o of lista) if (o.entraEm) { if (o.entraEm === c.camada && !o.morto && !o.camada) { const k = Math.min(1, (c.r - 0.3) / (Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z) || 1)); o.x = c.x + (o.x - c.x) * k; o.y = c.y + (o.y - c.y) * k; o.z = c.z + (o.z - c.z) * k; entrar(w, c, o); } delete o.entraEm; }
  for (const e of w.eventos) { // golpes na casca, vindos de fora
    if (e.t !== 'explosao' && e.t !== 'soco' || e.camada) continue; const r = Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z), alc = e.t === 'explosao' ? e.R : 0.9; if (r - c.r < alc) { const E = (e.E || 400) * (e.t === 'explosao' ? 0.3 : 1), n = r || 1; c.casca -= E * 10 / CASCA; fato(w, 'casca', { x: c.x + (e.x - c.x) / n * c.r, y: c.y + (e.y - c.y) / n * c.r, z: c.z + (e.z - c.z) / n * c.r, nx: (e.x - c.x) / n, ny: (e.y - c.y) / n, nz: (e.z - c.z) / n, E, quem: e.quem ?? e.autor, k: Math.max(0, c.casca) }); }
  }
  if (c.casca <= 0) fecharVazio(w, c, true); else if (c.vida <= 0) fecharVazio(w, c, false);
}
// Quem vê a esfera de fora: quebrá-la deixa o Gojo 8 s sem técnica, mas é preciso ser forte; fraco, longe dela.
lei('ideia', (w, l, x, r) => {
  if (l.camada) return; const ir = (gx, gz) => { if (!x.ve && l.ia && !(l.ia.esq?.ate > w.t)) l.ia.esq = { x: gx, z: gz, ate: w.t + 0.5, pulo: false }; }; // sem alvo à vista, o corpo vai direto
  for (const c of w.campos) {
    if (c.tipo !== 'vazio') continue; const dx = c.x - l.x, dy = c.y - l.y, dz = c.z - l.z, D = Math.hypot(dx, dy, dz) || 1, falta = D - c.r; if (falta > 25) continue; const S = moduloDe(l), p = { x: l.x + dx / D * Math.max(0.5, falta), y: l.y + dy / D * Math.max(0.5, falta), z: l.z + dz / D * Math.max(0.5, falta) }, forca = S?.forca || 0;
    if (forca >= 1500 && l.folego > 0.3 && x.vida > 0.45) { if (falta < S.alcance + 0.5) r.push({ botao: S.botoes[0].id, valor: 0.82, segura: 0.8, mira: p, firme: false, mover: { x: c.x, y: l.y, z: c.z }, motivo: 'quebrar a casca' }); else if (falta < 14) ir(dx / D, dz / D); }
    else if (falta < 10) ir(-dx / D, -dz / D);
  }
});

lei('passo', (w, dt) => {
  recolher(w); if (!w.campos.length) return;
  for (const c of w.campos.slice()) {
    if (c.tipo === 'azul') noLugar(w, c, () => passoAzul(w, c, dt)); else if (c.tipo === 'roxo') noLugar(w, c, () => passoRoxo(w, c, dt)); else if (c.tipo === 'vazio') passoVazio(w, c, dt);
    else if (c.tipo === 'infinito') { const l = achar(w, c.dono); if (!l || l.morto || l.stand?.id !== 'gojo') tirar(w, c); else { c.x = l.x; c.y = l.y; c.z = l.z; } }
    else if (c.tipo === 'vermelho') {
      const t = w.tiros.find(q => q.id === c.tiro), e = t ? null : w.eventos.find(q => q.t === 'cravou' && q.tiro === c.tiro), a = { x: c.x, y: c.y, z: c.z }, p = t || e || c, ux = p.x - a.x, uy = p.y - a.y, uz = p.z - a.z, u2 = ux * ux + uy * uy + uz * uz; let nasceu = false;
      // Convergência e divergência no mesmo ponto: o espaço ali deixa de ter medida.
      for (const z of w.campos) if (z.tipo === 'azul' && mesmaCamada(z, c) && z.trab > z.total * 0.4) { const k = u2 ? limitar(((z.x - a.x) * ux + (z.y - a.y) * uy + (z.z - a.z) * uz) / u2, 0, 1) : 0; if (Math.hypot(a.x + ux * k - z.x, a.y + uy * k - z.y, a.z + uz * k - z.z) < 0.8 + (z.r - 0.35)) { nascerRoxo(w, z.x, z.y, z.z, c.dx * 90, c.dy * 90, c.dz * 90, 1, c.dono); tirar(w, z); nasceu = true; const g = achar(w, c.dono), R = g?.stand?.id === 'gojo' && desperto(g) && g.stand.rec; if (R) { R.azul = Math.max(R.azul || 0, 14); R.vermelho = Math.max(R.vermelho || 0, 14); } break; } /* somar os dois cansa a técnica inteira */ }
      if (nasceu) { tirar(w, c); w.tiros = w.tiros.filter(q => q.id !== c.tiro); continue; }
      c.x = p.x; c.y = p.y; c.z = p.z; if (t) { const v = Math.hypot(t.vx, t.vy, t.vz); if (v > 5) { c.dx = t.vx / v; c.dy = t.vy / v; c.dz = t.vz / v; } } else { tirar(w, c); noLugar(w, c, () => repelir(w, c.x - c.dx * 0.15, c.y - c.dy * 0.15, c.z - c.dz * 0.15, { x: c.dx, y: c.dy, z: c.dz }, c.E, c.dono)); }
    }
  }
});

// ---------- o que cada um pode saber ----------
lei('sabe', (w, l, assunto, alvo) => {
  if (assunto === 'infinito') { if (l.id === alvo?.id) return true; return !!w.campos.find(c => c.tipo === 'infinito' && c.dono === alvo?.id && c.presos[l.id]); } // só descobre quem tentou chegar
  if (assunto === 'energia') return l.id === alvo?.id || l.stand?.id === 'gojo'; // Seis Olhos: fôlego e recarga alheios
  if (assunto === 'posicao' && l.stand?.id === 'gojo' && alvo && mesmaCamada(l, alvo) && Math.hypot(l.x - alvo.x, l.y - alvo.y, l.z - alvo.z) < 40) return true;
});

// ---------- corpo a corpo ----------
function bater(w, l, h) {
  const d = l.stand.d; if (!l.cmd.b.rajada || l.tonto > 0 || l.folego < 0.02 || d.carga > 0 || l.stand.preparo || d.passo) { d.soco = 0; d.seq = 0; return; }
  d.soco = (d.soco || 0) + h * 6.2; l.folego = Math.max(0, l.folego - 0.2 * h); if (d.soco < 1) return; d.soco -= 1; d.seq = (d.seq || 0) + 1; d.mao = -(d.mao || 1);
  const q = rumo(l), forte = d.seq % 6 === 0; let E = (forte ? 2000 : 700) * (d.zona > 0 ? 1.2 : 1);
  if (!(d.queimado > 0)) for (const o of [...vivos(w), ...w.corpos]) { // Azul no punho: o espaço entre os dois some
    if (o.id === l.id || o.parado || !mesmaCamada(o, l) || o.m > 400) continue; const x = o.x - l.x, y = o.y - l.y, z = o.z - l.z, n = Math.hypot(x, y, z) || 1e-6; if (n > 4.5 || n < 1 || (x * q.x + y * q.y + z * q.z) / n < 0.88 || distReal(w, l, o) > 5) continue;
    const v = (o.vx * x + o.vy * y + o.vz * z) / n, k = Math.min(9, 3 + n * 1.6) + v; if (k > 0) F.empurrar(w, o, -x / n * k * o.m, -y / n * k * o.m * 0.6, -z / n * k * o.m);
  }
  const flash = sorteio(w) < 0.015; if (flash) { E *= 2.5; d.zona = 20; l.folego = Math.min(1, l.folego + 0.2); }
  const r = F.socar(w, l, { x: l.x, y: l.y, z: l.z }, q, 1.7, 0.45, E, { tipo: 'soco', deStand: true, impulso: forte ? 1.5 : 0.45 }); if (flash && r?.alvos.length) fato(w, 'blackflash', { x: l.x + q.x * 1.5, y: l.y + q.y * 1.5, z: l.z + q.z * 1.5, quem: l.id, dx: q.x, dy: q.y, dz: q.z });
  const c = campoDe(w, l, 'infinito'); if (c) c.aberto = { dx: q.x, dy: q.y, dz: q.z, ate: w.t + (forte ? 0.12 : 0.07) }; // a janela justa para acertá-lo
  fato(w, 'soco', { x: l.x + q.x * 1.4, y: l.y + q.y * 1.4, z: l.z + q.z * 1.4, quem: l.id, E, stand: 'gojo', dx: q.x, dy: q.y, dz: q.z, forte });
}
function darPasso(w, l) {
  const c = l.cmd, m = Math.hypot(c.mx, c.mz), q = rumo(l); let dir = q, max = 14; if (m > 0.3 && (c.mx * q.x + c.mz * q.z) / m < 0.7) dir = { x: c.mx / m, y: 0, z: c.mz / m }; else max = Math.max(1.5, Math.min(14, q.d - 1.3)); if (l.chao && dir.y < 0) { const n = Math.hypot(dir.x, dir.z) || 1; dir = { x: dir.x / n, y: 0, z: dir.z / n }; }
  const b = raio(w, l.x, l.y, l.z, dir.x, dir.y, dir.z, max + l.r); const d = b ? b.d - l.r - 0.1 : max; if (d < 1) return false;
  l.stand.d.passo = { dx: dir.x, dy: dir.y, dz: dir.z, resta: d, v: 40 }; l.vx = l.vy = l.vz = 0; fato(w, 'passoAzul', { x: l.x, y: l.y, z: l.z, quem: l.id, dx: dir.x, dy: dir.y, dz: dir.z, d });
}
function andarPasso(w, l, h) { // Azul à frente comprime o caminho: ele cruza 14 m e o corpo quase não se move
  const d = l.stand.d, p = d.passo; if (!p) return; let u = Math.min(p.resta, p.v * h); p.resta -= u; l.vy = Math.max(0, l.vy);
  while (u > 1e-4 && d.passo) { const s = { x: p.dx * Math.min(u, 0.3), y: p.dy * Math.min(u, 0.3), z: p.dz * Math.min(u, 0.3) }; u -= 0.3; const vx = l.vx, vy = l.vy, vz = l.vz; l.vx = p.dx * 9; l.vy = p.dy * 9; l.vz = p.dz * 9; for (const f of leis.espaco) f(w, l, s); l.vx = vx; l.vy = vy; l.vz = vz; if (solidoEm(w, l.x + s.x + p.dx * l.r, l.y + s.y, l.z + s.z + p.dz * l.r)) { d.passo = null; break; } l.x += s.x; l.y = Math.max(l.y + s.y, alturaEm(w, l.x, l.z) + l.r); l.z += s.z; }
  if (p.resta <= 0.01 || l.tonto > 0) d.passo = null; if (!d.passo) { l.vx = p.dx * 6; l.vz = p.dz * 6; }
}

registrar({
  id: 'gojo', nome: 'Satoru Gojo', grito: '', cor: '#1238ff', alcance: 4.5, forca: 2300, semCorpo: true, nivelMax: 1,
  botoes: [
    { id: 'rajada', nome: 'Soco com Azul', icone: 'soco', modo: 'segurar' },
    { id: 'infinito', nome: 'Infinito', icone: 'infinito', modo: 'segurar', recarga: 0.4, ateNivel: 0 },
    { id: 'azul', nome: 'Azul', icone: 'azul', modo: 'segurar', recarga: 7, folego: 0.15 },
    { id: 'passo', nome: 'Passo', icone: 'passo', modo: 'toque', recarga: 2.5, folego: 0.15 },
    { id: 'vermelho', nome: 'Vermelho', icone: 'vermelho', modo: 'mira', recarga: 8, folego: 0.25, preparo: 0.35 },
    { id: 'roxo', nome: 'Roxo', icone: 'roxo', modo: 'segurar', recarga: 55, folego: 0.4, nivel: 1 },
    { id: 'vazio', nome: 'Vazio Ilimitado', icone: 'dominio', modo: 'toque', recarga: 160, folego: 0.5, nivel: 1, preparo: 1.1 },
  ],
  iniciar(w, l) { l.stand.d = { soco: 0, seq: 0, mao: 1, passo: null, carga: 0, queimado: 0, zona: 0, olhos: [] }; },
  impedido: (w, l, b) => l.stand.d.queimado > 0 && b !== 'rajada' || l.stand.d.carga > 0 || b === 'vazio' && !!l.camada, // um domínio não abre dentro de outro
  usar(w, l, b, mira) {
    const d = l.stand.d, q = rumo(l, l, mira);
    if (b === 'infinito') { const c = campoDe(w, l, 'infinito'); d.tecla = 0; d.ligou = !c; if (!c) { if (l.folego < 0.12) return false; ligar(w, l); } return; }
    if (b === 'azul') { const p = alvoAzul(w, l, mira); w.campos.push({ id: novoId(w, 'k'), tipo: 'azul', dono: l.id, quem: l.id, ...p, r: 0.35, GM: GM0, trab: E_AZUL, total: E_AZUL, vida: 2, idade: 0, guiado: true, mordida: {}, deStand: true, camada: l.camada || 0 }); fato(w, 'azul', { ...p, quem: l.id, deStand: true }); return; }
    if (b === 'passo') return darPasso(w, l);
    if (b === 'vermelho') { const x = l.x + q.x * 0.7, y = l.y + 0.25 + q.y * 0.7, z = l.z + q.z * 0.7, m = rumo(l, { x, y, z }, mira), t = F.atirar(w, l, { tipo: 'vermelho', x, y, z, vx: m.x * 60, vy: m.y * 60, vz: m.z * 60, r: 0.12, m: 0.3, leve: 0, vida: limitar(m.d / 60 + 0.03, 0.05, 1.3), deStand: true }); w.campos.push({ id: novoId(w, 'k'), tipo: 'vermelho', dono: l.id, quem: l.id, x, y, z, dx: m.x, dy: m.y, dz: m.z, r: 0.12, tiro: t.id, E: E_VERMELHO, deStand: true, camada: l.camada || 0 }); fato(w, 'vermelho', { x, y, z, quem: l.id, deStand: true }); return; }
    if (b === 'roxo') { d.carga = 1e-3; return; }
    if (b === 'vazio') { abrirVazio(w, l); }
  },
  soltar(w, l, b, mira) {
    const d = l.stand.d; if (b === 'infinito') { if (d.tecla !== undefined && d.tecla < 0.3 && !d.ligou) desligar(w, l); delete d.tecla; }
    if (b === 'azul') { const c = w.campos.find(q => q.tipo === 'azul' && q.dono === l.id && q.guiado); if (c) c.guiado = false; }
    if (b === 'roxo' && d.carga > 0) this.lancarRoxo(w, l, mira);
  },
  lancarRoxo(w, l, mira) {
    const d = l.stand.d, t = d.carga; d.carga = 0; if (t < 0.7) { fato(w, 'interrompido', { x: l.x, y: l.y, z: l.z, quem: l.id }); l.stand.rec.roxo = 6; return; } // mal formado: some na mão
    const q = rumo(l, l, mira), k = limitar(1 + (t - 1.1) / 1.5, 0.7, 2); nascerRoxo(w, l.x + q.x * 2, Math.max(l.y + q.y * 2, l.y - 0.1), l.z + q.z * 2, q.x * 90, q.y * 90, q.z * 90, k, l.id); F.empurrar(w, l, -q.x * 240 * k, 60, -q.z * 240 * k);
  },
  passo(w, l, h) {
    const d = l.stand.d; if (d.queimado > 0) d.queimado = Math.max(0, d.queimado - h); if (d.zona > 0) d.zona = Math.max(0, d.zona - h);
    if (d.carga > 0) { d.carga += h; if (l.tonto > 0) { d.carga = 0; fato(w, 'interrompido', { x: l.x, y: l.y, z: l.z, quem: l.id }); } else if (d.carga > 3) this.lancarRoxo(w, l, miraDe(l)); }
    andarPasso(w, l, h); bater(w, l, h); cuidarInfinito(w, l, h);
    if (desperto(l) && l.vida < l.vidaMax && l.folego > 0.2 && !(l.tonto > 0) && !(d.queimado > 0)) { l.vida = Math.min(l.vidaMax, l.vida + 1 * h); l.folego -= 0.05 * h; }
    if (w.tick % 10 === 0) d.olhos = vivos(w).filter(o => o !== l && mesmaCamada(o, l) && Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z) < 40).map(o => ({ id: o.id, x: o.x, y: o.y, z: o.z, folego: o.folego, stand: o.stand?.id || null, nivel: o.stand?.nivel || 0, preparo: o.stand?.preparo?.botao || null }));
  },
  acabar(w, l) { const v = campoDe(w, l, 'vazio'); if (v) fecharVazio(w, v, true); w.campos = w.campos.filter(c => c.dono !== l.id || !['infinito', 'azul', 'vazio'].includes(c.tipo)); },
  situacao(w, l) {
    const d = l.stand.d, c = campoDe(w, l, 'infinito'), a = campoDe(w, l, 'azul'), v = campoDe(w, l, 'vazio'), q = d.queimado > 0 ? { bloqueado: true, texto: Math.ceil(d.queimado) + ' s' } : {};
    return [{ botao: 'rajada', ligado: d.zona > 0, ...(c?.aberto ? { texto: 'aberto' } : {}) }, { botao: 'infinito', ligado: !!c, progresso: c ? (c.D - D0) / (D_MAX - D0) : 0, ...q }, { botao: 'azul', ligado: !!a, progresso: a ? limitar(a.trab / a.total, 0, 1) : 0, ...q }, { botao: 'passo', ...q }, { botao: 'vermelho', ...q },
      { botao: 'roxo', ligado: d.carga > 0, progresso: limitar(d.carga / 1.1, 0, 1), texto: d.carga > 1.1 ? Math.round(100 * limitar(1 + (d.carga - 1.1) / 1.5, 1, 2)) + '%' : undefined, ...q }, { botao: 'vazio', ligado: !!v, progresso: v ? v.vida / v.total : 0, ...q }];
  },
  ia: {
    distancia: (w, l, ctx) => l.stand.d.queimado > 0 ? [22, 40] : l.folego < 0.25 ? [14, 26] : ctx.alvo?.tonto > 0 || l.folego > 0.6 ? [1.2, 3] : [5, 11],
    // Infinito é fôlego: liga no último instante e desliga quando nada mais vem. Desligar com coisa parada na frente solta tudo.
    avaliar(w, l, ctx) {
      const r = [], a = ctx.alvo, d = l.stand.d, c = campoDe(w, l, 'infinito'), pr = ctx.pronto, ped = (ctx.ameacas || []).filter(q => q.E > 250), logo = ped.filter(q => q.t < 0.3), ini = ctx.inimigos || [], perto = ini.filter(i => i.dist < 5), Emax = Math.max(0, ...logo.map(q => q.E));
      if (d.queimado > 0) { if (a && a.dist < 2) r.push({ botao: 'rajada', valor: 0.45, segura: 0.4, motivo: 'só os punhos' }); return r; }
      if (!desperto(l)) {
        if (!c && l.folego > 0.12 && (logo.length || perto.some(i => i.dist < 2.4 && i.visto && !(i.tonto > 0)))) r.push({ botao: 'infinito', valor: logo.length ? 0.95 : 0.6, segura: 0.05, motivo: 'segurar o golpe' });
        const mira = a && a.visto && a.dist < 26 && (a.stand || a.arma) && !(a.tonto > 0); // à vista de quem atira, o campo fica ligado enquanto o fôlego deixa
        if (!c && mira && l.folego > 0.6) r.push({ botao: 'infinito', valor: 0.68, segura: 0.05, motivo: 'andar protegido' });
        if (c && !Object.keys(c.presos).length && !logo.length && !perto.length && !(mira && l.folego > 0.35)) r.push({ botao: 'infinito', valor: 0.7, segura: 0.05, motivo: 'poupar fôlego' });
        if (c && l.folego > 0.45 && perto.some(i => i.parede < 2.5 && i.dist < 3.5)) r.push({ botao: 'infinito', valor: 0.72, segura: 1.1, motivo: 'esmagar contra a parede' });
      }
      const fuga = ctx.fuga || Emax > 6000 && !(c && l.folego > 0.4); // golpe maior que o fôlego aguenta: sair
      if (pr('passo') && fuga) { const p = logo[0] || a; if (p) { const x = l.x - p.x, z = l.z - p.z, n = Math.hypot(x, z) || 1, s = (l.x * 7 + l.z * 3) % 2 > 1 ? 1 : -1; r.push({ botao: 'passo', valor: Emax > 6000 ? 0.92 : 0.7, mira: { x: l.x + (x / n * 0.5 + z / n * s) * 14, y: l.y + 1.5, z: l.z + (z / n * 0.5 - x / n * s) * 14 }, motivo: 'sair do caminho' }); } }
      if (!a) return r;
      if (a.dist < 4.3 && a.visto && l.folego > 0.12) r.push({ botao: 'rajada', valor: a.tonto > 0 ? 0.8 : a.dist < 2.5 ? 0.62 : 0.5, segura: a.tonto > 0 ? 1.4 : 0.7, motivo: 'puxar e bater' });
      if (pr('passo') && !fuga && a.dist > 5 && a.dist < 15 && l.folego > 0.55 && (a.tonto > 0 || a.costas || a.preparo)) r.push({ botao: 'passo', valor: 0.66, mira: a, motivo: 'aproveitar a brecha' });
      if (pr('azul') && a.visto && a.dist > 3.5 && a.dist < 13 && l.folego > 0.4) { // atrás dele: vem de costas. Entre dois inimigos: um bate no outro
        const o = ini.find(i => i.id !== a.id && Math.hypot(i.x - a.x, i.z - a.z) < 9 && i.dist < 15), k = 1 + 2.2 / a.dist, m = o ? { x: (a.x + o.x) / 2, y: (a.y + o.y) / 2 + 0.6, z: (a.z + o.z) / 2 } : a.dist < 9 ? { x: l.x + (a.x - l.x) * k, y: a.y + 0.8, z: l.z + (a.z - l.z) * k } : a;
        r.push({ botao: 'azul', valor: o ? 0.7 : a.parede < 3 ? 0.66 : 0.52, mira: m, segura: o ? 1.4 : 0.7, motivo: o ? 'um contra o outro' : 'puxar de costas' });
      }
      if (pr('vermelho') && ctx.ve && a.dist > 3.5 && a.dist < 40) { const p = ctx.mirar(a, 60, false); r.push({ botao: 'vermelho', valor: (a.dist < 14 ? 0.6 : 0.42) + (a.tonto > 0 || a.preparo ? 0.2 : 0) + (a.parede < 4 ? 0.1 : 0), mira: p, motivo: 'repelir contra o cenário' }); }
      if (desperto(l)) {
        const fila = ini.filter(i => i.visto && ((i.x - l.x) * (a.x - l.x) + (i.z - l.z) * (a.z - l.z)) / ((i.dist || 1) * (a.dist || 1)) > 0.985).length;
        if (pr('roxo') && a.dist > 6 && a.dist < 70 && l.folego > 0.45 && !logo.length) r.push({ botao: 'roxo', valor: Math.min(0.93, 0.45 + 0.15 * fila + (a.tonto > 1 ? 0.3 : 0) + (a.preparo ? 0.12 : 0) + (perto.length ? -0.25 : 0)), mira: ctx.prever ? ctx.prever(a, 0.15) : a, segura: a.tonto > 1 || a.dist < 18 ? 1.15 : 2.1, motivo: 'apagar a linha inteira' });
        const noRaio = ini.filter(i => i.dist < 7.5), fora = ini.filter(i => i.dist >= 9 && i.dist < 25 && i.visto).length; if (pr('vazio') && l.folego > 0.5 && noRaio.length && !fora && !logo.length) r.push({ botao: 'vazio', valor: noRaio.length > 1 ? 0.9 : a.vida < 85 || ctx.vida < 0.45 ? 0.85 : 0.5, motivo: 'ninguém age lá dentro' });
        const vz = campoDe(w, l, 'vazio'); if (vz && a.dist < 10) r.push(a.dist > 2.2 && pr('passo') ? { botao: 'passo', valor: 0.95, mira: a, motivo: 'chegar no indefeso' } : { botao: 'rajada', valor: 0.97, segura: 1, motivo: 'aproveitar o Vazio' });
      }
      return r;
    },
    combos: [
      { nome: 'Azul nas costas', valor: 0.74, quando: (w, l, x) => !!x.alvo && x.ve && x.pronto('azul') && x.pronto('passo') && l.folego > 0.6 && x.alvo.dist > 4 && x.alvo.dist < 11, aborta: (w, l, x) => !x.alvo || l.tonto > 0 || x.alvo.dist > 18,
        passos: [{ botao: 'azul', segura: 0.55, mira: (w, l, x) => atrasDe(l, x.alvo, 2) }, { botao: 'passo', mira: (w, l, x) => x.alvo, max: 0.6, ate: (w, l, x) => x.alvo.dist < 3 }, { botao: 'rajada', segura: 1.1, mira: (w, l, x) => x.alvo, andar: 'perto' }, { botao: 'vermelho', mira: (w, l, x) => x.alvo }] },
      { nome: 'Vermelho na parede', valor: 0.7, quando: (w, l, x) => !!x.alvo && x.ve && x.pronto('vermelho') && x.alvo.parede < 4 && x.alvo.dist > 2.5 && x.alvo.dist < 16, passos: [{ botao: 'vermelho', mira: (w, l, x) => x.mirar(x.alvo, 60, false) }, { botao: 'passo', mira: (w, l, x) => x.alvo, espera: 0.3 }, { botao: 'rajada', espera: 0.15, segura: 1.2, mira: (w, l, x) => x.alvo, andar: 'perto' }] },
      // Sem o botão do Roxo: basta pôr o Vermelho dentro do Azul.
      { nome: 'Roxo pela soma', valor: 0.86, quando: (w, l, x) => !!x.alvo && x.ve && x.pronto('azul') && x.pronto('vermelho') && l.folego > 0.7 && x.alvo.dist > 8 && x.alvo.dist < 45, aborta: (w, l, x) => !x.alvo || l.tonto > 0 || x.alvo.dist < 4,
        passos: [{ botao: 'azul', segura: 0.05, mira: (w, l, x) => noCaminho(l, x.alvo, 4.5), andar: 'parado' }, { botao: 'vermelho', mira: (w, l, x) => { const c = campoDe(w, l, 'azul'); return c ? { x: c.x, y: c.y, z: c.z } : x.alvo; }, andar: 'parado' }] },
      { nome: 'Vazio e fim', valor: 0.9, quando: (w, l, x) => !!x.alvo && desperto(l) && x.pronto('vazio') && l.folego > 0.6 && x.alvo.dist < 7 && x.alvo.vida < 90 && !(x.inimigos || []).some(i => i.dist > 9 && i.dist < 25 && i.visto), aborta: (w, l) => l.tonto > 0,
        passos: [{ botao: 'vazio', andar: 'perto', ate: (w, l) => !!campoDe(w, l, 'vazio'), max: 1.5 }, { botao: 'passo', mira: (w, l, x) => x.alvo }, { botao: 'rajada', espera: 0.15, segura: 4, mira: (w, l, x) => x.alvo, andar: 'perto' }, { andar: 'longe', espera: 1.5 }] },
      { nome: 'Azul alto e Roxo', valor: 0.84, quando: (w, l, x) => !!x.alvo && desperto(l) && x.ve && x.pronto('roxo') && x.pronto('azul') && l.folego > 0.75 && x.alvo.dist > 7 && x.alvo.dist < 14, aborta: (w, l) => l.tonto > 0, passos: [{ botao: 'azul', segura: 0.8, mira: (w, l, x) => ({ x: x.alvo.x, y: x.alvo.y + 1.5, z: x.alvo.z }) }, { botao: 'roxo', segura: 1.15, mira: (w, l, x) => { const c = campoDe(w, l, 'azul'); return c || x.alvo; }, andar: 'parado' }] },
    ],
  },
});
const atrasDe = (l, a, m) => { const x = a.x - l.x, z = a.z - l.z, n = Math.hypot(x, z) || 1; return { x: a.x + x / n * m, y: a.y + 0.8, z: a.z + z / n * m }; };
const noCaminho = (l, a, m) => { const x = a.x - l.x, y = a.y - l.y, z = a.z - l.z, n = Math.hypot(x, y, z) || 1; return { x: l.x + x / n * m, y: l.y + y / n * m + 0.15, z: l.z + z / n * m }; };
