// Construções comuns: casa, prédio de andares, torre de vidro, loja, galpão. Tudo oco, com cômodos e escadas.
import { Obra, PISO } from './obra.js';
import { V, D, T, R, J, C, A, E, F, B } from './pinturas.js';

// ---------- móveis ---------- (interior livre: [u0,u1) × [v0,v1); a porta fica do lado v1)
export function mobiliar(o, tipo, u0, y, v0, u1, v1) {
  const L = u1 - u0, P = v1 - v0, cx = o.cx.bind(o); if (L < 6 || P < 5) return;
  if (tipo === 'sala') {
    const c = o.um([F.sofaAzul, F.sofaVermelho, F.sofaVerde]); cx(u0, y, v0 + 1, u0 + 1, y + 2, v0 + 6, c); cx(u0 + 1, y, v0 + 1, u0 + 2, y + 1, v0 + 6, c);
    cx(u1 - 1, y, v0 + 1, u1, y + 1, v0 + 5, D.escura); cx(u1 - 1, y + 1, v0 + 2, u1, y + 3, v0 + 4, A.preto); if (P > 8) cx(u1 - 1, y, v0 + 6, u1, y + 4, v0 + 8, D.livros);
  } else if (tipo === 'quarto') {
    const c = o.um([F.camaBranca, F.camaRosa, F.camaAzul]); cx(u0, y, v0, u0 + 3, y + 1, v0 + 4, c); cx(u0, y + 1, v0, u0 + 3, y + 2, v0 + 1, D.mel);
    cx(u1 - 2, y, v0, u1, y + 4, v0 + 1, D.clara); if (P > 7) { cx(u1 - 1, y, v0 + 3, u1, y + 1, v0 + 6, D.mel); o.po(u1 - 1, y + 1, v0 + 4, A.luz); }
  } else if (tipo === 'cozinha') {
    cx(u1 - 1, y, v0, u1, y + 2, v0 + 6, D.clara); o.po(u1 - 1, y + 1, v0 + 2, A.prata); o.po(u1 - 1, y + 1, v0 + 4, A.preto); cx(u1 - 1, y, v0 + 6, u1, y + 4, v0 + 7, A.branco);
    cx(u0 + 1, y, v0 + 1, u0 + 3, y + 2, v0 + 4, D.mel); o.po(u0 + 1, y, v0 + 4, D.escura); o.po(u0 + 2, y, v0, D.escura);
  } else if (tipo === 'escritorio') {
    for (let v = v0 + 1; v + 2 < v1 - 2; v += 5) for (let u = u0 + 1; u + 3 < u1; u += 7) { cx(u, y, v, u + 3, y + 2, v + 1, D.clara); o.po(u + 1, y + 2, v, A.preto); o.po(u + 1, y, v + 1, F.preto); }
  } else if (tipo === 'loja') {
    for (let u = u0 + 1; u + 1 < u1 - 1; u += 4) { cx(u, y, v0 + 5, u + 1, y + 3, v1 - 3, o.um([D.livros, D.mel, A.branco])); }
  } else if (tipo === 'bar') {
    cx(u1 - 3, y, v0 + 1, u1 - 2, y + 2, v1 - 3, D.escura); cx(u1 - 1, y, v0 + 1, u1, y + 4, v1 - 3, D.livros); for (let v = v0 + 1; v < v1 - 3; v += 2) o.po(u1 - 5, y, v, F.sofaVermelho); cx(u0 + 1, y, v0 + 5, u0 + 3, y + 2, v0 + 7, D.escura);
  } else if (tipo === 'aula') {
    cx(u0, y + 2, v0 + 2, u0 + 1, y + 5, v1 - 3, D.verde); for (let u = u0 + 4; u + 1 < u1; u += 3) for (let v = v0 + 1; v + 1 < v1 - 3; v += 3) cx(u, y, v, u + 1, y + 1, v + 2, D.mel);
  } else if (tipo === 'bazar') {
    for (let k = 0; k < 4; k++) cx(u0 + k, y, v0, u0 + k + 1, y + 1 + (k * 7 + u0) % 3, v0 + 1, [F.laranja, E.vaso, D.caixote, B.dourado][k]); cx(u1 - 1, y, v0, u1, y + 2, v0 + 4, D.caixote); cx(u0, y, v0 + 3, u0 + 1, y + 1, v0 + 6, F.roxo);
  } else if (tipo === 'deposito') { for (let k = 0; k < 4; k++) { const u = o.ai(u0, u1 - 2), v = o.ai(v0, v0 + 2); cx(u, y, v, u + 2, y + 2, v + 2, D.caixote); } }
}

// ---------- telhados ---------- caem para fora; a cena alisa os degraus
export function telhado(o, u0, v0, u1, v1, y, forma, telha, empena, razao = 2) {
  const L = u1 - u0, P = v1 - v0, passo = (i, n) => Math.floor(Math.min(i, n - 1 - i) / razao);
  for (let v = 0; v < P; v++) for (let u = 0; u < L; u++) {
    const a = passo(v, P), b = passo(u, L), h = forma === 'u' ? a : forma === 'v' ? b : Math.min(a, b);
    o.po(u0 + u, y + h, v0 + v, telha); if (h) o.po(u0 + u, y + h - 1, v0 + v, D.escura);
    if (empena && h > 1 && (forma === 'u' ? u === 1 || u === L - 2 : forma === 'v' && (v === 1 || v === P - 2))) o.cx(u0 + u, y, v0 + v, u0 + u + 1, y + h - 1, v0 + v + 1, empena);
  }
}

// ---------- prédio genérico ----------
/* q = { L, P, andares, parede, terreo, piso, laje, teto, moldura, janela:{v,larg,esp,y0,y1}, lados:'ftde' (frente, trás, direita, esquerda com janela),
   chao:'loja'|'porta'|'arcos', salas:[tipos], telha, forma, toldo, sacada, fundos (porta de trás), acesso (telhado) } */
export function predio(w, giro, q) {
  const m = 2, { L, P, andares: N } = q, plano = !q.telha, o = new Obra(w, L + m + 1, P + m + 1, N * PISO + (plano ? 8 : Math.ceil(P / 4) + 3), giro);
  const u0 = 1, v0 = m, u1 = u0 + L, v1 = v0 + P, topo = N * PISO, jan = { v: V.casa, larg: 3, esp: 3, y0: 3, y1: 6, ...q.janela }, lados = q.lados || 'ft', piso = q.piso || D.piso, laje = q.laje || C.claro, sala = q.sala || R.branco;
  const cd = Math.min(7, P - 8), temEsc = (N > 1 || q.acesso) && L >= 21 && P >= 13, vE = v1 - 4; // escada junto à parede de trás
  for (let f = 0; f <= N; f++) { const y = f * PISO; o.cx(u0, y, v0, u1, y + 1, v1, f === N ? q.teto || laje : laje); if (f < N) o.cx(u0 + 1, y, v0 + 1, u1 - 1, y + 1, v1 - 1, piso); }
  const vao = Math.floor((L - 2 + jan.esp) / (jan.larg + jan.esp)), ini = u0 + Math.floor((L - vao * (jan.larg + jan.esp) + jan.esp) / 2), portaU = q.portaMeio ? u0 + (L >> 1) - 1 : ini + (vao >> 1) * (jan.larg + jan.esp) + (jan.larg >> 1) - 1;
  for (let f = 0; f < N; f++) {
    const y = f * PISO, pr = f === 0 && q.terreo ? q.terreo : q.parede; o.paredes(u0, y + 1, v0, u1, y + PISO, v1, pr);
    if (f || q.chao !== 'loja') for (let k = 0; k < vao; k++) {
      const u = ini + k * (jan.larg + jan.esp); if (lados.includes('f')) o.cx(u, y + jan.y0, v0, u + jan.larg, y + jan.y1, v0 + 1, jan.v);
      if (lados.includes('t') && !(temEsc && u < u0 + 17 && u + jan.larg > u0 + 4 && f === 0)) o.cx(u, y + jan.y0, v1 - 1, u + jan.larg, y + jan.y1, v1, jan.v);
      if (q.sacada && f && (k + f) % q.sacada === 0 && lados.includes('f')) { o.cx(u - 1, y, v0 - 2, u + jan.larg + 1, y + 1, v0, q.moldura || laje); o.cx(u - 1, y + 1, v0 - 2, u + jan.larg + 1, y + 2, v0 - 1, q.grade || A.preto); o.po(u - 1, y + 1, v0 - 1, q.grade || A.preto); o.po(u + jan.larg, y + 1, v0 - 1, q.grade || A.preto); o.cx(u, y + 1, v0, u + jan.larg, y + jan.y0, v0 + 1, 0); }
    }
    for (const [l, uu] of [['e', u0], ['d', u1 - 1]]) if (lados.includes(l)) for (let v = v0 + 3; v + jan.larg < v1 - 2; v += jan.larg + jan.esp + 1) o.cx(uu, y + jan.y0, v, uu + 1, y + jan.y1, v + jan.larg, jan.v);
  }
  if (q.moldura) for (let f = 1; f <= N; f++) if (f === N || f === 1 || q.cintas) { o.cx(u0, f * PISO, v0 - 1, u1, f * PISO + 1, v0, q.moldura); if (lados.includes('t')) o.cx(u0, f * PISO, v1, u1, f * PISO + 1, v1 + 1, q.moldura); }
  // térreo
  let pU = portaU, pL = 3;
  if (q.chao === 'loja') { o.cx(u0 + 1, 1, v0, u1 - 1, 6, v0 + 1, V.vitrine); for (let u = u0 + 8; u < u1 - 4; u += 8) o.cx(u, 1, v0, u + 1, 6, v0 + 1, q.terreo || q.parede); pU = u0 + 2; pL = 4; o.cx(pU, 1, v0, pU + pL, 6, v0 + 1, 0); if (q.toldo) o.cx(u0, 6, 0, u1, 7, v0, q.toldo); }
  else if (q.chao === 'arcos') { for (let u = u0 + 2; u + 4 < u1; u += 6) o.cx(u, 1, v0, u + 4, 6, v0 + 1, 0); o.cx(u0, 1, v0 + 5, u1, 7, v0 + 6, q.terreo || q.parede); pU = u0 + 3; o.cx(pU, 1, v0 + 5, pU + 3, 6, v0 + 6, 0); for (let u = u0 + 9; u + 4 < u1; u += 6) o.cx(u, 2, v0 + 5, u + 4, 6, v0 + 6, V.vitrine); }
  else { o.cx(pU, 1, v0, pU + pL, 6, v0 + 1, 0); if (q.toldo) o.cx(pU - 1, 6, 0, pU + pL + 1, 7, v0, q.toldo); }
  const fora = o.no(pU + pL / 2, 1, v0 - 2.6, 3), dentro = o.no(pU + pL / 2, 1, v0 + 2.6); o.liga(fora, dentro); let antes = dentro;
  if (q.chao === 'arcos') { const d2 = o.no(pU + 1.5, 1, v0 + 8); o.liga(dentro, d2); antes = d2; }
  // cômodos: corredor de 4 (mais 3 da escada) atrás, salas na frente
  const pro = v1 - 1 - (temEsc ? 8 : 5), va = q.chao === 'arcos' ? v0 + 6 : v0 + 1; let ult = -1;
  for (let f = 0; f < N; f++) {
    const y = f * PISO + 1, vb = f ? v0 + 1 : va, n = f === 0 && q.chao === 'loja' ? 1 : Math.max(1, Math.floor((L - 2) / 13)), lar = (L - 2) / n, parede = pro - vb >= 8, cor = o.no(u0 + L / 2, y, temEsc ? pro + 2.5 : pro + 2);
    for (let k = 0; k < n; k++) {
      const a = u0 + 1 + Math.round(k * lar) + (k ? 1 : 0), b = u0 + 1 + Math.round((k + 1) * lar), c = (a + b) / 2, s = o.no(c, y, (vb + pro) / 2 + 1);
      if (parede) { o.cx(a - (k ? 1 : 0), y, pro, b, y + 6, pro + 1, sala); o.cx(Math.round(c) - 2, y, pro, Math.round(c) + 2, y + 5, pro + 1, 0); if (k) o.cx(a - 1, y, vb, a, y + 6, pro, sala); }
      mobiliar(o, f === 0 && q.salaTerreo ? q.salaTerreo : o.um(q.salas || ['sala', 'quarto', 'cozinha']), a, y, vb, b, pro);
      const pt = o.no(c, y, pro + 0.5), q2 = o.no(c, y, temEsc ? pro + 2.5 : pro + 2); o.liga(s, pt, q2); o.liga(q2, cor);
      if (f === 0 && (pU + pL / 2 >= a - 1 && pU + pL / 2 <= b + 1)) o.liga(antes, s);
    }
    if (temEsc && (f < N - 1 || (q.acesso && plano))) { const ch = f === 0 && q.piso ? D.escura : q.degrau || D.escura, [a, b] = o.escada(u0 + 4, vE, y, 'u', 3, ch); const e1 = o.no(u0 + 2.5, y, pro + 2.5); o.liga(a, e1, cor); if (ult >= 0) liga2(o, ult, cor, u0, y, pro); ult = b; } else if (ult >= 0) { liga2(o, ult, cor, u0, y, pro); ult = -1; }
  }
  o.cx(pU, 1, v0 + 1, pU + pL, 6, v0 + 5, 0); if (q.chao === 'arcos') o.cx(pU, 1, v0 + 6, pU + 3, 6, v0 + 10, 0); // entrada sempre livre
  if (q.fundos) { const u = u1 - 5, a = o.no(u + 1.5, 1, pro + 3), b = o.no(u + 1.5, 1, v1 + 1.4, 3); o.cx(u, 1, v1 - 1, u + 3, 6, v1, 0); o.liga(o.no(u0 + L / 2, 1, pro + (temEsc ? 2.5 : 2)), a, b); } // porta dos fundos: o quintal nunca fica sem saída
  // telhado
  if (plano) {
    const p = q.parapeito || q.moldura || q.parede; o.paredes(u0, topo + 1, v0, u1, topo + 2, v1, p);
    if (temEsc && q.acesso) { // casinha da escada, aberta do lado da chegada
      const a = u0 + 5, b = u0 + 16; o.cx(a, topo + 1, vE - 1, b, topo + 6, vE, q.parede); o.cx(a, topo + 1, v1 - 1, b, topo + 6, v1, q.parede); o.cx(a, topo + 1, vE - 1, a + 1, topo + 6, v1, q.parede); o.cx(a - 1, topo + 6, vE - 1, b + 1, topo + 7, v1, laje);
      const s = o.no(u0 + 19, topo + 1, vE + 1, 6), t = o.no(u0 + L / 2, topo + 1, v0 + P / 2 - 1, 6); o.liga(ult, s, t);
    }
    if (q.ar) for (let k = 0; k < q.ar; k++) { const u = o.ai(u0 + 2, u1 - 5), v = o.ai(v0 + 2, v0 + 4); o.cx(u, topo + 1, v, u + 3, topo + 3, v + 2, A.branco); }
    if (q.caixaDagua) { const u = u1 - 7, v = v0 + 2; for (const [a, b] of [[0, 0], [4, 0], [0, 4], [4, 4]]) o.cx(u + a, topo + 1, v + b, u + a + 1, topo + 3, v + b + 1, A.cinza); o.cx(u, topo + 3, v, u + 5, topo + 7, v + 5, D.mel); }
  } else telhado(o, q.geminado ? 1 : 0, v0 - 1, q.geminado ? L + 1 : L + 2, v1 + 1, topo, q.forma || 'u', q.telha, q.parede, q.razao || 2);
  o.medidas = { u0, v0, u1, v1, topo, pU, pL }; return o;
}
function liga2(o, ult, cor, u0, y, pro) { const c = o.no(u0 + 17.5, y, pro + 2.5); o.liga(ult, c, cor); }

// ---------- casa japonesa ----------
export function casa(w, giro, L, P) {
  const o0 = { w }, um = Obra.prototype.um.bind(o0), sim = Obra.prototype.sim.bind(o0), N = L >= 21 && sim(.8) ? 2 : 1, par = um([D.branca, D.creme, D.azul, D.rosa, D.menta, R.branco, R.creme, R.ceu, R.rosa]);
  return predio(w, giro, { L, P, andares: N, parede: par, terreo: sim(.35) ? um([J.creme, R.branco, J.marrom]) : 0, piso: um([D.piso, D.pisoEscuro, D.tatame]), laje: D.escura, moldura: 0, janela: { v: um([V.casa, V.casa, V.papel]), larg: 4, esp: 3 }, lados: 'ftde', chao: 'porta', fundos: 1, telha: um([T.azul, T.cinza, T.vinho, T.verde, T.marrom, T.roxa]), forma: um(['u', 'u', 'v', '4', '4']), toldo: D.escura, salas: ['sala', 'quarto', 'cozinha', 'quarto'], salaTerreo: undefined });
}

// ---------- torre ----------
/* q = { L, P, andares, tipo:'cortina'|'faixa'|'painel', vidro, cor, recuo (andar em que afina), telao, letreiro, podio } */
export function torre(w, giro, q) {
  const M0 = 2, { L, P, andares: N } = q, o = new Obra(w, L + 2 * M0, P + 2 * M0, N * PISO + 16, giro), cor = q.cor, vid = q.vidro;
  let u0 = M0, v0 = M0, u1 = u0 + L, v1 = v0 + P; const cu = u0 + (L >> 1), cv = v0 + (P >> 1), esq = [];
  const n0 = cu - 7, n1 = cu + 7, m0 = cv - 9, m1 = cv + 11; // núcleo 7 × 9,5 m com a escada
  let ult = -1;
  const escs = [];
  for (let f = 0; f <= N; f++) {
    if (q.recuo && f === q.recuo) { o.cx(u0, f * PISO, v0, u1, f * PISO + 1, v1, C.telhado); o.paredes(u0, f * PISO + 1, v0, u1, f * PISO + 2, v1, cor); u0 += 4; v0 += 4; u1 -= 4; v1 -= 4; }
    const y = f * PISO; o.cx(u0, y, v0, u1, y + 1, v1, f === N ? C.telhado : cor); if (f === N) break;
    o.cx(u0 + 1, y, v0 + 1, u1 - 1, y + 1, v1 - 1, f ? C.carpete : C.ladrilho); if (f === N - 1) o.topo = [u0, v0, u1, v1];
    // fachada
    if (q.tipo === 'cortina') { o.paredes(u0, y + 1, v0, u1, y + PISO, v1, vid); }
    else if (q.tipo === 'faixa') { o.paredes(u0, y + 1, v0, u1, y + PISO, v1, cor); o.paredes(u0, y + 3, v0, u1, y + 6, v1, vid); }
    else { o.paredes(u0, y + 1, v0, u1, y + PISO, v1, cor); for (let u = u0 + 2; u + 3 <= u1 - 1; u += 5) { o.cx(u, y + 2, v0, u + 3, y + 6, v0 + 1, vid); o.cx(u, y + 2, v1 - 1, u + 3, y + 6, v1, vid); } for (let v = v0 + 2; v + 3 <= v1 - 1; v += 5) { o.cx(u0, y + 2, v, u0 + 1, y + 6, v + 3, vid); o.cx(u1 - 1, y + 2, v, u1, y + 6, v + 3, vid); } }
    for (const u of [u0, u1 - 1]) for (const v of [v0, v1 - 1]) o.cx(u, y + 1, v, u + 1, y + PISO, v + 1, cor);
    for (const u of [u0 + 6, u1 - 7]) for (const v of [v0 + 6, v1 - 7]) o.cx(u, y + 1, v, u + 1, y + PISO, v + 1, C.medio); // pilares
    if (f === 0) { // saguão com 4 entradas
      o.paredes(u0, 1, v0, u1, 6, v1, V.vitrine); for (const u of [u0, u1 - 1]) for (const v of [v0, v1 - 1]) o.cx(u, 1, v, u + 1, PISO, v + 1, cor);
      o.cx(cu - 3, 1, v0, cu + 3, 6, v0 + 1, 0); o.cx(cu - 3, 1, v1 - 1, cu + 3, 6, v1, 0); o.cx(cu - 5, 6, 0, cu + 5, 7, v0, cor); o.cx(u0 + 3, 1, v0 + 3, u0 + 5, 3, v0 + 9, B.branco);
      const a = o.no(cu, 1, v0 - 2.6, 3), b = o.no(cu, 1, v0 + 3), c = o.no(cu, 1, v1 + 2.6, 3), d = o.no(cu, 1, v1 - 3); o.liga(a, b); o.liga(c, d); esq.push(b, d);
    }
    // núcleo
    const yb = y + 1; o.paredes(n0, yb, m0, n1, y + PISO, m1, C.bege); o.cx(cu - 2, yb, m0, cu + 2, yb + 5, m0 + 1, 0); o.cx(cu - 2, yb, m1 - 1, cu + 2, yb + 5, m1, 0);
    const pa = o.no(cu, yb, m0 + .5), pb = o.no(cu, yb, m1 - .5), fr = o.no(cu, yb, m0 - 2.5), tr = o.no(cu, yb, m1 + 2.5), meio = o.no(cu, yb, cv + .5), di = o.no(n1 + 3, yb, m0 - 2.5), dt = o.no(n1 + 3, yb, m1 + 2.5); o.liga(fr, pa, meio, pb, tr); o.liga(fr, di, dt, tr);
    if (f === 0) { o.liga(esq[0], fr); o.liga(esq[1], tr); }
    escs.push(yb); const a = o.no(n0 + 2.5, yb, m0 + 2.5, 5), b = o.no(n0 + 2.5, yb + PISO, m0 + 17.5, 5); o.liga(a, b); const pe = o.no(cu, yb, m0 + 2.5); o.liga(a, pe, pa); if (ult >= 0) o.liga(ult, pb); ult = b;
    // mobília só em volta do núcleo, metade dos andares divididos
    if (f) { if (o.sim(.7)) { mobiliar(o, 'escritorio', u0 + 2, yb, v0 + 2, n0 - 3, m0 + 8); mobiliar(o, o.um(['escritorio', 'sala']), n1 + 6, yb, v1 - 14, u1 - 2, v1 - 2); } if (o.sim(.4) && u1 - n1 > 11) o.cx(n1 + 1, yb, cv, u1 - 1, yb + 6, cv + 1, o.um([V.claraboia, C.bege])), o.cx(n1 + 2, yb, cv, n1 + 5, yb + 5, cv + 1, 0); }
    else mobiliar(o, 'loja', u0 + 2, yb, m0, n0 - 3, v1 - 3);
    if (q.cinta && f && f % q.cinta === 0) o.paredes(u0 - 1, y, v0 - 1, u1 + 1, y + 1, v1 + 1, q.corCinta || C.branco);
  }
  const nn = o.nos.length, nf = o.fios.length; for (const yb of escs) o.escada(n0 + 1, m0 + 4, yb, 'v', 3, C.medio); o.nos.length = nn; o.fios.length = nf; // depois das lajes, para furar o vão
  const t = N * PISO; o.paredes(u0, t + 1, v0, u1, t + 3, v1, cor);
  o.paredes(n0, t + 1, m0, n1, t + 7, m1, cor); o.cx(n0, t + 7, m0, n1, t + 8, m1, C.telhado); o.cx(cu - 2, t + 1, m0, cu + 2, t + 6, m0 + 1, 0); o.cx(cu - 2, t + 1, m1 - 1, cu + 2, t + 6, m1, 0);
  const s = o.no(cu, t + 1, m1 - .5), s2 = o.no(cu, t + 1, m1 + 2.5, 6); o.liga(ult, s, s2); o.liga(s2, o.no(n1 + 3, t + 1, m1 + 2.5, 6), o.no(n1 + 3, t + 1, cv, 6));
  if (q.antena) { o.cx(cu - 1, t + 8, cv - 1, cu + 1, t + 11, cv + 1, A.vermelho); o.cx(cu, t + 11, cv, cu + 1, t + 16, cv + 1, A.branco); } else o.cx(n0 + 2, t + 8, m0 + 3, n1 - 2, t + 11, m0 + 9, A.branco);
  for (let k = 0; k < 3; k++) { const v = v0 + 3 + k * 5; if (n0 - u0 > 6) o.cx(u0 + 2, t + 1, v, u0 + 5, t + 3, v + 3, A.branco); }
  // telões e letreiros presos na frente (v = 1) e nos lados
  if (q.telao) { const a = 2 * PISO + 2, b = Math.min(t - 2, a + 16), c0 = M0 + 3, c1 = M0 + L - 3; o.cx(c0, a, 1, c1, b, 2, q.telao); o.cx(c0 - 1, a - 1, 1, c1 + 1, a, 2, A.preto); o.cx(c0 - 1, b, 1, c1 + 1, b + 1, 2, A.preto); o.cx(c0 - 1, a, 1, c0, b, 2, A.preto); o.cx(c1, a, 1, c1 + 1, b, 2, A.preto); }
  if (q.telaoLado) { const a = 3 * PISO + 1, b = Math.min(t - 2, a + 12), uu = q.telaoLado > 0 ? M0 + L : 1; o.cx(uu, a, M0 + 4, uu + 1, b, M0 + P - 4, V.telaoC); o.cx(uu, a - 1, M0 + 3, uu + 1, a, M0 + P - 3, A.preto); o.cx(uu, b, M0 + 3, uu + 1, b + 1, M0 + P - 3, A.preto); }
  o.medidas = { u0: M0, v0: M0, u1: M0 + L, v1: M0 + P, topo: t, pU: cu - 2, pL: 4 }; return o;
}

// Placa vertical de rua (saliente), e placa de nome acima da porta. O texto é um prop preso ao bloquinho.
export function letreiro(o, u, y, alt, cor) { const v0 = o.medidas.v0; o.cx(u, y, v0 - 2, u + 1, y + alt, v0, cor); }
export function nomear(o, texto, u, y, larg, mais = {}) { o.prop('placa', u, y, o.medidas.v0 - (mais.fora || 0) - .12, Math.PI, { texto, larg, alt: mais.alt || .9, cor: mais.cor || 0, preso: 1 }); }

// ---------- galpão do porto ----------
export function galpao(w, giro, L, P, H, chapa) {
  const o = new Obra(w, L + 2, P + 2, H + Math.ceil(L / 8) + 4, giro), u0 = 1, v0 = 1, u1 = L + 1, v1 = P + 1, m = L >> 1;
  o.cx(u0, 0, v0, u1, 1, v1, C.medio); o.paredes(u0, 1, v0, u1, 3, v1, C.claro); o.paredes(u0, 3, v0, u1, H, v1, chapa); telhado(o, 0, 0, L + 2, P + 2, H, 'v', A.chapa, chapa, 4);
  for (let v = v0 + 4; v < v1 - 2; v += 9) { for (const u of [u0, u1 - 1]) o.cx(u, H - 3, v, u + 1, H - 1, v + 6, V.casa); for (const u of [u0 + 1, u1 - 2]) o.cx(u, 1, v - 2, u + 1, H, v - 1, A.vermelho); o.cx(u0 + 1, H - 1, v - 2, u1 - 1, H, v - 1, A.vermelho); }
  for (const v of [v0, v1 - 1]) { o.cx(m - 4, 1, v, m + 6, 9, v + 1, 0); }
  for (let k = 0; k < 9; k++) { const u = o.sim(.5) ? o.ai(u0 + 3, m - 9) : o.ai(m + 8, u1 - 8), v = o.ai(v0 + 4, v1 - 9), n = o.ai(1, 3); for (let i = 0; i < n; i++) o.cx(u, 1 + i * 2, v, u + 4 - (i >> 1), 3 + i * 2, v + 4 - (i >> 1), i & 1 ? D.mel : D.caixote); }
  // jirau com escada
  o.cx(u0 + 1, PISO, v1 - 16, u0 + 9, PISO + 1, v1 - 2, D.piso); o.cx(u0 + 8, 1, v1 - 16, u0 + 9, PISO, v1 - 15, A.amarelo); o.cx(u0 + 8, 1, v1 - 4, u0 + 9, PISO, v1 - 3, A.amarelo);
  const [a, b] = o.escada(u0 + 2, v1 - 28, 1, 'v', 3, A.amarelo);
  const f = o.no(m + 1, 1, v0 - 2.6, 3), g = o.no(m + 1, 1, v0 + 3), c = o.no(m + 1, 1, P / 2 + 1), h = o.no(m + 1, 1, v1 - 3), t = o.no(m + 1, 1, v1 + 2.6, 3), e = o.no(m + 1, 1, v1 - 29.5); o.liga(f, g, c, h, t); o.liga(a, e); o.liga(g, e, c); const j = o.no(u0 + 5, PISO + 1, v1 - 9); o.liga(b, j);
  o.medidas = { u0, v0, u1, v1, topo: H, pU: m - 4, pL: 10 }; return o;
}
export function conteiner(w, giro, cor, aberto) {
  const o = new Obra(w, 12, 5, 5, giro); o.cx(0, 0, 0, 12, 5, 5, cor); o.cx(1, 1, 1, 11, 4, 4, 0); if (aberto) o.cx(0, 1, 1, 1, 4, 4, 0); return o;
}
