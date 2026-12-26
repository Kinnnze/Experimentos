// Mandom, Whitesnake, C-MOON, Made in Heaven, Gold Experience, Requiem, D4C (e Love Train), Wonder of U (e o doutor) e o molde de reserva.
import { PAD, V, bola, rev, tubo, aro, disco, recorte, estrela, caixa, casca, naBola, pousado, relogio, joaninha, estrelinha, braco, perna, espinho } from './pecas.js';
import { novo, pronto, placa, linha } from './stands-a.js';
import { passa } from './lutador.js';
import { Q } from './ossos.js';
const { PI, sin, cos, abs, max, min } = Math, C = { osso: 'corpo' }, Z = V(0, 0, 1), L = s => s > 0 ? 'E' : 'D';
const solto = (x, y, z, ...g) => pousado(...(g.length ? g : [0, 0])).setPosition(x, y, z);
// Pulseira em volta do braço, no ponto x (medido em x desde o centro).
const pulso = (m, s, osso, x, y, r, h, cor, o = {}) => m.por(rev([[r * .92, -h], [r * 1.08, -h * .7], [r * 1.08, h * .7], [r * .92, h]], m.q(14, 7)), cor, { osso: osso + L(s), p: [s * x, y, 0], r: [0, 0, PI / 2], brilho: .4, ...o });
// Arame em volta da bola numa altura (número ou função do azimute).
const volta = (m, el, r, g, cor, o = {}) => m.por(tubo(linha(m.q(26, 12), t => { const a = -PI + 2 * PI * t; return naBola(a, typeof el === 'function' ? el(a) : el, r); }), g, m.q(6, 4), { tampa: false }), cor, { ...C, ...o });
const tachas = (m, n, el, r, k, cor, o = {}) => { if (m.medio) for (let i = 0, q = m.miudo ? n : n >> 1; i < q; i++) m.por(bola(6), cor, { ...C, m: pousado((i + .5) / q * 2 * PI, el, r), e: k, brilho: 1, cont: .5, ...o }); };
const seta = (k = 1) => [[-.09, -.3], [.09, -.3], [.09, .05], [.25, .05], [0, .42], [-.25, .05], [-.09, .05]].map(([a, b]) => [a * k, b * k]);

// Ouro: Gold Experience, e o que a flecha faz dele.
function gold(det, req) {
  const m = novo(det), P = req ? '#eeeab2' : '#f0df98', O = req ? '#e8e2a4' : '#dc9a3c', R = '#8e4bd8', B = '#dfe7ee', S = req ? '#d9d28e' : '#c4882e', G = req ? '#5fbf4a' : '#a8443a', q = { brilho: .75 }, ov = { pad: PAD.bolinha, cor2: '#e2683a', esc: 1.6 };
  m.por(bola(m.q(32, 14)), P, { ...C, ...q }); placa(m, '#f6edc2', { a: .8, b0: -.72, b1: .3, r: 1.03, brilho: .4 });
  if (!req) { // elmo de joaninha com gomos, viseira e dois caracóis na testa
    const beira = a => .26 - .5 * passa(.75, 1.15, abs(a)) - .15 * passa(1.5, 2.6, abs(a)); m.por(casca(m.q(36, 14), m.q(9, 5), beira, PI / 2, (a, e, t) => 1.1 + .13 * sin(min(1, t * 1.25) * PI * .7)), P, { osso: 'topo', ...q }); volta(m, a => beira(a) + .02, 1.13, .045, S, { osso: 'topo', ...q });
    m.por(casca(m.q(14, 7), 4, a => .16 - .1 * cos(a * 2), a => .52, (a, e, t) => 1.2 + .1 * sin(t * PI), -.55, .55), O, { osso: 'topo', ...q });
    for (const a of [-.42, 0, .42]) m.por(tubo(linha(m.q(8, 4), t => naBola(a * (1 - t * .75), .5 + 1.0 * t, 1.24 - .02 * t)), .02, 4), '#7a5a1e', { osso: 'topo', cont: 0 });
    if (m.medio) for (const s of [-1, 1]) { const M = pousado(s * .74, .62, 1.26); m.por(tubo(linha(m.q(16, 9), t => { const r = .19 * (1 - t * .85), a = t * 9 * s + PI / 2; return V(cos(a) * r, sin(a) * r, .02); }), .022, 4), '#7a5a1e', { osso: 'topo', m: M, cont: 0 }); }
  } else { // coroa aberta em pontas, com a flecha cravada na testa
    const beira = a => .3 - .55 * passa(.8, 1.2, abs(a)) - .1 * passa(1.5, 2.6, abs(a)); m.por(casca(m.q(36, 14), m.q(8, 5), beira, 1.12, (a, e, t) => 1.09 + .1 * sin(t * PI * .8)), P, { osso: 'topo', ...q, ...ov, esc: 1.3 }); volta(m, a => beira(a) + .02, 1.12, .045, S, { osso: 'topo', ...q }); m.por(bola(m.q(14, 7)), '#3b2a52', { osso: 'topo', p: [0, .92, 0], e: [.5, .2, .5] });
    for (let i = 0; i < 7; i++) { const a = -PI + (i + .5) / 7 * 2 * PI, k = i === 3 ? 0 : 1, d = V(sin(a), 0, cos(a)); if (k) m.por(tubo([d.clone().multiplyScalar(.72).setY(.8), d.clone().multiplyScalar(.82).setY(1.15), d.clone().multiplyScalar(.6).setY(1.62)], [.2, .15, .012], m.q(8, 4), { ach: .5, cima: d }), P, { osso: 'topo', ...q }); }
    m.osso('flecha', 'topo', 0, .5, 1); m.por(recorte([[0, .52], [.13, .2], [.3, .1], [.17, -.08], [.1, -.34], [-.1, -.34], [-.17, -.08], [-.3, .1], [-.13, .2]], .1, .07), R, { osso: 'flecha', m: pousado(0, .52, 1.17), brilho: 1 }); m.por(bola(8), '#e9c94e', { osso: 'flecha', m: pousado(0, .5, 1.26), e: [.07, .09, .05], brilho: 1 });
    m.por(casca(m.q(22, 10), 4, .0, a => .12 + .5 * max(0, -cos(a)) ** .6, (a, e, t) => 1.12 + .36 * t, PI - 1.5, PI + 1.5), O, { ...C, ...q }); // gola alta atrás
  }
  m.lados(s => { const E = L(s);
    m.por(bola(m.q(18, 9)), O, { ...C, p: [s * 1.1, .06, 0], e: [.35, .33, .37], ...q, ...(req ? ov : { pad: PAD.costura, cor2: '#7a4a14', esc: 2 }) });
    if (!req) { m.osso('asa' + E, 'corpo', s * 1.18, .34, -.06); m.por(tubo([[s * 1.12, .28, -.02], [s * 1.36, .44, -.05], [s * 1.46, .8, -.08], [s * 1.3, 1.22, -.12]], [.17, .24, .17, .01], m.q(9, 5), { ach: .42, cima: Z }), B, { osso: 'asa' + E, brilho: 1 }); if (m.medio) m.por(tubo(linha(m.q(14, 8), t => { const r = .13 * (1 - t * .85), a = t * 8 * s; return V(cos(a) * r, sin(a) * r, .02); }), .018, 4), '#6d7890', { osso: 'asa' + E, m: solto(s * 1.33, .5, .07), cont: 0 }); }
    joaninha(m, pousado(s * .52, -.72, 1.05), .2, { ...C, cor: R });
    braco(m, s, { x: 1.1, r: .15, r2: .135, l1: .56, l2: .52, cor: P, ante: req ? P : O, ...(req ? { padA: PAD.bolinha, escA: 4, cor2: '#e2683a' } : { padA: PAD.anel, escA: 3, cor2: '#8a5a1c' }), brilho: .7, tam: 1.18, mao: { luva: req ? '#e2683a' : P, brilho: .7, dorso: (n, o, p, s2, k) => joaninha(n, pousado(0, PI / 2 - .01, 0).setPosition(p[0], p[1] - .02, p[2]), .12 * k, { ...o, cor: req ? '#e2683a' : R }) } });
    pulso(m, s, 'cot', 1.68, .02, .165, .06, G); if (req) pulso(m, s, 'ombro', 1.46, .02, .17, .07, G); pulso(m, s, 'cot', 2.08, .02, .15, .05, req ? R : S);
    perna(m, s, { x: .37, y: -.86, l: .54, r: .19, cor: P, ...(req ? { pad: PAD.listraH, cor2: '#e2683a', esc: 3 } : {}), corPe: req ? P : R, bico: 1, brilho: .7 }); joaninha(m, solto(s * .37, -1.08, .17), .13, { osso: 'perna' + E, cor: R });
    if (!req) { m.osso('fita' + E, 'corpo', s * .8, -.72, .1); m.por(tubo([[s * .55, -.82, .62], [s * .95, -.98, .4], [s * 1.12, -1.2, .05]], [.05, .075, .02], 6, { ach: .4, cima: V(0, 1, 0) }), B, { osso: 'fita' + E, brilho: 1 }); }
  });
  m.por(casca(m.q(26, 12), 3, -1.08, -.88, (a, e, t) => 1.05 + .04 * sin(t * PI)), req ? R : O, { ...C, ...q }); m.por(casca(m.q(26, 12), 4, -PI / 2, -1.04, 1.045), req ? R : S, { ...C, ...q }); joaninha(m, pousado(0, -.98, 1.1), .17, { ...C, cor: req ? '#e2683a' : O }); m.por(recorte([[0, -.07], [.05, 0], [0, .06], [-.05, 0]], .03, .02), R, { ...C, m: pousado(0, -.58, 1.03), cont: 0 });
  return pronto(m, { raio: .6, aura: req ? '#ffe27a' : '#ffd75a', punho: req ? '#f0a070' : P, manga: P, face: req ? { w: .19, h: .13, esp: .33, inc: .12, k: .8, tipo: 5, iris: '#d0218a', raioIris: .9, y: .02, sob: 0, linha: .04, soquete: 1, fundo: '#b3a55e', bocaY: -.4, boca: .8, corado: 0, fixo: 1 } : { w: .235, h: .085, esp: .29, inc: .04, k: .5, tipo: 4, iris: '#a566ee', y: .06, sob: 0, linha: .035, soquete: 1, fundo: '#5a3c1c', bocaY: -.36, boca: .8, corado: 0, fixo: .7 } });
}
function d4c(det, amor) {
  const m = novo(det), P = amor ? '#fbf2b0' : '#a9dbe8', S = amor ? '#ffd257' : '#e07fb0', K = amor ? '#e0b64a' : '#5f93ab', O = amor ? '#fff6cc' : '#f09ac0', q = { brilho: .8, emis: amor ? .12 : 0 };
  m.por(bola(m.q(32, 14)), P, { ...C, ...q }); placa(m, amor ? '#fffbe0' : '#c6eaf2', { a: .74, b0: -.8, b1: .38, r: 1.035, brilho: .6 });
  if (m.medio) for (const x of [-2, -1, 0, 1, 2]) m.por(caixa(.045, .2 - abs(x) * .03, .06), K, { ...C, m: pousado(x * .1, -.5, 1.035), cont: 0 }); // fendas da boca
  m.lados(s => { const E = L(s); // orelhas-chifre da altura do corpo, com a costura descendo por elas
    m.osso('chifre' + E, 'topo', s * .36, .72, -.05); m.osso('chifrf' + E, 'chifre' + E, s * .52, 1.45, -.1); const cad = { cadeia: ['chifre' + E, 'chifrf' + E], peso: (x, y) => passa(1.0, 2.0, y) * .75, ...q };
    m.por(tubo([[s * .34, .62, 0], [s * .44, 1.05, -.03], [s * .55, 1.7, -.1], [s * .62, 2.45, -.2]], [.33, .27, .17, .012], m.q(10, 5), { ach: .6, cima: Z }), P, cad); m.por(tubo([[s * .32, .84, .19], [s * .41, 1.15, .155], [s * .52, 1.7, .03], [s * .59, 2.2, -.1]], [.15, .15, .09, .01], 6, { ach: .3, cima: Z }), K, { ...cad, cont: 0 });
    if (m.medio) for (let i = 0, n = m.miudo ? 13 : 6; i < n; i++) { const t = i / (n - 1); m.por(bola(6), S, { ...cad, p: [s * (.6 + .06 * t + .12 * sin(t * PI) * (1 - t)), .78 + 1.45 * t, .06 - .24 * t], e: [.055, .075, .055], cont: .5 }); }
    // costura do rosto para a gola
    if (m.medio) for (let i = 0, n = m.miudo ? 11 : 5; i < n; i++) { const t = i / (n - 1), a = s * (.86 + .55 * t); m.por(bola(6), S, { ...C, m: pousado(a, .62 - 1.5 * t, 1.04), e: [.05, .065, .05], ...q, cont: .5 }); }
    m.por(bola(m.q(18, 9)), O, { ...C, p: [s * 1.12, .1, 0], e: [.35, .37, .37], brilho: 1 }); m.por(aro(.33, .05, m.q(18, 8), 5), P, { ...C, p: [s * 1.2, .06, 0], r: [0, PI / 2, 0], ...q });
    braco(m, s, { x: 1.14, r: .16, r2: .15, l1: .55, l2: .52, cor: P, pad: PAD.costura, padA: PAD.costura, cor2: S, esc: 3, brilho: .8, tam: 1.2, mao: { luva: P, brilho: .8 } }); m.por(bola(m.q(10, 6)), S, { osso: 'cot' + E, p: [s * 1.69, .02, -.05], e: [.13, .16, .17], ...q }); pulso(m, s, 'cot', 2.12, .02, .16, .05, K);
    perna(m, s, { x: .38, y: -.86, l: .56, r: .2, cor: P, bico: 1, brilho: .8 }); m.por(tubo([[s * .24, -1.14, .14], [s * .38, -1.08, .2], [s * .52, -1.14, .14]], .05, 6), S, { osso: 'perna' + E, ...q }); if (m.miudo) m.por(tubo([[s * .24, -1.02, .16], [s * .38, -1.1, .22], [s * .52, -1.02, .16]], .045, 6), S, { osso: 'perna' + E, ...q });
  });
  if (m.medio) for (const [a, e] of [[-.3, .62], [.3, .62], [0, .8]]) m.por(caixa(.13, .05, .05), K, { ...C, m: pousado(a, e, 1.02), cont: 0 }); // emendas da testa
  m.por(casca(m.q(26, 12), 3, -1.0, -.84, (a, e, t) => 1.05 + .05 * sin(t * PI)), P, { ...C, ...q, pad: PAD.quadro, cor2: K, esc: 1.5 }); m.osso('saia', 'corpo', 0, -.85, 0); m.por(casca(m.q(26, 12), 4, a => -1.3 - .12 * cos(a * 2), -.98, (a, e, t) => 1.05 + .12 * (1 - t)), S, { cadeia: ['corpo', 'saia'], peso: (x, y) => passa(-.8, -1.15, y), brilho: .4 });
  if (amor) { // um arco de luz atrás, com raios partidos: a fresta entre as dimensões
    m.osso('halo', 'corpo', 0, .25, -.95); m.por(aro(1.35, .035, m.q(36, 16), 5), '#fff4b0', { osso: 'halo', p: [0, .25, -.95], emis: 1, cont: 0 }); for (let i = 0; i < 12 && m.medio; i++) { const a = i / 12 * 2 * PI, k = i % 3 ? .16 : .34; m.por(tubo([[cos(a) * 1.42, .25 + sin(a) * 1.42, -.95], [cos(a) * (1.46 + k), .25 + sin(a) * (1.46 + k), -.95]], [.05, .005], 4), '#ffe680', { osso: 'halo', emis: 1, cont: 0 }); } }
  return pronto(m, { raio: .6, aura: amor ? '#ffe680' : '#8fe0ff', punho: P, manga: P, giraHalo: amor, face: { w: .19, h: .12, esp: .32, inc: .16, k: .8, tipo: 2, iris: amor ? '#ff9fc6' : '#ffb3d8', y: .04, sob: 0, linha: .035, soquete: 1, fundo: K, boca: 0, corado: 0 }, anima: amor ? (rig, { t }) => { rig.R[rig.i('halo')] = Q.eixo(0, 0, 1, t * .5); } : null });
}
// Terno, cachecol, botões e bengala: servem para a forma verdadeira e para o doutor.
function doutor(det, verdade) {
  const m = novo(det), T = '#4a1117', T2 = '#6d1f22', X = '#c49a2a', B = '#2b4498', Y = '#f0b64b', P = '#f6e2bd', L2 = '#a9a7b0', q = { brilho: .25 };
  if (verdade) { m.por(bola(m.q(32, 14)), B, { ...C, pad: PAD.anel, cor2: '#16235a', esc: 2.6, brilho: .6 }); placa(m, '#3a56b8', { a: .8, b0: -.5, b1: .42, r: 1.02, brilho: .5 });
    if (m.medio) for (let i = 0; i < 4; i++) { const w = .5 - i * .06; m.por(tubo(linha(m.q(8, 4), t => naBola((t * 2 - 1) * w, -.2 - i * .11, 1.05)), .034, 5), i % 2 ? '#d8434e' : '#16235a', { ...C, brilho: .6, cont: 0 }); } // máscara em anéis
    m.lados(s => { m.por(rev([[0, -.62], [.07, -.6], [.07, .3], [.1, .34], [.1, .44], [0, .47]], m.q(10, 5)), Y, { ...C, p: [s * .66, -.08, .88], r: [0, s * .4, 0], brilho: 1 }); for (let i = 0; i < 3; i++) m.por(tubo([naBola(s * 1.05, .22 - i * .24, .98), naBola(s * 1.16, .24 - i * .24, 1.42)], [.07, .006], 5, { ach: .4, cima: V(0, 1, 0) }), '#966ec8', { ...C, brilho: 1 }); m.por(aro(.17, .035, m.q(16, 8), 5), Y, { ...C, m: pousado(s * .33, .1, 1.03), brilho: 1, cont: .6 }); });
  } else { m.por(bola(m.q(32, 14)), P, { ...C, pad: PAD.rosto, ...q });
    m.lados(s => { for (let i = 0; i < 7; i++) m.por(bola(m.q(9, 5)), i % 2 ? '#c7c5cc' : L2, { ...C, m: pousado(s * (1.25 + .27 * i), .28 - .1 * (i % 3), 1.0), e: [.2, .2, .13], brilho: .2 }); m.por(bola(m.q(8, 5)), P, { ...C, m: pousado(s * 1.5, -.06, 1.02), e: [.1, .15, .09] }); espinho(m, [naBola(s * .06, -.2, 1.05), naBola(s * .24, -.22, 1.1), naBola(s * .44, -.14, 1.12)], .06, { ...C, cor: '#d5d3da', brilho: .2 }); });
    for (let i = -2; i < 3; i++) espinho(m, [naBola(i * .1, -.55, 1.0), naBola(i * .1, -.66, 1.1), V(i * .09, -.92 + abs(i) * .06, 1.02)], .08, { ...C, cor: '#d5d3da', brilho: .2 }); m.por(bola(m.q(9, 5)), '#f0c9a0', { ...C, m: pousado(0, -.06, 1.03), e: [.09, .08, .1] });
    m.por(aro(.21, .024, m.q(20, 10), 5), Y, { ...C, m: pousado(-.33, .06, 1.05), brilho: 1, cont: .5 }); m.por(tubo([naBola(-.52, -.04, 1.05), naBola(-.72, -.4, 1.06), naBola(-.6, -.75, 1.08)], .012, 4), Y, { ...C, cont: 0 }); }
  // chapéu-coco
  m.osso('chapeu', 'topo', 0, .62, 0); m.por(bola(m.q(24, 11), { el0: -.1 }), '#3a2c34', { osso: 'chapeu', p: [0, .74, -.03], e: [.7, .62, .7], brilho: .5 }); m.por(rev([[.66, .68], [.95, .7], [1.02, .78], [.96, .77], [.66, .75]], m.q(28, 12)), '#33262e', { osso: 'chapeu', p: [0, -.02, -.03], brilho: .5 }); m.por(rev([[.705, .74], [.72, .78], [.715, .9], [.69, .92]], m.q(24, 10)), T, { osso: 'chapeu', p: [0, 0, -.03], brilho: .7 });
  // casaco: metade de baixo da bola e abas
  m.por(casca(m.q(30, 13), m.q(8, 4), -PI / 2, a => -.52 - .16 * cos(a), 1.05), T, { ...C, pad: PAD.couro, ...q }); m.osso('saia', 'corpo', 0, -.8, 0); m.por(casca(m.q(26, 12), 4, -1.42, -.95, (a, e, t) => 1.08 + .3 * (1 - t), .22, 2 * PI - .22), T, { cadeia: ['corpo', 'saia'], peso: (x, y) => passa(-.8, -1.2, y), ...q });
  m.lados(s => { const E = L(s); m.por(casca(6, 5, -1.05, -.62, 1.08, s > 0 ? .02 : -.34, s > 0 ? .34 : -.02), T2, { ...C, ...q }); m.por(recorte(estrela(.13, .7, 10), .03, .03), Y, { ...C, m: pousado(s * .44, -.86, 1.08), brilho: 1, cont: .5 }); m.por(bola(m.q(8, 5)), '#e8788a', { ...C, m: pousado(s * .44, -.86, 1.12), e: [.075, .075, .05], brilho: 1, cont: 0 });
    m.por(bola(m.q(16, 8)), T, { ...C, p: [s * 1.06, -.06, 0], e: [.3, .3, .32], ...q }); espinho(m, [[s * 1.1, .12, 0], [s * 1.24, .34, -.02], [s * 1.2, .5, -.05]], .12, { ...C, cor: T, ...q });
    braco(m, s, { x: 1.06, y: -.1, r: .165, r2: .15, l1: .54, l2: .5, cor: T, brilho: .25, tam: 1.12, mao: { luva: verdade ? '#5d3da0' : P, brilho: .4 } }); pulso(m, s, 'cot', 2.02, -.1, .165, .05, T2); if (verdade) pulso(m, s, 'cot', 2.12, -.1, .15, .035, '#a03a4c');
    perna(m, s, { x: .34, y: -.88, l: .56, r: .18, cor: T, corPe: '#7a5a48', brilho: .35, bico: 1 }); });
  // cachecol com as duas pontas soltas
  volta(m, a => -.6 - .14 * cos(a), 1.1, .13, X, { pad: PAD.risco, cor2: '#7a5a14', esc: 4 }); m.osso('cach1', 'corpo', .16, -.72, 1.0); m.osso('cach2', 'cach1', .2, -1.05, 1.1); for (const [x, y] of [[.1, -1.34], [.34, -1.2]]) m.por(tubo([[.14, -.66, 1.06], [x + .05, -.95, 1.16], [x + .08, y, 1.1]], [.1, .15, .17], m.q(8, 4), { ach: .28, cima: Z }), X, { cadeia: ['corpo', 'cach1', 'cach2'], pad: PAD.risco, cor2: '#7a5a14', esc: 4 });
  // bengala: fica em pé na mão direita, ou vira espada
  m.osso('bengala', null, 0, 0, 0); m.por(tubo([[0, .1, 0], [0, -1.0, 0]], [.05, .035], m.q(8, 5)), '#8c2a34', { osso: 'bengala', brilho: 1 }); m.por(tubo([[0, .08, 0], [0, .17, .04], [0, .2, .16], [0, .14, .26]], [.055, .06, .06, .05], m.q(8, 5)), Y, { osso: 'bengala', brilho: 1 });
  return pronto(m, { raio: .56, aura: verdade ? '#c23a4a' : '#b8a08a', punho: verdade ? '#5d3da0' : P, manga: T, semAura: !verdade, face: verdade ? { w: .15, h: .15, esp: .33, inc: 0, k: .5, tipo: 5, iris: '#d3444e', raioIris: .9, y: .1, sob: 0, linha: .02, soquete: 1, fundo: '#141d48', boca: 0, corado: 0, fixo: 1 } : { forma: 'sono', w: .15, h: .13, y: .06, iris: '#5a6a80', sobra: '#c7c5cc', sob: .04, bocaY: -.42, boca: .7, corado: .35 },
    anima(rig, { pose }) { const c = rig.i('punhoD'), p = rig.ponto(c, -.13, 0, 0), i = rig.i('bengala'), b = pose === 'bengala' || pose === 'golpe' || pose === 'rajada', e = max(.001, Math.hypot(rig.M[0], rig.M[4], rig.M[8])); // na luta segue a mão; andando fica a prumo
      const d = rig.dir(c, -1, -.25, 0), n = Math.hypot(...d) || 1, a = rig.bg = (rig.bg || 0) + ((b ? 1 : 0) - (rig.bg || 0)) * .25; rig.em(i, -1, p[0], p[1], p[2], Q.entre(0, -1, 0, d[0] / n * a, -1 + a + d[1] / n * a, d[2] / n * a), e * 1.25); } });
}
export const Bs = {
  // Só cabeça e ombros, sem rosto: um gorro acolchoado cheio de tachas, de onde saem os cordões que abraçam o dono.
  mandom(det) {
    const m = novo(det), P = '#d06a9c', P2 = '#8f3868', Y = '#e8c98a', O = '#dd9a94', K = '#b9587f', q = { brilho: .35 };
    m.por(bola(m.q(34, 16)), P, { ...C, e: [1, 1.08, .98], pad: PAD.acolchoado, cor2: P2, esc: 1.12, ...q }); volta(m, 1.12, 1.08, .06, O, q); m.por(casca(m.q(20, 10), 3, 1.15, PI / 2, 1.13), O, { ...C, pad: PAD.sulco, cor2: P2, esc: 3, ...q });
    if (m.medio) for (let j = -2; j <= 3; j++) for (let i = 0, n = j === 3 ? 6 : 9; i < n; i++) m.por(bola(6), Y, { ...C, m: pousado(((i + (j & 1 ? .5 : 0)) / n) * 2 * PI, j * .33 - .05, 1.05), e: [.062, .062, .05], brilho: 1, cont: .6 });
    // colarinho e ombreiras em blocos com ilhoses
    m.por(casca(m.q(28, 12), 5, -1.3, -.82, (a, e, t) => 1.12 + .3 * (1 - t)), O, { ...C, pad: PAD.quadro, cor2: K, esc: 1.3, ...q }); tachas(m, 10, -1.02, 1.33, .06, Y);
    m.lados(s => { for (let i = 0; i < 3; i++) m.por(caixa(.56 - i * .05, .26, .78 - i * .08, .7), i % 2 ? K : O, { ...C, p: [s * (1.0 + i * .2), -.62 - i * .24, 0], r: [0, 0, -s * (.3 + i * .22)], ...q }); for (const z of [-.24, .24]) m.por(aro(.085, .032, m.q(12, 6), 5), Y, { ...C, p: [s * 1.12, -.46, z], r: [PI / 2 - .2, s * .35, 0], brilho: 1 }); });
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 2 * PI, x = sin(a), z = cos(a), n = ['a', 'b', 'c'].map(k => 'cord' + i + k), r = i % 2 ? 1.12 : .92, Lc = i % 2 ? .5 : .62; let y = -.8; m.osso(n[0], 'corpo', x * r, y, z * r * .8); m.osso(n[1], n[0], x * (r + .28), y - Lc, z * (r + .22) * .8); m.osso(n[2], n[1], x * (r + .12), y - Lc * 2, z * (r + .1) * .8);
      m.por(tubo([[x * r * .8, y + .12, z * r * .65], [x * (r + .3), y - .1, z * (r + .2) * .8], [x * (r + .34), y - Lc, z * (r + .24) * .8], [x * (r + .1), y - Lc * 1.8, z * (r + .06) * .8], [x * (r + .3), y - Lc * 2.6, z * (r + .24) * .8]], [.085, .09, .085, .075, .06], m.q(8, 5)), i % 2 ? '#e4a0a0' : K, { cadeia: ['corpo', ...n], pad: PAD.anel, cor2: P2, esc: 9, ...q }); m.por(bola(6), Y, { osso: n[2], p: [x * (r + .3), y - Lc * 2.62, z * (r + .24) * .8], e: .085, brilho: 1 }); }
    return pronto(m, { raio: .46, aura: '#ff8ac4', punho: P, manga: P, semBraco: true, face: { w: 0, boca: 0, corado: 0, sob: 0 }, outros: Array.from({ length: 8 }, (_, i) => [['a', [.1, -.5, 0], { w: 7, z: .3, ar: .5, max: .9 }], ['b', [0, -.5, 0], { w: 6, z: .26, ar: .7, max: 1.1 }], ['c', [0, -.4, 0], { w: 7, z: .22, ar: .9, max: 1.3 }]].map(([k, p, o]) => ['cord' + i + k, p, o])).flat() });
  },
  whitesnake(det) {
    const m = novo(det), P = '#dcdcf6', T = '#8aa6d6', K = '#1c1930', Y = '#ddb36c', dna = { pad: PAD.dna, cor2: T }, k = { brilho: .9 };
    m.por(bola(m.q(32, 14)), P, { ...C, ...dna, esc: 2.6, brilho: .4 }); placa(m, '#c9d0f0', { a: .74, b0: -.72, b1: .2, r: 1.02, brilho: .4 });
    // máscara-coroa que desce até o nariz e sobe em pontas
    const beira = a => -.02 - .2 * (1 - passa(0, .2, abs(a))) + .05 * passa(.2, .5, abs(a)) - .1 * passa(.7, 1.4, abs(a)); m.por(casca(m.q(40, 16), m.q(9, 5), beira, 1.1, (a, e, t) => 1.1 + .04 * sin(t * PI)), K, { ...C, ...k }); m.por(casca(m.q(20, 10), 3, 1.0, PI / 2, 1.0), P, { ...C, ...dna, esc: 3 });
    for (let i = 0, n = 9; i < n; i++) { const a = -PI + (i + .5) / n * 2 * PI + (i === 4 ? 0 : 0), x = sin(a), z = cos(a), h = .62 + .22 * abs(cos(a)); m.por(tubo([[x * .66, .7, z * .66], [x * .72, .95, z * .72], [x * .74, .95 + h * .7, z * .74], [x * .66, .95 + h, z * .66]], [.16, .14, .11, .03], m.q(8, 4), { ach: .55, cima: V(x, 0, z) }), K, { osso: 'topo', ...k }); }
    m.por(bola(8), '#3a3560', { ...C, m: pousado(0, .52, 1.13), e: [.09, .13, .05], brilho: 1 });
    // olhos cavados por cima da máscara: placa clara com o rosto do shader
    m.por(casca(m.q(18, 10), m.q(6, 4), a => -.03 + 1.3 * (abs(a) - .34) ** 2, a => .3 - 1.3 * (abs(a) - .34) ** 2 + .1 * abs(a), 1.155, -.62, .62), '#262044', { ...C, pad: PAD.rosto, brilho: .5, cont: 0 });
    m.por(casca(m.q(30, 13), 5, a => -1.02 - .12 * cos(a), -.7, (a, e, t) => 1.06 + .1 * sin(t * PI)), K, { ...C, ...k }); m.por(casca(m.q(30, 13), 4, -PI / 2, -1.12, 1.05), K, { ...C, ...k }); tachas(m, 12, -.86, 1.17, .042, Y);
    if (m.medio) for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * 2 * PI; m.por(tubo([naBola(a, -.68, 1.08), naBola(a, -.62, 1.36)], [.07, .006], m.q(7, 4)), Y, { ...C, brilho: 1 }); }
    m.osso('saia', 'corpo', 0, -.85, 0); m.por(casca(m.q(26, 12), 4, -1.4, -1.05, (a, e, t) => 1.06 + .26 * (1 - t), .3, 2 * PI - .3), K, { cadeia: ['corpo', 'saia'], peso: (x, y) => passa(-.85, -1.2, y), ...k });
    m.lados(s => { const E = L(s); m.por(bola(m.q(18, 9)), P, { ...C, p: [s * 1.08, .02, 0], e: [.34, .33, .36], ...dna, esc: 2, brilho: .5 }); braco(m, s, { x: 1.08, r: .165, r2: .15, l1: .56, l2: .52, cor: P, ...dna, esc: 3.4, brilho: .4, tam: 1.24, mao: { luva: P, junta: Y, brilho: .4 } }); pulso(m, s, 'cot', 1.98, .02, .165, .13, K, k);
      perna(m, s, { x: .38, y: -.88, l: .56, r: .19, cor: P, ...dna, esc: 3, corPe: K, bico: 1, brilho: .4 }); m.por(rev([[.13, -.14], [.17, -.12], [.18, .12], [.15, .14]], m.q(12, 6)), K, { osso: 'pe' + E, p: [s * .38, -1.34, -.02], ...k }); if (m.miudo) for (const y of [-1.26, -1.4]) m.por(bola(6), Y, { osso: 'pe' + E, p: [s * .38, y, .16], e: .035, brilho: 1, cont: 0 }); });
    return pronto(m, { raio: .6, aura: '#b39bff', punho: P, manga: P, face: { w: .17, h: .095, esp: .32, inc: .14, k: .75, tipo: 2, iris: '#eceaff', y: .13, sob: 0, linha: .03, soquete: 0, bocaY: -.44, boca: 1, corado: 0, fixo: .4, traco: .014 } });
  },
  cmoon(det) {
    const m = novo(det), P = '#cfcfdc', R = '#5b4f72', G = '#7fae66', G2 = '#5f8f4c', M2 = '#c6c65f', Y = '#f0cf52', q = { brilho: .4 };
    m.por(bola(m.q(32, 14)), P, { ...C, ...q }); placa(m, '#8fbd72', { a: .84, b0: -.75, b1: .4, r: 1.03, brilho: .5 });
    const beira = a => .3 - .6 * passa(.75, 1.1, abs(a)) - .2 * passa(1.4, 2.5, abs(a)); m.por(casca(m.q(34, 14), m.q(8, 5), beira, PI / 2, (a, e, t) => 1.07 + .05 * sin(t * PI)), G, { ...C, ...q }); volta(m, a => beira(a) + .02, 1.1, .04, G2, q);
    m.lados(s => m.por(casca(m.q(8, 5), m.q(7, 4), .5, 1.3, 1.135, s > 0 ? .28 : -.95, s > 0 ? .95 : -.28), P, { ...C, pad: PAD.listraH, cor2: R, esc: 5, cont: .6 })); // janelas listradas
    m.por(tubo([naBola(0, .42, 1.1), naBola(0, .9, 1.22), naBola(0, 1.45, 1.42), V(0, 1.58, -.02)], [.05, .12, .17, .012], m.q(8, 4), { ach: 1.6, cima: p => p.clone().normalize() }), G2, { ...C, ...q }); m.por(aro(.075, .024, 10, 5), Y, { ...C, m: pousado(0, .5, 1.13), brilho: 1, cont: 0 });
    m.por(casca(m.q(30, 13), 5, -.98, -.62, (a, e, t) => 1.08 + .24 * sin(t * PI * .75)), G, { ...C, ...q }); m.osso('cauda', 'corpo', 0, -.6, -1); // capa com setas
    if (m.medio) for (let i = 0; i < 9; i++) { const a = 1.1 + (2 * PI - 2.2) * i / 8; m.por(recorte(seta(.75), .06, .05), i % 2 ? G2 : G, { ...C, m: pousado(a, -.5, 1.33), r: [-.5, 0, 0], ...q }); }
    m.por(casca(m.q(28, 12), 3, -1.14, -.92, (a, e, t) => 1.06 + .05 * sin(t * PI)), G2, { ...C, pad: PAD.couro, ...q }); m.por(aro(.13, .035, 4, 5), Y, { ...C, m: pousado(0, -1.03, 1.13, PI / 4), brilho: 1 }); m.osso('saia', 'corpo', 0, -.9, 0); m.por(casca(m.q(28, 12), 4, a => -1.42 + .1 * sin(a), -1.08, (a, e, t) => 1.08 + .3 * (1 - t)), M2, { cadeia: ['corpo', 'saia'], peso: (x, y) => passa(-.9, -1.2, y), pad: PAD.listraV, cor2: '#a3a03c', esc: 2.4, ...q });
    m.lados(s => { const E = L(s); m.por(bola(m.q(18, 9)), P, { ...C, p: [s * 1.1, .02, 0], e: [.36, .35, .38], ...q }); m.por(casca(m.q(14, 7), 4, .1, 1.2, 1), G, { ...C, p: [s * 1.1, .02, 0], e: [.41, .4, .43], r: [0, 0, -s * .5], ...q });
      braco(m, s, { x: 1.12, r: .175, r2: .165, l1: .56, l2: .52, cor: G, ante: G, brilho: .4, tam: 1.42, mao: { luva: P, brilho: .4 } }); m.por(bola(m.q(10, 6)), P, { osso: 'cot' + E, p: [s * 1.68, .02, -.03], e: [.17, .19, .19], ...q }); pulso(m, s, 'cot', 2.1, .02, .18, .05, G2); if (m.medio) for (let i = 0; i < 3; i++) m.por(recorte(seta(.5), .05, .04), G2, { osso: (i < 1 ? 'ombro' : 'cot') + E, p: [s * (1.38 + i * .26), .26, -.03], ...q });
      perna(m, s, { x: .38, y: -.9, l: .56, r: .2, cor: P, corPe: P, bico: 1, brilho: .4 }); m.por(recorte(seta(.42), .05, .03), G, { osso: 'pe' + E, p: [s * .38, -1.4, .3], r: [-.9, 0, 0], cont: .5 }); });
    return pronto(m, { raio: .62, aura: '#8fe06a', punho: P, manga: G, face: { w: .19, h: .1, esp: .33, inc: .3, k: .9, tipo: 4, iris: '#f0614e', y: .05, sob: 0, linha: .045, soquete: 1, fundo: '#c79a2e', bocaY: -.4, boca: 1.2, bocaA: .07, dentes: 2, corado: 0, traco: .013 } });
  },
  // Cavaleiro preso a meio cavalo: só as patas da frente, e atrás o tubo dourado que o liga a nada.
  madeinheaven(det) {
    const m = novo(det), P = '#dcdeea', K = '#1e232d', Y = '#eac044', R = '#a33153', G = '#5fae62', q = { brilho: .6 }, aroC = '#1d668c';
    m.por(bola(m.q(30, 13)), P, { ...C, ...q }); placa(m, K, { a: .82, b0: -.72, b1: .5, r: 1.03, brilho: .9 }); relogio(m, pousado(-.33, .1, 1.07), .21, { ...C, aroCor: Y, face: '#d6e4f5', centro: Y, esc: 1 });
    for (let i = 0; i < 3; i++) volta(m, a => .56 + i * .13 + .07 * sin(a * 3 + i * 2), 1.06, .065, i % 2 ? '#3f8a4a' : G, q); m.por(casca(m.q(24, 11), 4, .72, PI / 2, 1.03), K, { ...C, ...q });
    // gola de penas
    m.osso('gola', 'corpo', 0, -.1, -.6); for (let i = 0, n = m.miudo ? 13 : m.medio ? 9 : 6; i < n; i++) for (const c of m.medio ? [0, 1] : [0]) { const t = i / (n - 1), a = (t - .5) * 4.3, x = sin(a), y = cos(a), r = c ? 1.35 : 1.78; m.por(tubo([[x * .85, .05 + y * .75, -.6 + c * .1], [x * r * .75, .05 + y * r * .68, -.72 + c * .14], [x * r, .05 + y * r * .92, -.62 + c * .18]], [.07, .17, .03], m.q(6, 4), { ach: .35, cima: Z }), c ? '#d6f0ee' : '#eebcf2', { osso: 'gola', brilho: .7, cont: .7 }); }
    // pescoço, cabeça e crina do cavalo
    m.osso('pesc', 'corpo', 0, -.55, .55); m.osso('cavalo', 'pesc', 0, .05, 1.5); m.osso('queixo', 'cavalo', 0, -.25, 1.9);
    m.por(tubo([[0, -.78, .1], [0, -.62, .85], [0, -.2, 1.35], [0, .16, 1.55]], [.62, .52, .36, .27], m.q(13, 7), { ach: 1.1, cima: V(0, 1, 0) }), P, { cadeia: ['corpo', 'pesc', 'cavalo'], peso: (x, y, z) => .17 + .66 * passa(.4, 1.5, z), ...q });
    m.por(tubo([[0, .24, 1.42], [0, .16, 1.72], [0, -.12, 2.05], [0, -.32, 2.28]], [.25, .29, .19, .16], m.q(12, 6)), P, { osso: 'cavalo', ...q }); m.por(bola(m.q(10, 6)), '#c3c6d8', { osso: 'cavalo', p: [0, -.3, 2.3], e: [.17, .15, .13] });
    relogio(m, solto(0, .28, 1.98, 0, .75), .25, { osso: 'cavalo', aroCor: Y, face: '#d6e4f5', centro: Y, raios: 8 });
    m.lados(s => { const E = L(s); m.osso('orel' + E, 'cavalo', s * .15, .42, 1.45); m.por(tubo([[s * .13, .38, 1.46], [s * .2, .62, 1.45], [s * .18, .86, 1.5]], [.09, .1, .01], m.q(7, 4), { ach: .5, cima: Z }), P, { osso: 'orel' + E, ...q }); m.por(bola(8), K, { osso: 'cavalo', p: [s * .25, .1, 1.82], e: [.05, .07, .08], brilho: 1 }); m.por(caixa(.09, .3, .24), Y, { osso: 'cavalo', p: [s * .3, .2, 1.56], brilho: 1 });
      for (const z of [1.98, 2.16]) if (s > 0) m.por(aro(z < 2 ? .25 : .205, .026, m.q(16, 8), 5), R, { osso: 'cavalo', p: [0, z < 2 ? -.03 : -.2, z], r: [.7, 0, 0] });
      // rédeas até as mãos
      m.osso('red' + E, 'cavalo', s * .24, -.12, 2.05); m.por(tubo(linha(m.q(9, 5), t => V(s * (.24 + .62 * sin(t * PI * .55)), -.12 - .42 * sin(t * PI) + .1 * t, 2.05 - .95 * t)), .03, 5), R, { osso: 'red' + E });
      m.por(bola(m.q(16, 8)), P, { ...C, p: [s * 1.02, -.05, .02], e: [.3, .29, .32], ...q }); braco(m, s, { x: 1.02, y: -.08, r: .14, r2: .13, l1: .52, l2: .48, cor: P, brilho: .6, tam: 1.05, mao: { luva: P, brilho: .6 } }); relogio(m, solto(s * .74, -.62, .56, s * 1.2, -.1), .17, { ...C, aroCor: aroC, face: '#d6e4f5', centro: Y });
      // patas da frente: dois segmentos e casco dourado
      m.osso('pata' + E, 'pesc', s * .36, -.82, .72); m.osso('canela' + E, 'pata' + E, s * .4, -1.4, .86); m.osso('casco' + E, 'canela' + E, s * .4, -1.98, .72); m.por(tubo([[s * .3, -.74, .66], [s * .39, -1.1, .84], [s * .4, -1.42, .86]], [.27, .19, .12], m.q(9, 5)), P, { osso: 'pata' + E, ...q }); m.por(bola(m.q(8, 5)), P, { osso: 'canela' + E, p: [s * .4, -1.42, .87], e: .135, ...q }); m.por(tubo([[s * .4, -1.42, .86], [s * .4, -1.72, .78], [s * .4, -2.0, .72]], [.115, .085, .1], m.q(8, 5)), P, { osso: 'canela' + E, ...q }); m.por(rev([[.17, -.12], [.18, -.08], [.12, .1], [.1, .12]], m.q(12, 6)), Y, { osso: 'casco' + E, p: [s * .4, -2.08, .74], r: [-.25, 0, 0], brilho: 1 }); });
    m.osso('rabo1', 'corpo', 0, -.75, -.55); m.osso('rabo2', 'rabo1', 0, -1.1, -1.05); m.por(tubo([[0, -.6, -.3], [0, -1.05, -.75], [0, -1.12, -1.35], [0, -.72, -1.75], [0, -.2, -1.8]], [.3, .19, .14, .12, .13], m.q(9, 5)), Y, { cadeia: ['corpo', 'rabo1', 'rabo2'], pad: PAD.anel, cor2: '#8a6a14', esc: 12, brilho: 1 });
    volta(m, -.95, 1.06, .08, '#3a4656', q);
    // o cavalo fica abaixo do rosto do cavaleiro
    const cai = z => .5 * passa(.3, 1.3, z); for (const p of m.pecas) { const n = p.o.osso || ''; if (p.o.cadeia?.includes('pesc') || /cavalo|orel/.test(n)) for (let i = 1; i < p.f.P.length; i += 3) p.f.P[i] -= p.o.cadeia ? cai(p.f.P[i + 1]) : .5; else if (/^red/.test(n)) for (let i = 1; i < p.f.P.length; i += 3) p.f.P[i] -= .5 * passa(1.15, 2.05, p.f.P[i + 1]); }
    for (const o of m.ossos) if (/cavalo|queixo|red/.test(o.nome)) { o.y -= .5; if (o.nome === 'cavalo') o.ly -= .5; }
    return pronto(m, { raio: .58, aura: '#d9b3ff', punho: P, manga: P, face: { w: .17, h: .14, esp: .33, inc: .1, k: .6, tipo: 2, iris: '#e9f4ff', y: .1, sob: 0, linha: .02, soquete: 0, bocaY: -.4, boca: 0, corado: 0, fixo: 1 }, outros: [['gola', [0, .9, -.1], { w: 12, z: .3, ar: .05, max: .3 }], ['redE', [.3, -.3, -.5], { w: 16, z: .45, max: .22 }], ['redD', [-.3, -.3, -.5], { w: 16, z: .45, max: .22 }], ['orelE', [.05, .4, 0], { w: 18, z: .25, max: .6 }], ['orelD', [-.05, .4, 0], { w: 18, z: .25, max: .6 }], ['rabo1', [0, -.4, -.5], { w: 10, z: .3, max: .5 }], ['rabo2', [0, .3, -.6], { w: 9, z: .25, max: .7 }]],
      anima(rig, { t, v, pose, raj, gol }) { // galope: as patas correm num ciclo com a fase da velocidade; parado, uma pata cava o ar
        const u = Math.min(1, v / 7), f = rig.fase = (rig.fase || 0) + (t - (rig.tA ?? t)) * (2.6 + Math.min(16, v * 1.3)); rig.tA = t; const emp = pose === 'abrir' || pose === 'surgir' || pose === 'vencer' || raj || gol ? 1 : 0; rig.emp = (rig.emp || 0) + (emp - (rig.emp || 0)) * .12;
        for (const s of [1, -1]) { const E = L(s), a = f + (s > 0 ? 0 : 1.1 + .6 * u), k = .28 + .75 * u; rig.R[rig.i('pata' + E)] = Q.eixo(1, 0, 0, -.45 - rig.emp * .75 - sin(a) * k); rig.R[rig.i('canela' + E)] = Q.eixo(1, 0, 0, .75 + rig.emp * .5 + max(0, cos(a)) * (.35 + .9 * u)); rig.R[rig.i('casco' + E)] = Q.eixo(1, 0, 0, .3 + .4 * max(0, sin(a + 1))); }
        rig.R[rig.i('pesc')] = Q.eixo(1, 0, 0, -.12 * sin(f) * (.4 + u) - rig.emp * .3); rig.R[rig.i('cavalo')] = Q.eixo(1, 0, 0, .16 * sin(f - .7) * (.4 + u) + .06 * sin(t * .9)); } });
  },
  goldexperience: det => gold(det, false), requiem: det => gold(det, true), d4c: det => d4c(det, false), lovetrain: det => d4c(det, true), wonderofu: det => doutor(det, true), medico: det => doutor(det, false),
  // Reserva: para um Stand que ainda não tenha molde próprio.
  reserva(det) {
    const m = novo(det), P = '#b9a4e6', K = '#4b3a74'; m.por(bola(m.q(28, 12)), P, { ...C, pad: PAD.rosto, brilho: .5 }); volta(m, .5, 1.04, .06, K); m.lados(s => { m.por(bola(m.q(14, 7)), K, { ...C, p: [s * 1.08, 0, 0], e: .32, brilho: .6 }); braco(m, s, { cor: P, x: 1.06 }); perna(m, s, { cor: P, corPe: K }); });
    return pronto(m, { raio: .58, aura: P, punho: P, manga: P, face: { forma: 'afiado', iris: '#6a3fd0', corado: 0 } });
  },
};
