// Ossos e molas. Matrizes 3x4 por linhas, sempre relativas à posição da malha.
// As molas vivem no espaço do mundo (descontado o passo da malha), por isso tudo que pende tem inércia de verdade.
const { sin, cos, sqrt, max, min, hypot, acos, exp } = Math;
export const limitar = (v, a, b) => v < a ? a : v > b ? b : v, mistura = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { x = limitar((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const angulo = a => Math.atan2(sin(a), cos(a)), macio = (dt, v) => 1 - exp(-dt * v);
// Quaternions [x, y, z, w]
export const Q = {
  euler(y, x, z) { const a = sin(y / 2), b = cos(y / 2), c = sin(x / 2), d = cos(x / 2), e = sin(z / 2), f = cos(z / 2); return [b * c * f + a * d * e, a * d * f - b * c * e, b * d * e - a * c * f, b * d * f + a * c * e]; }, // giro (y), depois inclinação (x), depois tombo (z)
  vezes(a, b) { return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; },
  eixo(x, y, z, a) { const l = hypot(x, y, z) || 1, s = sin(a / 2) / l; return [x * s, y * s, z * s, cos(a / 2)]; },
  entre(ax, ay, az, bx, by, bz, k = 1) { const la = hypot(ax, ay, az) || 1, lb = hypot(bx, by, bz) || 1, d = limitar((ax * bx + ay * by + az * bz) / la / lb, -1, 1); if (d > .99999) return [0, 0, 0, 1]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; if (d < -.9999) { x = az; y = 0; z = -ax; if (hypot(x, z) < 1e-4) x = 1; } return Q.eixo(x, y, z, acos(d) * k); },
  base(x, y, z) { const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8]; let s; if (t > 0) { s = sqrt(t + 1) * 2; return [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4]; } if (m[0] > m[4] && m[0] > m[8]) { s = sqrt(1 + m[0] - m[4] - m[8]) * 2; return [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; } if (m[4] > m[8]) { s = sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; } s = sqrt(1 + m[8] - m[0] - m[4]) * 2; return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s]; },
};
const U = [0, 0, 0, 1];
export class Rig {
  constructor(molde, saida) { this.o = molde.ossos; this.nome = molde.nome; this.n = this.o.length; this.M = new Float64Array(this.n * 12); this.feito = new Uint8Array(this.n); this.un = saida; this.R = Array(this.n).fill(null); this.S = Array(this.n).fill(null); this.P = Array(this.n).fill(null); }
  i(n) { return this.nome[n]; }
  tem(n) { return this.nome[n] !== undefined; }
  comecar() { this.feito.fill(0); this.R.fill(null); this.S.fill(null); this.P.fill(null); }
  // Coloca o osso i sobre a matriz do osso `b` (−1: raiz da malha), no ponto (x, y, z) e com giro q e escala.
  em(i, b, x, y, z, q = U, sx = 1, sy = sx, sz = sx) {
    const M = this.M, k = i * 12, [a, c, d, w] = q, r = [1 - 2 * (c * c + d * d), 2 * (a * c - d * w), 2 * (a * d + c * w), 2 * (a * c + d * w), 1 - 2 * (a * a + d * d), 2 * (c * d - a * w), 2 * (a * d - c * w), 2 * (c * d + a * w), 1 - 2 * (a * a + c * c)]; r[0] *= sx; r[3] *= sx; r[6] *= sx; r[1] *= sy; r[4] *= sy; r[7] *= sy; r[2] *= sz; r[5] *= sz; r[8] *= sz;
    if (b < 0) { M.set([r[0], r[1], r[2], x, r[3], r[4], r[5], y, r[6], r[7], r[8], z], k); } else { const j = b * 12; for (let l = 0; l < 3; l++) { const A = M[j + l * 4], B = M[j + l * 4 + 1], C = M[j + l * 4 + 2]; M[k + l * 4] = A * r[0] + B * r[3] + C * r[6]; M[k + l * 4 + 1] = A * r[1] + B * r[4] + C * r[7]; M[k + l * 4 + 2] = A * r[2] + B * r[5] + C * r[8]; M[k + l * 4 + 3] = A * x + B * y + C * z + M[j + l * 4 + 3]; } } this.feito[i] = 1;
  }
  // Estica k vezes ao longo de um eixo do próprio osso, sem mudar o volume.
  esticar(i, x, y, z, k) { const l = hypot(x, y, z); if (l < 1e-6 || Math.abs(k - 1) < .001) return; x /= l; y /= l; z /= l; const p = 1 / sqrt(k), d = k - p, D = [p + d * x * x, d * x * y, d * x * z, d * y * x, p + d * y * y, d * y * z, d * z * x, d * z * y, p + d * z * z], M = this.M, j = i * 12; for (let r = 0; r < 3; r++) { const a = M[j + r * 4], b = M[j + r * 4 + 1], c = M[j + r * 4 + 2]; for (let q = 0; q < 3; q++) M[j + r * 4 + q] = a * D[q] + b * D[3 + q] + c * D[6 + q]; } }
  // Osso no lugar natural, com o giro/escala/desvio pedidos em R, S e P.
  natural(i) { if (this.feito[i]) return; const o = this.o[i]; if (o.pai >= 0) this.natural(o.pai); const p = this.P[i], s = this.S[i]; this.em(i, o.pai, o.lx + (p ? p[0] : 0), o.ly + (p ? p[1] : 0), o.lz + (p ? p[2] : 0), this.R[i] || U, s ? s[0] : 1, s ? s[1] : 1, s ? s[2] : 1); }
  ponto(i, x, y, z, r = [0, 0, 0]) { const M = this.M, k = i * 12; r[0] = M[k] * x + M[k + 1] * y + M[k + 2] * z + M[k + 3]; r[1] = M[k + 4] * x + M[k + 5] * y + M[k + 6] * z + M[k + 7]; r[2] = M[k + 8] * x + M[k + 9] * y + M[k + 10] * z + M[k + 11]; return r; }
  dir(i, x, y, z, r = [0, 0, 0]) { const M = this.M, k = i * 12; for (let l = 0; l < 3; l++) r[l] = M[k + l * 4] * x + M[k + l * 4 + 1] * y + M[k + l * 4 + 2] * z; return r; }
  // Mundo -> espaço do osso (vale com escala).
  dentro(i, x, y, z) { const M = this.M, k = i * 12, a = M[k], b = M[k + 1], c = M[k + 2], d = M[k + 4], e = M[k + 5], f = M[k + 6], g = M[k + 8], h = M[k + 9], l = M[k + 10]; x -= M[k + 3]; y -= M[k + 7]; z -= M[k + 11]; const D = a * (e * l - f * h) - b * (d * l - f * g) + c * (d * h - e * g) || 1e-9; return [((e * l - f * h) * x + (c * h - b * l) * y + (b * f - c * e) * z) / D, ((f * g - d * l) * x + (a * l - c * g) * y + (c * d - a * f) * z) / D, ((d * h - e * g) * x + (b * g - a * h) * y + (a * e - b * d) * z) / D]; }
  // Gira a matriz do osso em volta da própria origem (giro no mundo).
  girar(i, q) { const M = this.M, k = i * 12, [a, c, d, w] = q, r = [1 - 2 * (c * c + d * d), 2 * (a * c - d * w), 2 * (a * d + c * w), 2 * (a * c + d * w), 1 - 2 * (a * a + d * d), 2 * (c * d - a * w), 2 * (a * d - c * w), 2 * (c * d + a * w), 1 - 2 * (a * a + c * c)]; for (let j = 0; j < 3; j++) { const x = M[k + j], y = M[k + 4 + j], z = M[k + 8 + j]; M[k + j] = r[0] * x + r[1] * y + r[2] * z; M[k + 4 + j] = r[3] * x + r[4] * y + r[5] * z; M[k + 8 + j] = r[6] * x + r[7] * y + r[8] * z; } }
  acabar() { const u = this.un, M = this.M; for (let i = 0; i < this.n; i++) { this.natural(i); const k = i * 12, o = this.o[i]; for (let l = 0; l < 3; l++) { const q = k + l * 4, a = M[q], b = M[q + 1], c = M[q + 2]; u[q] = a; u[q + 1] = b; u[q + 2] = c; u[q + 3] = M[q + 3] - a * o.x - b * o.y - c * o.z; } } }
}
// Mola de 1 a n eixos. w: rapidez (rad/s), z: amortecimento (abaixo de 1 passa do ponto e volta).
export class Mola {
  constructor(v = [0, 0, 0], w = 12, z = .6) { this.x = [...v]; this.v = v.map(() => 0); this.w = w; this.z = z; }
  ir(alvo, dt, w = this.w, z = this.z, vento = null) { const n = max(1, Math.ceil(dt * max(60, w * 2.2))), h = dt / n; for (let k = 0; k < n; k++) for (let i = 0; i < this.x.length; i++) { this.v[i] += (w * w * (alvo[i] - this.x[i]) - 2 * z * w * (this.v[i] - (vento ? vento[i] : 0))) * h; this.x[i] += this.v[i] * h; } return this.x; }
  por(alvo) { for (let i = 0; i < this.x.length; i++) { this.x[i] = alvo[i]; this.v[i] = 0; } }
  andar(dx, dy, dz) { this.x[0] -= dx; this.x[1] -= dy; this.x[2] -= dz; }
}
// Osso que pende: a ponta é uma massa presa por mola; o osso gira para acompanhar.
export class Pendulo {
  constructor(rig, osso, ponta, { w = 14, z = .4, g = 0, max: lim = 1.1, ar = 0, base = 0 } = {}) { this.i = rig.i(osso); this.ponta = ponta; this.m = new Mola([0, 0, 0], w, z); this.g = g; this.lim = lim; this.ar = ar; this.novo = true; this.fase = Math.random() * 9; }
  passo(rig, dt, t, esc, vx = 0, vy = 0, vz = 0) {
    const i = this.i; rig.natural(i); const o = [rig.M[i * 12 + 3], rig.M[i * 12 + 7], rig.M[i * 12 + 11]], q = rig.ponto(i, ...this.ponta), a = [q[0], q[1] - this.g * esc, q[2]], m = this.m; if (this.novo) { m.por(a); this.novo = false; }
    if (this.ar) { const s = this.ar * esc, f = min(1, hypot(vx, vy, vz) * .12); a[0] += (sin(t * 2.3 + this.fase) * (.3 + f) - vx * .05) * s; a[1] += (sin(t * 3.1 + this.fase * 2) * (.15 + f * .5) - vy * .05) * s; a[2] += (cos(t * 1.9 + this.fase) * (.3 + f) - vz * .05) * s; }
    m.ir(a, dt); const rx = q[0] - o[0], ry = q[1] - o[1], rz = q[2] - o[2], L = hypot(rx, ry, rz); let bx = m.x[0] - o[0], by = m.x[1] - o[1], bz = m.x[2] - o[2]; const l = hypot(bx, by, bz) || 1, c = (rx * bx + ry * by + rz * bz) / (L * l || 1), an = acos(limitar(c, -1, 1)), k = an > this.lim ? this.lim / an : 1; rig.girar(i, Q.entre(rx, ry, rz, bx, by, bz, k));
    if (l > L * 1.35 || l < L * .6) { const e = limitar(l, L * .6, L * 1.35) / l; m.x[0] = o[0] + bx * e; m.x[1] = o[1] + by * e; m.x[2] = o[2] + bz * e; }
  }
}
// Braço: leva a mão a (x, y, z) no espaço do corpo, dobrando o cotovelo para `polo`. Pode esticar.
export function dobrar(rig, s, inf, x, y, z, polo, giro = 0, qual = 0, dedo = 0) {
  const E = s > 0 ? 'E' : 'D', c = rig.i('corpo'), ox = s * inf.x, oy = inf.y, oz = inf.z; let dx = x - ox, dy = y - oy, dz = z - oz, d = hypot(dx, dy, dz) || 1e-3; const L = inf.l1 + inf.l2, est = max(1, d / (L * .985)), a = inf.l1 * est, b = inf.l2 * est; dx /= d; dy /= d; dz /= d;
  const h = limitar((a * a - b * b + d * d) / (2 * d), -a, a), r = sqrt(max(0, a * a - h * h)); let [px, py, pz] = polo; px *= s; const pd = px * dx + py * dy + pz * dz; px -= dx * pd; py -= dy * pd; pz -= dz * pd; const pl = hypot(px, py, pz) || 1, ex = ox + dx * h + px / pl * r, ey = oy + dy * h + py / pl * r, ez = oz + dz * h + pz / pl * r;
  const f = 1 / sqrt(est), q1 = Q.entre(s, 0, 0, ex - ox, ey - oy, ez - oz), vx = x - ex, vy = y - ey, vz = z - ez, q2 = Q.entre(s, 0, 0, vx, vy, vz); rig.em(rig.i('ombro' + E), c, ox, oy, oz, q1, est, f, f); rig.em(rig.i('cot' + E), c, ex, ey, ez, q2, est, f, f);
  const l = hypot(vx, vy, vz) || 1, X = [vx / l * s, vy / l * s, vz / l * s]; let Y = [-X[1] * X[0], 1 - X[1] * X[1], -X[1] * X[2]], yl = hypot(...Y); if (yl < .15) { Y = [-X[2] * X[0], -X[2] * X[1], 1 - X[2] * X[2]]; yl = hypot(...Y); } Y = Y.map(q => q / yl); const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], qm = Q.vezes(Q.base(X, Y, Z), Q.eixo(1, 0, 0, giro));
  // qual: 0 aberta, 1 fechada; entre os dois a troca é um estalo rápido de tamanho
  const pu = suave(.35, .65, qual); rig.em(rig.i('mao' + E), c, x, y, z, qm, max(.001, 1 - pu)); rig.em(rig.i('punho' + E), c, x, y, z, qm, max(.001, pu)); if (dedo < .02) rig.S[rig.i('dedo' + E)] = [.001, .001, .001]; else rig.S[rig.i('dedo' + E)] = [dedo, 1, 1];
  return [ex, ey, ez];
}
