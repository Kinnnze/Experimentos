// Andar pela cidade: chão e passagem medidos no cenário de agora, então buraco, parede aberta e entulho mudam o caminho sozinhos.
import { RAIO, limitar } from '../sim/base.js';
import { alturaEm, solidoEm } from '../sim/voxel.js';
import * as FIS from '../sim/fisica.js';

export const DEGRAU = 0.57, PULO = 1.28, QUEDA = 6.2, VAO = 7; // m: sobe andando, sobe pulando, desce sem ferir, vão que o pulo cobre
// Altura do chão sob (x, z) para quem tem os pés em `pe`. NaN: bloqueado por algo mais alto que `sobe`. Muito fundo: devolve o fundo mesmo assim.
export function piso(w, x, pe, z, sobe = DEGRAU, desce = 30) {
  const t = alturaEm(w, x, z), topo = pe + sobe; if (t > topo) return NaN; if (solidoEm(w, x, topo, z)) return NaN;
  for (let y = topo - 0.25, fim = Math.max(t, pe - desce); y > fim; y -= 0.25) if (solidoEm(w, x, y, z)) { let a = y, b = y + 0.25; for (let k = 0; k < 3; k++) { const m = (a + b) / 2; if (solidoEm(w, x, m, z)) a = m; else b = m; } return b; }
  return t;
}
const F = 0.34;
export function cabe(w, x, pe, z) {
  for (const h of [0.72, 0.22]) { const y = pe + h; if (solidoEm(w, x, y, z) || solidoEm(w, x + F, y, z) || solidoEm(w, x - F, y, z) || solidoEm(w, x, y, z + F) || solidoEm(w, x, y, z - F)) return false; } return true;
}
// Anda um passo curto a partir dos pés `pe`. Devolve a nova altura dos pés, ou NaN.
export function passar(w, x, pe, z, sobe = DEGRAU, desce = QUEDA) {
  let f = piso(w, x, pe, z, sobe, desce + 0.26); if (f !== f || f < pe - desce) return NaN; // mais fundo que isso não interessa
  { // o corpo tem largura: a beirada mais alta sob ele manda
    for (let k = 0; k < 4; k++) { const g = piso(w, x + (k === 0 ? 0.25 : k === 1 ? -0.25 : 0), pe, z + (k === 2 ? 0.25 : k === 3 ? -0.25 : 0), sobe, 1); if (g === g && g > f) f = g; }
  }
  return cabe(w, x, f, z) ? f : NaN;
}
export const pesDe = l => l.y - (l.r || RAIO);
// Quanto dá para andar numa direção. { d, pe, pulo: precisou pular em d, borda: caiu mais que QUEDA em d }
export function sonda(w, x, pe, z, dx, dz, max, passo = 0.5) {
  let d = 0, pulo = -1; const r = { d: 0, pe, pulo: -1, borda: false, x, z };
  while (d < max) {
    d = Math.min(max, d + passo); const X = x + dx * d, Z = z + dz * d; if (X < 0.6 || Z < 0.6 || X > w.lado - 0.6 || Z > w.lado - 0.6) return r;
    let f = passar(w, X, r.pe, Z); if (f !== f) { const q = piso(w, X, r.pe, Z); if (q === q && q < r.pe - QUEDA) { r.borda = true; return r; } f = passar(w, X, r.pe, Z, PULO); if (f !== f) return r; if (pulo < 0) pulo = d; }
    r.d = d; r.pe = f; r.x = X; r.z = Z; r.pulo = pulo;
  }
  return r;
}
export function podeReto(w, a, b, max = 16) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > max) return false; if (d < 0.05) return Math.abs(b.y - a.y) < 1.2; const r = sonda(w, a.x, a.y - RAIO, a.z, dx / d, dz / d, d); return r.d >= d - 0.3 && Math.abs(r.pe + RAIO - b.y) < 1.3;
}

// ---------- fila de prioridade ----------
class Fila { constructor(k = [], v = []) { this.k = k; this.v = v; } get n() { return this.k.length; }
  põe(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  tira() { const K = this.k, V = this.v, r = V[0], k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; } }

// ---------- malha local ---------- A* em passos de 0,5 m sobre o cenário como está agora. Lista plana [x,y,z, ...] ou null.
const VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
/* A busca anda em fatias: `abrirMalha` devolve o estado dela, só dado puro (vai em l.ia e nas fotos), e `seguirMalha` abre até `casas` casas por vez.
   nos: 6 números por nó [i, j, y, custo, pai, fechado]; tab: tabela de dispersão, casa + altura → nó (−1: vazio); k, v: a fila de prioridade. */
export function abrirMalha(a, b, limite = 900, raio = 26) {
  const y0 = a.y - RAIO, s = { x0: a.x, z0: a.z, y0, gx: (b.x - a.x) / 0.5, gz: (b.z - a.z) / 0.5, gy: b.y - RAIO, R: raio / 0.5, limite, melhor: 0, mh: 0, nos: [0, 0, y0, 0, -1, 0], tab: new Array(8192).fill(-1), k: [], v: [] };
  s.mh = Math.hypot(s.gx, s.gz) + Math.abs(s.gy - y0) * 1.6; s.tab[lugarNa(s, 0, 0, y0)] = 0; s.k.push(s.mh * 1.5); s.v.push(0); return s;
}
const alturaNa = (s, y) => Math.round((y - s.y0) * 1.5) & 63;
function lugarNa(s, i, j, y) { // onde este nó está, ou onde caberia
  const N = s.nos, T = s.tab, a = alturaNa(s, y); let h = Math.imul(((i + 256) * 512 + j + 256) * 64 + a, 0x9e3779b1) >>> 19; for (;;) { const q = T[h]; if (q < 0 || N[q * 6] === i && N[q * 6 + 1] === j && alturaNa(s, N[q * 6 + 2]) === a) return h; h = h + 1 & 8191; }
}
// undefined: ainda procurando. null: não há para onde ir. Lista plana [x,y,z, ...] com `chegou`: achou, ou o mais perto que deu.
export function seguirMalha(w, s, casas = Infinity) {
  const P = 0.5, { x0, z0, gx, gz, gy, R, nos, tab } = s, fila = new Fila(s.k, s.v), h = (i, j, y) => Math.hypot(gx - i, gz - j) * 1 + Math.abs(gy - y) * 1.6; let fim = -1;
  // Uma casa é tentada a partir de até 8 vizinhas, quase sempre da mesma altura: a conta vale para todas nesta fatia.
  const feitas = new Map(), entra = (i, j, pe, X, Z, pula) => { const c = (i + 256) * 512 + j + 256; let m = feitas.get(c); if (!m || m.pe !== pe) feitas.set(c, m = { pe, anda: passar(w, X, pe, Z), pula: undefined }); return pula ? m.pula ??= passar(w, X, pe, Z, PULO) : m.anda; };
  while (fila.n && s.limite > 0 && nos.length < 40000) {
    if (casas-- <= 0) return undefined; s.limite--; const k = fila.tira(), K = k * 6; if (nos[K + 5]) continue; nos[K + 5] = 1; const ni = nos[K], nj = nos[K + 1], ny = nos[K + 2], q = h(ni, nj, ny); if (q < s.mh) { s.mh = q; s.melhor = k; } if (Math.abs(gx - ni) < 1.5 && Math.abs(gz - nj) < 1.5 && Math.abs(gy - ny) < 1.2) { fim = k; break; }
    for (const [di, dj, c] of VIZ) {
      const i = ni + di, j = nj + dj; if (i > R || j > R || i < -R || j < -R) continue; const X = x0 + i * P, Z = z0 + j * P; if (X < 1 || Z < 1 || X > w.lado - 1 || Z > w.lado - 1) continue;
      let y = entra(i, j, ny, X, Z, false), extra = 0; if (y !== y) { if (c > 1) continue; y = entra(i, j, ny, X, Z, true); if (y !== y) continue; extra = 2; }
      if (ny - y > 1) extra += (ny - y) * 0.6; const g = nos[K + 3] + c + extra, t = lugarNa(s, i, j, y), v = tab[t]; if (v >= 0 && nos[v * 6 + 3] <= g) continue; const novo = tab[t] = nos.length / 6; fila.põe(g + h(i, j, y) * 1.5, novo); nos.push(i, j, y, g, k, 0);
    }
  }
  const alvo = fim >= 0 ? fim : s.melhor; if (!alvo) return null; const l = []; for (let k = alvo; k > 0; k = nos[k * 6 + 4]) l.push(k * 6); l.reverse(); const r = [];
  for (let k = 0; k < l.length; k++) { const p = k ? l[k - 1] : 0, n = l[k], q = l[k + 1]; if (q !== undefined && nos[q] - nos[n] === nos[n] - nos[p] && nos[q + 1] - nos[n + 1] === nos[n + 1] - nos[p + 1] && Math.abs(nos[q + 2] - nos[n + 2]) < 0.1 && Math.abs(nos[n + 2] - nos[p + 2]) < 0.1) continue; r.push(x0 + nos[n] * P, nos[n + 2] + RAIO, z0 + nos[n + 1] * P); }
  return Object.assign(r, { chegou: fim >= 0 });
}
export const malha = (w, a, b, limite, raio) => seguirMalha(w, abrirMalha(a, b, limite, raio));

// ---------- grafo da cidade ---------- vetores tipados de sim/cidade/nav.js: x, y, z, tipo, ini, viz, gIni, gNos (casas de `cel` m).
const RASC = new WeakMap(); // rascunho por grafo, só para a busca
export const grafoDe = w => w.cidade?.nav || null;
export function noPerto(N, x, y, z, rmax = 3) {
  const C = N.cel, i0 = Math.floor(x / C), j0 = Math.floor(z / C); let m = -1, md = 1e9;
  for (let r = 0; r <= rmax; r++) { for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) { if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || i < 0 || j < 0 || i >= N.m || j >= N.m) continue; const c = j * N.m + i; for (let k = N.gIni[c]; k < N.gIni[c + 1]; k++) { const q = N.gNos[k], d = Math.hypot(N.x[q] - x, (N.y[q] - y) * 3, N.z[q] - z); if (d < md) { md = d; m = q; } } } if (m >= 0 && md < (r + 0.5) * C) break; }
  return m;
}
// O nó de partida precisa ser alcançável andando reto: entre os perto, o primeiro que passa no teste.
function noDaqui(w, N, a, maus) {
  const C = N.cel, i0 = Math.floor(a.x / C), j0 = Math.floor(a.z / C), l = [];
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { if (i < 0 || j < 0 || i >= N.m || j >= N.m) continue; const c = j * N.m + i; for (let k = N.gIni[c]; k < N.gIni[c + 1]; k++) { const q = N.gNos[k], d = Math.hypot(N.x[q] - a.x, (N.y[q] - a.y) * 5, N.z[q] - a.z); if (d < 14) l.push([d, q]); } }
  l.sort((p, q) => p[0] - q[0]); for (const [, q] of l.slice(0, 5)) if (podeReto(w, a, { x: N.x[q], y: N.y[q], z: N.z[q] })) return q; const m = l.find(p => !maus || !maus.includes(p[1])) || l[0]; return m ? -2 - m[1] : noPerto(N, a.x, a.y, a.z);
}
// Caminho pelo grafo, lista plana [x,y,z, ...] com `ids`. `ruins`: ligações que este bot viu fechadas. Se não alcança, vai até o ponto mais perto.
export function pelaCidade(w, a, b, ruins = [], limite = 3000, maus = null) { // maus: pontos de partida que a busca de perto já viu que não alcança
  const N = grafoDe(w); if (!N) return null; let s = noDaqui(w, N, a, maus), solto = false; if (s < -1) { s = -2 - s; solto = true; } const t = noPerto(N, b.x, b.y, b.z, 5); if (s < 0 || t < 0) return null; let R = RASC.get(N); if (!R) RASC.set(N, R = { g: new Float32Array(N.n), de: new Int32Array(N.n), ver: new Uint32Array(N.n), feito: new Uint32Array(N.n), vez: 0 });
  const { x, y, z, ini, viz } = N, { g, de, ver, feito } = R, v = ++R.vez, fila = new Fila(), X = x[t], Y = y[t], Zt = z[t], h = i => Math.hypot(x[i] - X, z[i] - Zt) + Math.abs(y[i] - Y) * 1.5; g[s] = 0; de[s] = -1; ver[s] = v; fila.põe(h(s), s); let melhor = s, mh = h(s);
  const Z = w.zona, zr = Z?.dano > 0 ? Z.r * Z.r : 1e9;
  while (fila.n && limite > 0) {
    const k = fila.tira(); if (feito[k] === v) continue; feito[k] = v; limite--; if (k === t) { melhor = t; break; } const q = h(k); if (q < mh) { mh = q; melhor = k; }
    for (let e = ini[k]; e < ini[k + 1]; e++) { const j = viz[e]; if (feito[j] === v || ruins.length && ruins.includes(Math.min(j, k) * 65536 + Math.max(j, k))) continue; const c = g[k] + Math.hypot(x[j] - x[k], (y[j] - y[k]) * 1.6, z[j] - z[k]) * ((x[j] - Z.x) ** 2 + (z[j] - Z.z) ** 2 > zr ? 1.7 : 1); if (ver[j] === v && g[j] <= c) continue; ver[j] = v; g[j] = c; de[j] = k; fila.põe(c + h(j) * 1.25, j); }
  }
  const l = []; for (let k = melhor; k >= 0; k = de[k]) l.push(k); l.reverse(); const r = []; for (const k of l) r.push(x[k], y[k], z[k]); r.ids = l; r.solto = solto; r.chegou = melhor === t; return r;
}

// ---------- desvio contínuo ----------
const ANG = [0, 0.4, -0.4, 0.8, -0.8, 1.25, -1.25, 1.75, -1.75, 2.4, -2.4];
const blocos = []; // rascunho
export function corposPerto(w, l, r) { blocos.length = 0; for (const c of w.corpos) { if (c.tipo === 'caco' || c.m < 25 || (c.camada || 0) !== (l.camada || 0)) continue; const R = (c.rb || c.r) + 0.5; if (Math.abs(c.x - l.x) < r + R && Math.abs(c.z - l.z) < r + R && Math.abs(c.y - l.y) < R + 1) blocos.push(c); }
  if (FIS.propsPerto && (l.y - alturaEm(w, l.x, l.z)) < 2) FIS.propsPerto(w, l.x, l.z, r, p => { if (p.tipo !== 'arbusto') blocos.push({ x: p.x, y: l.y, z: p.z, r: Math.max(0.15, FIS.medidasProp(p).r) }); }); return blocos; }
function livreDeCorpos(l, dx, dz, max) {
  let d = max; for (const c of blocos) { const ex = c.x - l.x, ez = c.z - l.z, t = ex * dx + ez * dz, R = Math.min(c.rb || c.r, c.h ? Math.max(c.h[0], c.h[2]) : 9) * 0.85 + 0.45; if (t <= 0) continue; const p = Math.abs(ex * dz - ez * dx); if (p < R) d = Math.min(d, Math.max(0, t - Math.sqrt(R * R - p * p))); } return d;
}
// Dado para onde quer ir, escolhe a direção livre mais parecida. `nota(dx,dz)` soma preferências de luta. Devolve { x, z, pulo, livre, preso }.
export function desviar(w, l, ang, alcance = 2.4, lado = 0, nota = null, medoBorda = QUEDA) {
  if (!Number.isFinite(ang)) ang = l.olhar || 0; const pe = pesDe(l); corposPerto(w, l, alcance); let m = null, mv = -1e9;
  for (const a of ANG) {
    const g = ang + a, dx = Math.sin(g), dz = Math.cos(g), s = sonda(w, l.x, pe, l.z, dx, dz, alcance, 0.6), c = livreDeCorpos(l, dx, dz, alcance); let d = Math.min(s.d, c), pulo = s.pulo >= 0 && s.pulo < 1.5 || c < 1.3 && s.d > c + 1;
    if (s.borda && s.d < 1.3) { for (const v of [2.4, 3.6, 5, VAO]) { const X = l.x + dx * v, Z = l.z + dz * v, f = passar(w, X, pe, Z, 0.7, 2.5); if (f === f) { d = Math.max(d, alcance * 0.7); pulo = s.d < 0.7; break; } } if (!pulo && medoBorda > QUEDA) { const f = piso(w, l.x + dx * 1.2, pe, l.z + dz * 1.2); if (pe - f < medoBorda) d = alcance * 0.6; } }
    const v = Math.min(1, d / alcance) * 2.2 - Math.abs(a) * 0.62 - (d < 0.7 ? 2 : 0) + (lado && Math.sign(a) === lado ? 0.12 : 0) - (pulo ? 0.15 : 0) + (nota ? nota(dx, dz) : 0);
    if (v > mv || !m) { mv = v; m = { x: dx, z: dz, pulo, livre: d, lado: Math.sign(a), a }; } if (!nota && a === 0 && d >= alcance - 0.01) break;
  }
  m.preso = m.livre < 0.6; return m;
}
export { limitar };
