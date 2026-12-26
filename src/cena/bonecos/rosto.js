// O rosto: 12 vetores que o shader lê. A base vem do visual; a expressão entra por cima com mola curta.
import * as T from 'three';
const lin = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
// Formas de olho: w, h, esp (metade da distância), inc (inclinação), k (0,5 redondo, 1 pontudo)
export const OLHOS = {
  redondo: { w: .185, h: .235, esp: .33, inc: 0, k: .5, iris: .72, linha: .03 }, gentil: { w: .2, h: .215, esp: .335, inc: -.1, k: .55, iris: .74, linha: .028, cil: 1 }, afiado: { w: .215, h: .16, esp: .33, inc: .2, k: .8, iris: .62, linha: .036 },
  gato: { w: .215, h: .185, esp: .335, inc: .22, k: .72, iris: .72, linha: .03, tipo: 1 }, sono: { w: .205, h: .19, esp: .33, inc: -.04, k: .6, iris: .72, linha: .036, teto: .62 }, bravo: { w: .22, h: .15, esp: .32, inc: .3, k: .9, iris: .55, linha: .04 },
  grande: { w: .215, h: .27, esp: .345, inc: 0, k: .5, iris: .78, linha: .03, cil: 1 }, ponto: { w: .085, h: .13, esp: .3, inc: 0, k: .5, iris: 1.6, linha: .012 },
};
export const EXPR = { // [abre, feliz, sobrancelha: ângulo, altura, boca: largura, abertura, curva, dentes, íris]
  normal: [1, 0, 0, 0, .1, 0, .07, 0, 1], sorriso: [1, .9, -.1, .05, .16, .12, .09, 1, 1], alegre: [1.05, 0, -.12, .04, .15, .1, .1, 1, 1.05], bravo: [.8, 0, .42, -.05, .11, .02, -.09, 0, .85], gritando: [.92, 0, .5, -.06, .2, .25, -.03, 1, .7],
  susto: [1.25, 0, -.25, .1, .075, .13, 0, 0, .6], dor: [.12, .35, -.42, .02, .14, .07, -.1, 2, .8], tonto: [1.1, 0, -.3, .06, .13, .06, -.04, 0, 1], esforco: [.7, 0, .45, -.05, .13, .06, -.05, 2, .8], serio: [.78, 0, .18, -.03, .08, 0, -.02, 0, .95], curioso: [1.12, 0, -.14, .07, .06, .035, .02, 0, 1.08], morto: [1, 0, -.35, .03, .11, .05, -.08, 0, 1],
};
export function rostoBase(o = {}) {
  const f = { ...OLHOS[o.forma || 'redondo'], ...o }, R = new Float32Array(48), S = lin(o.sobra || '#3a2430'), I = lin(o.iris || '#7a4a2b'), B = lin(o.blush || '#ff7f96'), W = lin(o.branco || '#fffaf6'), K = lin(o.fundo || '#2a1a30'), ri = o.raioIris || f.iris0 || OLHOS[o.forma || 'redondo'].iris;
  R.set([0, 0, 1, 0], 0); R.set([0, .02, f.sob ?? .026, f.sobL ?? .95], 4); R.set([.1, 0, .06, 0], 8); R.set([f.w, f.h, f.esp, f.inc], 12); R.set([...I, ri], 16); R.set([...S, f.linha], 20); R.set([f.bocaY ?? -.26, f.traco ?? .012, f.presa || 0, f.marca || 0], 24); R.set([f.corado ?? .5, ...B], 28); R.set([f.y ?? .05, f.tipo || 0, f.k, 0], 32); R.set([...W, 1], 36); R.set([0, f.soquete || 0, f.cil || 0, f.assim || 0], 40); R.set([...K, 0], 44);
  return { R, teto: f.teto || 1, boca: f.boca ?? 1, fixo: f.fixo || 0, sobAng: f.sobAng || 0, sobAlt: f.sobAlt || 0, irisR: ri, dentes: f.dentes, bocaC: f.bocaC || 0, bocaW: f.bocaW || 1, bocaA: f.bocaA || 0 };
}
export const criarFace = () => ({ e: [...EXPR.normal], gx: 0, gy: 0, pisca: 2, fecha: 0 });
// expr: nome; gx, gy: para onde olhar (−1 a 1); estado: 1 tonto, 2 apagado; fala: 0 a 1 mexe a boca.
export function animarFace(F, b, un, dt, { expr = 'normal', gx = 0, gy = 0, estado = 0, fala = 0, t = 0, vel = 16 }) {
  const A = EXPR[expr] || EXPR.normal, k = 1 - Math.exp(-dt * vel), kg = 1 - Math.exp(-dt * 22), u = un.uR.value, m = b.fixo, q = 1 - m, e = F.e; for (let i = 0; i < 9; i++) e[i] += (A[i] - e[i]) * k; F.gx += (gx - F.gx) * kg; F.gy += (gy - F.gy) * kg;
  if ((F.pisca -= dt) < 0) { F.fecha = 1; F.pisca = Math.random() < .18 ? .22 : 1.6 + Math.random() * 3.6; } F.fecha = Math.max(0, F.fecha - dt / .15); const pis = m > .9 ? 1 : 1 - Math.sin(Math.min(1, F.fecha) * Math.PI) * 1.02;
  u.set(b.R); u[0] = F.gx; u[1] = F.gy; const ab = (e[0] * q + m) * b.teto * pis; u[2] = ab; u[39] = ab; u[4] = b.sobAng + e[2] * q; u[5] = .02 + b.sobAlt + e[3] * q; u[8] = e[4] * b.boca * b.bocaW; u[9] = b.bocaA + Math.max(0, e[5] * q + fala * (.09 + .09 * Math.sin(t * 31) * Math.sin(t * 13.7))); u[10] = e[6] * q + b.bocaC; u[11] = b.dentes ?? Math.round(e[7]); u[19] = b.irisR * (1 + (e[8] - 1) * q); u[40] = e[1] * q; u[35] = estado;
}
