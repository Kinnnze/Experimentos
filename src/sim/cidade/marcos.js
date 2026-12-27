// Lugares marcantes. Cada função devolve a prancheta pronta; quem chama põe no mundo.
import { Obra, PISO } from './obra.js';
import { predio, mobiliar, telhado } from './predios.js';
import { V, D, T, R, J, C, A, E, F, B } from './pinturas.js';

export function escola(w, giro) {
  const o = predio(w, giro, { L: 104, P: 25, andares: 3, parede: R.creme, terreo: R.creme, piso: C.ladrilho, laje: C.branco, moldura: C.branco, cintas: 1, janela: { v: V.casa, larg: 5, esp: 2, y0: 2, y1: 6 }, lados: 'ftde', chao: 'porta', portaMeio: 1, toldo: C.branco, salas: ['aula'], acesso: 1, parapeito: A.verde });
  const m = 54, t = 3 * PISO; o.cx(m - 6, t + 1, 1, m + 6, t + 8, 3, R.branco); return o; // frontão do relógio
}
export function estacao(w, giro) { // prédio da estação: saguão alto aberto dos dois lados
  const L = 72, P = 24, o = new Obra(w, L + 4, P + 4, 30, giro), u0 = 2, v0 = 2, u1 = L + 2, v1 = P + 2, m = 38;
  o.cx(u0, 0, v0, u1, 1, v1, C.ladrilho); o.paredes(u0, 1, v0, u1, 12, v1, J.creme);
  for (let u = u0 + 3; u + 5 < u1; u += 8) { o.cx(u, 3, v0, u + 5, 9, v0 + 1, V.vitrine); o.cx(u, 1, v1 - 1, u + 5, 7, v1, 0); }
  o.cx(m - 5, 1, v0, m + 5, 7, v0 + 1, 0); o.cx(m - 9, 8, 0, m + 9, 9, v0, C.branco); for (const u of [m - 9, m + 8]) o.cx(u, 1, 0, u + 1, 8, 1, C.branco);
  for (let u = u0 + 12; u < u1 - 4; u += 12) o.cx(u, 1, v0 + 12, u + 1, 12, v0 + 13, B.travertino);
  for (let u = m - 11; u <= m + 9; u += 4) o.cx(u, 1, v1 - 7, u + 1, 3, v1 - 4, A.prata); // catracas
  o.cx(u0 + 2, 1, v0 + 3, u0 + 5, 3, v0 + 12, D.mel); o.cx(u1 - 5, 1, v0 + 3, u1 - 2, 4, v0 + 12, D.livros);
  o.cx(u0, 12, v0, u1, 13, v1, C.claro); telhado(o, 0, 0, L + 4, P + 4, 12, 'u', T.verde, J.creme, 3);
  o.cx(m - 4, 12, 1, m + 4, 24, 9, J.creme); o.cx(m - 3, 12, 2, m + 3, 24, 8, 0); telhado(o, m - 5, 0, m + 5, 10, 24, '4', T.verde, 0, 1);
  const a = o.no(m, 1, -.6, 3), b = o.no(m, 1, v0 + 4), c = o.no(m + 1, 1, v1 - 9.5), d = o.no(m + 1, 1, v1 - 2), e = o.no(m + 6.5, 1, v1 - 2), f = o.no(m + 6.5, 1, v1 + 2.6, 3), g = o.no(u0 + 10, 1, v0 + 7), h = o.no(u1 - 9, 1, v0 + 7); o.liga(a, b, c, d); o.liga(b, g); o.liga(b, h);
  // sai pelo vão mais próximo do meio
  o.nos[e].u = o.nos[f].u = u0 + 3 + 8 * 4 + 2.5; o.liga(d, e, f); o.medidas = { u0, v0, u1, v1, topo: 12, pU: m - 5, pL: 10 }; return o;
}
export function plataforma(w, nx) { // plataforma coberta, ao longo do trilho; degraus nas pontas
  const o = new Obra(w, nx, 9, 11, 0); o.cx(2, 0, 0, nx - 2, 3, 9, C.claro); o.cx(0, 0, 0, nx, 2, 9, C.medio); o.cx(2, 2, 0, nx - 2, 3, 1, C.alerta);
  for (let u = 8; u < nx - 6; u += 14) { o.cx(u, 3, 5, u + 1, 9, 6, A.verde); o.cx(u + 4, 3, 6, u + 9, 4, 7, D.mel); } o.cx(5, 9, 1, nx - 5, 10, 9, A.chapaVerde); o.no(nx / 2, 3, 3, 4); return o;
}
export function vagao(w, cor, nx = 36) {
  const o = new Obra(w, nx, 6, 8, 0); o.cx(1, 0, 1, nx - 1, 1, 5, A.preto); o.cx(0, 1, 0, nx, 8, 6, A.prata); o.cx(0, 2, 0, nx, 3, 6, cor); o.cx(1, 2, 1, nx - 1, 7, 5, 0);
  for (const v of [0, 5]) for (let u = 2; u + 4 < nx - 1; u += 11) { o.cx(u, 4, v, u + 5, 6, v + 1, V.casa); if (u + 9 < nx - 1) o.cx(u + 6, 2, v, u + 9, 6, v + 1, 0); }
  for (let u = 2; u + 4 < nx - 1; u += 11) o.cx(u, 2, 1, u + 5, 3, 2, F.sofaVerde); o.no(nx / 2, 2, 3, 4); return o;
}
// Composição de dois vagões, engatados, com bico nas duas pontas: quem está na frente é desviado para o lado em vez de ir preso no nariz do trem
export function trem(w, cor) {
  const N = 36, B = 3, L = N * 2 + 2 + B * 2, o = new Obra(w, L, 6, 8, 0); for (const u0 of [B, B + N + 2]) { const f = vagao(w, cor, N); for (let y = 0; y < 8; y++) for (let v = 0; v < 6; v++) for (let u = 0; u < N; u++) o.po(u0 + u, y, v, f.em(u, y, v)); }
  o.cx(B + N, 1, 2, B + N + 2, 2, 4, A.preto); for (let k = 0; k < B; k++) for (const [u, s] of [[k, k], [L - 1 - k, k]]) { const m = 2 - s; o.cx(u, 0, m < 0 ? 0 : m, u + 1, k ? 7 : 4, 6 - (m < 0 ? 0 : m), A.prata); o.cx(u, 2, m < 0 ? 0 : m, u + 1, 3, 6 - (m < 0 ? 0 : m), cor); if (k === 2) o.cx(u, 4, 1, u + 1, 6, 5, V.casa); }
  return o;
}
// Onde o trilho começa: um galpão aberto para leste, com as duas linhas entrando até o batente.
export function garagemTrem(w) {
  const L = 56, P = 28, o = new Obra(w, L, P, 15, 0); for (const v of [0, P - 1]) { o.cx(1, 0, v, L - 1, 3, v + 1, J.pedra); o.cx(1, 3, v, L - 1, 11, v + 1, R.barro); for (let u = 5; u + 6 < L; u += 9) o.cx(u, 5, v, u + 6, 9, v + 1, V.casa); }
  o.cx(1, 0, 0, 2, 3, P, J.pedra); o.cx(1, 3, 0, 2, 13, P, R.barro); o.cx(1, 6, 9, 2, 10, 19, V.casa); for (let v = 0; v < P; v++) { const h = 10 + Math.floor(Math.min(v, P - 1 - v) / 5); o.cx(0, h + 1, v, L, h + 2, v + 1, A.chapa); if (v % 5 === 4 || P - 1 - v === 4) o.cx(0, h + 1, v, L, h + 2, v + 1, A.chapa); }
  for (let u = 1; u < L; u += 18) { o.cx(u, 10, 1, u + 1, 11, P - 1, A.vermelho); for (const v of [1, P - 2]) o.cx(u, 0, v, u + 1, 11, v + 1, A.vermelho); } o.cx(L - 1, 9, 0, L, 11, P, A.amarelo); for (const v of [0, P - 1]) o.cx(L - 1, 0, v, L, 11, v + 1, A.amarelo);
  for (const v of [5, 17]) { o.cx(3, 0, v, 5, 2, v + 6, C.medio); o.cx(5, 1, v, 6, 2, v + 6, A.vermelho); } return o;
}
export function paraChoque(w) { const o = new Obra(w, 3, 6, 4, 0); o.cx(1, 0, 0, 3, 2, 6, C.medio); o.cx(0, 1, 0, 1, 3, 6, A.vermelho); o.cx(0, 1, 2, 1, 3, 4, A.branco); o.cx(1, 2, 0, 2, 3, 6, A.vermelho); return o; }
export function templo(w, giro) {
  const o = new Obra(w, 30, 32, 26, giro); o.cx(1, 0, 6, 29, 2, 32, J.pedra); o.cx(11, 0, 4, 19, 1, 6, J.pedra); o.paredes(5, 2, 12, 25, 9, 28, D.escura); o.cx(5, 8, 12, 25, 9, 28, D.torii); o.cx(5, 1, 12, 25, 2, 28, D.pisoEscuro);
  for (let u = 7; u + 3 < 24; u += 4) { o.cx(u, 3, 12, u + 3, 8, 13, V.papel); o.cx(u, 3, 27, u + 3, 7, 28, V.papel); } o.cx(13, 2, 12, 17, 7, 13, 0);
  for (const u of [2, 10, 19, 27]) o.cx(u, 2, 8, u + 1, 9, 9, D.torii); for (const u of [2, 27]) for (const v of [16, 23, 30]) o.cx(u, 2, v, u + 1, 9, v + 1, D.torii);
  o.cx(2, 8, 8, 28, 9, 31, D.escura); telhado(o, 0, 5, 30, 32, 9, 'u', T.verde, R.branco, 2); o.cx(12, 2, 24, 18, 4, 26, B.dourado);
  const a = o.no(15, 1, 2.5, 3), b = o.no(15, 2, 10), c = o.no(15, 2, 13), d = o.no(15, 2, 19); o.liga(a, b, c, d); return o;
}
export function torii(w, giro, L = 16) { const o = new Obra(w, L, 2, 16, giro); for (const u of [2, L - 4]) o.cx(u, 0, 0, u + 2, 14, 2, D.torii); o.cx(2, 10, 0, L - 2, 11, 1, D.torii); o.cx(0, 13, 0, L, 15, 2, D.torii); o.cx(1, 15, 0, L - 1, 16, 2, T.cinza); return o; }
export function igreja(w, giro) { // nave alta e torre com relógio, subível
  const L = 34, P = 56, o = new Obra(w, L + 4, P + 4, 84, giro), u0 = 2, v0 = 2, u1 = L + 2, v1 = P + 2, m = 19, H = 20;
  o.cx(u0, 0, v0, u1, 1, v1, B.xadrez); o.paredes(u0, 1, v0, u1, H, v1, B.travertino); telhado(o, u0 - 1, v0, u1 + 1, v1 + 1, H, 'v', T.terracota, B.travertino, 2);
  for (let v = v0 + 14; v + 4 < v1; v += 8) for (const u of [u0, u1 - 1]) { o.cx(u, 5, v, u + 1, 14, v + 3, V.vitral); o.cx(u === u0 ? u0 - 1 : u1, 1, v + 5, u === u0 ? u0 : u1 + 1, 14, v + 7, B.branco); }
  o.cx(m - 3, 1, v0, m + 3, 8, v0 + 1, 0); o.cx(m - 5, 1, v0 - 1, m - 3, 9, v0, B.branco); o.cx(m + 3, 1, v0 - 1, m + 5, 9, v0, B.branco); o.cx(m - 5, 9, v0 - 1, m + 5, 10, v0, B.branco); o.cx(m - 4, 11, v0, m + 4, 17, v0 + 1, V.vitral);
  for (let v = v0 + 18; v < v1 - 12; v += 4) { o.cx(u0 + 3, 1, v, m - 2, 2, v + 1, D.escura); o.cx(m + 2, 1, v, u1 - 3, 2, v + 1, D.escura); } o.cx(m - 6, 1, v1 - 9, m + 6, 2, v1 - 1, B.rosado); o.cx(m - 2, 2, v1 - 5, m + 2, 4, v1 - 3, B.branco);
  // torre 6,5 × 7 m no canto direito, com um lance de escada por andar
  const a = u1 - 13, b = u1, c = v0, d = v0 + 20, N = 7; o.cx(a, 1, c, b, N * PISO + 1, d, 0); o.cx(m - 4, 11, v0, Math.min(a, m + 4), 17, v0 + 1, V.vitral); o.paredes(a, 1, c, b, N * PISO + 1, d, B.travertino); o.cx(a, 1, d - 6, a + 1, 6, d - 2, 0);
  let ult = -1; const nf = o.no(m, 1, v0 - 2, 3), n1 = o.no(m, 1, v0 + 5), n2 = o.no(m, 1, v0 + 20), n3 = o.no(m, 1, v1 - 16), nt = o.no(a - 2, 1, d + 2), np = o.no(a + 2.5, 1, d - 4); o.liga(nf, n1, n2, n3); o.nos[nt].v = d - 4; o.liga(n1, nt, np);
  for (let f = 0; f < N; f++) {
    const y = f * PISO; if (f) o.cx(a + 1, y, c + 1, b - 1, y + 1, d - 1, D.piso); const vv = o.no(a + 2.5, y + 1, d - 4); if (!f) o.liga(np, vv); if (ult >= 0) { const k = o.no(a + 3, y + 1, c + 2.2); o.liga(ult, k, vv); }
    if (f < N - 1) { const [p, q] = [o.no(b - 3, y + 1, d - 2.3), 0]; o.liga(vv, p); ult = p; void q; }
    for (const [u, v, s, t] of [[a + 5, c, 3, 1], [b - 1, c + 7, 1, 3]]) o.cx(u, y + 3, v, u + s, y + 6, v + t, V.escuro);
  }
  // escadas depois das lajes, para furar os vãos
  const topoTorre = N * PISO; ult = -1; o.nos.length = np + 1; o.fios.length = 5;
  for (let f = 0; f < N; f++) { const y = f * PISO + 1, vv = o.no(a + 2.8, y, d - 3), vk = o.no(a + 2.8, y, c + 2.6); if (!f) o.liga(np, vv); if (ult >= 0) o.liga(ult, vk, vv); if (f < N - 1) { const [p, q] = o.escada(b - 4, d - 4, y, 'v', 3, D.escura, -1); o.liga(vv, p); ult = q; } }
  o.cx(a, topoTorre, c, b, topoTorre + 1, d, B.branco); // campanário sobre o último piso
  for (const [u, v] of [[a, c], [b - 2, c], [a, d - 2], [b - 2, d - 2]]) o.cx(u, topoTorre + 1, v, u + 2, topoTorre + 8, v + 2, B.branco); o.cx(a, topoTorre + 8, c, b, topoTorre + 9, d, B.branco);
  o.cx(a + 6, topoTorre + 1, c + 8, a + 7, topoTorre + 8, c + 9, A.preto); o.cx(a + 5, topoTorre + 4, c + 7, a + 8, topoTorre + 6, c + 10, B.dourado);
  for (let k = 0; k * 2 < 13; k++) o.cx(a + k, topoTorre + 9 + k * 2, c + k, b - k, topoTorre + 11 + k * 2, d - k, T.verde);
  o.prop('relogio', a + 6.5, 40, c - .1, Math.PI, { larg: 4 }); o.prop('relogio', b + .1, 40, c + 8.5, Math.PI / 2, { larg: 4 }); return o;
}
export function fonte(w) { const o = new Obra(w, 20, 20, 12, 0); for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const d = Math.hypot(i - 9.5, j - 9.5); if (d < 10) { o.po(i, 0, j, B.travertino); if (d > 8.4) o.cx(i, 1, j, i + 1, 3, j + 1, B.branco); if (d < 3.4) o.po(i, 5, j, B.branco); if (d < 2.4) o.cx(i, 1, j, i + 1, 2, j + 1, B.travertino); if (d < 1) o.cx(i, 2, j, i + 1, 9, j + 1, B.branco); if (d < 1.9) o.po(i, 8, j, B.branco); } } o.cx(9, 9, 9, 11, 11, 11, B.dourado); return o; }
export function mansao(w, giro) { // a mansão do Cairo: pátio murado é feito fora; aqui, o palácio
  const L = 72, P = 52, o = new Obra(w, L + 4, P + 4, 60, giro), u0 = 2, v0 = 2, u1 = L + 2, v1 = P + 2, m = 38, N = 3;
  for (let f = 0; f <= N; f++) { const y = f * PISO; o.cx(u0, y, v0, u1, y + 1, v1, f === N ? C.telhado : R.ocre); if (f < N) { o.cx(u0 + 1, y, v0 + 1, u1 - 1, y + 1, v1 - 1, f ? D.pisoEscuro : B.xadrez); o.paredes(u0, y + 1, v0, u1, y + PISO, v1, R.ocre); o.cx(u0, y + PISO, v0 - 1, u1, y + PISO + 1, v0, R.adobeClaro); } }
  for (let f = 0; f < N; f++) for (let u = u0 + 4; u + 3 < u1 - 2; u += 7) { for (const v of [v0, v1 - 1]) { o.cx(u, f * PISO + 2, v, u + 3, f * PISO + 6, v + 1, V.trelica); } }
  for (let f = 0; f < N; f++) for (let v = v0 + 5; v + 3 < v1 - 3; v += 8) for (const u of [u0, u1 - 1]) o.cx(u, f * PISO + 2, v, u + 1, f * PISO + 6, v + 3, V.trelica);
  // salão central de dois andares com galeria
  o.cx(m - 13, PISO, v0 + 9, m + 13, PISO + 1, v1 - 14, 0); o.cx(m - 4, 1, v0, m + 4, 8, v0 + 1, 0); for (const s of [-1, 1]) { const c = m + s * 6; o.cx(c - 1, 0, 0, c + 1, 9, 2, B.branco); } o.cx(m - 8, 9, 0, m + 8, 11, 2, B.branco);
  for (const u of [m - 14, m + 12]) for (let v = v0 + 6; v < v1 - 16; v += 8) o.cx(u, 1, v, u + 2, 2 * PISO, v + 2, B.verde);
  for (const [a, b] of [[u0 + 1, m - 15], [m + 15, u1 - 1]]) for (let f = 0; f < N; f++) {
    const y = f * PISO + 1, vv = 22, pu = a < m ? b - 1 : a, c = (a + b) >> 1; o.cx(pu, y, v0 + 1, pu + 1, y + 6, v1 - 1, R.barro); o.cx(pu, y, 40, pu + 1, y + 5, 44, 0); if (!f) o.cx(pu, y, 11, pu + 1, y + 5, 15, 0);
    for (const v of [v0 + 1, 25]) mobiliar(o, o.um(['sala', 'quarto', 'bazar', 'bar']), a + (pu === a ? 1 : 0), y, v, b - (pu === a ? 0 : 1), v + 14); o.cx(a, y, vv, b, y + 6, vv + 1, R.barro); o.cx(c - 2, y, vv, c + 2, y + 5, vv + 1, 0);
  }
  const esc = []; for (let f = 0; f < N; f++) esc.push(o.escada(m - 7, f & 1 ? v1 - 5 : v1 - 10, f * PISO + 1, 'u', 4, B.rosado));
  o.cx(m - 5, 2 * PISO + 1, 14, m + 1, 2 * PISO + 2, 18, B.dourado); o.cx(m - 4, 2 * PISO + 2, 15, m, 2 * PISO + 3, 17, D.escura); o.cx(m + 6, 2 * PISO + 1, 10, m + 11, 2 * PISO + 5, 11, D.livros);
  o.paredes(u0, N * PISO + 1, v0, u1, N * PISO + 2, v1, R.adobeClaro); for (let u = u0; u < u1; u += 4) for (const v of [v0, v1 - 1]) o.cx(u, N * PISO + 2, v, u + 2, N * PISO + 3, v + 1, R.adobeClaro);
  // torre com cúpula
  const tx = u1 - 15, tz = v0 + 1, t = N * PISO + 1; o.paredes(tx, t, tz, tx + 13, t + 22, tz + 13, R.ocre); for (const [a, b, c, d] of [[tx + 5, tz, 3, 1], [tx + 5, tz + 12, 3, 1], [tx, tz + 5, 1, 3], [tx + 12, tz + 5, 1, 3]]) { o.cx(a, t + 13, b, a + c, t + 19, b + d, 0); } o.cx(tx, t, tz + 5, tx + 1, t + 5, tz + 8, 0);
  for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) for (let k = 0; k < 9; k++) { const d = Math.hypot(i - 6, j - 6, k * .9); if (d <= 7 && d > 5.6 || k === 0 && d > 5.6) o.po(tx + i, t + 22 + k, tz + j, T.azul); } o.cx(tx + 6, t + 29, tz + 6, tx + 7, t + 34, tz + 7, B.dourado);
  const a = o.no(m, 1, -.6, 3), b = o.no(m, 1, v0 + 5), c = o.no(m, 1, v1 - 17); o.liga(a, b, c);
  let ant = c; for (let f = 0; f < N; f++) {
    const y = f * PISO + 1, hub = o.no(m - 10, y, v1 - 12), dir = o.no(m + 9.5, y, v1 - 12), [i, j] = esc[f]; o.liga(f ? ant : c, dir, hub, i); if (!f) o.liga(c, hub);
    for (const [s, k] of [[-1, hub], [1, dir]]) { const p = o.no(m + s * 15.5, y, 42), q = o.no(m + s * 25, y, 42), r = o.no(m + s * 25, y, 33), t = o.no(m + s * 25, y, 22.5), z = o.no(m + s * 25, y, 13); o.liga(k, p, q, r, t, z); } ant = j;
  }
  const top = o.no(m + 8.5, N * PISO + 1, v1 - 12, 6), tt = o.no(m, N * PISO + 1, 20, 6); o.liga(ant, top, tt); o.medidas = { u0, v0, u1, v1 }; return o;
}
export function minarete(w, H = 44) { const o = new Obra(w, 11, 11, H + 20, 0); const disco = (r, y0, y1, val, oco) => { for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) { const d = Math.hypot(i - 5, j - 5); if (d <= r && (!oco || d > r - 1.25)) o.cx(i, y0, j, i + 1, y1, j + 1, val); } }; o.cx(1, 0, 1, 10, 12, 10, R.adobeClaro); o.cx(2, 1, 2, 9, 11, 9, 0); o.cx(4, 1, 1, 7, 6, 2, 0); disco(3.7, 12, H, R.adobe, 1); disco(3.7, 11, 12, R.adobe); disco(5, H, H + 1, B.branco); disco(3, H + 1, H + 7, R.adobeClaro, 1); disco(3.7, H + 7, H + 8, B.branco); for (let k = 0; k < 6; k++) disco(3.4 - k * k * .1, H + 8 + k, H + 9 + k, T.azul); o.cx(5, H + 14, 5, 6, H + 18, 6, B.dourado); const a = o.no(5.5, 1, -1.6, 3), b = o.no(5.5, 1, 5); o.liga(a, b); return o; }
export function banca(w, giro, pano) { const o = new Obra(w, 8, 6, 7, giro), c = [F.laranja, E.vaso, D.caixote, B.dourado, F.roxo, T.palha]; for (const u of [0, 7]) for (const v of [0, 5]) o.cx(u, 0, v, u + 1, 5, v + 1, D.mel); o.cx(0, 5, 0, 8, 6, 6, pano); o.cx(0, 0, 2, 8, 2, 4, D.caixote); for (let u = 1; u < 7; u++) if (o.sim(.8)) o.po(u, 2, 2 + (u & 1), o.um(c)); return o; }
export function coreto(w) { const o = new Obra(w, 20, 20, 18, 0); for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const d = Math.max(Math.abs(i - 9.5), Math.abs(j - 9.5), (Math.abs(i - 9.5) + Math.abs(j - 9.5)) * .72); if (d < 9.6) o.po(i, 0, j, B.branco); if (d < 8.6) o.po(i, 1, j, D.piso); const h = Math.floor((9.9 - d) / 1.5); if (d < 9.8) { o.po(i, 9 + h, j, T.vinho); if (h) o.po(i, 8 + h, j, D.clara); else o.po(i, 9, j, T.vinho); } } for (const [i, j] of [[2, 6], [2, 13], [17, 6], [17, 13], [6, 2], [13, 2], [6, 17], [13, 17]]) o.cx(i, 1, j, i + 1, 10, j + 1, D.clara); o.no(10, 2, 10, 4); return o; }
export function mirante(w) { const o = new Obra(w, 20, 20, 40, 0), N = 3; o.cx(0, 0, 0, 20, 1, 20, J.pedra); o.paredes(0, 1, 0, 20, PISO, 20, J.pedra); o.cx(7, 1, 0, 11, 6, 1, 0); for (let f = 1; f <= N; f++) { o.cx(0, f * PISO, 0, 20, f * PISO + 1, 20, D.piso); o.paredes(0, f * PISO + 1, 0, 20, f * PISO + 2, 20, D.escura); for (const u of [1, 18]) for (const v of [1, 18]) o.cx(u, f * PISO + 1, v, u + 1, f * PISO + (f < N ? 7 : 6), v + 1, D.escura); }
  const a = o.no(9, 1, -2, 3), b = o.no(9, 1, 5); o.liga(a, b); let ult = b; for (let f = 0; f < N; f++) { const y = f * PISO + 1, par = f & 1, [p, q] = o.escada(par ? 16 : 4, par ? 4 : 13, y, 'u', 3, D.mel, par ? -1 : 1); if (f) { const k = o.no(par ? 17.5 : 2.5, y, 10, 5); void k; } o.liga(ult, p); ult = q; } const t = o.no(10, N * PISO + 1, 10, 6); o.nos[t].v = 9.5; o.liga(ult, t); telhado(o, 0, 0, 20, 20, N * PISO + 6, '4', T.marrom, 0, 2); return o; }
export function farol(w) { const o = new Obra(w, 21, 21, 62, 0); for (let i = 0; i < 21; i++) for (let j = 0; j < 21; j++) { const d = Math.hypot(i - 10, j - 10); if (d < 10.4) o.cx(i, 0, j, i + 1, 2, j + 1, J.pedra); for (let y = 2; y < 44; y++) { const r = 8.6 - y * .06; if (d <= r && d > r - 1.35) o.po(i, y, j, (y / 7 | 0) & 1 ? R.salmao : R.branco); } if (d < 8.6) o.po(i, 43, j, C.claro); if (d < 8.6 && d > 7.2) o.po(i, 44, j, A.vermelho); if (d < 4 && d > 2.7) o.cx(i, 44, j, i + 1, 50, j + 1, V.claraboia); if (d < 5) o.po(i, 50, j, T.vinho); if (d < 3) o.cx(i, 51, j, i + 1, 53, j + 1, T.vinho); if (d < 1) o.cx(i, 44, j, i + 1, 48, j + 1, A.luz); }
  o.cx(8, 2, 0, 13, 7, 4, 0); let y = 2, ult = o.no(10.5, 2, 3); const fr = o.no(10.5, 2, 1.2, 3); o.liga(fr, ult); // caracol encostado na parede
  const n = 41; let ant = null; for (let k = 0; k < n; k++) { const an = -Math.PI / 2 + k * .42, h = 2 + k; for (let i = 0; i < 21; i++) for (let j = 0; j < 21; j++) { const d = Math.hypot(i - 10, j - 10), t = Math.atan2(j - 10, i - 10), q = Math.atan2(Math.sin(t - an), Math.cos(t - an)); if (d < 8.6 - h * .06 - .9 && d > 1.4 && Math.abs(q) < .36) { o.cx(i, Math.max(2, h - 1), j, i + 1, h + 1, j + 1, A.cinza); if (h > 37) for (let z = h + 1; z < 44; z++) if (o.em(i, z, j) === C.claro) o.po(i, z, j, 0); } } void ant; if (k) { const p = o.no(10.5 + Math.cos(an) * 5.4, h + 1, 10.5 + Math.sin(an) * 5.4, 5); o.liga(ult, p); ult = p; } } void y; return o; }
export function navio(w, giro) { // cargueiro; o casco vai até o fundo do mar
  const L = 100, P = 26, o = new Obra(w, L, P, 40, giro), H = 12; for (let u = 0; u < L; u++) { const t = u < 16 ? (16 - u) / 16 : 0, r = Math.round(t * t * 11), pp = u > L - 5 ? L - u < 3 ? 2 : 1 : 0, a = r + pp, b = P - r - pp; o.cx(u, 0, a, u + 1, 1, b, A.preto); o.cx(u, H - 1, a, u + 1, H, b, D.pisoEscuro); for (const v of [a, a + 1, b - 1, b - 2]) { if (v !== a && v !== b - 1 && !(t > 0)) continue; o.cx(u, 1, v, u + 1, 5, v + 1, A.vermelho); o.cx(u, 5, v, u + 1, H + 1, v + 1, A.preto); o.po(u, H + 1, v, A.branco); } if (!u || u === L - 1) { o.cx(u, 1, a, u + 1, H + 1, b, A.preto); } }
  for (let u = 20; u < 70; u += 14) for (let v = 3; v < P - 7; v += 7) { const h = o.ai(1, 2); for (let i = 0; i < h; i++) o.cx(u, H + i * 5, v, u + 12, H + i * 5 + 5, v + 5, o.um([A.chapaAzul, A.chapaVermelha, A.chapaVerde, A.chapaAmarela, A.laranja])); }
  for (let f = 0; f < 3; f++) { const y = H + f * PISO; o.cx(76, y - 1, 3, 96, y, P - 3, C.branco); o.paredes(76, y, 3, 96, y + 6, P - 3, A.branco); o.cx(79, y + 2, 3, 93, y + 5, 4, V.casa); o.cx(79, y + 2, P - 4, 93, y + 5, P - 3, V.casa); o.cx(76, y + 2, 6, 77, y + 5, P - 6, f === 2 ? V.azul : V.casa); o.cx(76, y, 11, 77, y + 5, 15, f ? 0 : 0); } o.cx(76, H + 20, 3, 96, H + 21, P - 3, C.branco); o.cx(86, H + 21, 10, 91, H + 27, 16, A.laranja);
  o.cx(40, 1, P - 1, 44, H + 2, P, A.preto); o.no(72, H, 13, 4); o.no(86, H, 13, 4); o.liga(0, 1); return o; }
// ---------- pátio do porto ----------
export function empilhadeira(w, giro, carga) {
  const o = new Obra(w, 9, 3, 5, giro); for (const u of [4, 7]) o.cx(u, 0, 0, u + 1, 1, 3, A.preto); o.cx(4, 1, 0, 8, 2, 3, A.chapaAmarela); o.cx(7, 2, 0, 8, 3, 3, A.preto); o.cx(5, 2, 1, 6, 3, 2, A.preto); for (const u of [4, 7]) for (const v of [0, 2]) o.cx(u, 2, v, u + 1, 5, v + 1, A.preto); o.cx(4, 4, 0, 8, 5, 3, A.chapaAmarela);
  for (const v of [0, 2]) { o.cx(3, 0, v, 4, 5, v + 1, A.cinza); o.cx(1, 0, v, 4, 1, v + 1, A.cinza); } if (carga) o.cx(0, 1, 0, 3, 3, 3, D.caixote); return o; }
export function caminhao(w, giro, cor, cargas) { // cabine para u = 0; `cargas`: cores dos contêineres na carreta
  const o = new Obra(w, 32, 5, 8, giro); for (const u of [2, 8, 23, 27]) for (const v of [0, 4]) o.cx(u, 0, v, u + 2, 1, v + 1, A.preto); o.cx(0, 1, 0, 6, 6, 5, cor); o.cx(0, 3, 0, 1, 5, 5, V.escuro); for (const v of [0, 4]) o.cx(1, 3, v, 4, 5, v + 1, V.escuro); o.cx(1, 2, 1, 5, 5, 4, 0); o.cx(0, 1, 0, 1, 2, 5, A.prata); o.cx(1, 0, 1, 31, 1, 4, A.preto); o.cx(6, 1, 0, 32, 2, 5, A.cinza);
  cargas.forEach((c, i) => { if (!c) return; const u = 7 + i * 13; o.cx(u, 2, 0, u + 12, 7, 5, c); o.cx(u + 1, 3, 1, u + 11, 6, 4, 0); }); return o; }
export function caixotes(w) { // carga à espera: pilhas baixas, boas de se esconder
  const o = new Obra(w, 14, 9, 6, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const u = i * 4 - (i > 1 ? 1 : 0), v = j * 5, n = o.ai(0, 3) - (i === 1 ? 1 : 0); for (let k = 0; k < n; k++) o.cx(u, k * 2, v, u + 3, k * 2 + 2, v + 3, k & 1 ? D.mel : o.sim(.3) ? A.chapaAzul : D.caixote); } return o; }
export function gradil(w, giro, L) { const o = new Obra(w, L, 1, 5, giro); o.cx(0, 0, 0, L, 1, 1, C.medio); for (let u = 0; u < L; u += 6) o.cx(u, 1, 0, u + 1, 5, 1, A.cinza); o.cx(L - 1, 1, 0, L, 5, 1, A.cinza); for (const y of [2, 4]) o.cx(0, y, 0, L, y + 1, 1, A.cinza); return o; }
export function guindaste(w, giro) { const o = new Obra(w, 24, 80, 58, giro); for (const u of [0, 21]) for (const v of [30, 54]) { o.cx(u, 0, v, u + 3, 40, v + 3, A.laranja); } for (const y of [12, 36]) { o.cx(0, y, 30, 24, y + 2, 32, A.laranja); o.cx(0, y, 55, 24, y + 2, 57, A.laranja); } for (const u of [0, 22]) o.cx(u, 24, 30, u + 2, 26, 57, A.laranja); for (const u of [5, 17]) o.cx(u, 40, 0, u + 2, 42, 80, A.laranja); o.cx(0, 38, 30, 24, 40, 33, A.laranja); o.cx(0, 38, 54, 24, 40, 57, A.laranja); for (let v = 0; v < 80; v += 8) o.cx(5, 40, v, 19, 41, v + 1, A.amarelo); o.cx(7, 40, 40, 17, 41, 52, A.chapa); o.cx(7, 41, 42, 17, 47, 50, A.branco); o.cx(9, 43, 41, 15, 46, 42, V.escuro); o.cx(8, 42, 43, 16, 46, 49, 0); o.cx(11, 42, 28, 13, 56, 30, A.laranja); o.cx(5, 42, 28, 19, 43, 30, A.laranja); o.cx(10, 38, 10, 14, 40, 14, A.preto); o.cx(9, 40, 8, 15, 41, 16, A.preto); o.cx(11, 22, 11, 12, 38, 12, A.preto); o.cx(6, 19, 9, 18, 22, 14, A.chapaVermelha); return o; }
// v: ao longo da travessia. O piso é uma curva só (`liso`): a Física e o desenho leem dela, os bloquinhos por baixo só dizem o que ainda está inteiro. `pil`: camadas de estaca abaixo do piso
export function ponte(w, giro, nu, nv, arco, piso, guarda, pil = 0) {
  const o = new Obra(w, nu, nv, arco + 5 + pil, giro), y = [], topo = []; for (let v = 0; v <= nv; v++) y.push(pil + 1 + arco * (1 - Math.cos(v / nv * 2 * Math.PI)) / 2); for (let v = 0; v < nv; v++) topo.push(Math.round((y[v] + y[v + 1]) / 2) - 1);
  for (let v = 0; v < nv; v++) { const h = topo[v]; if (pil && v % 10 === 6) for (const u of [0, nu - 1]) o.cx(u, 0, v, u + 1, h, v + 1, piso); o.cx(0, Math.max(pil, h - 1), v, nu, h + 1, v + 1, piso); if (guarda) for (const u of [0, nu - 1]) o.cx(u, h + 1, v, u + 1, h + 3, v + 1, guarda); }
  if (arco) o.liso = { eixo: giro & 1 ? 0 : 2, y, topo, guarda: guarda ? 2 : 0 };
  const ids = [o.no(nu / 2, pil + 1, -1.5, 1)]; if (arco) for (let v = 1; v < nv; v += 2) ids.push(o.no(nu / 2, (y[v] + y[v + 1]) / 2, v + .5, 1)); ids.push(o.no(nu / 2, pil + 1, nv + 1.5, 1)); o.liga(...ids); return o; }
export function muro(w, nu, nv, giro, val, portao, topo) { // mureta em volta do lote, com portão na frente
  const o = new Obra(w, nu, nv, 4, giro); o.paredes(0, 0, 0, nu, 3, nv, val); if (topo) o.paredes(0, 3, 0, nu, 4, nv, topo); for (const [a, b] of portao) { o.cx(a, 0, 0, b, 4, 1, 0); o.liga(o.no((a + b) / 2, 1, -2, 3), o.no((a + b) / 2, 1, 3, 3)); } return o; }
// Boca de beco: portal de uma parede à outra, com luz no alto, e os nós do caminho até o pátio, P bloquinhos adentro. `redondo`: cantos do vão em curva.
export function arco(w, giro, L, P, val, topo, redondo) {
  const o = new Obra(w, L, 4, 10, giro); o.cx(0, 0, 0, L, 1, 4, C.medio); o.cx(0, 0, 1, L, 9, 3, val); o.cx(1, 1, 1, L - 1, 7, 3, 0); if (redondo) for (const u of [1, L - 2]) o.cx(u, 6, 1, u + 1, 7, 3, val); o.cx(0, 9, 0, L, 10, 4, topo); o.po(L >> 1, 6, 2, A.luz); o.po((L >> 1) - 1, 6, 2, A.luz);
  const l = [o.no(L / 2, 1, -2.6, 3)]; for (let v = 2; v < P; v += 6) l.push(o.no(L / 2, 1, v, 1)); l.push(o.no(L / 2, 1, P + 2.6, 3)); o.liga(...l); return o;
}
export function escorregador(w) { const o = new Obra(w, 4, 14, 8, 0); for (let k = 0; k < 5; k++) o.cx(0, Math.max(0, k - 1), k, 4, k + 1, k + 1, A.azul); o.cx(0, 3, 5, 4, 5, 7, A.amarelo); for (let k = 0; k < 5; k++) o.cx(1, Math.max(0, 3 - k), 7 + k, 3, 5 - k, 8 + k, A.vermelho); for (const u of [0, 3]) { o.cx(u, 0, 5, u + 1, 8, 6, A.amarelo); } o.cx(0, 7, 5, 4, 8, 7, F.vermelho); return o; }
export function prancha(w) { const o = new Obra(w, 6, 16, 4, 0); o.cx(0, 0, 0, 6, 2, 3, C.medio); o.cx(0, 0, 3, 6, 3, 7, C.medio); o.cx(0, 2, 7, 6, 3, 16, D.caixote); o.liga(o.no(3, 1, -1.5, 1), o.no(3, 2, 1.5, 1), o.no(3, 3, 5, 1), o.no(3, 3, 13, 1)); return o; }
