// King Crimson, The World, Killer Queen (e Sheer Heart Attack) e Tusk ACT 1 a 4.
import { Molde } from './geo.js';
import { PAD, V, bola, rev, tubo, aro, recorte, estrela, caixa, casca, naBola, pousado, relogio, caveiraGato, estrelinha, coracaozinho, braco, perna } from './pecas.js';
import { rostoBase } from './rosto.js';
import { passa } from './lutador.js';
const { PI, sin, cos, abs, max, min, exp } = Math, aoRedor = p => p.clone().normalize(), C = { osso: 'corpo' };
export const linha = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1), i));
export function novo(det) { const m = new Molde(det); m.osso('raiz', null); m.osso('corpo', 'raiz'); m.osso('topo', 'corpo', 0, .5, 0); return m; }
export function pronto(m, o) { const f = m.fechar(); return Object.assign(f, o, { face: rostoBase(o.face || {}) }); }
// Placa de rosto na frente da bola: recebe o rosto do shader.
export const placa = (m, cor, { a = .8, b0 = -.62, b1 = .5, r = 1.02, S = 18, R = 12, ...o } = {}) => m.por(casca(m.q(S, 8), m.q(R, 6), typeof b0 === 'function' ? b0 : x => b0 * Math.sqrt(max(0, 1 - (x / a) ** 2 * .8)), typeof b1 === 'function' ? b1 : x => b1 * Math.sqrt(max(0, 1 - (x / a) ** 2 * .8)), r, -a, a), cor, { ...C, pad: PAD.rosto, ...o });

export const A = {
  kingcrimson(det) {
    const m = novo(det), R = '#cf2f50', P = '#d6cfdc', S = '#8d869b', G = '#6fdb75', gr = { pad: PAD.losango, cor2: P, esc: 1.55, brilho: .35 };
    m.por(bola(m.q(32, 14)), R, { ...C, ...gr });
    placa(m, P, { a: .84, b0: -.7, b1: .52, r: 1.035, brilho: .35, S: 20, R: 14 });
    // topo chato da cabeça, com o degrau de onde sai o Epitaph
    m.por(casca(m.q(28, 12), m.q(6, 4), a => .62 + .1 * cos(a * 2), PI / 2, (a, e) => 1.06 - .1 * passa(.8, 1.5, e)), R, { osso: 'topo', ...gr, esc: 1.9 });
    m.por(aro(.93, .035, m.q(26, 12), 5), S, { osso: 'topo', p: [0, .6, 0], r: [PI / 2, 0, 0], brilho: .5 });
    m.osso('epitaph', 'topo', 0, .66, .78); m.por(casca(m.q(12, 6), 3, -1.2, .1, 1, -PI, PI), '#71667e', { osso: 'epitaph', p: [0, .7, .7], e: [.4, .36, .34], r: [-.55, 0, 0], brilho: .3 });
    m.por(bola(m.q(18, 9)), '#f6b5d5', { osso: 'epitaph', p: [0, .72, .74], e: [.33, .37, .33], r: [-.5, 0, 0], pad: PAD.rosto, brilho: .35 });
    // testa franzida em V
    m.lados(s => { m.por(recorte([[.02, -.02], [.2, .17], [.58, .31], [.62, .43], [.3, .36], [.02, .17]].map(([x, y]) => [x * s, y]), .06, .04), '#6b6478', { ...C, m: pousado(0, .02, 1.07), brilho: .3 });
      // ombreiras enormes
      m.por(bola(m.q(20, 10), { el0: -.35 }), '#e2dce6', { osso: 'corpo', p: [s * 1.12, .16, 0], e: [.44, .42, .46], r: [0, 0, -s * .55], brilho: .5 }); m.por(aro(.41, .045, m.q(20, 10), 6), S, { osso: 'corpo', p: [s * 1.16, .1, 0], r: [PI / 2, s * .55, 0], brilho: .5 });
      braco(m, s, { x: 1.14, y: -.02, r: .19, r2: .155, l1: .52, l2: .5, cor: R, ...gr, esc: .8, tam: 1.35, mao: { luva: P, unha: G, brilho: .4 } }); m.por(bola(m.q(12, 6)), '#e2dce6', { osso: 'cot' + (s > 0 ? 'E' : 'D'), p: [s * 1.66, -.02, -.05], e: [.17, .19, .2], brilho: .5 }); m.por(rev([[.17, -.09], [.2, -.05], [.19, .06], [.15, .1]], m.q(12, 6)), S, { osso: 'cot' + (s > 0 ? 'E' : 'D'), p: [s * 2.06, -.02, 0], r: [0, 0, PI / 2], brilho: .4 });
      perna(m, s, { x: .4, y: -.86, l: .5, r: .21, cor: R, ...gr, esc: .9, corPe: P, bico: 1 }); m.por(bola(m.q(10, 6)), P, { osso: 'perna' + (s > 0 ? 'E' : 'D'), p: [s * .4, -1.08, .14], e: [.13, .13, .1], brilho: .5 }); });
    m.por(casca(m.q(26, 12), 3, -1.02, -.78, (a, e, t) => 1.06 + .02 * sin(t * PI)), P, { ...C, brilho: .4 }); m.por(casca(m.q(26, 12), 4, -PI / 2, -.98, 1.05), '#5b5568', { ...C, brilho: .3 }); m.por(caixa(.16, .16, .08), G, { ...C, m: pousado(0, -.9, 1.09, PI / 4), brilho: 1 });
    return pronto(m, { raio: .62, aura: '#ff2f55', punho: P, manga: R, face: { w: .16, h: .15, esp: .33, inc: .34, k: .75, tipo: 3, iris: '#57d765', raioIris: .8, y: .06, sob: 0, linha: .02, soquete: 1, fundo: '#4c4258', bocaY: -.33, boca: 1.35, bocaA: .085, bocaC: -.03, dentes: 2, corado: 0, traco: .014 } });
  },
  theworld(det) {
    const m = novo(det), O = '#e0bf38', O2 = '#efdf86', K = '#6f857d', L = '#9cd21c', D = '#a88a1e', b = { brilho: .9 };
    m.por(bola(m.q(32, 14)), O, { ...C, ...b }); placa(m, '#efe39a', { a: .78, b0: -.78, b1: .3, r: 1.02, brilho: .3 });
    // elmo: bico no nariz, ápice alto atrás, quina no meio
    const pico = V(0, .86, -.5).normalize(), beira = a => { const x = abs(a); return -.06 + .3 * passa(0, .42, x) - .85 * passa(.62, .98, x) + .25 * passa(1.4, 2.4, x); };
    m.por(casca(m.q(40, 16), m.q(14, 6), beira, PI / 2, (a, e, t) => { const d = naBola(a, e).dot(pico); return 1.07 + .85 * max(0, d) ** 7 + .07 * exp(-((a / .13) ** 2)) * (1 - passa(.9, 1.5, e)) * (abs(a) < 1 ? 1 : 0) + .03 * (1 - passa(0, .12, t)); }), O, { osso: 'corpo', ...b });
    m.por(tubo(linha(m.q(24, 10), t => { const a = -1 + 2 * t; return naBola(a, beira(a), 1.1); }), .03, 5), D, { ...C, ...b });
    m.lados(s => { m.por(tubo([naBola(s * .02, .0, 1.16), naBola(s * .3, .45, 1.13), naBola(s * .75, .95, 1.3)], [.02, .028, .015], 4), D, { ...C, cont: 0 });
      // correias em gomos por cima dos ombros
      for (let i = 0, n = m.medio ? 7 : 4; i < n; i++) { const t = i / (n - 1); m.por(caixa(.34, .17, .12), O2, { ...C, m: pousado(s * (.66 + 1.75 * t), -.92 + .62 * sin(t * PI) * (t < .5 ? .8 : 1), 1.12, s * (.2 + t * 1.2)), ...b }); }
      // cilindros de mergulho e cabos
      m.por(rev([[0, -.52], [.2, -.5], [.23, -.42], [.23, .4], [.2, .48], [.11, .53], [.1, .62], [0, .63]], m.q(16, 8)), O, { ...C, p: [s * .33, .2, -1.2], r: [.14, 0, -s * .08], ...b }); m.por(aro(.235, .03, m.q(16, 8), 5), D, { ...C, p: [s * .33, .42, -1.17], r: [PI / 2 + .14, 0, 0], ...b }); m.por(aro(.235, .03, m.q(16, 8), 5), D, { ...C, p: [s * .33, -.02, -1.23], r: [PI / 2 + .14, 0, 0], ...b });
      m.por(tubo([[s * .33, .82, -1.12], [s * .5, 1.05, -1.0], [s * .82, .78, -.72], [s * .95, .35, -.5]], .07, m.q(7, 4)), K, { ...C, pad: PAD.anel, cor2: '#4c5c56', esc: 9 });
      // ombros e braços
      m.por(bola(m.q(18, 9)), O, { ...C, p: [s * 1.14, .1, 0], e: [.36, .36, .38], ...b }); m.por(aro(.3, .05, m.q(18, 8), 5), O2, { ...C, p: [s * 1.24, .06, 0], r: [0, PI / 2, 0], ...b });
      const E = s > 0 ? 'E' : 'D'; braco(m, s, { x: 1.14, r: .185, r2: .175, l1: .54, l2: .5, cor: K, ante: O, pad: 0, padA: PAD.anel, escA: 4, cor2: D, brilho: .8, tam: 1.42, mao: { luva: O2, junta: '#aeb7bb', brilho: .8, dorso: (q, o, p, s2, k) => relogio(q, pousado(0, PI / 2, 0).setPosition(...p), .1 * k, { ...o, aroCor: O, centro: '#8a6a10' }) } });
      m.por(bola(m.q(10, 6)), O2, { osso: 'cot' + E, p: [s * 1.68, 0, -.04], e: [.16, .18, .2], ...b });
      perna(m, s, { x: .42, y: -.86, l: .52, r: .22, cor: O, brilho: .9, corPe: O2, bico: 1 }); coracaozinho(m, pousado(0, 0, 0).setPosition(s * .42, -1.04, .2), .14, L, { osso: 'perna' + E }); });
    m.por(casca(m.q(26, 12), 3, -1.12, -.92, (a, e, t) => 1.06 + .04 * sin(t * PI)), D, { ...C, ...b }); coracaozinho(m, pousado(0, -1.0, 1.1), .17, L, C); coracaozinho(m, pousado(0, -.63, 1.03), .085, L, C);
    return pronto(m, { raio: .66, aura: '#ffd21c', punho: O2, manga: O, face: { w: .17, h: .12, esp: .3, inc: .32, k: .95, iris: '#d2701c', raioIris: .55, y: -.06, sob: 0, linha: .03, soquete: 1, fundo: '#a48a3a', bocaY: -.42, corado: 0, sobAng: 0 } });
  },
  killerqueen(det) {
    const m = novo(det), P = '#f3dcec', L = '#41284d', B = '#7d5936', O = '#d0b26b', T = '#a9a6bd';
    m.por(bola(m.q(32, 14)), P, { ...C, pad: PAD.rosto, brilho: .5 });
    m.por(casca(m.q(22, 10), m.q(5, 3), a => 1.0 + .06 * cos(a * 2), PI / 2, (a, e) => 1.03 - .13 * passa(1.05, 1.5, e)), '#e9cce0', { osso: 'topo', brilho: .5 }); // topo chato
    m.lados(s => { const E = s > 0 ? 'E' : 'D'; m.osso('orelha' + E, 'topo', s * .6, .74, 0);
      m.por(tubo([[s * .56, .58, .02], [s * .7, .98, .03], [s * .77, 1.44, .02]], [.36, .25, .012], m.q(9, 5), { ach: .5, cima: V(0, 0, 1) }), P, { osso: 'orelha' + E, brilho: .5 }); m.por(tubo([[s * .6, .74, .15], [s * .69, 1.0, .15], [s * .755, 1.3, .07]], [.18, .14, .01], 6, { ach: .35, cima: V(0, 0, 1) }), '#c99ab9', { osso: 'orelha' + E, cont: 0 });
      // vincos do rosto de caveira
      if (m.medio) { m.por(tubo([naBola(s * .72, .26, 1.01), naBola(s * .74, -.1, 1.02), naBola(s * .5, -.42, 1.015), naBola(s * .3, -.56, 1.0)], [.006, .017, .015, .004], 4), '#b98fae', { ...C, cont: 0 }); m.por(tubo([naBola(s * .1, .3, 1.01), naBola(s * .07, .02, 1.02), naBola(s * .1, -.12, 1.01)], [.004, .012, .004], 4), '#c39ab8', { ...C, cont: 0 }); }
      m.por(bola(m.q(18, 9)), P, { ...C, p: [s * 1.1, .06, 0], e: [.36, .36, .38], brilho: .5 }); const M = pousado(s * 1.2, .12, 1).setPosition(s * 1.36, .16, .16); caveiraGato(m, M, .17, { ...C, cor: O, coroa: 12 });
      braco(m, s, { x: 1.12, r: .185, r2: .165, l1: .54, l2: .5, cor: P, ante: L, pad: PAD.anel, padA: PAD.bolinha, esc: 1.5, escA: 3, cor2: '#cfa9c4', brilho: .45, tam: 1.38, mao: { luva: L, faixa: '#f5f2f4', tacha: T, brilho: .7, dorso: (q, o, p, s2, k) => caveiraGato(q, pousado(0, PI / 2 - .01, 0).setPosition(p[0], p[1] - .01, p[2]), .1 * k, { ...o, cor: O }) } });
      m.por(rev([[.2, -.05], [.235, 0], [.2, .05]], m.q(14, 7)), '#2b1838', { osso: 'cot' + E, p: [s * 1.76, 0, 0], r: [0, 0, PI / 2], brilho: .8 });
      perna(m, s, { x: .4, y: -.88, l: .52, r: .2, cor: P, corPe: L, brilho: .5 }); m.por(rev([[.15, -.12], [.19, -.1], [.2, .08], [.17, .1]], m.q(12, 6)), L, { osso: 'pe' + E, p: [s * .4, -1.32, 0], brilho: .8 }); caveiraGato(m, pousado(0, .9, 0).setPosition(s * .4, -1.34, .22), .1, { osso: 'pe' + E, cor: O }); });
    // pescoço, cinto, pano e placa
    m.por(casca(m.q(26, 12), 3, -1.0, -.8, (a, e, t) => 1.05 + .04 * sin(t * PI)), B, { ...C, brilho: .8 }); for (let i = 0, n = m.miudo ? 16 : m.medio ? 8 : 0; i < n; i++) m.por(bola(6), T, { ...C, m: pousado((i + .5) / n * 2 * PI, -.9, 1.1), e: .035, brilho: 1, cont: 0 });
    m.osso('saia', 'corpo', 0, -.8, 0); m.por(casca(m.q(26, 12), 4, a => -1.36 - .1 * cos(a * 3), -.96, (a, e, t) => 1.06 + .24 * (1 - t)), L, { cadeia: ['corpo', 'saia'], peso: (x, y) => passa(-.8, -1.2, y), brilho: .4 }); caveiraGato(m, pousado(0, -.9, 1.1), .2, { ...C, cor: O }); caveiraGato(m, pousado(0, -1.2, 1.2), .15, { osso: 'saia', cor: O });
    for (let i = 0; i < 4; i++) m.por(tubo([naBola(PI, .5 - i * .28, .98), naBola(PI, .53 - i * .28, 1.32)], [.085, .008], m.q(8, 4)), P, { ...C, brilho: .6 });
    return pronto(m, { raio: .6, aura: '#ff9ad2', punho: L, manga: P, face: { w: .2, h: .125, esp: .34, inc: .26, k: .95, tipo: 1, iris: '#e0567f', raioIris: .66, branco: '#fdfaf4', y: .06, sob: 0, linha: .034, soquete: 1, fundo: '#c79db8', bocaY: -.32, boca: .7, traco: .011, corado: 0, fixo: .8, bocaC: -.012 } });
  },
  sheerheart(det) {
    const m = novo(det), Z = '#3b83a2', Z2 = '#2c6480', E = '#393a42', O = '#c6ac76';
    m.por(bola(m.q(26, 12)), Z2, C); // placas em gomos
    for (let i = 0; i < 4; i++) m.por(casca(m.q(24, 10), m.q(10, 5), -PI / 2, PI / 2, (a, e, t) => 1.04 + .055 * i + .05 * sin(t * PI), PI - (2.5 - i * .5), PI + (2.5 - i * .5)), i % 2 ? Z : '#4a97b5', { ...C, pad: PAD.risco, cor2: Z2, esc: 2.2, brilho: .5 });
    m.por(rev([[.5, -.1], [.56, 0], [.5, .12], [.3, .16]], m.q(18, 9)), '#3f6a3c', { ...C, p: [0, 1.06, -.05], brilho: .5 }); m.por(bola(m.q(16, 8)), '#c1a512', { ...C, p: [0, 1.22, -.05], e: [.4, .34, .4], brilho: 1 });
    m.lados(s => { m.osso('esteira' + (s > 0 ? 'E' : 'D'), 'corpo', s * .92, -.62, 0); const o = { osso: 'esteira' + (s > 0 ? 'E' : 'D') }; for (let i = 0, n = m.medio ? 14 : 8; i < n; i++) { const a = i / n * 2 * PI; m.por(caixa(.42, .14, .26), E, { ...o, p: [s * .92, -.62 + cos(a) * .3, sin(a) * .62], r: [a * .92, 0, 0], brilho: .5, cont: .7 }); } m.por(bola(m.q(12, 6)), '#5b5d68', { ...o, p: [s * .92, -.62, 0], e: [.18, .26, .56] }); });
    m.osso('queixo', 'corpo', 0, -.28, .95); m.por(bola(m.q(16, 8)), '#1c1a22', { ...C, p: [0, -.02, .72], e: [.62, .72, .42] });
    m.por(bola(m.q(18, 9), { el0: -.55 }), '#cec9c9', { ...C, p: [0, .12, .92], e: [.42, .46, .34], brilho: .5 }); m.por(caixa(.42, .2, .26), '#cec9c9', { osso: 'queixo', p: [0, -.42, 1.02], brilho: .4 }); for (let i = -2; i < 3; i++) for (const j of [0, 1]) m.por(caixa(.07, .11, .08), '#f3eee4', { osso: j ? 'queixo' : 'corpo', p: [i * .085, j ? -.29 : -.17, 1.15], cont: .4 });
    m.lados(s => { m.por(bola(m.q(10, 6)), '#17131c', { ...C, p: [s * .18, .15, 1.17], e: [.13, .14, .08], cont: 0 }); m.por(bola(8), '#f4ff4a', { ...C, p: [s * .18, .15, 1.23], e: .06, emis: 1, cont: 0 }); m.por(tubo([[s * .26, .42, .95], [s * .33, .72, .95]], [.13, .01], 7), '#cec9c9', { ...C }); }); m.por(tubo([[0, .02, 1.22], [0, -.03, 1.42]], [.06, .008], 6), '#cec9c9', C); m.por(recorte([[-.035, .3], [.035, .3], [.03, 0], [0, -.2], [-.03, 0]], .03, .02), O, { ...C, p: [0, .42, 1.24], r: [-.2, 0, 0], brilho: 1 }); m.por(caixa(.18, .045, .05), O, { ...C, p: [0, .5, 1.24], brilho: 1 });
    return pronto(m, { raio: .3, aura: '#8fe0ff', punho: Z, manga: Z, face: { w: 0, boca: 0, corado: 0, sob: 0 } });
  },
  tusk1(det) {
    const m = novo(det), P = '#ff95c4', R = '#7a52c0', Y = '#f7d258', H = '#e84165', q = { brilho: .25 };
    m.por(bola(m.q(30, 13)), P, { ...C, pad: PAD.rosto, ...q }); m.por(casca(m.q(28, 12), m.q(7, 4), a => .74 + .1 * cos(a) - .95 * passa(.9, 1.9, abs(a)) + .08 * sin(a * 9), PI / 2, (a, e, t) => 1.035 - .025 * (1 - passa(0, .2, t))), R, { ...C, ...q }); // capuz roxo das costas
    m.por(recorte(estrela(.4, .55, 9), .02, .03), '#3a1040', { ...C, m: pousado(0, .66, 1.05), cont: 0 }); estrelinha(m, pousado(0, .66, 1.08), .25, Y, { ...C, brilho: .9 });
    m.osso('bico', 'corpo', 0, -.1, .98); m.por(tubo([naBola(0, -.06, .98), V(0, -.2, 1.3), V(0, -.42, 1.62)], [.17, .13, .012], m.q(10, 5)), '#f9bb5c', { osso: 'bico', brilho: 1 }); m.por(tubo([naBola(0, .66, 1.16), naBola(0, .35, 1.12), naBola(0, .0, 1.1)], .014, 4), '#5b3a55', { ...C, cont: 0 });
    m.lados(s => { const E = s > 0 ? 'E' : 'D'; m.osso('orelha' + E, 'corpo', s * .82, .38, -.05); m.osso('ponta' + E, 'orelha' + E, s * 1.4, .28, -.1); m.osso('antena' + E, 'corpo', s * .42, .86, 0);
      const cad = { cadeia: ['corpo', 'orelha' + E, 'ponta' + E], ...q }; m.por(tubo([[s * .74, .42, -.05], [s * 1.15, .58, -.08], [s * 1.62, .3, -.1], [s * 1.98, -.12, -.1]], [.14, .24, .19, .012], m.q(9, 5), { ach: .42, cima: V(0, .3, 1) }), P, cad); m.por(tubo([[s * .8, .42, -.17], [s * 1.18, .56, -.2], [s * 1.62, .28, -.2], [s * 1.9, -.06, -.15]], [.12, .2, .16, .012], 6, { ach: .3, cima: V(0, .3, 1) }), R, { ...cad, cont: 0 });
      m.por(tubo([[s * .38, .82, .05], [s * .5, 1.12, .02], [s * .44, 1.4, .0], [s * .6, 1.62, -.02]], [.13, .14, .1, .01], m.q(8, 5), { ach: .5, cima: V(0, 0, 1) }), P, { osso: 'antena' + E, ...q }); m.por(tubo([[s * .72, -.12, .6], [s * 1.0, -.02, .62], [s * 1.2, -.12, .6], [s * 1.36, -.02, .55]], [.12, .1, .07, .01], m.q(7, 4), { ach: .5, cima: V(0, 0, 1) }), P, { ...C, ...q }); m.por(recorte(estrela(.24, .5, 8), .015, .02), '#3a1040', { ...C, m: pousado(s * .82, -.1, 1.02), cont: 0 });
      m.osso('mao' + E, 'corpo', s * .74, -.66, .45); m.por(tubo([[s * .62, -.62, .4], [s * .86, -.74, .52], [s * 1.0, -.72, .7]], [.13, .13, .09], m.q(8, 5)), P, { osso: 'mao' + E, ...q }); for (let i = -1; i < 2; i++) m.por(tubo([[s * (1.0 + i * .05), -.72, .74], [s * (1.03 + i * .1), -.74, .92]], [.045, .006], 5), '#fff4e6', { osso: 'mao' + E, cont: .6 }); });
    m.osso('cauda1', 'corpo', 0, -.78, -.1); m.osso('cauda2', 'cauda1', 0, -1.22, -.18); m.osso('cauda3', 'cauda2', .1, -1.62, -.3); m.por(tubo([[0, -.6, 0], [0, -1.0, -.12], [.02, -1.4, -.2], [.16, -1.78, -.36], [.34, -1.92, -.5]], [.62, .52, .34, .17, .012], m.q(14, 7)), P, { cadeia: ['corpo', 'cauda1', 'cauda2', 'cauda3'], ...q }); m.por(tubo([[0, -.62, -.14], [0, -1.02, -.24], [.02, -1.4, -.29], [.16, -1.78, -.42]], [.56, .47, .3, .14], m.q(12, 6)), R, { cadeia: ['corpo', 'cauda1', 'cauda2', 'cauda3'], ...q, cont: 0 });
    for (let i = 0; i < 4; i++) { const a = -1.5 + i, x = sin(a) * .5, z = cos(a) * .42 - .05; m.osso('pin' + i, 'cauda1', x, -.98, z); m.por(tubo([[x * .7, -.9, z * .7], [x * 1.25, -1.02, z * 1.25], [x * 1.45, -1.35, z * 1.4]], [.06, .045, .035], 6), P, { osso: 'pin' + i, ...q }); coracaozinho(m, pousado(a, 0, 1).setPosition(x * 1.46, -1.5, z * 1.42), .17, H, { osso: 'pin' + i, brilho: .9 }); }
    for (const [a, e] of [[.55, -.72], [-.7, -.62]]) estrelinha(m, pousado(a, e, 1.02), .09, Y, { ...C, cont: 0 });
    return pronto(m, { raio: .3, aura: '#ff9fd8', punho: P, manga: P, semBraco: true, face: { w: .19, h: .2, esp: .36, inc: -.22, k: .5, iris: '#2e1e28', raioIris: .8, branco: '#f2e3b1', y: .16, teto: .62, sob: .03, sobra: '#7a3f8f', sobAng: -.3, linha: .034, bocaY: -.5, boca: .5, corado: .5 } });
  },
  tusk2(det) {
    const m = novo(det), P = '#ff8aea', P2 = '#e25fc8', H = '#fce29c', E2 = '#9b78ca', Z = '#44b3e6', Y = '#fdf04e', q = { brilho: .7 };
    m.por(bola(m.q(30, 13)), P, { ...C, pad: PAD.rosto, ...q }); m.por(casca(m.q(28, 12), m.q(8, 4), a => .1 + .2 * cos(a) - .5 * passa(1.2, 2.2, abs(a)), PI / 2, (a, e, t) => 1.09 - .03 * passa(.15, .0, t)), P2, { ...C, ...q }); m.por(tubo(linha(m.q(24, 12), t => { const a = -PI + 2 * PI * t; return naBola(a, .1 + .2 * cos(a) - .5 * passa(1.2, 2.2, abs(a)), 1.11); }), .035, 5, { tampa: false }), '#ffd3f6', { ...C, ...q });
    if (m.medio) for (let i = -3; i < 4; i++) m.por(caixa(.055, .3 - abs(i) * .025, .1), '#5b1c52', { ...C, m: pousado(i * .125, -.42, 1.0), cont: 0 }); // boca de grade
    m.osso('haste', 'corpo', 0, 1.0, 0); m.por(tubo([[-1.62, .52, .1], [-1.35, .98, .05], [-.6, 1.24, 0], [0, 1.28, 0], [.6, 1.24, 0], [1.35, .98, .05], [1.62, .52, .1]], .075, m.q(8, 5)), H, { osso: 'haste', brilho: 1 });
    m.lados(s => { const E = s > 0 ? 'E' : 'D'; m.por(aro(.2, .085, m.q(14, 7), m.q(7, 4)), P, { osso: 'haste', p: [s * .32, 1.2, 0], r: [0, PI / 2, 0], ...q }); m.osso('sino' + E, 'haste', s * 1.62, .52, .1); m.por(rev([[0, -.02], [.2, -.1], [.25, -.24], [.33, -.2], [.34, .0], [.24, .22], [.04, .3]], m.q(16, 8)), E2, { osso: 'sino' + E, p: [s * 1.7, .34, .12], r: [-.5, 0, s * .5], brilho: 1 });
      m.por(recorte(estrela(.42), .04, .04), Z, { ...C, m: pousado(s * 1.42, .3, 1.09), cont: .7 }); estrelinha(m, pousado(s * 1.42, .3, 1.13), .33, Y, { ...C, cont: 0 });
      m.por(tubo([[s * .5, -.72, -.4], [s * .78, -.66, -.75], [s * 1.0, -.5, -1.05]], [.17, .12, .01], m.q(8, 4), { ach: .4, cima: V(0, 1, 0) }), P2, { ...C, ...q });
      braco(m, s, { x: .72, y: -.8, r: .095, r2: .09, l1: .52, l2: .5, cor: P, brilho: .7, tam: .95, mao: { luva: P } }); const M = s * 1.74; m.pecas = m.pecas.filter(p => !['mao', 'punho', 'polegar', 'dedo'].some(b => p.o.osso === b + E)); m.por(bola(m.q(10, 6)), E2, { osso: 'cot' + E, p: [s * 1.24, -.8, 0], e: .14, ...q }); m.por(bola(m.q(10, 6)), E2, { ...C, p: [s * .74, -.78, 0], e: .16, ...q });
      for (const b of ['mao', 'punho']) { const ab = b === 'mao' ? .22 : .06; for (const k of [-1, 1]) m.por(tubo([[M, -.8, k * .05], [M + s * .2, -.8, k * (.12 + ab * .5)], [M + s * .5, -.8, k * (.02 + ab * .7)]], [.1, .13, .015], m.q(8, 4), { ach: .55, cima: V(0, 1, 0) }), k > 0 ? P : P2, { osso: b + E, ...q }); } });
    // cintura em gomos e base com furos
    m.osso('cint1', 'corpo', 0, -1.02, -.05); m.osso('cint2', 'cint1', 0, -1.3, -.05); m.osso('base', 'cint2', 0, -1.62, 0); m.por(casca(m.q(20, 10), 4, -PI / 2, -.7, 1.05), P2, { ...C, ...q }); const cd = { cadeia: ['corpo', 'cint1', 'cint2', 'base'] }; m.por(tubo([[0, -.9, -.03], [0, -1.15, -.06], [0, -1.4, -.06], [0, -1.6, -.02]], .17, m.q(10, 5)), E2, { ...cd, pad: PAD.anel, cor2: '#6a4b9c', esc: 6 });
    m.por(bola(m.q(22, 10)), P, { osso: 'base', p: [0, -1.86, 0], e: [.62, .5, .58], pad: PAD.bolinha, cor2: '#8b2f7c', esc: 2.4, ...q }); m.lados(s => { estrelinha(m, pousado(s * 1.3, .05, 1).setPosition(s * .59, -1.84, .14), .28, Y, { osso: 'base' }); }); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3; m.por(tubo([[sin(a) * .4, -2.16, cos(a) * .38], [sin(a) * .52, -2.36, cos(a) * .5], [sin(a) * .46, -2.58, cos(a) * .44]], [.085, .065, .01], 6), P2, { osso: 'base', ...q }); }
    return pronto(m, { raio: .34, aura: '#ff8aea', punho: P, manga: P, face: { w: .085, h: .115, esp: .3, inc: 0, k: .5, iris: '#1a0a1e', raioIris: 1.5, y: -.06, sob: 0, linha: .012, boca: 0, corado: 0 } });
  },
  tusk3(det) {
    const m = novo(det), P = '#fc7aea', P2 = '#d64fc4', Y = '#fdec87', L = '#ad95e6', V_ = '#fb582b', q = { brilho: .7 };
    m.por(bola(m.q(28, 13)), P, { ...C, e: [1, 1.12, .95], pad: PAD.estrela, cor2: Y, esc: 1.7, ...q }); // tronco
    // cabeça comprida afundada no tronco, com crista em lâmina
    m.por(casca(m.q(24, 12), 4, a => .3 - .2 * cos(a), a => .62 - .22 * cos(a), (a, e, t) => 1.12 + .12 * sin(t * PI)), P2, { ...C, ...q }); m.osso('cabeca', 'corpo', 0, .7, .3); m.por(bola(m.q(22, 11)), P, { osso: 'cabeca', p: [0, .88, .4], e: [.6, .76, .62], r: [.2, 0, 0], pad: PAD.rosto, ...q }); m.por(recorte([[-.3, -.4], [.42, -.3], [.62, .05], [.4, .75], [.1, 1.05], [-.12, .55]], .05, .05), P2, { osso: 'cabeca', p: [0, 1.38, .32], r: [0, -PI / 2, 0], ...q }); m.por(recorte([[-.3, -.4], [.42, -.3], [.62, .05], [.4, .75], [.1, 1.05], [-.12, .55]].map(([x, y]) => [-x, y]), .05, .05), P2, { osso: 'cabeca', p: [0, 1.38, .32], r: [0, PI / 2, 0], ...q });
    m.lados(s => { const E = s > 0 ? 'E' : 'D'; m.por(tubo([[s * .5, 1.0, .3], [s * .82, 1.2, .28], [s * 1.02, 1.05, .3]], .05, 6), Y, { osso: 'cabeca', brilho: 1 }); m.por(bola(m.q(10, 6)), L, { osso: 'cabeca', p: [s * 1.04, 1.0, .3], e: .13, brilho: .8 });
      m.por(bola(m.q(22, 11)), L, { ...C, p: [s * 1.16, .3, 0], e: .46, brilho: .9 }); const M = pousado(s * 1.0, .12, 1).setPosition(s * (1.16 + .37), .36, .24); m.por(recorte(estrela(.36), .03, .05), Y, { ...C, m: M }); estrelinha(m, M, .28, V_, { ...C, p: [0, 0, .035], cont: 0 });
      braco(m, s, { x: 1.2, y: .1, r: .1, r2: .1, l1: .6, l2: .56, cor: P, pad: PAD.anel, cor2: P2, esc: 3, brilho: .7, tam: 1 }); m.pecas = m.pecas.filter(p => !['mao', 'punho', 'polegar', 'dedo'].some(b => p.o.osso === b + E)); m.por(bola(m.q(10, 6)), Y, { osso: 'cot' + E, p: [s * 1.8, .1, 0], e: .14, brilho: 1 });
      for (const b of ['mao', 'punho']) { const X = s * 2.36; m.por(rev([[0, -.06], [.27, -.05], [.3, 0], [.24, .07], [0, .1]], m.q(14, 7)), Y, { osso: b + E, p: [X + s * .05, .1, 0], r: [0, 0, -s * PI / 2], brilho: 1 }); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI, ab = b === 'mao' ? .24 : .14; m.por(tubo([[X + s * .08, .1 + cos(a) * .14, sin(a) * .14], [X + s * .36, .1 + cos(a) * ab, sin(a) * ab], [X + s * .72, .1 + cos(a) * ab * .8, sin(a) * ab * .8]], [.045, .034, .005], 6), Y, { osso: b + E, brilho: 1 }); } }
      m.por(tubo([[s * .55, -.5, .55], [s * .66, -.95, .5], [s * .5, -1.2, .3]], .06, 6), Y, { ...C, brilho: 1 }); perna(m, s, { x: .48, y: -.98, l: .74, r: .19, cor: P, pad: PAD.anel, cor2: P2, esc: 3, brilho: .7, pe: (w, o, [x, y, z]) => { w.por(rev([[.36, -.12], [.4, -.05], [.2, .12], [.1, .18]], w.q(14, 7)), P2, { ...o, p: [x, y, z], ...q }); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI; w.por(tubo([[x + sin(a) * .22, y - .08, z + cos(a) * .22], [x + sin(a) * .24, y - .52, z + cos(a) * .24]], [.045, .005], 6), Y, { ...o, brilho: 1 }); } } }); });
    m.por(bola(m.q(16, 9)), P2, { ...C, p: [0, -.42, .7], e: [.4, .52, .34], brilho: .9 }); m.por(casca(m.q(20, 10), 3, -PI / 2, -1.0, 1.14), P2, C);
    return pronto(m, { raio: .46, aura: '#fc7aea', punho: Y, manga: P, face: { w: .24, h: .16, esp: .4, inc: .3, k: .9, iris: '#fdec87', tipo: 2, y: .04, sob: 0, linha: .045, soquete: 1, fundo: '#5b1c52', boca: 0, corado: 0 } });
  },
  tusk4(det) {
    const m = novo(det), P = '#f28ee4', P2 = '#d765c8', L = '#c39ff0', O = '#fbd265', q = { brilho: .5 };
    m.por(bola(m.q(30, 13)), P, { ...C, e: [1.08, .96, .96], ...q });
    m.osso('cabeca', 'corpo', 0, .32, .5); m.por(bola(m.q(26, 13)), '#f9b4ee', { osso: 'cabeca', p: [0, .34, .42], e: [.62, .84, .74], pad: PAD.rosto, ...q }); // rosto no peito, corre de lado
    const M = pousado(0, .46, 1).setPosition(0, .8, 1.03); m.por(tubo(linha(m.q(15, 8), t => { const a = -.55 + t * (PI + 1.1); return [cos(a) * .25, sin(a) * .25, 0]; }), .062, 6, { ach: .6, cima: V(0, 0, 1) }), O, { osso: 'cabeca', m: M, brilho: 1 }); m.lados(s => { estrelinha(m, pousado(s * .5, -.2, 1).setPosition(s * .25, .08, 1.13), .12, '#3a1040', { osso: 'cabeca', cont: 0 }); for (const e of [.5, .9]) estrelinha(m, pousado(s * .7, e, 1).setPosition(s * .4, .3 + e * .55, .98 - e * .2), .07, O, { osso: 'cabeca', cont: 0 }); });
    m.por(casca(m.q(26, 12), 3, .5, .86, (a, e, t) => 1.12 + .14 * sin(t * PI), .75, 2 * PI - .75), P2, { ...C, ...q });
    m.lados(s => { const E = s > 0 ? 'E' : 'D'; m.osso('placa' + E, 'corpo', s * .98, .62, 0); m.por(bola(m.q(22, 11), { el0: -.1 }), L, { osso: 'placa' + E, p: [s * 1.16, .3, 0], e: [.62, .5, .62], r: [0, 0, -s * .42], brilho: .8 }); m.por(casca(m.q(22, 11), 2, -.14, .14, 1.05), O, { osso: 'placa' + E, p: [s * 1.16, .3, 0], e: [.62, .5, .62], r: [0, 0, -s * .42], brilho: 1 }); estrelinha(m, pousado(s * .9, .5, 1).setPosition(s * 1.5, .62, .36), .2, O, { osso: 'placa' + E });
      m.por(bola(m.q(14, 8)), '#ffc4f4', { ...C, p: [s * .74, -.14, .66], e: [.26, .34, .18], pad: PAD.bolinha, cor2: P2, esc: 1.6, ...q });
      braco(m, s, { x: 1.2, y: .06, r: .235, r2: .21, l1: .56, l2: .52, cor: P, pad: PAD.estrela, cor2: O, esc: 1.5, brilho: .5, tam: 1.6, mao: { luva: O, brilho: .9, dorso: (w, o, p, s2, k) => w.miudo && [.05, .12].forEach(d => w.por(caixa(.03 * k, .1 * k, .34 * k), '#c98f2e', { ...o, p: [p[0] + s2 * (d - .1) * k, p[1] - .06 * k, p[2]], cont: 0 })) } }); m.por(rev([[.2, -.08], [.25, 0], [.2, .08]], m.q(14, 7)), P2, { osso: 'cot' + E, p: [s * 1.76, .06, 0], r: [0, 0, PI / 2], ...q });
      perna(m, s, { x: .42, y: -1.15, l: .72, r: .21, cor: '#e8d3b8', pad: PAD.estrela, cor2: O, esc: 1.4, brilho: .4, corPe: P2, bico: 1 }); });
    // cortina oca de placas ovais, em fileiras que se cobrem
    m.osso('saia1', 'corpo', 0, -.4, 0); m.osso('saia2', 'saia1', 0, -.95, 0); m.osso('saia3', 'saia2', 0, -1.4, 0); const cad = { cadeia: ['corpo', 'saia1', 'saia2', 'saia3'] }; const F = m.medio ? 5 : 3; m.por(rev([[1.0, -.3], [1.02, -.8], [1.06, -1.5]].reverse(), m.q(20, 10)), '#7c2f74', { ...cad, peso: (x, y) => passa(-.2, -1.75, y), cont: 0 });
    for (let j = 0; j < F; j++) { const n = m.medio ? 14 : 10, y = -.38 - j * (1.3 / F), r = 1.02 + j * .035; for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5) / n * 2 * PI; m.por(bola(m.miudo ? 9 : 6, { R: m.miudo ? 5 : 3 }), (i + j) % 3 ? P : P2, { ...cad, peso: () => passa(-.2, -1.75, y - .1), p: [sin(a) * r, y, cos(a) * r * .94], e: [.225, .3 * (5 / F) * .8, .07], r: [0, a, 0], brilho: .8, cont: .7 }); } }
    return pronto(m, { raio: .72, aura: '#ff8fe8', punho: O, manga: P, face: { w: .25, h: .13, esp: .36, inc: .34, k: 1, iris: '#7a2fd0', raioIris: .7, branco: '#fff6c9', y: .1, sob: 0, linha: .05, soquete: 1, fundo: '#8b2f7c', boca: 0, corado: 0 } });
  },
};
