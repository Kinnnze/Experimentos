// A cidade inteira a partir da semente. Só grava dado puro em `w`; o desenho é de src/cena/cidade.
import { VOX, TAU, sorteio, limitar } from '../base.js';
import { criarMundo } from '../mundo.js';
import { SUP, criarEstrutura, solidoEm, superficieEm } from '../voxel.js';
import { predio, casa, torre, galpao, conteiner, nomear, letreiro } from './predios.js';
import * as K from './marcos.js';
import { V, D, T, R, J, C, A, E, F, B } from './pinturas.js';
import { criarNav, mapaOcupado } from './nav.js';
import { NOMES, NOMES_IT, NOMES_EG } from './nomes.js';
import { criarCarro, MODELOS } from './transito.js';
export { criarCarro, passarTransito, sinal, MODELOS } from './transito.js';
export { noPerto, rota, noDe } from './nav.js';
export { NOMES, NOMES_IT, NOMES_EG };
export const NIVEL_AGUA = 0;

// Quanto cada prop aguenta (J), raio, altura e massa.
export const PROPS = {
  arvore: [4500, .35, 6, 700, 1.6], cerejeira: [4000, .35, 5.5, 600, 1.6], pinheiro: [4500, .3, 8, 700, 1.2], cipreste: [3500, .35, 7, 400], palmeira: [4000, .28, 8, 500, 1.4], arbusto: [250, .6, 1.1, 30],
  poste: [3500, .14, 5.5, 150], posteFio: [6000, .2, 9, 700], semaforo: [3200, .14, 5, 160], lanterna: [900, .14, 3.2, 50], banco: [700, .55, .9, 45], hidrante: [1500, .22, .9, 60], correio: [1200, .3, 1.3, 70], maquina: [1800, .5, 1.9, 280],
  telefone: [1500, .5, 2.3, 180], lixeira: [350, .32, 1, 20], cone: [60, .2, .7, 3], placa: [250, .1, 1, 12], relogio: [500, .3, 1, 40], vaso: [200, .35, .9, 25], guardaSol: [150, .1, 2.4, 10], barril: [600, .35, 1, 30], boia: [200, .4, .8, 6], mesa: [200, .45, .8, 18], bicicleta: [250, .4, 1, 14], cavalete: [120, .4, 1, 8], hidraulica: [900, .3, 1.2, 60],
};

export function criarCidade({ semente = 1, lado = 768 } = {}) {
  const w = criarMundo({ semente, lado }), Tn = w.terreno, n = Tn.n, sup = Tn.sup, alt = Tn.alt;
  const pend = [], ruas = [], cruzes = [], lugares = [], planos = [], carros = [], orient = new Uint8Array(lado * lado), fixo = new Uint8Array(n * n);
  w.cidade = { nosInt: [], fiosInt: [], porProp: p => pend.push(p), lugares, ruas, cruzes, orient, nivelAgua: NIVEL_AGUA };
  const ac = (a, b) => a + sorteio(w) * (b - a), ai = (a, b) => a + Math.floor(sorteio(w) * (b - a + 1)), um = l => l[Math.floor(sorteio(w) * l.length)], sim = p => sorteio(w) < p;
  // ---------- relevo ----------
  const G = 17, val = new Float32Array(G * G); for (let i = 0; i < G * G; i++) val[i] = sorteio(w) * 2 - 1;
  const liso = t => t * t * (3 - 2 * t), ruido = (x, z, esc) => { const a = limitar(x / esc, 0, G - 1.001), b = limitar(z / esc, 0, G - 1.001), i = a | 0, j = b | 0, u = liso(a - i), v = liso(b - j), k = j * G + i; return (val[k] * (1 - u) + val[k + 1] * u) * (1 - v) + (val[k + G] * (1 - u) + val[k + G + 1] * u) * v; };
  const morro = (x, z, cx, cz, r, h) => { const d = Math.hypot(x - cx, z - cz) / r; return d >= 1 ? 0 : h * liso(1 - d); };
  // ---------- malha de ruas ----------
  const jx = () => ai(-8, 8), LX = [[40, 49], [204 + jx(), 13], [386 + jx(), 13], [560 + jx(), 13], [719, 728]].map((l, i) => i && i < 4 ? [l[0], l[0] + 13] : l), LZ = [[40, 49], [200 + jx(), 13], [388 + jx(), 13], [560 + jx(), 13], [719, 728]].map((l, i) => i && i < 4 ? [l[0], l[0] + 13] : l);
  const meio = l => (l[0] + l[1]) / 2, trilhoZ = LZ[1][0] - 14, cel = (i, j) => ({ x0: LX[i][1], z0: LZ[j][1], x1: LX[i + 1][0], z1: LZ[j + 1][0] });
  const canalZ = Math.round((LZ[2][1] + LZ[3][0]) / 2) - 6, canalX = LX[3][1] + 34, parque = { x0: LX[3][1], z0: LZ[0][1], x1: LX[4][0], z1: LZ[2][0] }, morroP = [parque.x0 + 88, parque.z0 + 62], lago = [parque.x0 + 74, parque.z1 - 84, 46, 34];
  const base = (x, z) => 2.3 + .8 * ruido(x, z, 96) + (z < 210 ? morro(x, z, 112, 104, 92, 5.5) : 0) + (x > 540 ? morro(x, z, morroP[0], morroP[1], 58, 12) : 0) - (x > 540 && z > 380 ? .5 : 0);
  const pinta = (x0, z0, x1, z1, s, o) => { x0 = Math.max(0, x0 | 0); z0 = Math.max(0, z0 | 0); x1 = Math.min(lado, x1 | 0); z1 = Math.min(lado, z1 | 0); for (let z = z0; z < z1; z++) { sup.fill(s, z * lado + x0, z * lado + x1); if (o !== undefined) orient.fill(o, z * lado + x0, z * lado + x1); } };
  const nivelar = (x0, z0, x1, z1, h) => planos.push([Math.floor(x0), Math.floor(z0), Math.ceil(x1), Math.ceil(z1), h]);
  const rua = (x0, z0, x1, z1, tipo, s = SUP.asfalto, o = {}) => { const ex = x1 - x0 > z1 - z0; ruas.push({ x0, z0, x1, z1, eixo: ex ? 'x' : 'z', tipo, larg: ex ? z1 - z0 : x1 - x0, ...o }); pinta(x0, z0, x1, z1, s, ex ? 0 : 1); if (s === SUP.asfalto && !o.semLinha) { const l = ex ? z1 - z0 : x1 - x0; if (l & 1) { const m = (ex ? z0 : x0) + (l >> 1); ex ? pinta(x0, m, x1, m + 1, SUP.linha, 0) : pinta(m, z0, m + 1, z1, SUP.linha, 1); } } };
  const lugar = (nome, x, z, r = 30, tipo = 'marco') => lugares.push({ nome, x, z, r, tipo });
  // ---------- colocar ----------
  const por = (o, x, z, tipo, info = {}, h, afundar = 1) => { const lx = o.nx * VOX, lz = o.nz * VOX; if (h === undefined) h = base(x + lx / 2, z + lz / 2); if (!info.semNivel) nivelar(x, z, x + lx, z + lz, h); delete info.semNivel; return o.criar(x, z, h, tipo, info, afundar); };
  // Encaixa a prancheta num lote: o ponto local (mu, mv) vai para (u, v) metros da frente esquerda do lote.
  const assentar = (l, o, tipo, info, { u = 0, v = 0, mu = 1, mv = 2, h = l.h } = {}) => { const a = u - mu * VOX, b = v - mv * VOX, LU = o.nu * VOX, LV = o.nv * VOX; let x, z; if (l.g === 0) { x = l.x + a; z = l.z + b; } else if (l.g === 2) { x = l.x + l.l - a - LU; z = l.z + l.p - b - LV; } else if (l.g === 1) { x = l.x + l.p - b - LV; z = l.z + a; } else { x = l.x + b; z = l.z + l.l - a - LU; } return por(o, x, z, tipo, info, h); };
  const doLote = (l, u, v) => l.g === 0 ? [l.x + u, l.z + v] : l.g === 2 ? [l.x + l.l - u, l.z + l.p - v] : l.g === 1 ? [l.x + l.p - v, l.z + u] : [l.x + v, l.z + l.l - u];
  const giroLote = (l, r) => r - l.g * Math.PI / 2; // mesma regra da prancheta: π olha para a rua
  const prop = (tipo, x, z, giro = 0, mais) => pend.push({ tipo, x, z, giro, ...mais });
  const propLote = (l, tipo, u, v, g = 0, mais) => { const [x, z] = doLote(l, u, v); prop(tipo, x, z, giroLote(l, g), mais); };
  const repartir = (L, a, b) => { const k = Math.max(1, Math.round(L / ((a + b) / 2))), r = []; let s = 0; for (let i = 0; i < k; i++) { const e = i === k - 1 ? L : Math.round((i + 1) * L / k + (k > 2 ? ac(-.12, .12) * L / k : 0)); r.push([s, e - s]); s = e; } return r; };
  // Lotes em volta do quarteirão, de frente para a rua. Estreito demais: duas fileiras de costas.
  const BECO = 3, bocas = []; // largura em m; onde cada beco encontra a rua (ali não se estaciona)
  function lotes(q, prof, a, b, f, beco = { sup: SUP.pedra, arco: [D.torii, T.cinza, 0] }) {
    const W = q.x1 - q.x0, H = q.z1 - q.z0, h = q.h; if (W < 9 || H < 9) return;
    if (H < 2 * prof + 8 || W < 2 * prof + 8) {
      if (W >= H) { if (H < 2 * 10) { for (const [s, l] of repartir(W, a, b)) f({ x: q.x0 + s, z: q.z0, l, p: H, g: 0, h, so: 1 }); return; } const p = Math.min(prof, H >> 1); for (const [s, l] of repartir(W, a, b)) f({ x: q.x0 + s, z: q.z0, l, p, g: 0, h }); for (const [s, l] of repartir(W, a, b)) f({ x: q.x0 + s, z: q.z1 - p, l, p, g: 2, h }); }
      else { if (W < 2 * 10) { for (const [s, l] of repartir(H, a, b)) f({ x: q.x0, z: q.z0 + s, l, p: W, g: 3, h, so: 1 }); return; } const p = Math.min(prof, W >> 1); for (const [s, l] of repartir(H, a, b)) f({ x: q.x0, z: q.z0 + s, l, p, g: 3, h }); for (const [s, l] of repartir(H, a, b)) f({ x: q.x1 - p, z: q.z0 + s, l, p, g: 1, h }); }
      return;
    }
    // o pátio do meio sempre tem um beco para a rua (às vezes dois, e aí dá para cortar caminho pelo quarteirão); entre casas com jardim (lote fundo) ele acompanha o morro
    const plano = prof < 20, lado1 = ai(0, 1), dois = W > 40 && sim(.4); for (const g of [0, 2]) {
      const z = g ? q.z1 - prof : q.z0, tem = dois || lado1 === g / 2, c = tem ? prof + ai(0, W - 2 * prof - BECO) : W; for (const [s, l] of repartir(c, a, b)) f({ x: q.x0 + s, z, l, p: prof, g, h, ponta: 1 }); if (!tem) continue;
      for (const [s, l] of repartir(W - c - BECO, a, b)) f({ x: q.x0 + c + BECO + s, z, l, p: prof, g, h, ponta: 1 }); const x = q.x0 + c, o = K.arco(w, g, BECO * 2, plano ? prof * 2 : 4, ...beco.arco); pinta(x, z, x + BECO, z + prof, beco.sup); if (plano) nivelar(x, z, x + BECO, z + prof, h); por(o, x, g ? z + prof - 2 : z, 'portal', { beco: 1 }, plano ? h : undefined); bocas.push([x + BECO / 2, g ? z + prof : z]);
    }
    const v = H - 2 * prof; for (const [s, l] of repartir(v, a, b)) f({ x: q.x0, z: q.z0 + prof + s, l, p: prof, g: 3, h }); for (const [s, l] of repartir(v, a, b)) f({ x: q.x1 - prof, z: q.z0 + prof + s, l, p: prof, g: 1, h });
    return { x0: q.x0 + prof, z0: q.z0 + prof, x1: q.x1 - prof, z1: q.z1 - prof, h };
  }
  function quarteiroes(r, q, f) {
    const W = r.x1 - r.x0, H = r.z1 - r.z0; if (W <= q.max && H <= q.max) { const c = { ...r, h: base((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2) }; pinta(c.x0, c.z0, c.x1, c.z1, q.passeio ?? SUP.calcada); const s = q.s; f({ x0: c.x0 + s, z0: c.z0 + s, x1: c.x1 - s, z1: c.z1 - s, h: c.h }); return; }
    const L = q.larg, corta = (t, a) => { const v = a + (t - a) / 2; const lo = Math.max(q.min, v - (t - a) / 2 + 0), hi = t - q.min - L; return lo >= hi ? Math.round((t - L) / 2) : ai(Math.round(lo + (hi - lo) * .2), Math.round(hi - (hi - lo) * .2)); };
    if (W >= H) { const c = r.x0 + corta(W, 0); quarteiroes({ ...r, x1: c }, q, f); quarteiroes({ ...r, x0: c + L }, q, f); rua(c, r.z0, c + L, r.z1, q.tipo, q.sup, q.o); } else { const c = r.z0 + corta(H, 0); quarteiroes({ ...r, z1: c }, q, f); quarteiroes({ ...r, z0: c + L }, q, f); rua(r.x0, c, r.x1, c + L, q.tipo, q.sup, q.o); }
  }
  let iNome = [0, 0, 0]; const nome = k => { const l = [NOMES, NOMES_IT, NOMES_EG][k], b = [0, NOMES.length, NOMES.length + NOMES_IT.length][k]; return b + (iNome[k]++ * 7 + semente) % l.length; };

  // ---------- chão de base ----------
  pinta(0, 0, lado, lado, SUP.areia); pinta(34, 34, 734, 734, SUP.calcada); pinta(49, 49, 719, 719, SUP.grama);

  // ---------- bairro japonês ----------
  const lojaJp = (l, andares) => {
    const cor = um([R.branco, R.creme, R.ceu, J.creme, J.marrom, C.bege, C.branco, R.menta, R.salmao]), alto = andares || ai(2, 3), p = Math.min(l.p, 13), o = predio(w, l.g, { L: l.l * 2, P: p * 2 - 3, andares: alto, parede: cor, laje: C.claro, piso: C.ladrilho, moldura: um([0, C.branco, A.cinza]), chao: 'loja', toldo: um([F.vermelho, F.azul, F.verde, F.amarelo, F.laranja]), salaTerreo: um(['loja', 'bar', 'loja']), salas: ['sala', 'escritorio', 'quarto', 'cozinha'], lados: l.ponta ? 'ftde' : 'ft', janela: { v: um([V.casa, V.casa, V.papel]), larg: um([3, 4, 6]), esp: 2 }, acesso: sim(.6), ar: 1, sacada: sim(.4) ? 2 : 0, grade: A.cinza, caixaDagua: sim(.25) });
    nomear(o, nome(0), 1 + l.l, 7.2, Math.min(6, l.l * .6), { alt: 1, cor: ai(0, 7), fora: .06 }); if (sim(.45) && alto > 1) { letreiro(o, 2, 8, Math.min(10, alto * 7 - 8), um([A.vermelho, A.azul, A.amarelo, A.verde, A.branco])); }
    assentar(l, o, 'predio', { bairro: 'japao', fechado: 1 }); if (sim(.7)) propLote(l, 'maquina', l.l - 1.2, -.75, Math.PI, { cor: ai(0, 3) }); if (sim(.4)) propLote(l, 'bicicleta', l.l * .7, -.8, 1.2); if (sim(.3)) propLote(l, 'cavalete', 3.4, -1, Math.PI);
  };
  const casaJp = l => {
    if (l.l < 13) { pinta(l.x, l.z, l.x + (l.g & 1 ? l.p : l.l), l.z + (l.g & 1 ? l.l : l.p), SUP.grama); for (let k = 0; k < 3; k++) propLote(l, um(['arvore', 'arbusto', 'cerejeira']), ac(1.5, l.l - 1.5), ac(1.5, l.p - 1.5), ac(0, 6)); return; }
    const garagem = l.l >= 18 && sim(.6), L = limitar(l.l * 2 - (garagem ? 14 : 7), 20, 28), P = limitar(l.p * 2 - 16, 17, 22), o = casa(w, l.g, L, P), rec = Math.min(5, l.p - P * .5 - 2), h = l.h = base(...doLote(l, l.l / 2, l.p / 2));
    const [x0, z0] = [l.x, l.z], X = l.g & 1 ? l.p : l.l, Z = l.g & 1 ? l.l : l.p; pinta(x0, z0, x0 + X, z0 + Z, SUP.grama); nivelar(x0 + 1, z0 + 1, x0 + X - 1, z0 + Z - 1, h);
    const pu = 1.5 + (o.medidas.pU - 1) * .5 + .75, m = K.muro(w, l.l * 2 - 2, l.p * 2 - 2, l.g, um([J.pedra, C.claro, R.branco, D.escura, J.creme]), garagem ? [[Math.round(pu * 2) - 4, Math.round(pu * 2) + 1], [l.l * 2 - 12, l.l * 2 - 4]] : [[Math.round(pu * 2) - 4, Math.round(pu * 2) + 1]], sim(.6) ? um([T.cinza, T.azul, E.folha, E.folha]) : 0);
    assentar(l, m, 'muro', {}, { mu: 0, mv: 0, u: .5, v: .5, h }); assentar(l, o, 'casa', { bairro: 'japao', fechado: 1 }, { u: 1.5, v: rec, h });
    for (let v = 1; v < rec; v++) { const [a, b] = doLote(l, pu, v); sup[(b | 0) * lado + (a | 0)] = SUP.pedra; } if (garagem) { const [a, b] = doLote(l, l.l - 4, 3.6); carros.push([a, b, giroLote(l, sim(.5) ? 0 : Math.PI)]); for (let v = 0; v < 7; v++) for (let u = 2; u < 6; u++) { const [c, d] = doLote(l, l.l - u - .5, v + .5); sup[(d | 0) * lado + (c | 0)] = SUP.calcada; } }
    propLote(l, um(['cerejeira', 'arvore', 'pinheiro', 'arvore']), 2.6, l.p - 2.6, ac(0, 6)); for (let k = 0; k < 4; k++) propLote(l, um(['arbusto', 'arbusto', 'vaso']), 1.6 + k * 1.5, 1.7, ac(0, 6)); if (sim(.5)) propLote(l, 'cerejeira', L * .5 + 3.5, l.p - 3, ac(0, 6)); if (sim(.3)) propLote(l, 'bicicleta', pu + 2.4, 2.2, .4); propLote(l, 'correio', pu + 1.8, -.7, Math.PI, { pequeno: 1 });
  };
  const jp = { larg: 7, min: 40, max: 78, s: 2, tipo: 'rua' };
  const quadraJp = q => { const W = q.x1 - q.x0, H = q.z1 - q.z0, p = Math.min(26, Math.floor(Math.min(W, H) / 2)); if (sim(.12) && W > 26 && H > 26) return pracinha(q); lotes(q, p, 15, 20, l => { sim(.12) ? lojaJp({ ...l, h: base(l.x + 8, l.z + 8) }) : casaJp(l); }); };
  const pracinha = q => { pinta(q.x0, q.z0, q.x1, q.z1, SUP.grama); const cx = (q.x0 + q.x1) >> 1, cz = (q.z0 + q.z1) >> 1; nivelar(q.x0, q.z0, q.x1, q.z1, q.h); pinta(cx - 7, cz - 7, cx + 7, cz + 7, SUP.areia); por(K.escorregador(w), cx - 4, cz - 3, 'brinquedo', {}, q.h); for (let i = 0; i < 14; i++) { const x = ac(q.x0 + 2, q.x1 - 2), z = ac(q.z0 + 2, q.z1 - 2); if (Math.abs(x - cx) > 8 || Math.abs(z - cz) > 8) prop(um(['cerejeira', 'arvore', 'arbusto']), x, z, ac(0, 6)); } for (const s of [-1, 1]) { prop('banco', cx + s * 6, cz + 4, s > 0 ? -Math.PI / 2 : Math.PI / 2); prop('poste', cx + s * 7.5, cz - 7.5, s > 0 ? -Math.PI / 4 : Math.PI / 4); } lugar('Pracinha', cx, cz, 18, 'praca'); };
  quarteiroes(cel(0, 0), jp, quadraJp); lugar('Alto das Cerejeiras', 112, 104, 60, 'bairro');
  { const c = cel(1, 0); c.z1 = trilhoZ - 2; const e = { x0: c.x0, z0: c.z0, x1: c.x1, z1: c.z0 + 62, h: base((c.x0 + c.x1) / 2, c.z0 + 31) }; pinta(e.x0, e.z0, e.x1, e.z1, SUP.calcada); rua(c.x0, e.z1, c.x1, e.z1 + 7, 'rua'); // escola
    nivelar(e.x0 + 1, e.z0 + 1, e.x1 - 1, e.z1 - 1, e.h); pinta(e.x0 + 2, e.z0 + 2, e.x1 - 2, e.z1 - 2, SUP.areia); const L = 107, x = (e.x0 + e.x1) / 2 - L / 4, o = K.escola(w, 2); o.prop('relogio', 54, 26, .9, Math.PI, { larg: 3 }); por(o, x, e.z0 + 5, 'predio', { bairro: 'japao', fechado: 1, marco: 'escola' }, e.h); const l = { x: e.x0, z: e.z0, l: e.x1 - e.x0, p: 62, g: 2, h: e.h }, m = K.muro(w, (l.l - 4) * 2, 116, 2, J.creme, [[(l.l - 4) - 6, (l.l - 4) + 6], [8, 14]], E.folha); por(m, e.x0 + 2, e.z0 + 2, 'muro', {}, e.h);
    for (let i = 0; i < 12; i++) prop('cerejeira', e.x0 + 6 + i * (l.l - 12) / 11, e.z1 - 6.5, i); for (const s of [0, 1]) prop('cerejeira', e.x0 + 8 + s * (l.l - 16), e.z0 + 34, s); lugar('Escola Colina', (e.x0 + e.x1) / 2, e.z0 + 36, 40);
    quarteiroes({ ...c, z0: e.z1 + 7 }, jp, quadraJp); }
  { const c = cel(2, 0); c.z1 = trilhoZ - 2; const zE = c.z1 - 17; const h = base((c.x0 + c.x1) / 2, zE); pinta(c.x0, zE - 16, c.x1, c.z1, SUP.praca); rua(c.x0, zE - 23, c.x1, zE - 16, 'rua'); // estação, com praça na frente; os trilhos passam atrás
    const o = K.estacao(w, 0); nomear(o, NOMES.length + NOMES_IT.length + NOMES_EG.length, 38, 9.4, 7, { alt: 1.1, fora: 1 }); o.prop('relogio', 38, 19, .88, Math.PI, { larg: 2.6 }); const ex = Math.round((c.x0 + c.x1) / 2 - 19); por(o, ex, zE + 1, 'predio', { bairro: 'japao', marco: 'estacao', fechado: 1 }, h); nivelar(c.x0 + 2, zE - 14, c.x1 - 2, c.z1, h);
    for (const s of [0, 1, 2, 3, 4, 5]) { const x = c.x0 + 9 + s * (c.x1 - c.x0 - 18) / 5; prop('arvore', x, zE - 12, s); prop('banco', x + 4, zE - 12, 0); prop('poste', x + 8, zE - 13, Math.PI); } for (let i = 0; i < 3; i++) { prop('telefone', ex - 5 - i * 1.6, zE + 5, Math.PI); prop('maquina', ex + 42 + i * 1.5, zE + 6, Math.PI, { cor: i }); }
    lugar('Estação Norte', ex + 19, zE - 6, 30); quarteiroes({ ...c, z1: zE - 23 }, { ...jp, larg: 5, min: 30, max: 60, s: 2 }, q => { const m = lotes(q, 13, 9, 13, l => lojaJp(l, ai(2, 4))); if (m) { pinta(m.x0, m.z0, m.x1, m.z1, SUP.pedra); nivelar(m.x0, m.z0, m.x1, m.z1, m.h); } }); lugar('Rua das Lojas', (c.x0 + c.x1) / 2, c.z0 + 40, 40, 'bairro'); }
  { const c = cel(0, 1), h = base(c.x0 + 40, c.z0 + 32), t = { x0: c.x0, z0: c.z0, x1: c.x0 + 74, z1: c.z0 + 64 }; pinta(t.x0, t.z0, t.x1, t.z1, SUP.grama); nivelar(t.x0 + 2, t.z0 + 2, t.x1 - 2, t.z1 - 2, h); rua(t.x1, t.z0, t.x1 + 7, t.z1, 'rua'); rua(c.x0, t.z1, c.x1, t.z1 + 7, 'rua'); // templo
    const cx = t.x0 + 38; pinta(cx - 2, t.z0, cx + 2, t.z0 + 36, SUP.pedra); por(K.templo(w, 0), cx - 7, t.z0 + 32, 'predio', { bairro: 'japao', marco: 'templo' }, h); por(K.torii(w, 0), cx - 4, t.z0 + 5, 'portal', {}, h); por(K.torii(w, 0, 14), cx - 3.5, t.z0 + 17, 'portal', {}, h);
    for (let i = 0; i < 26; i++) { const x = ac(t.x0 + 3, t.x1 - 3), z = ac(t.z0 + 3, t.z1 - 3); if (Math.abs(x - cx) > 6 + (z > t.z0 + 28 ? 7 : 0)) prop(um(['pinheiro', 'pinheiro', 'cerejeira', 'arbusto']), x, z, i); } for (let i = 0; i < 4; i++) for (const s of [-1, 1]) prop('lanterna', cx + s * 3.2, t.z0 + 9 + i * 7, 0); lugar('Templo do Cedro', cx, t.z0 + 26, 32);
    quarteiroes({ ...c, x0: t.x1 + 7, z1: t.z1 }, jp, quadraJp); quarteiroes({ ...c, z0: t.z1 + 7 }, jp, quadraJp); lugar('Bairro Morio', (c.x0 + c.x1) / 2, c.z1 - 50, 60, 'bairro'); }

  // ---------- centro moderno ----------
  const arranha = (l, k = {}) => {
    const s = Math.min(l.l, l.p), menor = Math.max(15, s - 3), Lm = Math.min(l.l - 3, 30), Pm = Math.min(l.p - 3, 30); if (s < 21) return lojaTorre(l); void menor;
    const tipo = k.tipo || um(['cortina', 'cortina', 'faixa', 'painel', 'painel']), N = k.N || Math.round(8 + sorteio(w) ** 1.6 * 16), L = Math.floor(Lm) * 2, P = Math.floor(Pm) * 2, o = torre(w, l.g, { L, P, andares: N, tipo, vidro: um([V.azul, V.azul, V.verde, V.bronze, V.claraboia]), cor: um([C.branco, C.claro, C.bege, C.azulado, C.grafite, C.menta, C.coral, J.creme]), recuo: L > 46 && P > 46 && N > 13 && sim(.6) ? ai(6, N - 5) : 0, telao: k.telao, telaoLado: k.telaoLado, antena: N > 17, cinta: sim(.35) ? ai(3, 6) : 0, corCinta: um([C.branco, A.vermelho, C.grafite]) });
    nomear(o, nome(0), 2 + L / 2, 7.4, 6, { alt: 1.2, cor: ai(0, 7), fora: 1.02 }); pinta(l.x, l.z, l.x + (l.g & 1 ? l.p : l.l), l.z + (l.g & 1 ? l.l : l.p), SUP.praca); assentar(l, o, 'predio', { bairro: 'centro', fechado: 1, andares: N }, { mu: 2, mv: 2, u: (l.l - L / 2) / 2, v: 1.5 });
    for (const u of [2, l.l - 2]) propLote(l, 'arvore', u, .6, 0, { cova: 1 }); return o;
  };
  const lojaTorre = l => { // prédio estreito de bares e lojas, cheio de letreiro
    const N = ai(4, 8), p = Math.min(l.p, 15), o = predio(w, l.g, { L: l.l * 2, P: p * 2 - 3, andares: N, parede: um([C.branco, C.bege, C.grafite, J.marrom, J.branco, C.coral, C.azulado, R.cinza]), laje: C.medio, piso: C.ladrilho, chao: 'loja', toldo: sim(.5) ? um([F.vermelho, F.preto, F.azul]) : 0, janela: { v: um([V.casa, V.azul, V.claraboia]), larg: um([4, 6, 8]), esp: 1, y0: 2 }, salas: ['bar', 'escritorio', 'loja', 'sala'], salaTerreo: 'loja', acesso: 1, ar: 2, lados: l.ponta ? 'ftde' : 'ft', caixaDagua: sim(.4) });
    const c = [A.vermelho, A.azul, A.amarelo, A.verde, A.laranja, A.branco, A.preto]; letreiro(o, 2, 8, N * 7 - 12, um(c)); if (sim(.6)) letreiro(o, l.l * 2 - 1, 8, ai(10, N * 7 - 10), um(c)); nomear(o, nome(0), 1 + l.l, 7.2, Math.min(5, l.l * .6), { alt: 1, cor: ai(0, 7), fora: .06 }); for (let f = 1; f < Math.min(N, 6); f++) o.prop('placa', 2.5, f * 7 + 3.5, -.12, Math.PI, { texto: nome(0), larg: 1.6, alt: .5, cor: ai(0, 7), preso: 1 });
    assentar(l, o, 'predio', { bairro: 'centro', fechado: 1, andares: N }); if (sim(.5)) propLote(l, 'maquina', l.l - 1, -.8, Math.PI, { cor: ai(0, 3) }); if (sim(.4)) propLote(l, 'lixeira', 1, -.8);
  };
  const sh = { larg: 9, min: 44, max: 84, s: 3, tipo: 'rua' };
  const quadraSh = (q, k) => { const W = q.x1 - q.x0, H = q.z1 - q.z0; nivelar(q.x0, q.z0, q.x1, q.z1, q.h); pinta(q.x0, q.z0, q.x1, q.z1, SUP.praca); const alto = k || sim(.62);
    if (alto) { const nx = W > 58 ? 2 : 1, nz = H > 58 ? 2 : 1, a = W / nx, b = H / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = Math.round(q.x0 + i * a), z = Math.round(q.z0 + j * b), X = Math.round(a), Z = Math.round(b), g = nz > 1 ? (j ? 2 : 0) : nx > 1 ? (i ? 1 : 3) : ai(0, 3); arranha({ x, z, l: g & 1 ? Z : X, p: g & 1 ? X : Z, g, h: q.h }, k?.(i, j, nx, nz)); } }
    else { const m = lotes(q, 15, 9, 13, lojaTorre, { sup: SUP.praca, arco: [C.grafite, um([A.vermelho, A.amarelo, A.azul]), 0] }); if (m) { pinta(m.x0, m.z0, m.x1, m.z1, SUP.praca); for (let i = 0; i < 4; i++) prop(um(['arvore', 'lixeira', 'bicicleta']), ac(m.x0 + 2, m.x1 - 2), ac(m.z0 + 2, m.z1 - 2), i); } } };
  // as quatro esquinas do cruzamento grande
  const cruzX = meio(LX[2]), cruzZ = meio(LZ[1]);
  { const a = cel(1, 1), b = cel(2, 1), t = 62; for (const [c, dir] of [[a, 1], [b, 0]]) { const e = dir ? { x0: c.x1 - t, z0: c.z0, x1: c.x1, z1: c.z0 + t } : { x0: c.x0, z0: c.z0, x1: c.x0 + t, z1: c.z0 + t }; e.h = base(cruzX, cruzZ + 20); pinta(e.x0, e.z0, e.x1, e.z1, SUP.praca); nivelar(e.x0 + 1, e.z0 + 1, e.x1 - 1, e.z1 - 1, e.h);
      rua(c.x0, e.z1, c.x1, e.z1 + 9, 'rua'); dir ? rua(e.x0 - 9, c.z0, e.x0, e.z1, 'rua') : rua(e.x1, c.z0, e.x1 + 9, e.z1, 'rua');
      const X = dir ? e.x1 - 34 : e.x0 + 3; arranha({ x: X, z: e.z0 + 9, l: 31, p: 31, g: 0, h: e.h }, { N: dir ? 16 : 12, tipo: dir ? 'cortina' : 'faixa', telao: dir ? V.telaoA : V.telaoB, telaoLado: dir ? -1 : 1 }); arranha({ x: dir ? e.x0 + 2 : e.x1 - 26, z: e.z0 + 9, l: 24, p: 30, g: 0, h: e.h }, { N: dir ? 9 : 19, telao: dir ? V.telaoB : V.telaoA });
      lotes({ x0: e.x0 + 2, z0: e.z1 - 18, x1: e.x1 - 2, z1: e.z1 - 3, h: e.h }, 15, 9, 13, l => lojaTorre({ ...l, g: 2 }));
      quarteiroes(dir ? { ...c, x1: e.x0 - 9, z1: e.z1 } : { ...c, x0: e.x1 + 9, z1: e.z1 }, sh, q => quadraSh(q)); quarteiroes({ ...c, z0: e.z1 + 9 }, sh, q => quadraSh(q)); } lugar('Cruzamento Central', cruzX, cruzZ, 26); lugar('Torres do Centro', (a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, 60, 'bairro'); }
  quarteiroes(cel(1, 2), { ...sh, larg: 8, min: 36, max: 70 }, q => quadraSh(q)); { const c = cel(1, 2); lugar('Beco dos Letreiros', (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, 60, 'bairro'); }

  // ---------- centro italiano ----------
  const predioIt = l => {
    const N = ai(2, 5), p = l.p, cor = um([R.creme, R.rosa, R.ocre, R.salmao, R.amarelo, R.barro, R.menta, R.branco]), chao = um(['loja', 'loja', 'arcos', 'porta', 'porta']), terraco = sim(.3);
    const o = predio(w, l.g, { L: l.l * 2, P: p * 2 - 1, andares: N, parede: cor, terreo: sim(.4) ? B.travertino : 0, laje: C.bege, piso: um([D.piso, D.pisoEscuro, B.xadrez]), moldura: B.branco, cintas: sim(.3), janela: { v: V.veneziana, larg: 3, esp: um([3, 4]), y0: 2, y1: 6 }, lados: l.ponta ? 'ftde' : 'ft', chao, toldo: chao === 'loja' ? um([F.vermelho, F.verde, F.azul, F.amarelo]) : 0, telha: terraco ? 0 : T.terracota, forma: 'u', razao: 3, geminado: 1, sacada: sim(.6) ? ai(2, 3) : 0, acesso: terraco, salas: ['sala', 'quarto', 'cozinha', 'quarto'], salaTerreo: chao === 'loja' ? um(['bar', 'loja']) : undefined, sala: R.creme });
    if (chao === 'loja') { nomear(o, nome(1), 1 + l.l, 7.2, Math.min(4.5, l.l * .5), { alt: .8, cor: 8 + ai(0, 3), fora: .56 }); if (sim(.6)) for (const s of [-1, 1]) { propLote(l, 'mesa', l.l / 2 + s * 1.6 + 1.5, -1.1); } }
    else if (sim(.7)) for (const s of [0, l.l - 1]) propLote(l, 'vaso', s + .5, -.5, 0, { flor: 1 });
    assentar(l, o, 'predio', { bairro: 'italia', fechado: 1, andares: N });
  };
  const it = { larg: 5, min: 34, max: 60, s: 2, tipo: 'viela', sup: SUP.pedra, passeio: SUP.pedra, o: { semLinha: 1 } };
  const quadraIt = q => { nivelar(q.x0 - 1, q.z0 - 1, q.x1 + 1, q.z1 + 1, q.h); const m = lotes(q, 12, 10, 14, predioIt, { sup: SUP.pedra, arco: [J.pedra, T.terracota, 1] }); if (m) { pinta(m.x0, m.z0, m.x1, m.z1, SUP.praca); const cx = (m.x0 + m.x1) / 2, cz = (m.z0 + m.z1) / 2; if (m.x1 - m.x0 > 6 && m.z1 - m.z0 > 6) { pinta(cx - 2, cz - 2, cx + 2, cz + 2, SUP.grama); prop('arvore', cx, cz); for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) prop('vaso', cx + a * 3, cz + b * 3, 0, { flor: 1 }); } } };
  { const c = cel(2, 2), P = 62, x0 = Math.round((c.x0 + c.x1) / 2 - 38), z0 = c.z0 + 34, pr = { x0, z0, x1: x0 + 76, z1: z0 + P }, h = base(x0 + 38, z0 + 30); // praça com igreja e fonte
    for (const r of [{ ...c, z1: z0 - 5 }, { ...c, z0: pr.z1 + 5 }, { ...c, z0, z1: pr.z1, x1: x0 - 5 }, { ...c, z0, z1: pr.z1, x0: pr.x1 + 5 }]) if (r.x1 - r.x0 > 14 && r.z1 - r.z0 > 14) quarteiroes(r, it, quadraIt);
    rua(c.x0, z0 - 5, c.x1, z0, 'viela', SUP.pedra, { semLinha: 1 }); rua(c.x0, pr.z1, c.x1, pr.z1 + 5, 'viela', SUP.pedra, { semLinha: 1 }); rua(x0 - 5, z0, x0, pr.z1, 'viela', SUP.pedra, { semLinha: 1 }); rua(pr.x1, z0, pr.x1 + 5, pr.z1, 'viela', SUP.pedra, { semLinha: 1 });
    pinta(pr.x0, pr.z0, pr.x1, pr.z1, SUP.praca); nivelar(pr.x0 - 4, pr.z0 - 4, pr.x1 + 4, pr.z1 + 4, h); por(K.igreja(w, 3), x0 + 44, z0 + 21, 'predio', { bairro: 'italia', marco: 'igreja', fechado: 1 }, h); por(K.fonte(w), x0 + 17, z0 + 26, 'fonte', {}, h);
    for (let i = 0; i < 6; i++) { prop('banco', x0 + 8 + i * 6, z0 + 5, 0); prop('cipreste', x0 + 5 + i * 6, z0 + 4, 0); prop('banco', x0 + 8 + i * 6, pr.z1 - 5, Math.PI); prop('cipreste', x0 + 5 + i * 6, pr.z1 - 4, 0); } for (const [a, b] of [[12, 16], [12, 46], [36, 16], [36, 46]]) prop('lanterna', x0 + a, z0 + b, 0, { dupla: 1 }); for (let i = 0; i < 8; i++) prop('mesa', x0 + 5 + (i & 1) * 3.4, z0 + 14 + i * 4.4, 0, { sol: 1 });
    lugar('Praça do Sino', x0 + 27, z0 + 31, 36); lugar('Torre do Sino', x0 + 58, z0 + 46, 14); }
  { const c = cel(3, 2), a = canalZ, b = canalZ + 12, h = 1.7; // canal
    const fx = [c.x0 + 44, c.x0 + 84, c.x0 + 122].map(x => x + ai(-5, 5)); rua(c.x0, a - 5, c.x1, a, 'viela', SUP.pedra, { semLinha: 1 }); rua(c.x0, b, c.x1, b + 5, 'viela', SUP.pedra, { semLinha: 1 });
    pinta(c.x0, a, canalX, b, SUP.praca); nivelar(c.x0 + 1, a - 6, 740, b + 6, h); const partes = [c.x0, ...fx, c.x1]; for (let i = 0; i < 4; i++) for (const [z0, z1] of [[c.z0, a - 5], [b + 5, c.z1]]) { const r = { x0: partes[i] + (i ? 5 : 0), x1: partes[i + 1], z0, z1 }; if (i < 3) rua(r.x1, z0, r.x1 + 5, z1, 'viela', SUP.pedra, { semLinha: 1 }); quarteiroes(r, it, quadraIt); }
    w.cidade.canal = { x0: canalX, x1: lado, z0: a, z1: b }; pinta(canalX, a, lado, b, SUP.agua); planos.push([canalX + 1, a + 1, lado, b - 1, -.75, 1]); for (const x of [canalX + 8, c.x1 - 9]) for (const s of [0, 1]) w.cidade.rampas = [...(w.cidade.rampas || []), [x, s ? b - 5 : a, 3, s]];
    for (const x of fx) { const o = K.ponte(w, 0, 10, 32, 3, J.pedra, B.branco); por(o, x, a - 2, 'ponte', { semNivel: 1 }, h); } { const o = K.ponte(w, 0, 26, 28, 0, C.claro, C.branco); por(o, LX[4][0] - 2, a - 1, 'ponte', { semNivel: 1 }, h - .02); }
    for (let x = canalX + 4; x < c.x1 - 3; x += 11) for (const z of [a - .8, b + .8]) prop('lanterna', x, z, 0); for (let k = 0; k < 4; k++) { const z = k & 1 ? a + 2.5 : b - 5, x = canalX + 14 + k * 24; por(gondola(w), x, z, 'barco', { semNivel: 1 }, -.75, 0); } prop('banco', canalX - 4, a + 6, Math.PI / 2); prop('arvore', c.x0 + 12, a + 6); prop('arvore', c.x0 + 24, a + 6); lugar('Canal das Luzes', (canalX + c.x1) / 2, a + 6, 40); }
  { quarteiroes(cel(3, 3), it, quadraIt); const c = cel(3, 3); lugar('Vila Vento', (c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, 60, 'bairro'); }
  function gondola() { const o = K.muro(w, 14, 5, 0, D.escura, []); o.cx(0, 0, 0, 14, 4, 5, 0); o.cx(1, 0, 1, 13, 2, 4, D.mel); for (const v of [0, 4]) o.cx(2, 0, v, 12, 3, v + 1, A.preto); for (const u of [1, 12]) o.cx(u, 0, 1, u + 1, 3, 4, A.preto); o.cx(0, 1, 2, 1, 4, 3, A.preto); o.cx(1, 3, 2, 2, 4, 3, A.preto); o.cx(13, 1, 2, 14, 4, 3, B.dourado); o.cx(4, 2, 1, 5, 3, 4, F.sofaVermelho); o.cx(9, 2, 1, 10, 3, 4, F.sofaVermelho); return o; }

  // ---------- Cairo ----------
  const casaEg = l => {
    if (l.l < 7) return; const N = ai(1, 4), p = l.p, cor = um([R.adobe, R.adobeClaro, R.adobeRosa, R.ocre, R.adobe]), chao = um(['loja', 'porta', 'porta', 'arcos']);
    const o = predio(w, l.g, { L: l.l * 2, P: p * 2 - 1, andares: N, parede: cor, laje: R.adobeClaro, piso: um([C.ladrilho, D.pisoEscuro, B.travertino]), janela: { v: V.trelica, larg: 3, esp: um([4, 5]), y0: 3, y1: 6 }, lados: l.ponta ? 'ftde' : 'ft', chao: chao === 'loja' ? 'arcos' : chao, toldo: sim(.4) ? um([F.vermelho, F.laranja, F.roxo, F.amarelo]) : 0, sacada: sim(.4) ? 2 : 0, grade: D.escura, acesso: 1, salas: ['bazar', 'sala', 'quarto', 'bazar'], sala: R.adobeClaro, degrau: R.adobeClaro, parapeito: cor });
    if (chao === 'loja') nomear(o, nome(2), 1 + l.l, 7.6, 3.4, { alt: .8, cor: 12 + ai(0, 3), fora: .04 }); assentar(l, o, 'predio', { bairro: 'cairo', fechado: 1, andares: N }); if (sim(.5)) propLote(l, um(['barril', 'vaso', 'vaso']), l.l - 1, -.55);
  };
  const eg = { larg: 5, min: 30, max: 52, s: 1, tipo: 'viela', sup: SUP.areia, passeio: SUP.areia, o: { semLinha: 1 } };
  const quadraEg = q => { nivelar(q.x0 - 1, q.z0 - 1, q.x1 + 1, q.z1 + 1, q.h); const m = lotes(q, 11, 8, 13, casaEg, { sup: SUP.terra, arco: [R.adobe, R.adobeClaro, 1] }); if (m && m.x1 - m.x0 > 5 && m.z1 - m.z0 > 5) { pinta(m.x0, m.z0, m.x1, m.z1, SUP.terra); prop('palmeira', (m.x0 + m.x1) / 2, (m.z0 + m.z1) / 2, ac(0, 6)); prop('barril', m.x0 + 1, m.z0 + 1); prop('barril', m.x0 + 2, m.z0 + 1.2); } };
  { const c = cel(0, 2), bz = { x0: c.x0, x1: c.x1, z0: Math.round((c.z0 + c.z1) / 2) - 9 }; bz.z1 = bz.z0 + 18; const h = base((c.x0 + c.x1) / 2, bz.z0 + 9); // bazar numa rua larga
    quarteiroes({ ...c, z1: bz.z0 }, eg, quadraEg); quarteiroes({ ...c, z0: bz.z1 }, eg, quadraEg); rua(bz.x0, bz.z0, bz.x1, bz.z1, 'viela', SUP.areia, { semLinha: 1, bazar: 1 }); nivelar(bz.x0 + 3, bz.z0, bz.x1 - 3, bz.z1, h);
    for (let x = bz.x0 + 8, i = 0; x < bz.x1 - 9; x += 6.5, i++) for (const s of [0, 1]) if (sim(.88)) { const X = Math.round(x * 2) / 2; por(K.banca(w, s ? 0 : 2, um([F.vermelho, F.azul, F.laranja, F.roxo, F.amarelo, F.branco])), X, bz.z0 + (s ? 11.5 : 3.5), 'banca', {}, h); if (sim(.5)) prop(um(['barril', 'vaso']), X + 5, bz.z0 + (s ? 13 : 5), 0); } lugar('Bazar do Deserto', (bz.x0 + bz.x1) / 2, bz.z0 + 9, 50); const o = K.minarete(w); por(o, bz.x1 - 9, bz.z0 + 6, 'predio', { bairro: 'cairo', marco: 'minarete' }, h); }
  { const c = cel(0, 3), m = { x0: c.x0 + 6, z0: c.z0 + 6, x1: c.x0 + 84, z1: c.z0 + 86 }, h = base(m.x0 + 39, m.z0 + 40); // a mansão com pátio murado
    pinta(c.x0, c.z0, m.x1 + 6, m.z1 + 6, SUP.areia); rua(m.x1 + 1, c.z0, m.x1 + 6, c.z1, 'viela', SUP.areia, { semLinha: 1 }); rua(c.x0, m.z1 + 1, m.x1 + 1, m.z1 + 6, 'viela', SUP.areia, { semLinha: 1 }); nivelar(m.x0 - 2, m.z0 - 2, m.x1 + 2, m.z1 + 2, h); pinta(m.x0, m.z0, m.x1, m.z1, SUP.pedra); pinta(m.x0 + 5, m.z0 + 5, m.x0 + 32, m.z0 + 40, SUP.grama); pinta(m.x0 + 46, m.z0 + 5, m.x1 - 5, m.z0 + 40, SUP.grama);
    por(K.mansao(w, 0), m.x0 + 20, m.z0 + 46, 'predio', { bairro: 'cairo', marco: 'mansao', fechado: 1 }, h); const mu = K.muro(w, 156, 160, 0, R.ocre, [[72, 84]], R.adobeClaro); por(mu, m.x0, m.z0, 'muro', {}, h); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) prop(i & 1 ? 'cipreste' : 'palmeira', m.x0 + 39 + s * 8, m.z0 + 5 + i * 7, i); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) prop('lanterna', m.x0 + 39 + s * 4.4, m.z0 + 8 + i * 12, 0); for (let i = 0; i < 14; i++) prop('arbusto', ac(m.x0 + 6, m.x0 + 29), ac(m.z0 + 6, m.z0 + 38), i);
    lugar('Mansão do Cairo', m.x0 + 39, m.z0 + 40, 44); quarteiroes({ ...c, x0: m.x1 + 6 }, eg, quadraEg); quarteiroes({ ...c, x1: m.x1 + 1, z0: m.z1 + 6 }, eg, quadraEg); }

  // ---------- porto ----------
  { const a = cel(1, 3), b = cel(2, 3), h = 1.7; const chapas = [A.chapaAzul, A.chapaVermelha, A.chapaVerde, A.chapa, A.chapaAmarela];
    for (const c of [a, b]) { pinta(c.x0, c.z0, c.x1, 734, SUP.calcada); nivelar(c.x0 + 2, c.z0 + 6, c.x1 - 2, 731, h); }
    ruas.find(r => 0); const g = (x, z, l, p, q) => por(galpao(w, q, l * 2, p * 2, ai(13, 16), um(chapas)), x, z, 'predio', { bairro: 'porto', fechado: 1 }, h);
    for (const c of [a, b]) { const W = c.x1 - c.x0, k = Math.floor((W - 6) / 30), s = (W - 6) / k; rua(c.x0, c.z0 + 52, c.x1, c.z0 + 61, 'rua'); for (let i = 0; i < k; i++) g(Math.round(c.x0 + 4 + i * s), c.z0 + 6, Math.min(25, Math.floor(s) - 5), 38, i & 1 ? 2 : 0);
      for (let x = c.x0 + 8; x < c.x1 - 12; x += 8.5) for (let z = c.z0 + 68; z < c.z1 - 26; z += 6) if (sim(.34)) { const n2 = ai(1, 2), X = Math.round(x * 2) / 2; for (let i = 0; i < n2; i++) { const o = conteiner(w, sim(.5) ? 0 : 2, um([A.chapaAzul, A.chapaVermelha, A.chapaVerde, A.chapaAmarela, A.laranja]), sim(.4)); if (!i) por(o, X, z, 'conteiner', {}, h, 0); else o.criar(X, z, h + i * 2.5, 'conteiner', { empilhado: 1 }, 0); } } }
    for (const [x, q] of [[a.x0 + 46, 0], [b.x0 + 60, 0]]) por(K.guindaste(w, 2), x, 704, 'guindaste', {}, h); const nx0 = a.x0 + 74; planos.push([nx0 - 6, 734, nx0 + 62, 760, -3.5, 2]); por(K.navio(w, 0), nx0, 737, 'navio', { semNivel: 1 }, -3.5, 0); por(K.prancha(w), nx0 + 30, 730, 'ponte', { semNivel: 1 }, h);
    for (let x = a.x0 + 8; x < b.x1 - 6; x += 9) { prop(um(['barril', 'barril', 'cone', 'boia']), x, 729.5, 0); if (sim(.4)) prop('barril', x + 1, 728.8, 0); } for (let x = a.x0 + 14; x < b.x1; x += 26) prop('poste', x, a.z0 + 63, 0); lugar('Porto', (a.x0 + b.x1) / 2, 690, 80, 'bairro'); lugar('Cargueiro', nx0 + 25, 743, 26); }

  // ---------- parque ----------
  { const p = parque, cam = (pts, larg) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n2 = Math.ceil(Math.hypot(c - a, d - b) * 1.5); for (let k = 0; k <= n2; k++) { const x = a + (c - a) * k / n2, z = b + (d - b) * k / n2, r = larg / 2; pinta(Math.round(x - r), Math.round(z - r), Math.round(x + r), Math.round(z + r), SUP.terra); } } };
    pinta(p.x0, p.z0, p.x1, p.z1, SUP.grama); pinta(p.x0, p.z0, p.x0 + 3, p.z1, SUP.calcada); const cx = (p.x0 + p.x1) / 2, [lx, lz, ra, rb] = lago, [mx, mz] = morroP;
    const volta = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * 6.2832; volta.push([lx + Math.cos(t) * (ra + 10), lz + Math.sin(t) * (rb + 10)]); } cam(volta, 3); const esp = []; for (let i = 0; i <= 30; i++) { const t = i / 30, r = 60 * (1 - t) + 7, q = 2 + t * 8; esp.push([mx + Math.cos(q) * r, mz + Math.sin(q) * r]); } cam(esp, 3); cam([[p.x0, lz], [lx - ra - 10, lz]], 4); cam([[cx, p.z1], [cx, lz + rb + 8]], 4); cam([[lx, lz - rb - 10], [cx, 210], esp[0]], 4); cam([[p.x0, 210], [cx, 210], [p.x1, 214]], 4); cam([[p.x0, 100], [mx - 50, 118]], 3);
    por(K.mirante(w), mx - 5, mz - 5, 'predio', { marco: 'mirante' }, base(mx, mz)); pinta(cx - 14, 196, cx + 14, 224, SUP.praca); por(K.coreto(w), cx - 5, 205, 'coreto', {}, base(cx, 210)); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4 + .4; prop('banco', cx + Math.cos(t) * 11, 210 + Math.sin(t) * 11, Math.atan2(-Math.cos(t), -Math.sin(t))); prop('poste', cx + Math.cos(t + .3) * 12.5, 210 + Math.sin(t + .3) * 12.5, Math.atan2(-Math.cos(t), -Math.sin(t))); }
    for (let i = 0; i < 24; i++) { const [x, z] = volta[i], d = Math.atan2(lx - x, lz - z); if (i % 3 === 0) prop('banco', lx + (x - lx) * 1.06, lz + (z - lz) * 1.06, d); prop('cerejeira', lx + (x - lx) * 1.12 + ac(-2, 2), lz + (z - lz) * 1.12 + ac(-2, 2), i); if (i % 4 === 1) prop('poste', lx + (x - lx) * .95, lz + (z - lz) * .95, d + Math.PI); }
    for (let i = 0; i < 330; i++) { const x = ac(p.x0 + 5, p.x1 - 4), z = ac(p.z0 + 4, p.z1 - 4), s = ruido(x * 5, z * 5, 60) + (sorteio(w) - .5); if (s > -.1 && Math.hypot((x - lx) / (ra + 12), (z - lz) / (rb + 12)) > 1) prop(z < 170 ? um(['pinheiro', 'pinheiro', 'arvore', 'arbusto']) : um(['arvore', 'arvore', 'cerejeira', 'arbusto', 'arbusto']), x, z, i); }
    por(K.ponte(w, 1, 6, 40, 3, D.torii, D.torii), lx - 10, lz - 1.5, 'ponte', { semNivel: 1 }, .9); for (const s of [-1, 1]) planos.push([lx + s * 13 - 4, lz - 4, lx + s * 13 + 4, lz + 4, .96, 3]); lugar('Parque do Lago', lx, lz, 60); lugar('Mirante', mx, mz, 26); lugar('Coreto', cx, 210, 16); }

  // ---------- avenidas, trilho, anel ----------
  const cruzar = []; const av = (i, z) => { const l = z ? LZ[i] : LX[i], q = i === 0 || i === 4, fim = z && i === 1 ? LX[3][1] : 728; z ? rua(40, l[0], fim, l[1], 'avenida', SUP.asfalto, { anel: q, i }) : rua(l[0], 40, l[1], 728, 'avenida', SUP.asfalto, { anel: q, i }); };
  for (let i = 0; i < 5; i++) av(i, 0); for (let i = 0; i < 5; i++) av(i, 1); // o canal passa por baixo da ponte do anel
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { if (i === 4 && j === 1) continue; const [x0, x1] = LX[i], [z0, z1] = LZ[j]; pinta(x0, z0, x1, z1, SUP.asfalto); const canto = (i === 0 || i === 4) && (j === 0 || j === 4); cruzes.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, i, j, sinal: !canto && i > 0 && i < 4 && j > 0 && j < 4 }); if (!canto) cruzar.push([x0, z0, x1, z1, i, j]); }
  for (const [x0, z0, x1, z1, i, j] of cruzar) { if (j > 0) pinta(x0, z0 - 4, x1, z0 - 1, SUP.faixa, 1); if (j < 4) pinta(x0, z1 + 1, x1, z1 + 4, SUP.faixa, 1); if (i > 0) pinta(x0 - 4, z0, x0 - 1, z1, SUP.faixa, 0); if (i < 4 && !(j === 1 && i === 3)) pinta(x1 + 1, z0, x1 + 4, z1, SUP.faixa, 0); }
  { const x0 = LX[2][0], z0 = LZ[1][0]; for (let k = 0; k < 13; k++) for (let e = -1; e <= 1; e++) { for (const a of [k, 12 - k]) { const x = x0 + k, z = z0 + a + e; if (z >= z0 && z < z0 + 13) { sup[z * lado + x] = SUP.faixa; orient[z * lado + x] = a === k ? 2 : 3; } } } } // faixa em X do cruzamento grande
  for (const r of ruas) if (r.tipo === 'rua') { if (r.eixo === 'x') { pinta(r.x0 + 1, r.z0, r.x0 + 4, r.z1, SUP.faixa, 0); pinta(r.x1 - 4, r.z0, r.x1 - 1, r.z1, SUP.faixa, 0); } else { pinta(r.x0, r.z0 + 1, r.x1, r.z0 + 4, SUP.faixa, 1); pinta(r.x0, r.z1 - 4, r.x1, r.z1 - 1, SUP.faixa, 1); } }
  { const z = trilhoZ, xf = LX[3][0] - 2; for (let x = 50; x < xf; x++) for (let k = 0; k < 13; k++) { const i = (z + k) * lado + x, cruza = LX.some(l => x >= l[0] - 1 && x < l[1] + 1); if (!cruza) sup[i] = SUP.terra; if (k >= 2 && k < 5 || k >= 8 && k < 11) { sup[i] = SUP.trilho; orient[i] = k < 5 ? k - 2 : k - 8; } } w.cidade.trilhos = [[50, xf, z + 3.5], [50, xf, z + 9.5]];
    const c = cel(2, 0), h = base((c.x0 + c.x1) / 2, z + 6); nivelar(c.x0 + 6, z - 1, c.x1 - 8, z + 13, h); por(K.plataforma(w, 110), c.x0 + 22, z - 3, 'plataforma', {}, h); for (let i = 0; i < 4; i++) por(K.vagao(w, A.verde), c.x0 + 14 + i * 18.5, z + 8, 'vagao', {}, h, 0);
    const d = cel(1, 0), h2 = base((d.x0 + d.x1) / 2, z + 6); nivelar(d.x0 + 6, z, d.x1 - 6, z + 13, h2); for (let i = 0; i < 3; i++) por(K.vagao(w, A.laranja), d.x0 + 40 + i * 18.5, z + 2, 'vagao', {}, h2, 0); for (let x = 60; x < xf - 10; x += 34) if (!LX.some(l => x > l[0] - 5 && x < l[1] + 5)) prop('posteFio', x, z + 6.5, 0, { linha: 'trem' }); }
  { const z = meio(LZ[2]), H = 13, xm = LX[2][0] + 6.5, h0 = (base(xm, z) + 2.5) / 2 + .2, x0 = xm - 80, x1 = xm + 80; nivelar(x0 - 28, z - 6, x1 + 28, z + 6, h0); for (let i = 0; i < 8; i++) por(K.viaduto(w, 40, 20, H, 0), x0 + i * 20, z - 5, 'viaduto', {}, h0); por(K.viaduto(w, 56, 20, H, -1), x0 - 28, z - 5, 'viaduto', {}, h0); por(K.viaduto(w, 56, 20, H, 1), x1, z - 5, 'viaduto', {}, h0); w.cidade.viaduto = { x0: x0 - 28, x1: x1 + 28, z, y: h0 + H * VOX + .1 }; lugar('Viaduto', xm + 40, z, 40); }
  { const x = 700, z = 18; void x; planos.push([700, 738, 714, 752, 1.4, 4]); por(K.farol(w), 701.5, 739.5, 'predio', { marco: 'farol' }, 1.4); pinta(700, 734, 714, 752, SUP.pedra); lugar('Farol', 707, 745, 16); void z; for (let i = 0; i < 5; i++) { const o = K.ponte(w, 1, 6, 20, 0, D.caixote, 0); void o; } }

  // ---------- alturas ----------
  const costa = (x, z) => { const s = z > 730 && x > LX[1][0] && x < LX[3][1] ? 1 : 0, b = Math.min(x, z, lado - x, lado - z) + (s ? 0 : ruido(x * 3, z * 3, 160) * 5); return s ? -3.4 : b > 32 ? 9 : b > 12 ? -1.4 + (b - 12) / 20 * 3.6 : -1.4 - (12 - b) * .16; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let h = base(i, j); if (i < 34 || j < 34 || i > lado - 34 || j > lado - 34) { h = Math.min(h, costa(i, j)); fixo[j * n + i] = 1; } alt[j * n + i] = h; }
  for (const [x0, z0, x1, z1, h, k] of planos) { for (let j = Math.max(0, z0); j <= Math.min(lado, z1); j++) for (let i = Math.max(0, x0); i <= Math.min(lado, x1); i++) { const q = j * n + i; if (k === 3 && alt[q] < h - 9) continue; alt[q] = h; fixo[q] = 1; } }
  { const [lx, lz, ra, rb] = lago; for (let j = Math.floor(lz - rb - 9); j < lz + rb + 9; j++) for (let i = Math.floor(lx - ra - 9); i < lx + ra + 9; i++) { const d = Math.hypot((i - lx) / ra, (j - lz) / rb) + ruido(i * 6, j * 6, 90) * .05, q = j * n + i, ilha = Math.min(Math.hypot(i - lx + 13, j - lz), Math.hypot(i - lx - 13, j - lz)); if (d < 1.22) { const f = d < 1 ? -.75 : -.75 + (d - 1) / .22 * 2.7, g = ilha < 6 ? .96 : ilha < 9 ? .96 - (ilha - 6) * .6 : -9; const v = Math.max(d < 1 ? f : Math.min(alt[q], f), g); alt[q] = v; fixo[q] = 1; if (i < lado && j < lado) sup[j * lado + i] = v > .9 ? SUP.grama : v > 0 ? SUP.areia : SUP.agua; } } }
  for (const [x, z, l, s] of w.cidade.rampas || []) for (let i = 0; i <= l; i++) for (let j = 0; j <= 5; j++) alt[(z + j) * n + Math.round(x) + i] = 1.7 - (s ? 5 - j : j) * .49;
  for (let it = 0; it < 10; it++) for (let j = 34; j < n - 34; j++) for (let i = 34, k = j * n + 34; i < n - 34; i++, k++) if (!fixo[k]) alt[k] = (alt[k] * 2 + alt[k - 1] + alt[k + 1] + alt[k - n] + alt[k + n]) / 6;
  for (let j = 0; j < lado; j++) for (let i = 0; i < lado; i++) if (i < 34 || j < 34 || i >= lado - 34 || j >= lado - 34) { const q = j * n + i; if (alt[q] < 0 && alt[q + n + 1] < 0) sup[j * lado + i] = SUP.agua; }

  // ---------- rua mobiliada ----------
  w.cidade.nomeDe = undefined; const oc = mapaOcupado(w), livre = (x, z, r) => oc.livre(x, z, r), S = (x, z) => sup[limitar(z | 0, 0, lado - 1) * lado + limitar(x | 0, 0, lado - 1)];
  const bairroDe = (x, z) => { const i = x < LX[1][0] ? 0 : x < LX[2][0] ? 1 : x < LX[3][0] ? 2 : 3, j = z < LZ[1][0] ? 0 : z < LZ[2][0] ? 1 : z < LZ[3][0] ? 2 : 3; return ['jjjp', 'jssp', 'esii', 'eppi'][j][i] + (j === 3 && i > 0 && i < 3 ? 'o' : ''); };
  let ultFio = null;
  for (const r of ruas) { const ex = r.eixo === 'x', L = ex ? r.x1 - r.x0 : r.z1 - r.z0, larg = r.larg, passo = r.tipo === 'avenida' ? 9 : r.tipo === 'rua' ? 8 : 9; ultFio = null; let k = 0;
    for (let s = 6; s < L - 5; s += passo, k++) for (const lado2 of [-1, 1]) {
      const dentro = r.tipo === 'viela' ? larg / 2 - .5 : larg / 2 + .75, c = lado2 * dentro, x = ex ? r.x0 + s : (r.x0 + r.x1) / 2 + c, z = ex ? (r.z0 + r.z1) / 2 + c : r.z0 + s, b = bairroDe(x, z), g = ex ? (lado2 > 0 ? Math.PI : 0) : (lado2 > 0 ? -Math.PI / 2 : Math.PI / 2), sf = S(x, z); if (sf === SUP.asfalto || sf === SUP.faixa || sf === SUP.agua || sf === SUP.linha || sf === SUP.trilho) continue;
      if (k % 3 === 0 && (r.tipo !== 'rua' || lado2 > 0 || !b.startsWith('j'))) { prop(b === 'i' || b === 'e' ? 'lanterna' : 'poste', x, z, g, b === 'i' ? { dupla: r.tipo === 'avenida' } : undefined); continue; }
      if (b === 'j' && r.tipo === 'rua' && lado2 < 0 && k % 3 === 1) { const p = { tipo: 'posteFio', x, z, giro: ex ? 0 : Math.PI / 2, antes: ultFio }; pend.push(p); ultFio = p; continue; }
      if (r.tipo === 'avenida') { if (k % 3 === 1) prop(b === 'j' ? 'cerejeira' : b === 'e' ? 'palmeira' : b === 'i' ? 'cipreste' : b === 'po' ? 'cone' : 'arvore', x, z, k, { cova: 1 }); else prop(um(['hidrante', 'lixeira', 'banco', 'correio', 'arbusto', 'telefone', 'bicicleta']), x, z, g); }
      else if (r.tipo === 'rua') { if (sim(.45)) prop(um(b === 's' ? ['hidrante', 'lixeira', 'bicicleta', 'maquina', 'cavalete', 'cone'] : ['correio', 'hidrante', 'lixeira', 'arbusto', 'maquina']), x, z, g); }
      else if (sim(.3)) prop(um(b === 'e' ? ['barril', 'vaso', 'barril'] : ['vaso', 'banco', 'bicicleta', 'vaso']), x, z, g, { flor: 1 });
    } }
  for (const c of cruzes) if (c.sinal) { const h = 7.4; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) prop('semaforo', c.x + a * h, c.z + b * h, a * b > 0 ? (a > 0 ? 0 : Math.PI) : (a > 0 ? Math.PI / 2 : -Math.PI / 2), { cruz: cruzes.indexOf(c), eixo: a * b > 0 ? 'z' : 'x' }); }
  for (let k = 0; k < 90; k++) { const t = k * 7.6, q = k & 3; const [x, z] = q === 0 ? [50 + t, 31 + ac(-2, 1)] : q === 1 ? [31 + ac(-2, 1), 50 + t] : q === 2 ? [737 + ac(-1, 2), 50 + t] : [50 + t, 737 + ac(-1, 2)]; if (S(x, z) === SUP.areia) prop(k % 5 ? 'palmeira' : 'guardaSol', x, z, k, { cor: k % 4 }); }
  // ---------- carros parados ----------
  const cabe = (x, z, g) => { const s = Math.abs(Math.sin(g)) > .7, a = s ? 2.4 : 1.1, b = s ? 1.1 : 2.4; for (const [i, j] of [[-a, -b], [a, -b], [a, b], [-a, b], [0, 0]]) { const q = S(x + i, z + j); if (q !== SUP.asfalto && q !== SUP.calcada) return false; if (!livre(x + i, z + j, .3)) return false; } return !bocas.some(c => Math.hypot(c[0] - x, c[1] - z) < 4.2) && !cruzes.some(c => Math.abs(c.x - x) < 14 && Math.abs(c.z - z) < 14); };
  for (const r of ruas) if (r.tipo !== 'viela' && !r.anel) { const ex = r.eixo === 'x', L = ex ? r.x1 - r.x0 : r.z1 - r.z0, off = r.larg / 2 - 1.15; for (let s = 9; s < L - 9; s += ac(5.6, 7) + (sorteio(w) < .6 ? ac(6, 22) : 0)) for (const q of r.tipo === 'avenida' ? [-1, 1] : [1]) { if (sim(.68)) continue; const x = ex ? r.x0 + s : (r.x0 + r.x1) / 2 + q * off, z = ex ? (r.z0 + r.z1) / 2 + q * off : r.z0 + s; if (S(x, z) === SUP.asfalto) carros.push([x, z, (ex ? Math.PI / 2 : 0) + (q > 0 === ex ? Math.PI : 0)]); } }
  // ---------- props definitivos ----------
  const alturaP = (x, z) => { const X = limitar(x, 0, n - 1.001), Z = limitar(z, 0, n - 1.001), i = X | 0, j = Z | 0, u = X - i, v = Z - j, k = j * n + i; return (alt[k] * (1 - u) + alt[k + 1] * u) * (1 - v) + (alt[k + n] * (1 - u) + alt[k + n + 1] * u) * v; };
  const portas = new Uint8Array(lado * lado); for (const q of w.cidade.nosInt) if (q[3] === 3) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) portas[Math.floor(q[2] + j * .75) * lado + Math.floor(q[0] + k * .75)] = 1;
  let id = 0; for (const p of pend) {
    const [ag, r, al, m, copa] = PROPS[p.tipo]; const preso = p.est !== undefined; if (!preso) { if (p.x < 1 || p.z < 1 || p.x > lado - 1 || p.z > lado - 1) continue; const s = S(p.x, p.z), arv = al > 3 && ag > 3000; if (portas[(p.z | 0) * lado + (p.x | 0)] || s === SUP.agua || !livre(p.x, p.z, Math.max(r, .3) + (arv ? .5 : .15)) || (arv || p.tipo === 'banco') && (s === SUP.faixa || s === SUP.linha || s === SUP.trilho)) continue; p.y = alturaP(p.x, p.z); if (p.y < .15) continue; }
    // o mapa de ocupação é grosso: aqui se confere no bloco. O que ficaria dentro de parede não entra; árvore espremida nasce menor
    if (!preso) { const M = { bicicleta: [.1, .75], banco: [.85, .3], mesa: [.95, .4], maquina: [.5, .35], telefone: [.5, .5] }[p.tipo] || [.2, .2], sn = Math.sin(p.giro || 0), cs = Math.cos(p.giro || 0), Y = p.y ?? alturaP(p.x, p.z), topo = Math.min(p.alt || al, 5); let bate = false; for (let a = -1; a < 2 && !bate; a++) for (let b = -1; b < 2 && !bate; b++) for (const y of [.3, topo * .5, topo * .9]) if (solidoEm(w, p.x + cs * a * M[0] + sn * b * M[1], Y + y, p.z - sn * a * M[0] + cs * b * M[1])) { bate = true; break; } if (bate) continue;
      if (copa && !p.pequeno) { let c = 0; for (let k = 0; k < 8; k++) if (solidoEm(w, p.x + Math.cos(k * TAU / 8) * 1.8, Y + (p.tipo === 'palmeira' ? 6.5 : 4), p.z + Math.sin(k * TAU / 8) * 1.8)) c++; if (c) { p.pequeno = 1; p.alt = al * .62; } } }
    const q = { id: id++, tipo: p.tipo, x: p.x, y: p.y, z: p.z, giro: p.giro || 0, vivo: true, r, h: p.alt || al, E: ag, m }; if (copa) q.copa = copa; for (const k of ['texto', 'larg', 'cor', 'flor', 'cova', 'dupla', 'sol', 'cruz', 'eixo', 'pequeno', 'linha']) if (p[k] !== undefined) q[k] = p[k]; if (preso) { q.est = p.est; const e = w.est.get(p.est), s = Math.sin(q.giro), c = Math.cos(q.giro); for (const d of [.3, .7, 1.1]) { const a = Math.floor((q.x - s * d - e.x) / VOX), b = Math.floor((q.y - e.y) / VOX), f = Math.floor((q.z - c * d - e.z) / VOX), i = (b * e.nz + f) * e.nx + a; if (a >= 0 && f >= 0 && a < e.nx && f < e.nz && b < e.ny && e.mat[i]) { q.bloco = i; break; } } if (q.bloco === undefined) { id--; continue; } }
    if (!preso) oc.marcar(p.x, p.z, r); p.id = q.id; if (p.antes?.id !== undefined && Math.hypot(p.antes.x - p.x, p.antes.z - p.z) < 40) q.fio = p.antes.id; w.props.push(q);
  }
  { let a = null; for (const p of w.props) if (p.linha === 'trem') { if (a && p.x - a.x < 80) p.fio = a.id; a = p; } }
  for (const [x, z, g] of carros) if (cabe(x, z, g)) { criarCarro(w, { x, y: alturaP(x, z), z, giro: g }); oc.marcar(x, z, 1.2); }
  { const v = w.cidade.viaduto; for (let i = 0; i < 7; i++) criarCarro(w, { x: v.x0 + 40 + i * 21 + ac(-4, 4), y: v.y, z: v.z + (i & 1 ? 2.3 : -2.3), giro: (i & 1 ? -1 : 1) * Math.PI / 2 + ac(-.2, .2) }); }

  // ---------- navegação, itens e nascimentos ----------
  w.cidade.nav = criarNav(w, oc, S); w.cidade.lugares = lugares; w.cidade.bairros = lugares.filter(l => l.tipo === 'bairro' || /Praça|Canal|Parque|Mansão|Cruzamento|Estação N/.test(l.nome)); w.cidade.pontosDeItem = pontosDeItem(w); w.cidade.pontosDeNascimento = pontosDeNascimento(w); w.cidade.LX = LX; w.cidade.LZ = LZ; delete w.cidade.nosInt; delete w.cidade.fiosInt; delete w.cidade.porProp; delete w.cidade.rampas; delete w.cidade.nomeDe;
  w.diario.length = 0; w.propsVer = 0; Tn.ver = 0; Tn.sujo.clear(); return w;
}
void criarEstrutura; void MODELOS;

// Pontos onde faz sentido uma flecha, arma ou cura estar. Todos são nós do grafo: livres e alcançáveis.
export function pontosDeItem(w) {
  const N = w.cidade.nav, r = []; for (let i = 0; i < N.n; i++) { const t = N.tipo[i], h = Math.imul(i ^ w.semente * 7919, 2654435761) >>> 0; if (t === 4 && h % 8 === 0 || t === 6 && h % 2 || t < 3 && h % 29 === 0) r.push({ x: N.x[i], y: N.y[i], z: N.z[i], no: i, onde: t === 6 ? 'telhado' : t === 4 ? 'dentro' : t === 2 ? 'aberto' : 'rua' }); }
  return r;
}
// Lugares de nascer: ao ar livre, afastados entre si.
export function pontosDeNascimento(w, sep = 34) {
  const N = w.cidade.nav, r = []; for (let k = 0; k < N.n; k++) { const i = (k * 7919 + w.semente * 13) % N.n; if (N.tipo[i] > 2) continue; const x = N.x[i], z = N.z[i]; if (x < 40 || z < 40 || x > w.lado - 40 || z > w.lado - 40 || superficieEm(w, x, z) === SUP.agua) continue; if (r.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > sep * sep)) r.push({ x, y: N.y[i], z, no: i }); }
  return r;
}
