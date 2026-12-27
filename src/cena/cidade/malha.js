// De bloquinhos para quadriláteros. Puro: não conhece three. Junta faces iguais, escurece quinas, alisa telhados,
// afunda os vidros na parede e põe peitoril e veneziana. Posições em 1/16 de bloquinho.
import { V, D, B } from '../../sim/cidade/pinturas.js';
const U = 16, VIDRO = 1, TELHA = 3, MIOLO = 11;
const MIO = { 2: MIOLO | 3 << 4, 3: MIOLO | 4 << 4, 4: MIOLO, 5: MIOLO | 1 << 4, 6: MIOLO | 2 << 4, 7: MIOLO | 6 << 4, 10: MIOLO | 5 << 4 };
export class Saida {
  constructor(q = 4096) { this.cap = 0; this.n = 0; this.crescer(q); }
  crescer(q) { const f = (C, a) => { const r = new C(q * 16); if (a) r.set(a); return r; }; this.pos = f(Int16Array, this.pos); this.nor = f(Int8Array, this.nor); this.a1 = f(Uint8Array, this.a1); this.a2 = f(Uint8Array, this.a2); this.cap = q; }
  zerar() { this.n = 0; return this; }
  // Quatro cantos em ordem anti-horária vistos de fora. ao: 4 valores 0..3.
  quad(p, nx, ny, nz, v, a0, a1, a2, a3, luzDano, hash, bordas, uv, w, h) {
    if (this.n >= this.cap) this.crescer(this.cap * 2); let k = this.n++ * 16; const ao = [a0, a1, a2, a3], g = a0 + a2 >= a1 + a3 ? 0 : 1; // a diagonal segue o lado claro
    for (let c = 0; c < 4; c++, k += 4) { const q = (c + g) & 3; this.pos[k] = p[q * 3]; this.pos[k + 1] = p[q * 3 + 1]; this.pos[k + 2] = p[q * 3 + 2]; this.nor[k] = nx; this.nor[k + 1] = ny; this.nor[k + 2] = nz; this.a1[k] = v; this.a1[k + 1] = ao[q] | luzDano; this.a1[k + 2] = hash; this.a1[k + 3] = bordas; this.a2[k] = uv[q * 2]; this.a2[k + 1] = uv[q * 2 + 1]; this.a2[k + 2] = w; this.a2[k + 3] = h; }
  }
}
// ---------- luz que entra ---------- 15 = céu aberto; cai 1 por bloquinho; vidro deixa passar
export function iluminar(e, fundo = 15) {
  const { nx, ny, nz, mat } = e, S = nx * nz, L = new Uint8Array(mat.length), f = []; const min = 15 - fundo;
  for (let c = 0; c < S; c++) for (let y = ny - 1, i = y * S + c; y >= 0 && !mat[i]; y--, i -= S) L[i] = 15;
  const abre = i => { const m = mat[i]; return !m || (fundo === 15 && (m & 15) === VIDRO); };
  // beira do céu: célula de céu com vizinha coberta
  for (let y = 0, i = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++, i++) {
    if (L[i] === 15) { if (x && L[i - 1] < 14 && abre(i - 1) || x < nx - 1 && L[i + 1] < 14 && abre(i + 1) || z && L[i - nx] < 14 && abre(i - nx) || z < nz - 1 && L[i + nx] < 14 && abre(i + nx) || y && L[i - S] < 14 && abre(i - S)) f.push(i); }
    else if ((!x || x === nx - 1 || !z || z === nz - 1) && abre(i)) { L[i] = 14; f.push(i); }
  }
  espalhar(e, L, f, abre, min); return L;
}
function espalhar(e, L, f, abre, min, tocou) {
  const { nx, ny, nz } = e, S = nx * nz;
  for (let q = 0; q < f.length; q++) { const i = f[q], l = L[i] - 1; if (l <= min) continue; const x = i % nx, z = (i / nx | 0) % nz, y = i / S | 0; if (x && L[i - 1] < l && abre(i - 1)) { L[i - 1] = l; f.push(i - 1); } if (x < nx - 1 && L[i + 1] < l && abre(i + 1)) { L[i + 1] = l; f.push(i + 1); } if (z && L[i - nx] < l && abre(i - nx)) { L[i - nx] = l; f.push(i - nx); } if (z < nz - 1 && L[i + nx] < l && abre(i + nx)) { L[i + nx] = l; f.push(i + nx); } if (y && L[i - S] < l && abre(i - S)) { L[i - S] = l; f.push(i - S); } if (y < ny - 1 && L[i + S] < l && abre(i + S)) { L[i + S] = l; f.push(i + S); } }
  if (tocou) for (const i of f) tocou(i);
}
// Bloquinhos que saíram: a luz só aumenta, e só dali para dentro.
export function abrirLuz(e, L, saiu, tocou) {
  const { nx, ny, nz, mat } = e, S = nx * nz, f = [], abre = i => !mat[i] || (mat[i] & 15) === VIDRO;
  for (const i of saiu) { const x = i % nx, z = (i / nx | 0) % nz, y = i / S | 0; if (y === ny - 1 || L[i + S] === 15 && !mat[i + S]) { for (let k = i; k >= 0 && !mat[k]; k -= S) { if (L[k] < 15) { L[k] = 15; f.push(k); } } continue; }
    let m = !x || x === nx - 1 || !z || z === nz - 1 ? 14 : 0; if (x) m = Math.max(m, L[i - 1] - 1); if (x < nx - 1) m = Math.max(m, L[i + 1] - 1); if (z) m = Math.max(m, L[i - nx] - 1); if (z < nz - 1) m = Math.max(m, L[i + nx] - 1); if (y) m = Math.max(m, L[i - S] - 1); if (y < ny - 1) m = Math.max(m, L[i + S] - 1); if (m > L[i]) { L[i] = m; f.push(i); } }
  espalhar(e, L, f, abre, 0, tocou);
}
const nivelLuz = new Uint8Array(16); for (let i = 0; i < 16; i++) nivelLuz[i] = i >= 13 ? 3 : i >= 6 ? 2 : 1;
// 8 vizinhos no plano → escuro de cada canto (2 bits cada)
const TAB = new Uint8Array(256); for (let m = 0; m < 256; m++) { const b = i => m >> (i & 7) & 1; let r = 0; for (let c = 0; c < 4; c++) { const l = b(c * 2), q = b(c * 2 + 1), k = b(c * 2 + 2); r |= (l && k ? 0 : 3 - l - q - k) << c * 2; } TAB[m] = r; }

let PV = new Uint8Array(0), PL, PS, PD, mask = new Int32Array(0);
/* caixa: [x0,y0,z0,x1,y1,z1]. nivel 0: perto (interior, quinas escuras, vidro fino na saída `sv`); 1: longe (só o que se vê de fora, vidro chapado). */
export function malhar(e, L, [x0, y0, z0, x1, y1, z1], nivel, so, sv) {
  const { nx, ny, nz, mat, dano, orig } = e, cx = x1 - x0, cy = y1 - y0, cz = z1 - z0, X = cx + 2, Z = cz + 2, Y = cy + 2, XZ = X * Z, tam = XZ * Y, longe = nivel > 0, solta = e.solta;
  if (PV.length < tam) { PV = new Uint8Array(tam); PL = new Uint8Array(tam); PS = new Uint8Array(tam); PD = new Uint8Array(tam); }
  let temTelha = false, temVidro = false;
  for (let y = -1, p = 0; y <= cy; y++) for (let z = -1; z <= cz; z++) {
    const gy = y + y0, gz = z + z0; if (gy < 0 || gy >= ny || gz < 0 || gz >= nz) { const chao = gy < 0 && !solta; for (let x = 0; x < X; x++, p++) { PV[p] = chao ? 15 : 0; PS[p] = chao || !solta && gy === 0 ? 1 : 0; PL[p] = 15; PD[p] = 0; } continue; }
    for (let x = -1, i = (gy * nz + gz) * nx + x0 - 1; x <= cx; x++, i++, p++) { const gx = x + x0; if (gx < 0 || gx >= nx) { PV[p] = 0; PS[p] = !solta && gy === 0 ? 1 : 0; PL[p] = 15; PD[p] = 0; continue; } const v = mat[i]; PV[p] = v; PL[p] = L[i]; const m = v & 15; if (m === TELHA) temTelha = true; if (m === VIDRO) temVidro = true; PS[p] = v && m !== VIDRO || !solta && gy === 0 ? 1 : 0; PD[p] = !v ? (orig && orig[i] && (orig[i] & 15) !== VIDRO ? 9 : 0) : dano && dano[i] ? dano[i] > 150 ? 3 : dano[i] > 60 ? 2 : 1 : 0; }
  }
  if (e.liso) pista(e, [x0, y0, z0, x1, y1, z1], so, (x, y, z) => { if (x >= x0 - 1 && x <= x1 && y >= y0 - 1 && y <= y1 && z >= z0 - 1 && z <= z1) { const p = XZ * (y - y0 + 1) + X * (z - z0 + 1) + x - x0 + 1; PV[p] = 0; PS[p] = 0; PL[p] = 15; } });
  // caibros do beiral: a madeira debaixo da telha, onde não há parede embaixo, acompanha a inclinação em vez de fazer degrau
  if (temTelha) { const S2 = nx * nz; for (let y = 0; y < cy; y++) for (let z = 0; z < cz; z++) for (let x = 0; x < cx; x++) { const p = XZ * (y + 1) + X * (z + 1) + x + 1; if (PV[p] === D.escura && caibro(e, x + x0, y + y0, z + z0, S2)) { PV[p] = 0; PL[p] = Math.max(PL[p], PL[p - XZ]); } }
    // os vizinhos de fora da caixa também contam, senão falta a face na emenda
    for (let y = -1; y <= cy; y++) for (let z = -1; z <= cz; z++) for (let x = -1; x <= cx; x++) { if (x >= 0 && x < cx && y >= 0 && y < cy && z >= 0 && z < cz) { x = cx - 1; continue; } const p = XZ * (y + 1) + X * (z + 1) + x + 1; if (PV[p] === D.escura && caibro(e, x + x0, y + y0, z + z0, S2)) { PV[p] = 0; PL[p] = 14; } } }
  const N = [cx, cy, cz], ST = [1, XZ, X], O = [x0, y0, z0], base = XZ + X + 1, pq = new Array(12), uvq = new Array(8);
  const coluna = temTelha ? telhas(e, L, [x0, y0, z0, x1, y1, z1], so, longe) : null;
  for (let d = 0; d < 3; d++) {
    const u = (d + 1) % 3, v = (d + 2) % 3, nu = N[u], nv = N[v], nd = N[d], su = ST[u], sv2 = ST[v], sd0 = ST[d]; if (mask.length < nu * nv) mask = new Int32Array(nu * nv * 2);
    for (let s = 1; s >= -1; s -= 2) for (let k = 0; k < nd; k++) {
      const sd = sd0 * s; let algo = false; const b0 = base + k * sd0;
      for (let j = 0, q = 0; j < nv; j++) for (let i = 0, p = b0 + j * sv2; i < nu; i++, p += su, q++) {
        mask[q] = 0; const c = PV[p]; if (!c || (c & 15) === VIDRO) continue; const n = PV[p + sd]; if (n && (longe || (n & 15) !== VIDRO)) continue; const l = PL[p + sd]; if (longe && l < 13) continue;
        if (coluna && (c & 15) === TELHA) { const cel = d === 0 ? [k, i, j] : d === 1 ? [j, k, i] : [i, j, k]; const t = coluna(cel[0] + x0, cel[1] + y0, cel[2] + z0); if (t) continue; }
        let ao = 255; if (!longe) { const a = p + sd, m = PS[a - su] | PS[a - su - sv2] << 1 | PS[a - sv2] << 2 | PS[a + su - sv2] << 3 | PS[a + su] << 4 | PS[a + su + sv2] << 5 | PS[a + sv2] << 6 | PS[a - su + sv2] << 7; if (m) ao = TAB[m]; }
        const mio = PD[p + sd] === 9, dn = longe ? 0 : PD[p] === 9 ? 0 : PD[p]; mask[q] = (mio ? MIO[c & 15] ?? c : c) | ao << 8 | (longe ? 3 : nivelLuz[l]) << 16 | dn << 18 | (mio ? 1 : 0) << 20 | 1 << 21; algo = true;
      }
      if (!algo) continue;
      for (let j = 0, q = 0; j < nv; j++) for (let i = 0; i < nu;) {
        const c = mask[q]; if (!c) { i++; q++; continue; } let w = 1; while (i + w < nu && w < 250 && mask[q + w] === c) w++; let h = 1; fora: for (; j + h < nv && h < 250; h++) for (let a = 0; a < w; a++) if (mask[q + a + h * nu] !== c) break fora;
        for (let b = 0; b < h; b++) mask.fill(0, q + b * nu, q + b * nu + w);
        // quinas vivas: nas bordas em que a parede acaba
        let bo = 0; if (!longe) { const p = b0 + j * sv2 + i * su; let a, ok; for (a = 0, ok = 1; a < h && ok; a++) if (PS[p - su + a * sv2]) ok = 0; bo |= ok; for (a = 0, ok = 1; a < h && ok; a++) if (PS[p + w * su + a * sv2]) ok = 0; bo |= ok << 1; for (a = 0, ok = 1; a < w && ok; a++) if (PS[p - sv2 + a * su]) ok = 0; bo |= ok << 2; for (a = 0, ok = 1; a < w && ok; a++) if (PS[p + h * sv2 + a * su]) ok = 0; bo |= ok << 3; }
        const D0 = (O[d] + k + (s > 0 ? 1 : 0)) * U, u0 = (O[u] + i) * U, u1 = u0 + w * U, v0 = (O[v] + j) * U, v1 = v0 + h * U, ao = c >> 8 & 255, A = [ao & 3, ao >> 2 & 3, ao >> 4 & 3, ao >> 6 & 3], ord = s > 0 ? [0, 1, 2, 3] : [0, 3, 2, 1];
        for (let t = 0; t < 4; t++) { const o = ord[t], uu = o === 1 || o === 2, vv = o > 1; pq[t * 3 + d] = D0; pq[t * 3 + u] = uu ? u1 : u0; pq[t * 3 + v] = vv ? v1 : v0; uvq[t * 2] = uu ? w : 0; uvq[t * 2 + 1] = vv ? h : 0; }
        so.quad(pq, d === 0 ? s * 127 : 0, d === 1 ? s * 127 : 0, d === 2 ? s * 127 : 0, c & 255, A[ord[0]], A[ord[1]], A[ord[2]], A[ord[3]], (c >> 16 & 3) << 2 | (c >> 18 & 3) << 4, 0, bo | (c >> 20 & 1) << 4, uvq, w, h);
        i += w; q += w;
      }
    }
  }
  if (temVidro) vidros(e, [x0, y0, z0], N, ST, base, longe, so, sv);
}
// Caixa fina presa à fachada (peitoril, veneziana). Sem a face de trás.
function tabua(so, a, b, v, eixo, s, luz) {
  const f = (d, sg) => { const u = (d + 1) % 3, w = (d + 2) % 3, p = [], ord = sg > 0 ? [0, 1, 2, 3] : [0, 3, 2, 1]; for (const o of ord) { const c = [0, 0, 0]; c[d] = sg > 0 ? b[d] : a[d]; c[u] = o === 1 || o === 2 ? b[u] : a[u]; c[w] = o > 1 ? b[w] : a[w]; p.push(...c); } so.quad(p, d === 0 ? sg * 127 : 0, d === 1 ? sg * 127 : 0, d === 2 ? sg * 127 : 0, v, 3, 3, 3, 3, luz << 2, 0, 0, [0, 0, 1, 0, 1, 1, 0, 1], 1, 1); };
  for (let d = 0; d < 3; d++) for (const sg of [-1, 1]) if (!(d === eixo && sg === -s)) f(d, sg);
}
function vidros(e, O, N, ST, base, longe, so, sv) {
  const eixoDe = p => { const a = (PV[p - ST[0]] !== 0) + (PV[p + ST[0]] !== 0), b = (PV[p - ST[2]] !== 0) + (PV[p + ST[2]] !== 0), c = (PV[p - ST[1]] !== 0) + (PV[p + ST[1]] !== 0); return a === 2 && b === 2 && c < 2 ? 1 : b > a ? 0 : 2; };
  for (const d of [0, 2, 1]) {
    const u = d === 0 ? 2 : 0, v = d === 1 ? 2 : 1, nu = N[u], nv = N[v], su = ST[u], sv2 = ST[v], sd = ST[d]; if (mask.length < nu * nv) mask = new Int32Array(nu * nv * 2);
    for (const s of longe ? [1, -1] : [1]) for (let k = 0; k < N[d]; k++) {
      let algo = false; const b0 = base + k * sd; for (let j = 0, q = 0; j < nv; j++) for (let i = 0, p = b0 + j * sv2; i < nu; i++, p += su, q++) { mask[q] = 0; const c = PV[p]; if ((c & 15) !== VIDRO || !c || eixoDe(p) !== d) continue; if (longe && (PV[p + sd * s] || PL[p + sd * s] < 13)) continue; mask[q] = c | (longe ? 0 : PD[p]) << 8 | 1 << 12; algo = true; }
      if (!algo) continue;
      for (let j = 0, q = 0; j < nv; j++) for (let i = 0; i < nu;) {
        const c = mask[q]; if (!c) { i++; q++; continue; } let w = 1; while (i + w < nu && w < 250 && mask[q + w] === c) w++; let h = 1; fora: for (; j + h < nv && h < 250; h++) for (let a = 0; a < w; a++) if (mask[q + a + h * nu] !== c) break fora; for (let b = 0; b < h; b++) mask.fill(0, q + b * nu, q + b * nu + w);
        const gi = O[u] + i, gj = O[v] + j, gk = O[d] + k, u0 = gi * U, u1 = u0 + w * U, v0 = gj * U, v1 = v0 + h * U, p = b0 + j * sv2 + i * su, lp = PL[p + sd], ln = PL[p - sd], frente = PV[p + sd] ? -1 : PV[p - sd] ? 1 : lp >= ln ? 1 : -1, dd = longe ? (gk + (s > 0 ? 1 : 0)) * U : gk * U + 8 - frente * 2, hash = (Math.imul(gi * 73 + gj * 179 + gk * 283 + e.id * 57, 2654435761) >>> 24), P = [], S = longe ? s : frente, dir = (d === 2 ? 1 : -1) * S > 0; // u×v: (x,y)→+z, (z,y)→−x, (x,z)→−y
        const uv = []; for (const o of dir ? [0, 1, 2, 3] : [0, 3, 2, 1]) { const r = [0, 0, 0]; r[d] = dd; const uu = o === 1 || o === 2, vv = o > 1; r[u] = uu ? u1 : u0; r[v] = vv ? v1 : v0; P.push(...r); uv.push(uu ? w : 0, vv ? h : 0); }
        (longe ? so : sv).quad(P, d === 0 ? S * 127 : 0, d === 1 ? S * 127 : 0, d === 2 ? S * 127 : 0, c & 255, 3, 3, 3, 3, 3 << 2 | (c >> 8 & 3) << 4, hash, 0, uv, w, h);
        const t = c & 255; if (!longe && d !== 1 && w <= 9 && h <= 5 && Math.max(lp, ln) >= 13 && (t === V.casa || t === V.veneziana || t === V.trelica || t === V.papel)) { // moldura do lado de fora
          const face = (gk + (frente > 0 ? 1 : 0)) * U, cx = (a0, a1, b0, b1, prof, val) => { const a = [0, 0, 0], b = [0, 0, 0]; a[u] = a0; b[u] = a1; a[v] = b0; b[v] = b1; a[d] = frente > 0 ? face : face - prof; b[d] = frente > 0 ? face + prof : face; tabua(so, a, b, val, d, frente, 3); }, solido = q => PS[q] && !PS[q + sd * frente];
          const it = t === V.veneziana, eg = t === V.trelica, cm = it ? B.branco : eg ? D.escura : D.clara; if (solido(p - sv2)) cx(u0 - 3, u1 + 3, v0 - 3, v0, 4, cm); if (solido(p + h * sv2)) cx(u0 - (it ? 4 : 2), u1 + (it ? 4 : 2), v1, v1 + 3, it ? 4 : 2, cm);
          if (it && w <= 4) { const cv = [D.verde, D.verde, D.escura, D.azul][e.id & 3]; if (solido(p - su)) cx(u0 - w * 8, u0 - 1, v0, v1, 2, cv); if (solido(p + w * su)) cx(u1 + 1, u1 + w * 8, v0, v1, 2, cv); } else if (!it) { if (solido(p - su)) cx(u0 - 2, u0, v0, v1, 2, cm); if (solido(p + w * su)) cx(u1, u1 + 2, v0, v1, 2, cm); }
        }
        i += w; q += w;
      }
    }
  }
}
// Ponte em curva: piso e mureta saem lisos, seguindo `e.liso`, a mesma linha em que a Física pisa. `some` tira os bloquinhos deles da malha comum.
function pista(e, [x0, y0, z0, x1, y1, z1], so, some) {
  const K = e.liso, zz = K.eixo === 2, n = K.topo.length, nc = zz ? e.nx : e.nz, em = (a, y, c) => a < 0 || c < 0 || a >= n || c >= nc ? 0 : e.mat[(y * e.nz + (zz ? a : c)) * e.nx + (zz ? c : a)], tem = (a, c) => a >= 0 && a < n ? em(a, K.topo[a], c) : 0, mur = (a, c) => K.guarda && (c === 0 || c === nc - 1) && a >= 0 && a < n ? em(a, K.topo[a] + 1, c) : 0;
  const [a0, a1, c0, c1] = zz ? [z0, z1, x0, x1] : [x0, x1, z0, z1], R = v => Math.round(v * U);
  const q = (P, n0, v, w, h) => { const p = []; for (const [a, y, c] of zz ? P : [P[0], P[3], P[2], P[1]]) zz ? p.push(R(c), R(y), R(a)) : p.push(R(a), R(y), R(c)); const g = 127 / Math.hypot(...n0); so.quad(p, (zz ? n0[2] : n0[0]) * g, n0[1] * g, (zz ? n0[0] : n0[2]) * g, v, 3, 3, 3, 3, 3 << 2, 0, 0, [0, 0, 0, h, w, h, w, 0], w, h); };
  // tábua de c=p a c=r na fatia a, de `b` a `t` acima da curva; `lado`: que faces de lado aparecem
  const caixa = (a, p, r, b, t, v, esq, dir, tras, frente) => { const h0 = K.y[a], h1 = K.y[a + 1], s = h1 - h0; q([[a, h0 + t, p], [a + 1, h1 + t, p], [a + 1, h1 + t, r], [a, h0 + t, r]], [-s, 1, 0], v, r - p, 1); q([[a, h0 + b, r], [a + 1, h1 + b, r], [a + 1, h1 + b, p], [a, h0 + b, p]], [s, -1, 0], v, r - p, 1);
    if (esq) q([[a, h0 + b, p], [a + 1, h1 + b, p], [a + 1, h1 + t, p], [a, h0 + t, p]], [0, 0, -1], v, 1, t - b); if (dir) q([[a, h0 + t, r], [a + 1, h1 + t, r], [a + 1, h1 + b, r], [a, h0 + b, r]], [0, 0, 1], v, 1, t - b); if (tras) q([[a, h0 + b, r], [a, h0 + b, p], [a, h0 + t, p], [a, h0 + t, r]], [-1, 0, 0], v, r - p, t - b); if (frente) q([[a + 1, h1 + b, p], [a + 1, h1 + b, r], [a + 1, h1 + t, r], [a + 1, h1 + t, p]], [1, 0, 0], v, r - p, t - b); };
  for (let a = Math.max(0, a0 - 1); a < Math.min(n, a1 + 1); a++) { const t = K.topo[a]; for (let c = Math.max(0, c0 - 1); c < Math.min(nc, c1 + 1); c++) for (let y = t - 1; y <= t + (c === 0 || c === nc - 1 ? K.guarda : 0); y++) if (y >= 0) zz ? some(c, y, a) : some(a, y, c);
    if (a < a0 || a >= a1 || t < y0 || t >= y1) continue; for (let c = c0; c < c1;) { const v = tem(a, c); if (!v) { c++; continue; } let f = c + 1; while (f < c1 && tem(a, f) === v && !tem(a - 1, f) === !tem(a - 1, c) && !tem(a + 1, f) === !tem(a + 1, c)) f++; caixa(a, c, f, -2.4, 0, v, !tem(a, c - 1), !tem(a, f), !tem(a - 1, c), !tem(a + 1, c)); c = f; }
    for (const c of [0, nc - 1]) if (c >= c0 && c < c1) { const v = mur(a, c); if (v) caixa(a, c, c + 1, 0, 1.7, v, true, true, !mur(a - 1, c), !mur(a + 1, c)); } }
}
const caibro = (e, x, y, z, S) => { const i = y * S + z * e.nx + x, m = e.mat; return y > 0 && y + 1 < e.ny && (m[i + S] & 15) === TELHA && (y + 2 >= e.ny || !m[i + 2 * S]) && !m[i - S]; };
// Telhas: o topo dos degraus vira uma superfície lisa. Devolve quem é "coluna alisada" para a malha comum pular.
function telhas(e, L, [x0, y0, z0, x1, y1, z1], so, longe) {
  const { nx, ny, nz, mat } = e, S = nx * nz, ch = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : mat[y * S + z * nx + x], topoEm = (x, y, z) => (ch(x, y, z) & 15) === TELHA && !ch(x, y + 1, z);
  const alt = (x, y, z) => { if (topoEm(x, y, z)) return y + 1; if (topoEm(x, y + 1, z)) return y + 2; if (topoEm(x, y - 1, z)) return y; return -1; };
  const ex = (x, y, z) => { const h = alt(x, y, z); if (h >= 0) return h; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = alt(x + a, y, z + b); if (p < 0) continue; const q = alt(x + 3 * a, y, z + 3 * b); return q < 0 ? p : p - Math.max(-1, Math.min(1, q - p)); } return -1; };
  const canto = (x, y, z) => { let m = 1e9, n = -1; for (let a = -1; a < 1; a++) for (let b = -1; b < 1; b++) { const h = ex(x + a, y, z + b); if (h >= 0) { if (h < m) m = h; if (h > n) n = h; } } return n < 0 ? y + 1 : (m + n) / 2; };
  const feito = new Set(), viga = (x, y, z) => ch(x, y - 1, z) === D.escura && caibro(e, x, y - 1, z, S);
  for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
    if (!topoEm(x, y, z)) continue; const l = y + 1 < ny ? L[(y + 1) * S + z * nx + x] : 15; if (longe && l < 13) continue; const k = (y * 256 + z) * 256 + x, H = (a, b) => Math.round(canto(a, y, b) * U), a = H(x, z), b = H(x + 1, z), c = H(x + 1, z + 1), d = H(x, z + 1), v = mat[y * S + z * nx + x], lz = nivelLuz[l] << 2;
    // laterais do beiral, cortadas na inclinação
    for (const [ax, az, p0, p1, q0, q1] of [[1, 0, x + 1, z + 1, x + 1, z], [-1, 0, x, z, x, z + 1], [0, 1, x, z + 1, x + 1, z + 1], [0, -1, x + 1, z, x, z]]) { if (alt(x + ax, y, z + az) >= 0) continue; if (ch(x + ax, y, z + az) && (ch(x + ax, y, z + az) & 15) !== VIDRO) continue; const h0 = p0 === x ? (p1 === z ? a : d) : p1 === z ? b : c, h1 = q0 === x ? (q1 === z ? a : d) : q1 === z ? b : c, b0 = Math.max((y - 1) * U, h0 - U), b1 = Math.max((y - 1) * U, h1 - U), cai = viga(x, y, z); so.quad([p0 * U, b0, p1 * U, q0 * U, b1, q1 * U, q0 * U, h1, q1 * U, p0 * U, h0, p1 * U], ax * 127, 0, az * 127, v, 3, 3, 3, 3, lz, 0, 0, [0, 0, 1, 0, 1, 1, 0, 1], 1, 1); if (cai) so.quad([p0 * U, b0 - 7, p1 * U, q0 * U, b1 - 7, q1 * U, q0 * U, b1, q1 * U, p0 * U, b0, p1 * U], ax * 127, 0, az * 127, D.escura, 2, 2, 3, 3, lz, 0, 0, [0, 0, 1, 0, 1, .5, 0, .5], 1, 1); }
    const vg = viga(x, y, z), fu = vg ? U + 7 : U; if (y > 0 && (vg || !longe && !ch(x, y - 1, z))) so.quad([x * U, a - fu, z * U, (x + 1) * U, b - fu, z * U, (x + 1) * U, c - fu, (z + 1) * U, x * U, d - fu, (z + 1) * U], 0, -127, 0, vg ? D.escura : v, 1, 1, 1, 1, lz, 0, 0, [0, 0, 1, 0, 1, 1, 0, 1], 1, 1); // forro inclinado
    if (feito.has(k)) continue; feito.add(k); let w = 1, h = 1; const igual = (X, Z) => { if (!topoEm(X, y, Z) || mat[y * S + Z * nx + X] !== v || feito.has((y * 256 + Z) * 256 + X)) return false; const l2 = y + 1 < ny ? L[(y + 1) * S + Z * nx + X] : 15; return nivelLuz[l2] === nivelLuz[l] && Math.round(canto(X, y, Z) * U) === a && Math.round(canto(X + 1, y, Z) * U) === b && Math.round(canto(X + 1, y, Z + 1) * U) === c && Math.round(canto(X, y, Z + 1) * U) === d; };
    if (a === b && d === c) while (x + w < x1 && igual(x + w, z)) { feito.add((y * 256 + z) * 256 + x + w); w++; } else if (a === d && b === c) while (z + h < z1 && igual(x, z + h)) { feito.add((y * 256 + z + h) * 256 + x); h++; }
    let mx = -((b + c) - (a + d)) / 2 / w, mz = -((c + d) - (a + b)) / 2 / h, my = U; const q = 127 / Math.hypot(mx, my, mz); so.quad([x * U, a, z * U, x * U, d, (z + h) * U, (x + w) * U, c, (z + h) * U, (x + w) * U, b, z * U], mx * q, my * q, mz * q, v, 3, 3, 3, 3, lz, 0, 0, [0, 0, 0, h, w, h, w, 0], w, h);
  }
  return (x, y, z) => topoEm(x, y, z);
}
