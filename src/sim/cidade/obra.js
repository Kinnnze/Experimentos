// Prancheta de uma construção: grade local (u: ao longo da frente, v: para dentro, y: para cima, em bloquinhos).
// O giro diz para onde a frente olha: 0 −z, 1 +x, 2 +z, 3 −x. Só escreve nos passos certos do vetor.
import { VOX, RAIO, sorteio } from '../base.js';
import { criarEstrutura } from '../voxel.js';
export const PISO = 7; // bloquinhos por andar: laje de 0,5 m e 3 m livres
export class Obra {
  constructor(w, nu, nv, ny, giro = 0) {
    this.w = w; this.nu = nu; this.nv = nv; this.ny = ny; this.giro = giro; const g = giro & 1;
    this.nx = g ? nv : nu; this.nz = g ? nu : nv; this.mat = new Uint8Array(this.nx * this.nz * ny); this.sy = this.nx * this.nz;
    const X = 1, Z = this.nx;
    if (giro === 0) { this.b = 0; this.su = X; this.sv = Z; } else if (giro === 2) { this.b = this.sy - 1; this.su = -X; this.sv = -Z; }
    else if (giro === 1) { this.b = this.nx - 1; this.su = Z; this.sv = -X; } else { this.b = (this.nz - 1) * Z; this.su = -Z; this.sv = X; }
    this.nos = []; this.fios = []; this.props = [];
  }
  ac(a, b) { return a + sorteio(this.w) * (b - a); }
  ai(a, b) { return a + Math.floor(sorteio(this.w) * (b - a + 1)); } // inteiro de a até b
  um(l) { return l[Math.floor(sorteio(this.w) * l.length)]; }
  sim(p) { return sorteio(this.w) < p; }
  cx(u0, y0, v0, u1, y1, v1, val) { // caixa cheia, fim aberto
    if (u0 < 0) u0 = 0; if (v0 < 0) v0 = 0; if (y0 < 0) y0 = 0; if (u1 > this.nu) u1 = this.nu; if (v1 > this.nv) v1 = this.nv; if (y1 > this.ny) y1 = this.ny;
    const { mat, su, sv, sy } = this; if (u1 <= u0) return;
    for (let y = y0; y < y1; y++) for (let v = v0; v < v1; v++) { const p = this.b + y * sy + v * sv + u0 * su; if (su === 1) mat.fill(val, p, p + u1 - u0); else for (let u = u0, q = p; u < u1; u++, q += su) mat[q] = val; }
  }
  em(u, y, v) { return u < 0 || v < 0 || y < 0 || u >= this.nu || v >= this.nv || y >= this.ny ? 0 : this.mat[this.b + y * this.sy + v * this.sv + u * this.su]; }
  po(u, y, v, val) { if (u >= 0 && v >= 0 && y >= 0 && u < this.nu && v < this.nv && y < this.ny) this.mat[this.b + y * this.sy + v * this.sv + u * this.su] = val; }
  paredes(u0, y0, v0, u1, y1, v1, val) { this.cx(u0, y0, v0, u1, y1, v0 + 1, val); this.cx(u0, y0, v1 - 1, u1, y1, v1, val); this.cx(u0, y0, v0, u0 + 1, y1, v1, val); this.cx(u1 - 1, y0, v0, u1, y1, v1, val); }
  // Escada de 6 degraus (o 7º é a laje de cima), 1 m de fundo cada, no eixo 'u' ou 'v', com `s` = 1 ou −1.
  escada(u, v, y, eixo, larg, val, s = 1, corrimao = 0) {
    const f = (a0, a1, y0, y1, x, c0 = 0, c1 = larg) => { const lo = s > 0 ? a0 : -a1, hi = s > 0 ? a1 : -a0; eixo === 'u' ? this.cx(u + lo, y0, v + c0, u + hi, y1, v + c1, x) : this.cx(u + c0, y0, v + lo, u + c1, y1, v + hi, x); };
    f(2, 12, y + PISO - 1, y + PISO, 0);
    for (let k = 1; k <= 6; k++) { f(2 * k - 2, 2 * k, Math.max(y, y + k - 2), y + k, val); }
    if (corrimao) f(3, 12, y + PISO, y + PISO + 1, corrimao, larg, larg + 1);
    const p = (a, h, c = larg / 2) => eixo === 'u' ? this.no(u + a * s, y + h, v + c, 5) : this.no(u + c, y + h, v + a * s, 5);
    const a = p(-1.5, 0), b = p(13.5, PISO); this.liga(a, b); return [a, b];
  }
  no(u, y, v, tipo = 4) { return this.nos.push({ u, y, v, tipo }) - 1; }
  liga(...l) { for (let i = 1; i < l.length; i++) this.fios.push([l[i - 1], l[i]]); }
  prop(tipo, u, y, v, giro = 0, mais) { this.props.push({ tipo, u, y, v, giro, mais }); }
  mundo(u, v) { const g = this.giro, h = VOX; return g === 0 ? [u * h, v * h] : g === 2 ? [(this.nu - u) * h, (this.nv - v) * h] : g === 1 ? [(this.nv - v) * h, u * h] : [v * h, (this.nu - u) * h]; }
  // Põe no mundo: canto em (x, z) metros, piso nivelado com o chão `h`. Corta camadas vazias em cima.
  criar(x, z, h, tipo = 'predio', info = {}, afundar = 1) {
    let ny = this.ny; const { sy, mat } = this; topo: for (; ny > 1; ny--) { const a = (ny - 1) * sy; for (let i = a, f = a + sy; i < f; i++) if (mat[i]) break topo; }
    const y = h + 0.06 - afundar * VOX, m = ny < this.ny ? mat.slice(0, ny * sy) : mat;
    const e = criarEstrutura(this.w, { x, y, z, nx: this.nx, ny, nz: this.nz, tipo, mat: m, info: { ...info, giro: this.giro } }); if (this.liso) e.liso = this.liso;
    const C = this.w.cidade, base = C.nosInt.length;
    for (const n of this.nos) { const [a, b] = this.mundo(n.u, n.v); C.nosInt.push([x + a, y + n.y * VOX + RAIO, z + b, n.tipo, e.id]); }
    for (const [a, b] of this.fios) C.fiosInt.push([base + a, base + b]);
    for (const p of this.props) { const [a, b] = this.mundo(p.u, p.v); C.porProp({ tipo: p.tipo, x: x + a, y: y + p.y * VOX, z: z + b, giro: p.giro - this.giro * Math.PI / 2, est: e.id, ...p.mais }); }
    return e;
  }
}
