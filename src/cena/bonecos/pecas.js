// Partes de corpo e enfeites que mais de um boneco usa.
import { V, PAD, bola, rev, tubo, aro, recorte, estrela, coracao, disco, caixa, casca, naBola, pousado, juntar, mover } from './geo.js';
const { PI, sin, cos } = Math, faixaN = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i));
// Mão com os dedos para fora (±x), palma para baixo e polegar para a frente. s: lado. k: tamanho.
// Ossos: `mao` aberta, `punho` fechada, `dedo` (indicador esticado) e `polegar` do punho.
export function maoStand(m, s, k, x, y, z, { cor, luva = cor, unha = null, dorso = null, tacha = null, faixa = null, brilho = .3, junta = null } = {}) {
  const E = s > 0 ? 'E' : 'D', P = (a, b, c) => [x + s * a * k, y + b * k, z + c * k], S = m.q(6, 4), o = b => ({ osso: b + E, brilho });
  // aberta
  m.por(bola(m.q(10, 5)), luva, { ...o('mao'), p: P(.14, 0, 0), e: [.17 * k, .085 * k, .16 * k] });
  for (let i = 0; i < (m.medio ? 4 : 2); i++) { const c = m.medio ? (i - 1.5) * .082 : (i - .5) * .15, L = [.2, .25, .235, .18][i], r = (m.medio ? .044 : .075) * k; m.por(tubo([P(.24, .01, -c), P(.24 + L * .5, .035, -c * 1.25), P(.24 + L, -.02, -c * 1.4)], [r, r, r * .7], S), luva, { ...o('mao'), cont: .8 }); if (unha && m.miudo) m.por(bola(6), unha, { ...o('mao'), p: P(.25 + L, .012, -c * 1.4), e: [.04 * k, .02 * k, .028 * k], cont: 0 }); }
  m.por(tubo([P(.08, 0, .1), P(.17, .01, .2), P(.27, -.01, .24)], [.055 * k, .05 * k, .035 * k], S), luva, { ...o('mao'), cont: .8 });
  // punho
  m.por(bola(m.q(10, 5)), luva, { ...o('punho'), p: P(.13, .01, 0), e: [.17 * k, .13 * k, .17 * k] });
  for (let i = 0; i < 4 && m.medio; i++) { const c = (i - 1.5) * .083; m.por(tubo([P(.16, .1, c), P(.275, .075, c), P(.29, -.03, c), P(.17, -.1, c)], [.05 * k, .053 * k, .05 * k, .04 * k], S), luva, { ...o('punho'), cont: .8 }); if (junta && m.miudo) m.por(bola(6), junta, { ...o('punho'), p: P(.285, .1, c), e: .036 * k, cont: .5 }); }
  m.por(tubo([P(.04, -.02, .16), P(.16, -.02, .19), P(.29, -.05, .13)], [.055 * k, .055 * k, .045 * k], S), faixa || luva, { ...o('polegar'), cont: .8, ...(faixa ? { pad: PAD.listraH, esc: 6, cor2: '#b9b4c4' } : {}) });
  m.por(tubo([P(.18, .06, .12), P(.34, .06, .13), P(.52, .05, .13)], [.05 * k, .047 * k, .034 * k], S), luva, { ...o('dedo'), cont: .8 });
  if (unha && m.medio) m.por(bola(6), unha, { ...o('dedo'), p: P(.51, .075, .13), e: [.045 * k, .025 * k, .032 * k], cont: 0 });
  for (const b of ['mao', 'punho']) dorso?.(m, { osso: b + E }, P(.12, b === 'mao' ? .085 : .135, 0), s, k);
  if (tacha && m.miudo) for (const b of ['mao', 'punho']) for (let i = 0; i < 3; i++) m.por(bola(5), tacha, { ...o(b), p: P(.03, .1, (i - 1) * .1), e: .028 * k, cont: 0, brilho: 1 });
}
// Braço de dois ossos, no repouso esticado para o lado. Quem dobra é a animação.
export function braco(m, s, { x = .92, y = .02, z = 0, l1 = .5, l2 = .48, r = .14, r2 = r * .85, cor, cor2, ante = cor, pad, esc, padA = pad, escA = esc, brilho = .3, mao = {}, tam = 1.15 }) {
  const E = s > 0 ? 'E' : 'D', cx = x + l1, mx = cx + l2; m.osso('ombro' + E, 'corpo', s * x, y, z); m.osso('cot' + E, 'ombro' + E, s * cx, y, z); for (const b of ['mao', 'punho']) m.osso(b + E, 'cot' + E, s * mx, y, z); m.osso('polegar' + E, 'punho' + E, s * mx, y, z); m.osso('dedo' + E, 'punho' + E, s * mx, y, z);
  const S = m.q(9, 5), n = m.medio ? 4 : 2, peso = X => .25 + Math.min(1, Math.max(0, (s * X - (cx - .12)) / .24)) * .5, o = { cadeia: ['ombro' + E, 'cot' + E], peso, cor2, brilho };
  m.por(tubo(faixaN(n, i => [s * (x - .06 + (l1 + .06) * i / n), y, z]), faixaN(n, i => i === 0 ? r * .9 : r * (1.06 - .14 * i / n)), S), cor, { ...o, pad, esc });
  m.por(tubo(faixaN(n, i => [s * (cx + (l2 + .04) * i / n), y, z]), faixaN(n, i => r2 * (i === 0 ? 1.02 : 1.16 - .3 * i / n)), S), ante, { ...o, pad: padA, esc: escA });
  maoStand(m, s, tam, s * mx, y, z, { cor, brilho, ...mao }); m.info.braco = { x, y, z, l1, l2 }; m.info.r = r;
}
export function perna(m, s, { x = .36, y = -.82, z = -.02, l = .5, r = .17, cor, cor2, pad, esc, brilho = .3, pe, corPe = cor, bico = 0 }) {
  const E = s > 0 ? 'E' : 'D', y2 = y - l; m.osso('perna' + E, 'corpo', s * x, y, z); m.osso('pe' + E, 'perna' + E, s * x, y2, z);
  m.por(tubo([[s * x, y + .16, z], [s * x, y - l * .3, z + .02], [s * x, y2 + .02, z]], [r * 1.15, r, r * .72], m.q(9, 5)), cor, { osso: 'perna' + E, cor2, pad, esc, brilho });
  if (pe) pe(m, { osso: 'pe' + E }, [s * x, y2, z], s); else { m.por(bola(m.q(10, 6)), corPe, { osso: 'pe' + E, p: [s * x, y2 - .04, z + .09], e: [r * .95, r * .68, r * 1.55], brilho }); if (bico) m.por(tubo([[s * x, y2 - .06, z + .2], [s * x, y2 - .03, z + .38], [s * x, y2 + .08, z + .45]], [r * .6, r * .4, .012], m.q(7, 4)), corPe, { osso: 'pe' + E, brilho }); }
  m.info.perna = { x, y, z, l };
}
// Mecha: sai de (az0, el0), desliza pela bola até (az1, el1); r0 e r1 são os raios na raiz e na ponta.
export function mecha(m, a0, e0, a1, e1, { w = .16, r0 = 1.02, r1 = 1.06, bojo = .06, n = 5, ach = .42, ponta = .02, ...o }) {
  n = m.det > .75 ? n : m.medio ? 3 : 2; const pts = [], rs = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(naBola(a0 + (a1 - a0) * t, e0 + (e1 - e0) * t, r0 + (r1 - r0) * t * t + bojo * sin(t * PI))); rs.push(Math.max(ponta, w * (1 - t ** 2.2) * (.72 + .55 * sin(Math.min(1, t * 1.6 + .25) * PI * .62)))); }
  m.por(tubo(pts, rs, m.miudo ? 6 : 4, { ach, cima: p => p.clone().normalize(), tampa: false }), o.cor, o);
}
// Mecha solta no espaço, por pontos.
export function espinho(m, pts, w, o = {}) { const n = pts.length - 1; m.por(tubo(pts, pts.map((_, i) => Math.max(.01, w * (1 - (i / n) ** 1.5))), m.q(o.S || 6, 4), { ach: o.ach || .6, cima: o.cima, tampa: !!o.tampa }), o.cor, o); }
// Relógio pousado: aro, mostrador com ponteiro vivo.
export function relogio(m, M, r, { osso, aroCor = '#e8c23a', face = '#f7f6ee', centro = aroCor, esc = 1, raios = 0 } = {}) {
  m.por(aro(r, r * .17, m.q(18, 8), m.q(6, 4)), aroCor, { osso, m: M, brilho: 1, cont: .8 }); m.por(disco(m.q(18, 8)), face, { osso, m: M, p: [0, 0, r * .06], e: r, pad: PAD.relogio, cor2: centro, esc, cont: 0, emis: .25 });
  for (let i = 0; i < raios && m.medio; i++) { const a = i / raios * PI * 2; m.por(bola(6), aroCor, { osso, m: M, p: [cos(a) * r * 1.2, sin(a) * r * 1.2, 0], e: r * .16, brilho: 1, cont: .6 }); }
}
// Caveira de gato (Killer Queen).
export function caveiraGato(m, M, k, { osso, cor = '#d8b867', olho = '#241a2c', coroa = 0 } = {}) {
  const c = [[-.5, .62], [-.42, .95], [-.18, .66], [.18, .66], [.42, .95], [.5, .62], [.52, .1], [.3, -.2], [.26, -.55], [-.26, -.55], [-.3, -.2], [-.52, .1]].map(([a, b]) => [a * k, b * k]);
  if (coroa) m.por(recorte(estrela(k * 1.25, .78, coroa), .04 * k, .05), cor, { osso, m: M, brilho: .8, cont: .8 }); m.por(recorte(c, .26 * k, .08 * k), coroa ? '#b98f3c' : cor, { osso, m: M, p: [0, 0, .06 * k], brilho: .9, cont: .8 });
  if (m.medio) for (const s of [-1, 1]) m.por(bola(6), olho, { osso, m: M, p: [s * .23 * k, .18 * k, .24 * k], e: [.14 * k, .15 * k, .08 * k], cont: 0 });
  if (m.miudo) for (let i = -1; i < 2; i++) m.por(caixa(.035 * k, .24 * k, .06 * k), olho, { osso, m: M, p: [i * .13 * k, -.36 * k, .17 * k], cont: 0 });
}
export const estrelinha = (m, M, r, cor, o = {}) => m.por(recorte(estrela(r, o.dentro || .46), r * .3, .03), cor, { m: M, cont: .7, brilho: .5, ...o });
export const coracaozinho = (m, M, r, cor, o = {}) => m.por(recorte(coracao(r, m.q(14, 8)), r * .35, .04), cor, { m: M, cont: .8, brilho: .6, ...o });
// Joaninha pousada.
export function joaninha(m, M, k, { osso, cor = '#8e5ae5', pinta = '#2b1455' } = {}) {
  m.por(bola(m.q(12, 6), { el0: -.25 }), cor, { osso, m: M, r: [PI / 2, 0, 0], e: [.8 * k, .62 * k, k], brilho: .9, cont: .8 });
  if (m.miudo) { m.por(bola(8), pinta, { osso, m: M, p: [0, k * .95, .12 * k], e: [.42 * k, .3 * k, .3 * k], brilho: .6, cont: .6 }); m.por(caixa(.05 * k, k, .06 * k), pinta, { osso, m: M, p: [0, -.05 * k, .6 * k], cont: 0 }); for (const s of [-1, 1]) for (const [a, b, h] of [[.36, .42, .47], [.45, -.1, .5], [.28, -.55, .44]]) m.por(bola(6), pinta, { osso, m: M, p: [s * a * k, b * k, h * k], e: [.17 * k, .17 * k, .06 * k], cont: 0 }); }
}
export { PAD, V, bola, rev, tubo, aro, recorte, estrela, coracao, disco, caixa, casca, naBola, pousado, juntar, mover };
