// Dano, impulso e a matemática dos corpos rígidos: o que todas as partes da física usam.
import { VIDA, sorteio } from './base.js';
import { leis } from './leis.js';
import { fato, novoId } from './mundo.js';
import { removerEstrutura, aqui } from './voxel.js';

export const LIMIAR = 200, POR_J = 1 / 100; // vida perdida = (energia − 200 J) / 100
// Tira vida. d: { E, autor, tipo, x, y, z, origem } em joules, ou { dano } direto. Quem está com ritmo 0 só sente depois.
export function ferir(w, alvo, d) {
  if (alvo.morto) return 0; d.dano ??= Math.max(0, (d.E - LIMIAR) * POR_J); d.alvo = alvo.id;
  if (!d.julgado) for (const f of leis.dano) f(w, alvo, d); // o que ficou guardado já passou pelas leis quando chegou
  if (!(d.dano > 0)) return 0; if (d.julgado) { if (alvo.pancada) alvo.pancada.t = w.t; for (const g of alvo.golpes || []) if (g.autor === d.autor && g.tipo === d.tipo) g.t = w.t; } // só agora ele sente
  if (alvo.ritmo === 0) { (alvo.guardado ||= []).push({ ...d, julgado: true }); return 0; }
  alvo.vida -= d.dano; alvo.ultimo = { autor: d.autor ?? null, t: w.t, tipo: d.tipo };
  fato(w, 'dano', { x: alvo.x, y: alvo.y, z: alvo.z, alvo: alvo.id, autor: d.autor, n: d.dano, tipo: d.tipo });
  if (alvo.vida <= 0) morrer(w, alvo, d);
  return d.dano;
}
export function morrer(w, l, d = {}) {
  if (l.morto) return; l.vida = 0; for (const f of leis.morte) if (f(w, l, d) === false) return; l.morto = true; l.mortoEm = w.t; const a = w.lutadores.find(q => q.id === d.autor); if (a && a !== l && !l.copia) { a.abates++; l.mortoPor = a.id; }
  fato(w, 'morreu', { x: l.x, y: l.y, z: l.z, alvo: l.id, autor: d.autor, tipo: d.tipo, m: l.m });
}
// Quem mexeu por último com este corpo ou lutador: uma queda ou um esmagamento conta para essa pessoa.
export const culpado = (w, o) => o.tipo === 'lutador' ? o.ultimo && w.t - o.ultimo.t < 5 ? o.ultimo.autor ?? undefined : undefined : o.autor;
// Impulso em kg·m/s. Com ritmo 0 a velocidade guarda o impulso e ele aparece quando o tempo volta.
export function empurrar(w, o, ix, iy, iz) { o.vx += ix / o.m; o.vy += iy / o.m; o.vz += iz / o.m; if (iy > 0) o.chao = false; if (o.parado) acordar(o); }
// O mesmo, aplicado num ponto do mundo: corpo rígido também gira.
export function empurrarEm(w, o, ix, iy, iz, x, y, z) {
  empurrar(w, o, ix, iy, iz); if (!o.I) return;
  matriz(o.q, RA); const rx = x - o.x, ry = y - o.y, rz = z - o.z; girarInv(o, RA, ry * iz - rz * iy, rz * ix - rx * iz, rx * iy - ry * ix); o.wx += T[0]; o.wy += T[1]; o.wz += T[2];
}
export function acordar(o) { o.parado = false; o.sono = 0; }

// ---------- rotação ----------
export const RA = new Float64Array(9), RB = new Float64Array(9), T = new Float64Array(3); // rascunho, nunca guarda estado
export function matriz(q, R) {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w);
  R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w);
  R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); return R;
}
// T = R · I⁻¹ · Rᵀ · t
export function girarInv(b, R, tx, ty, tz) {
  const a = (R[0] * tx + R[3] * ty + R[6] * tz) / b.I[0], c = (R[1] * tx + R[4] * ty + R[7] * tz) / b.I[1], d = (R[2] * tx + R[5] * ty + R[8] * tz) / b.I[2];
  T[0] = R[0] * a + R[1] * c + R[2] * d; T[1] = R[3] * a + R[4] * c + R[5] * d; T[2] = R[6] * a + R[7] * c + R[8] * d;
}
export function rodar(q, wx, wy, wz, h) {
  const [x, y, z, w] = q, k = h / 2; let a = x + k * (wx * w + wy * z - wz * y), b = y + k * (wy * w + wz * x - wx * z), c = z + k * (wz * w + wx * y - wy * x), d = w - k * (wx * x + wy * y + wz * z);
  const n = 1 / Math.hypot(a, b, c, d); q[0] = a * n; q[1] = b * n; q[2] = c * n; q[3] = d * n;
}
export const qGiro = g => [0, Math.sin(g / 2), 0, Math.cos(g / 2)]; // 0 = +z, como `olhar`

// ---------- corpos ----------
/* Corpo sem `I` é esfera de raio r. Rígido tem ainda:
   I: inércia [x,y,z] nos eixos dele; pts: pontos de contato [x,y,z, x,y,z, ...] a partir do centro de massa; rb: raio que envolve tudo;
   h: meias medidas da caixa, ou est + c: grade de bloquinhos e onde fica o centro de massa dentro dela.
   Ponto do mundo = posição + q · (ponto na grade − c). */
export function criarCorpo(w, o) {
  const c = { id: novoId(w, 'c'), tipo: 'corpo', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.3, m: 10, q: [0, 0, 0, 1], wx: 0, wy: 0, wz: 0, quica: 0.15, parado: false, sono: 0, ritmo: 1, nasceu: w.t, ...o }; c.onde ??= Object.freeze([c.x, c.z]); // `onde`: lugar onde a matéria nasceu
  if (c.camada === undefined && aqui()) c.camada = aqui().id; c.fase = w.proximo & 15; congelar(c); w.corpos.push(c); return c;
}
// Medidas do corpo são trocadas inteiras, nunca mexidas por dentro: congeladas, as fotos do histórico as compartilham.
export function congelar(c) { for (const k of ['pts', 'I', 'h', 'c', 'dim']) if (c[k]) Object.freeze(c[k]); }
export function tirarCorpo(w, c) { if (c.fim) return; c.fim = true; const i = w.corpos.indexOf(c); if (i >= 0) w.corpos.splice(i, 1); if (c.est) { const e = w.est.get(c.est); if (e) removerEstrutura(w, e); if (w.abalados) delete w.abalados[c.est]; } }
export function ptsCaixa(hx, hy, hz) {
  const r = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) r.push(x * hx, y * hy, z * hz);
  if (hz > hx * 1.6) for (const x of [-1, 1]) for (const y of [-1, 1]) r.push(x * hx, y * hy, 0); if (hy > hx * 2.5) for (const x of [-1, 1]) for (const z of [-1, 1]) r.push(x * hx, 0, z * hz); return r;
}
export const inerciaCaixa = (m, hx, hy, hz) => [m / 3 * (hy * hy + hz * hz), m / 3 * (hx * hx + hz * hz), m / 3 * (hx * hx + hy * hy)];
export function criarCaixa(w, { h, m, giro = 0, ...o }) { return criarCorpo(w, { m, h, I: inerciaCaixa(m, ...h), pts: ptsCaixa(...h), rb: Math.hypot(...h), r: Math.cbrt(h[0] * h[1] * h[2]) * 1.1, q: qGiro(giro), ...o }); }
export const TANQUE = 45000; // J que um carro aguenta antes de o tanque explodir
export function criarCarro(w, { x, z, y, giro = 0, m = 900, h = [0.9, 0.7, 2.1], ...o }) {
  return criarCaixa(w, { tipo: 'carro', x, y: y ?? h[1], z, giro, m, h, quica: 0.2, casco: 0, freio: true, ...o });
}
const LIMITE_CACOS = 70;
export function criarCaco(w, x, y, z, mat, vx, vy, vz, autor, massa) {
  let n = 0, velho = null; for (const c of w.corpos) if (c.tipo === 'caco') { n++; if (c.parado && !velho) velho = c; }
  if (n >= LIMITE_CACOS) { if (!velho) return null; tirarCorpo(w, velho); }
  const r = 0.09 + sorteio(w) * 0.12;
  return criarCorpo(w, { tipo: 'caco', x, y, z, vx, vy, vz, r, m: massa * (0.03 + r * 0.6), mat, wx: (sorteio(w) - 0.5) * 14, wy: (sorteio(w) - 0.5) * 14, wz: (sorteio(w) - 0.5) * 14, quica: 0.25, vida: 7 + sorteio(w) * 7, autor });
}

// ---------- esfera contra grade de bloquinhos (coordenadas a partir do canto) ----------
export const Q = { pen: 0, nx: 0, ny: 0, nz: 0, i: -1 };
const cheio = (e, x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < e.nx && y < e.ny && z < e.nz && e.mat[(y * e.nz + z) * e.nx + x] !== 0;
// `e.liso` { eixo 0|2, y: altura do piso em cada divisa, topo: bloquinho de cima de cada fatia, guarda }: pontes em curva. O piso entre as muretas é a curva, não os degraus; onde o bloquinho sumiu, é buraco.
export function doLiso(e, x, y, z) { const K = e.liso, a = K.eixo ? z : x, c = K.eixo ? x : z, t = K.topo[a]; return c > 0 && c < (K.eixo ? e.nx : e.nz) - 1 && (y === t || y === t - 1); }
export function pisoLiso(e, cx, cy, cz, r) {
  const K = e.liso, t = (K.eixo ? cz : cx) * 2, c = Math.floor((K.eixo ? cx : cz) * 2), a = Math.floor(t); if (a < 0 || a >= K.topo.length || c < 1 || c >= (K.eixo ? e.nx : e.nz) - 1) return false; const i = (K.topo[a] * e.nz + (K.eixo ? a : c)) * e.nx + (K.eixo ? c : a); if (!e.mat[i]) return false;
  const s = K.y[a + 1] - K.y[a], g = 1 / Math.sqrt(1 + s * s), d = (cy - (K.y[a] + s * (t - a)) / 2) * g, cima = d > -.5, pen = cima ? r - d : r + 1 + d; if (pen <= Q.pen) return false; const m = cima ? 1 : -1; Q.pen = pen; Q.i = i; Q.ny = g * m; Q.nx = K.eixo ? 0 : -s * g * m; Q.nz = K.eixo ? -s * g * m : 0; return true;
}
// Contato mais fundo, em Q. Quina coberta por um vizinho não conta: é o que deixa deslizar sem travar nas emendas.
export function esferaGrade(e, cx, cy, cz, r) {
  Q.pen = 0; Q.i = -1; const S = 2, K = e.liso || null; if (K) pisoLiso(e, cx, cy, cz, r);
  const x0 = Math.max(0, Math.floor((cx - r) * S)), x1 = Math.min(e.nx - 1, Math.floor((cx + r) * S)), y0 = Math.max(0, Math.floor((cy - r) * S)), y1 = Math.min(e.ny - 1, Math.floor((cy + r) * S)), z0 = Math.max(0, Math.floor((cz - r) * S)), z1 = Math.min(e.nz - 1, Math.floor((cz + r) * S));
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0, i = (y * e.nz + z) * e.nx + x0; x <= x1; x++, i++) {
    if (!e.mat[i] || K && doLiso(e, x, y, z)) continue; const X = x / S, Y = y / S, Z = z / S, L = 0.5;
    const dx = cx < X ? cx - X : cx > X + L ? cx - X - L : 0, dy = cy < Y ? cy - Y : cy > Y + L ? cy - Y - L : 0, dz = cz < Z ? cz - Z : cz > Z + L ? cz - Z - L : 0, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= r * r) continue;
    if (d2 > 1e-12) {
      const varios = (dx !== 0) + (dy !== 0) + (dz !== 0) > 1;
      if (varios && (dx && cheio(e, x + (dx > 0 ? 1 : -1), y, z) || dy && cheio(e, x, y + (dy > 0 ? 1 : -1), z) || dz && cheio(e, x, y, z + (dz > 0 ? 1 : -1)))) continue;
      const d = Math.sqrt(d2); if (r - d > Q.pen) { Q.pen = r - d; Q.nx = dx / d; Q.ny = dy / d; Q.nz = dz / d; Q.i = i; }
    } else if (sairDoBloco(e, x, y, z, cx - X, cy - Y, cz - Z)) { const p = r + S_.d; if (p > Q.pen) { Q.pen = p; Q.nx = S_.x; Q.ny = S_.y; Q.nz = S_.z; Q.i = i; } }
    else if (Q.i < 0) { Q.pen = 0.25; Q.nx = 0; Q.ny = 1; Q.nz = 0; Q.i = i; }
  }
  return Q.i >= 0;
}
// Face livre mais próxima de um ponto dentro de um bloquinho, em S_.
export const S_ = { d: 0, x: 0, y: 0, z: 0 };
export function sairDoBloco(e, x, y, z, u, v, t) {
  let m = 9; const L = 0.5;
  if (u < m && !cheio(e, x - 1, y, z)) { m = u; S_.x = -1; S_.y = 0; S_.z = 0; } if (L - u < m && !cheio(e, x + 1, y, z)) { m = L - u; S_.x = 1; S_.y = 0; S_.z = 0; }
  if (t < m && !cheio(e, x, y, z - 1)) { m = t; S_.x = 0; S_.y = 0; S_.z = -1; } if (L - t < m && !cheio(e, x, y, z + 1)) { m = L - t; S_.x = 0; S_.y = 0; S_.z = 1; }
  if (v < m && !cheio(e, x, y - 1, z)) { m = v; S_.x = 0; S_.y = -1; S_.z = 0; } if (L - v < m && !cheio(e, x, y + 1, z)) { m = L - v; S_.x = 0; S_.y = 1; S_.z = 0; }
  S_.d = m; return m < 9;
}
// Esfera do mundo contra um corpo rígido (R = matriz dele). Normal em Q, no mundo, saindo do corpo. Q.i = bloquinho.
export function esferaRigido(w, b, R, x, y, z, r) {
  const dx = x - b.x, dy = y - b.y, dz = z - b.z; if (dx * dx + dy * dy + dz * dz > (b.rb + r) ** 2) return false;
  const a = R[0] * dx + R[3] * dy + R[6] * dz, c = R[1] * dx + R[4] * dy + R[7] * dz, d = R[2] * dx + R[5] * dy + R[8] * dz;
  if (b.est) { const e = w.est.get(b.est); if (!e || !esferaGrade(e, a + b.c[0], c + b.c[1], d + b.c[2], r)) return false; }
  else {
    const [hx, hy, hz] = b.h, px = a < -hx ? -hx : a > hx ? hx : a, py = c < -hy ? -hy : c > hy ? hy : c, pz = d < -hz ? -hz : d > hz ? hz : d, ex = a - px, ey = c - py, ez = d - pz, q = Math.hypot(ex, ey, ez);
    if (q >= r) return false; Q.i = 0;
    if (q > 1e-6) { Q.pen = r - q; Q.nx = ex / q; Q.ny = ey / q; Q.nz = ez / q; }
    else { const fx = hx - Math.abs(a), fy = hy - Math.abs(c), fz = hz - Math.abs(d); Q.nx = Q.ny = Q.nz = 0; if (fy <= fx && fy <= fz) { Q.ny = c < 0 ? -1 : 1; Q.pen = r + fy; } else if (fx <= fz) { Q.nx = a < 0 ? -1 : 1; Q.pen = r + fx; } else { Q.nz = d < 0 ? -1 : 1; Q.pen = r + fz; } }
  }
  const n0 = Q.nx, n1 = Q.ny, n2 = Q.nz; Q.nx = R[0] * n0 + R[1] * n1 + R[2] * n2; Q.ny = R[3] * n0 + R[4] * n1 + R[5] * n2; Q.nz = R[6] * n0 + R[7] * n1 + R[8] * n2; return true;
}
export { VIDA };
