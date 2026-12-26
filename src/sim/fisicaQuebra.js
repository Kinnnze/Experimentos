// Quebra: a energia que chega se divide pelo que encontra no caminho, bloquinho por bloquinho.
import { VOX, TAU, limitar, sorteio } from './base.js';
import { podeTocar, mesmaCamada, distReal } from './leis.js';
import { MAT, M } from './materiais.js';
import { alturaEm, superficieEm, perto, mexerBloco, tirarBlocos, mexerAltura, mexerProp, abalar, raio, solidoEm, SUP, aqui, noLugar } from './voxel.js';
import { fato, vivos } from './mundo.js';
import { ferir, empurrar, empurrarEm, criarCaixa, criarCaco, tirarCorpo, esferaRigido, matriz, RB, Q } from './fisicaBase.js';

export const corpoDaGrade = (w, e) => e.solta ? w.corpos.find(c => c.est === e.id) : null;
// Centro de um bloquinho no mundo, em P.
export const P = { x: 0, y: 0, z: 0 };
export function noMundo(e, b, ix, iy, iz) {
  const x = (ix + .5) * VOX, y = (iy + .5) * VOX, z = (iz + .5) * VOX; if (!b) { P.x = e.x + x; P.y = e.y + y; P.z = e.z + z; return P; }
  matriz(b.q, RB); const a = x - b.c[0], c = y - b.c[1], d = z - b.c[2];
  P.x = b.x + RB[0] * a + RB[1] * c + RB[2] * d; P.y = b.y + RB[3] * a + RB[4] * c + RB[5] * d; P.z = b.z + RB[6] * a + RB[7] * c + RB[8] * d; return P;
}
// Empurrão de fora: forte demais, a pessoa perde o controle por um instante.
export function lancar(w, o, ix, iy, iz) { empurrar(w, o, ix, iy, iz); if (o.tipo === 'lutador') { const v = Math.hypot(ix, iy, iz) / o.m; if (v > 5) o.tonto = Math.max(o.tonto, Math.min(1.4, v * .06)); } }
export const pessoa = a => a && typeof a === 'object' ? a.dono ?? a.id : a ?? undefined;
// Stand em guarda, de frente para o golpe (d = para onde ele vai): absorve 70% e gasta fôlego. Devolve a energia que passa.
export function bloquear(w, l, E, dx, dz) {
  const s = l.s; if (!s || s.pose !== 'proteger' || !(s.fora > .5) || !(l.folego > 0) || l.ritmo === 0) return E;
  const n = Math.hypot(dx, dz); if (n > .2 && (Math.sin(l.olhar) * dx + Math.cos(l.olhar) * dz) / n > -.25) return E;
  const pode = Math.min(E * .7, l.folego * 12000); l.folego = Math.max(0, l.folego - pode / 12000); fato(w, 'bloqueou', { x: s.x, y: s.y, z: s.z, quem: l.id, E: pode }); return E - pode;
}

// Anuncia bloquinhos quebrados: [mat, x, y, z, vx, vy, vz, ...]. Em lote grande cada fato vale por `n` deles, e só alguns viram caco de verdade.
export function anunciar(w, lista, autor, maxFatos = 48, maxCacos = 14) {
  const n = lista.length / 7; if (!n) return; const p = Math.max(1, Math.ceil(n / maxFatos)), pc = Math.max(1, Math.ceil(n / Math.max(1, maxCacos)));
  for (let k = 0; k < n; k += p) { const j = k * 7; fato(w, 'quebrou', { x: lista[j + 1], y: lista[j + 2], z: lista[j + 3], mat: lista[j], vx: lista[j + 4], vy: lista[j + 5], vz: lista[j + 6], n: Math.min(p, n - k) }); }
  if (maxCacos) for (let k = 0; k < n; k += pc) { const j = k * 7, m = lista[j] & 15; if (m === M.vidro || m === M.tecido || n < 6 && sorteio(w) < .4) continue; const e = () => (sorteio(w) - .5) * 3; if (!criarCaco(w, lista[j + 1], lista[j + 2], lista[j + 3], lista[j], lista[j + 4] + e(), lista[j + 5] + sorteio(w) * 2, lista[j + 6] + e(), autor, MAT[m].massa)) break; }
}
// Energia que chega a um bloquinho. Devolve a energia que sobrou depois de quebrar. info: { autor, vx, vy, vz (estilhaços), lote (junta para anunciar depois) }
export function baterBloco(w, e, i, E, info = {}) {
  const v = e.mat[i]; if (!v) return E; const A = MAT[v & 15].aguenta, antes = e.dano ? e.dano[i] / 255 : 0, d = antes + E / A;
  if (d < 1) { if (E > A * 0.04) mexerBloco(w, e, i, v, Math.min(254, Math.ceil(d * 255))); return 0; }
  const p = noMundo(e, corpoDaGrade(w, e), i % e.nx, i / (e.nx * e.nz) | 0, (i / e.nx | 0) % e.nz), l = [v, p.x, p.y, p.z, info.vx || 0, info.vy || 0, info.vz || 0]; mexerBloco(w, e, i, 0, 0, info.autor);
  if (info.lote) info.lote.push(...l); else anunciar(w, l, info.autor);
  return Math.max(0, E - A * (1 - antes));
}
// Quebra uma lista de índices de uma vez (sem conta de energia: quem chama já fez).
export function quebrarLista(w, e, lista, info = {}, b = corpoDaGrade(w, e)) {
  if (!lista.length) return; const l = [], S = e.nx * e.nz, p = Math.max(1, Math.floor(lista.length / 60));
  for (let k = 0; k < lista.length; k += p) { const i = lista[k], v = e.mat[i]; if (!v) continue; const q = noMundo(e, b, i % e.nx, i / S | 0, (i / e.nx | 0) % e.nz); l.push(v, q.x, q.y, q.z, info.vx || 0, info.vy || 0, info.vz || 0); }
  tirarBlocos(w, e, lista, info.autor, info.abala !== false); anunciar(w, l, info.autor, info.fatos ?? 30, info.cacos ?? 8);
}
const g = v => Math.floor(v / VOX);
// Bloquinhos cujo centro está a menos de r de um ponto (coordenadas da grade), do mais perto ao mais longe: [distância², índice].
export function blocosPerto(e, x, y, z, r, f = null) {
  const L = [], S = e.nx * e.nz;
  for (let iy = Math.max(0, g(y - r)); iy <= Math.min(e.ny - 1, g(y + r)); iy++) for (let iz = Math.max(0, g(z - r)); iz <= Math.min(e.nz - 1, g(z + r)); iz++) for (let ix = Math.max(0, g(x - r)); ix <= Math.min(e.nx - 1, g(x + r)); ix++) {
    const i = iy * S + iz * e.nx + ix, m = e.mat[i]; if (!m || f && !f(m)) continue; const d = ((ix + .5) * VOX - x) ** 2 + ((iy + .5) * VOX - y) ** 2 + ((iz + .5) * VOX - z) ** 2; if (d < r * r) L.push([d, i]);
  }
  return L.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
// Ponto do mundo → coordenadas da grade de um pedaço solto.
export function naGrade(b, x, y, z) { matriz(b.q, RB); const a = x - b.x, c = y - b.y, d = z - b.z; return [RB[0] * a + RB[3] * c + RB[6] * d + b.c[0], RB[1] * a + RB[4] * c + RB[7] * d + b.c[1], RB[2] * a + RB[5] * c + RB[8] * d + b.c[2]]; }

// ---------- props ----------
// h altura, r raio do tronco, m massa, E energia para arrancar. `copa`: raio do alto, para tombar como árvore. `caixa`: meias medidas quando não é um tronco.
export const PROPS = {
  arvore: { h: 6, r: .32, m: 700, E: 5500, copa: 1.6 }, palmeira: { h: 8, r: .25, m: 500, E: 4500, copa: 1.5 }, arbusto: { h: 1, r: .4, m: 30, E: 400 }, poste: { h: 7, r: .13, m: 190, E: 3200 }, semaforo: { h: 5, r: .12, m: 160, E: 3000 }, placa: { h: 2.6, r: .07, m: 25, E: 700 },
  hidrante: { h: .9, r: .22, m: 70, E: 2600 }, banco: { h: .9, r: .6, m: 60, E: 600, caixa: [.9, .45, .35] }, lixeira: { h: 1.1, r: .32, m: 25, E: 300 }, caixa: { h: 1, r: .5, m: 35, E: 250, caixa: [.5, .5, .5] }, barril: { h: 1, r: .35, m: 60, E: 350 }, cerca: { h: 1.1, r: .5, m: 40, E: 500, caixa: [1, .55, .08] },
  telefone: { h: 2.4, r: .5, m: 220, E: 2500, caixa: [.5, 1.2, .5] }, correio: { h: 1.3, r: .3, m: 60, E: 900 }, vaso: { h: .8, r: .35, m: 50, E: 250 }, mesa: { h: .8, r: .5, m: 25, E: 200 }, estatua: { h: 3, r: .6, m: 1200, E: 9000 }, barraca: { h: 2.4, r: .9, m: 120, E: 900, caixa: [1.2, 1.2, .8] }, padrao: { h: 1.2, r: .3, m: 50, E: 700 },
};
// Cada prop pode trazer h, r, m, E, caixa ou escala próprios.
export const medidasProp = p => { const t = PROPS[p.tipo] || PROPS.padrao, k = p.escala || 1, cx = p.caixa || t.caixa; return { h: (p.h ?? t.h) * k, r: (p.r ?? t.r) * k, m: p.m ?? t.m * k * k * k, E: p.E ?? t.E * k * k, copa: (p.copa ?? t.copa ?? 0) * k, caixa: cx && cx.map(v => v * k) }; };
const grades = new WeakMap(); // índice das posições, que nunca mudam; quem está de pé é `vivo`
export function propsPerto(w, x, z, r, f) {
  const L = w.props; if (!L.length || aqui()) return; let G = grades.get(L); if (!G || G.n !== L.length) { G = { n: L.length, c: new Map() }; for (let i = 0; i < L.length; i++) { const k = Math.floor(L[i].z / 8) * 4096 + Math.floor(L[i].x / 8), l = G.c.get(k); if (l) l.push(i); else G.c.set(k, [i]); } grades.set(L, G); }
  for (let j = Math.floor((z - r - 1) / 8); j <= Math.floor((z + r + 1) / 8); j++) for (let i = Math.floor((x - r - 1) / 8); i <= Math.floor((x + r + 1) / 8); i++) { const l = G.c.get(j * 4096 + i); if (l) for (const k of l) { const p = L[k]; if (p.vivo !== false && Math.abs(p.x - x) < r + 1 && Math.abs(p.z - z) < r + 1) f(p, k); } }
}
// Arranca um prop do chão: vira corpo com o impulso que sobrou, aplicado na altura da batida.
export function derrubarProp(w, i, ix = 0, iy = 0, iz = 0, y = null, autor) {
  const p = w.props[i]; if (p.vivo === false) return null; const t = medidasProp(p); mexerProp(w, i, false);
  const h = t.caixa || [t.r, t.h / 2, t.r], c = criarCaixa(w, { tipo: 'prop', prop: p.tipo, idProp: p.id, x: p.x, y: p.y + h[1] + .03, z: p.z, giro: p.giro || 0, m: t.m, h, autor });
  if (t.copa) { const p = c.pts.slice(); for (let a = 0; a < 4; a++) p.push(Math.cos(a * TAU / 4) * t.copa, h[1] - t.copa * .6, Math.sin(a * TAU / 4) * t.copa); c.pts = Object.freeze(p); }
  empurrarEm(w, c, ix, iy, iz, c.x, limitar(y ?? c.y + h[1] * .4, p.y, p.y + t.h), c.z); fato(w, 'propCaiu', { x: p.x, y: p.y, z: p.z, prop: p.tipo, id: p.id, corpo: c.id }); return c;
}
// Energia chegando num prop: devolve o que sobrou. d = direção.
export function baterProp(w, i, E, dx, dy, dz, y, autor) { const t = medidasProp(w.props[i]); if (E < t.E) return 0; const R = E - t.E, k = Math.sqrt(2 * R * .5 * t.m); derrubarProp(w, i, dx * k, dy * k, dz * k, y, autor); return R * .4; }

// ---------- chão ----------
export function cratera(w, x, z, E, autor) {
  if (aqui() || superficieEm(w, x, z) === SUP.agua) return 0; const R = limitar(.3 * Math.cbrt(E / 1000), .9, 7), n = w.terreno.n, c = alturaEm(w, x, z), fundo = R * .4;
  for (let j = Math.max(1, Math.ceil(z - R)); j <= Math.min(n - 2, z + R); j++) for (let i = Math.max(1, Math.ceil(x - R)); i <= Math.min(n - 2, x + R); i++) { const d = Math.hypot(i - x, j - z); if (d < R) { const k = j * n + i, a = w.terreno.alt[k]; if (a > -9) mexerAltura(w, k, Math.max(-9, a - fundo * (1 - (d / R) ** 2)), SUP.cratera); } }
  perto(w, x, z, R, e => { if (e.y < c + 1) abalar(w, e, autor); }); acordarPerto(w, x, z, R); fato(w, 'cratera', { x, y: c, z, R }); return R;
}
export function acordarPerto(w, x, z, R) { for (const c of w.corpos) if (c.parado && Math.hypot(c.x - x, c.z - z) < R + (c.rb || c.r)) { c.parado = false; c.sono = 0; } }

// ---------- explosão ----------
// E joules num ponto. Parte vai em raios que gastam energia quebrando o que atravessam; parte empurra e fere quem está à vista.
// info: { autor, tipo, camada, stand: true (atinge também o corpo dos Stands) }
const camadaDe = (w, info, autor) => ({ camada: info.fonte?.camada ?? info.camada ?? w.lutadores.find(l => l.id === pessoa(autor))?.camada ?? aqui()?.id });
export const explodir = (w, x, y, z, E, info = {}) => noLugar(w, camadaDe(w, info, info.autor), () => explodirAqui(w, x, y, z, E, info));
function explodirAqui(w, x, y, z, E, info) {
  const autor = pessoa(info.autor), R = Math.min(14, Math.sqrt(E * 0.25 / (4 * Math.PI * 300))), tipo = info.tipo || 'explosao', dentro = solidoEm(w, x, y, z), todos = [...vivos(w), ...w.corpos], golpes = [], origem = { x, y, z };
  const fonte = info.fonte || { tipo: 'explosao', dono: autor, x, y, z, vx: 0, vy: 0, vz: 0, r: .3, m: 1, camada: aqui()?.id ?? info.camada ?? w.lutadores.find(l => l.id === autor)?.camada };
  if (info.stand) for (const l of w.lutadores) if (l.s && l.s.fora > .5 && !l.morto) { l.s.tipo = 'stand'; l.s.dono = l.id; todos.push(l.s); }
  for (const o of todos) { // primeiro quem sente, com as paredes ainda de pé: atrás delas chega pouco
    if (!mesmaCamada(fonte, o)) continue; const dx = o.x - x, dy = o.y - y, dz = o.z - z, D = Math.hypot(dx, dy, dz) || 1e-6, d = Math.max(.6, distReal(w, fonte, o)), e = E * .3 * Math.min(1, o.r * o.r / (4 * d * d)); if (!(e >= 20)) continue;
    let k = 1; if (!dentro && D > 1) { const b = raio(w, x, y, z, dx / D, dy / D, dz / D, D - o.r); if (b && !b.chao) k = .2; } golpes.push([o, e * k, dx / D, dy / D, dz / D]);
  }
  const lote = [], N = Math.round(limitar(E * .55 / 700, 16, 600)), Er = E * .55 / N, giro = sorteio(w) * TAU, inf = { autor, lote, vx: 0, vy: 0, vz: 0 }; let temCena = false; perto(w, x, z, R, e => { if (y + R > e.y && y - R < e.y + e.ny * VOX) temCena = true; });
  if (temCena) for (let k = 0; k < N; k++) {
    const v = 1 - 2 * (k + .5) / N, s = Math.sqrt(1 - v * v), a = giro + k * 2.399963, dx = Math.cos(a) * s, dz = Math.sin(a) * s; let resto = Er, d0 = 0;
    for (let q = 0; q < 12 && resto > 1; q++) { const b = raio(w, x + dx * d0, y + v * d0, z + dz * d0, dx, v, dz, R - d0); if (!b || b.chao) break; d0 += b.d; const f = 13 * (1 - d0 / R) + 3; inf.vx = dx * f; inf.vy = v * f + 3; inf.vz = dz * f; resto = baterBloco(w, b.e, b.i, resto, inf); }
  }
  // a pressão estoura vidro mais longe
  const Rv = Math.min(16, R * 2.4); perto(w, x, z, Rv, e => { if (y + Rv < e.y || y - Rv > e.y + e.ny * VOX) return; const L = blocosPerto(e, x - e.x, y - e.y, z - e.z, Rv, m => (m & 15) === M.vidro); if (L.length) quebrarLista(w, e, L.map(q => q[1]), { autor, abala: false, vy: 1, cacos: 0, fatos: 16 }, null); });
  for (const c of w.corpos.slice()) if (c.est && !c.fim && mesmaCamada(fonte, c) && Math.hypot(c.x - x, c.y - y, c.z - z) < c.rb + R) { const e = w.est.get(c.est); let resto = E * .2; inf.vx = c.vx; inf.vy = 4; inf.vz = c.vz; for (const [, i] of blocosPerto(e, ...naGrade(c, x, y, z), R * .7)) if ((resto = baterBloco(w, e, i, resto, inf)) <= 0) break; }
  propsPerto(w, x, z, R, (p, i) => { const t = medidasProp(p), dx = p.x - x, dy = limitar(y, p.y, p.y + t.h) - y, dz = p.z - z, d = Math.max(.6, Math.hypot(dx, dy, dz)); baterProp(w, i, E * .3 * Math.min(1, t.r * t.h / (4 * Math.PI * d * d)), dx / d, .35, dz / d, p.y + t.h * .4, autor); });
  for (const [o, e, nx, ny, nz] of golpes) {
    const c = { E: e, nx, ny, nz, x, y, z, vrel: 0, tipo }; if (o.fim || !podeTocar(w, fonte, o, c)) continue;
    if (o.tipo === 'stand') { const l = w.lutadores.find(q => q.id === o.dono); if (l && !l.morto) ferir(w, l, { E: bloquear(w, l, c.E, nx, nz) * .7, autor, tipo, x, y, z, origem }); continue; }
    if (o.tipo === 'lutador') c.E = bloquear(w, o, c.E, nx, nz);
    const p = Math.sqrt(2 * c.E * o.m); lancar(w, o, nx * p, (ny + .3) * p, nz * p);
    if (o.tipo === 'lutador') { ferir(w, o, { E: c.E, autor, tipo, x, y, z, origem }); continue; }
    if (o.I) { const G = Math.min(6, p / o.m * .5); o.wx += (sorteio(w) - .5) * G; o.wy += (sorteio(w) - .5) * G; o.wz += (sorteio(w) - .5) * G; } if (o.tipo === 'carro') o.casco += c.E; o.autor = autor ?? o.autor;
  }
  anunciar(w, lote, autor, 60, 20); if (E > 8000 && y - alturaEm(w, x, z) < .3 * Math.cbrt(E / 1000)) cratera(w, x, z, E, autor);
  fato(w, 'explosao', { x, y, z, E, R, autor, tipo });
}

// ---------- golpe ----------
// Uma cápsula sai de `o` na direção `d` (unitária). O que ela encontra primeiro fica com a maior parte da energia; o resto segue.
// info: { tipo, stand|deStand (acerta Stands e rebate tiros), impulso: multiplica o empurrão, sobe, ignora: [ids], blocos: false, giro3 }. Devolve { alvos: [{ id, E, dono? }], blocos, resto }.
export const socar = (w, autor, o, d, alcance, R, E, info = {}) => noLugar(w, camadaDe(w, info, autor), () => socarAqui(w, autor, o, d, alcance, R, E, info));
function socarAqui(w, autor, o, d, alcance, R, E, info) {
  const quem = pessoa(autor), eu = w.lutadores.find(l => l.id === quem), L = [], tipo = info.tipo || 'soco', deStand = !!(info.stand || info.deStand), fora = info.ignora || [], res = { alvos: [], blocos: 0, resto: E }, origem = { x: o.x, y: o.y, z: o.z };
  const fonte = info.fonte || (deStand && eu?.s) || eu || { tipo: 'golpe', dono: quem, x: o.x, y: o.y, z: o.z, vx: 0, vy: 0, vz: 0, r: R, m: 1 }; if (eu && fonte === eu.s) { fonte.tipo = 'stand'; fonte.dono = eu.id; }
  const camada = { camada: aqui()?.id ?? fonte.camada ?? eu?.camada }, ponta = { ...camada, tipo: 'golpe', dono: quem, x: o.x, y: o.y, z: o.z };
  const eixo = (x, y, z) => { const t = limitar((x - o.x) * d.x + (y - o.y) * d.y + (z - o.z) * d.z, 0, alcance); return [t, Math.hypot(x - o.x - d.x * t, y - o.y - d.y * t, z - o.z - d.z * t)]; };
  const chega = q => mesmaCamada(camada, q) && distReal(w, ponta, q) < alcance + R + q.r + .01; // espaço esticado: o punho não alcança
  for (const l of w.lutadores) {
    if (l.morto || l.id === quem || fora.includes(l.id)) continue; const [t, f] = eixo(l.x, l.y, l.z); if (f < R + l.r && chega(l)) L.push([t + f * .5 - l.r, 0, l, 1 - .6 * f / (R + l.r)]);
    if (deStand && l.s && l.s.fora > .5) { const s = l.s, [t, f] = eixo(s.x, s.y, s.z); if (f < R + s.r) { s.tipo = 'stand'; s.dono = l.id; if (chega(s)) L.push([t + f * .5 - s.r, 1, s, 1 - .6 * f / (R + s.r)]); } }
  }
  for (const c of w.corpos) {
    if (fora.includes(c.id) || !mesmaCamada(camada, c)) continue; const [t, f] = eixo(c.x, c.y, c.z); if (!c.I) { if (f < R + c.r) L.push([t + f * .5, 2, c, 1]); continue; } if (f > R + c.rb) continue;
    matriz(c.q, RB); for (let q = 0; q <= alcance + .01; q += .4) if (esferaRigido(w, c, RB, o.x + d.x * q, o.y + d.y * q, o.z + d.z * q, R)) { L.push([q, 2, c, 1]); break; }
  }
  propsPerto(w, o.x, o.z, alcance + R, (p, i) => { const t = medidasProp(p), y = limitar(o.y + d.y * alcance * .5, p.y, p.y + t.h), [q, f] = eixo(p.x, y, p.z); if (f < R + t.r) L.push([q - t.r, 3, i, y]); });
  if (info.blocos !== false) {
    const cx = o.x + d.x * alcance / 2, cy = o.y + d.y * alcance / 2, cz = o.z + d.z * alcance / 2, rr = alcance / 2 + R + .1, rb = Math.max(.36, R + .08);
    perto(w, cx, cz, rr, e => { for (const [, i] of blocosPerto(e, cx - e.x, cy - e.y, cz - e.z, rr)) { const [t, f] = eixo(e.x + (i % e.nx + .5) * VOX, e.y + ((i / (e.nx * e.nz) | 0) + .5) * VOX, e.z + ((i / e.nx | 0) % e.nz + .5) * VOX); if (f < rb) L.push([t + f * .5, 4, e, i]); } });
  }
  if (deStand) for (const t of w.tiros) if (t.dono !== quem && mesmaCamada(camada, t)) { const [q, f] = eixo(t.x, t.y, t.z); if (f < R + t.r) L.push([q, 5, t, 1]); }
  L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); let resto = E; const lote = [], inf = { autor: quem, lote, vx: d.x * 7, vy: d.y * 7 + 2, vz: d.z * 7 };
  for (const [, k, a, cob] of L) {
    if (resto < 1) break;
    if (k === 4) { const n = lote.length; resto = baterBloco(w, a, cob, resto, inf); if (lote.length > n) res.blocos++; continue; }
    if (k === 3) { resto = baterProp(w, a, resto, d.x, d.y + .15, d.z, cob, quem); continue; }
    if (a.fim) continue; const c = { E: resto * .85 * cob, nx: d.x, ny: d.y, nz: d.z, x: a.x, y: a.y, z: a.z, vrel: Math.sqrt(2 * resto / 40), tipo }; if (!podeTocar(w, fonte, a, c)) continue;
    if (k === 5) { const v = Math.hypot(a.vx, a.vy, a.vz); if (.5 * a.m * v * v < resto * 2) { a.vx = d.x * v * .7; a.vy = d.y * v * .7; a.vz = d.z * v * .7; a.dono = quem; a.origem = origem; fato(w, 'rebateu', { x: a.x, y: a.y, z: a.z, autor: quem, tiro: a.id }); } continue; }
    resto -= Math.min(resto, c.E); let Ec = c.E; if (k === 0) Ec = bloquear(w, a, Ec, d.x, d.z); const p = Math.sqrt(2 * Ec * .45 * a.m) * (info.impulso ?? 1), ps = p * (info.sobe ?? .18);
    if (k === 1) { const l = w.lutadores.find(q => q.id === a.dono); a.vx += d.x * p / a.m; a.vy += d.y * p / a.m; a.vz += d.z * p / a.m; Ec = bloquear(w, l, Ec, d.x, d.z) * .7; ferir(w, l, { E: Ec, autor: quem, tipo, x: a.x, y: a.y, z: a.z, origem }); res.alvos.push({ id: l.id, E: Ec, dono: true }); }
    else if (k === 0) { lancar(w, a, d.x * p, d.y * p + ps, d.z * p); if (info.giro3) girarLutador(a, info.giro3); ferir(w, a, { E: Ec, autor: quem, tipo, x: a.x - d.x * a.r, y: a.y - d.y * a.r, z: a.z - d.z * a.r, origem }); res.alvos.push({ id: a.id, E: Ec }); }
    else {
      const [t] = eixo(a.x, a.y, a.z), px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; empurrarEm(w, a, d.x * p, d.y * p + ps, d.z * p, px, py, pz); a.autor = quem ?? a.autor; if (a.tipo === 'carro') a.casco += Ec; res.alvos.push({ id: a.id, E: Ec });
      if (a.est) { const e = w.est.get(a.est); let q = Ec * .7; for (const [, i] of blocosPerto(e, ...naGrade(a, px, py, pz), Math.max(.6, R + .4))) { q = baterBloco(w, e, i, q, inf); if (q <= 0) break; } }
    }
  }
  if (d.y < -.3 && resto > 2500 && info.blocos !== false) { const x = o.x + d.x * alcance, z = o.z + d.z * alcance; if (o.y + d.y * alcance - R < alturaEm(w, x, z)) { cratera(w, x, z, resto, quem); resto *= .2; } }
  anunciar(w, lote, quem); res.resto = resto; return res;
}
export function girarLutador(l, v) { const a = l.giro3 ||= { x: 0, y: 0, z: 0 }; a.x += v.x; a.y += v.y; a.z += v.z; }

// ---------- apagar ----------
// Some com a matéria dentro da esfera, sem estilhaço: blocos, chão, props, corpos e tiros. Lutadores são só devolvidos: quem chamou decide.
// info: { autor, chao: false para poupar o chão }. Devolve { n: bloquinhos, massa, dentro: [ids de lutadores] }.
export const apagarEsfera = (w, x, y, z, r, info = {}) => noLugar(w, camadaDe(w, info, info.autor), () => apagarAqui(w, x, y, z, r, info));
function apagarAqui(w, x, y, z, r, info) {
  const autor = pessoa(info.autor), cam = { camada: aqui()?.id ?? info.camada ?? w.lutadores.find(l => l.id === autor)?.camada }; let n = 0, massa = 0; const conta = (e, L) => { for (const i of L) massa += MAT[e.mat[i] & 15].massa; n += L.length; tirarBlocos(w, e, L, autor); };
  perto(w, x, z, r, e => { if (y + r < e.y || y - r > e.y + e.ny * VOX) return; const L = dentroDaEsfera(e, x - e.x, y - e.y, z - e.z, r); if (L.length) conta(e, L); });
  for (const c of w.corpos.slice()) {
    if (!mesmaCamada(cam, c)) continue; const d = Math.hypot(c.x - x, c.y - y, c.z - z); if (d > r + (c.rb || c.r)) continue;
    if (c.est) { const e = w.est.get(c.est), L = dentroDaEsfera(e, ...naGrade(c, x, y, z), r); if (L.length) { conta(e, L); c.parado = false; c.sono = 0; } } else if (d < r + c.r * .3) { massa += c.m; tirarCorpo(w, c); }
  }
  w.tiros = w.tiros.filter(t => t.dono === autor || !mesmaCamada(cam, t) || Math.hypot(t.x - x, t.y - y, t.z - z) >= r);
  propsPerto(w, x, z, r, (p, i) => { const h = medidasProp(p).h; if (Math.hypot(p.x - x, limitar(y, p.y, p.y + h) - y, p.z - z) < r) mexerProp(w, i, false); });
  if (info.chao !== false && !aqui()) {
    const N = w.terreno.n, alt = w.terreno.alt; let mexeu = false;
    for (let j = Math.max(1, Math.ceil(z - r)); j <= Math.min(N - 2, z + r); j++) for (let i = Math.max(1, Math.ceil(x - r)); i <= Math.min(N - 2, x + r); i++) { const q = r * r - (i - x) ** 2 - (j - z) ** 2; if (q <= 0) continue; const s = Math.sqrt(q), k = j * N + i, v = Math.max(-30, y - s); if (alt[k] > v + .01 && alt[k] < y + s) { mexerAltura(w, k, v, SUP.cratera); mexeu = true; } }
    if (mexeu) { perto(w, x, z, r, e => abalar(w, e, autor)); acordarPerto(w, x, z, r); }
  }
  const dentro = vivos(w).filter(l => l.id !== autor && mesmaCamada(cam, l) && Math.hypot(l.x - x, l.y - y, l.z - z) < r + l.r * .5).map(l => l.id); if (n || massa) fato(w, 'apagou', { x, y, z, R: r, n, autor }); return { n, massa, dentro };
}
function dentroDaEsfera(e, x, y, z, r) {
  const L = [];
  for (let iy = Math.max(0, g(y - r)); iy <= Math.min(e.ny - 1, g(y + r)); iy++) for (let iz = Math.max(0, g(z - r)); iz <= Math.min(e.nz - 1, g(z + r)); iz++) { const q = r * r - ((iy + .5) * VOX - y) ** 2 - ((iz + .5) * VOX - z) ** 2; if (q <= 0) continue; const s = Math.sqrt(q); for (let ix = Math.max(0, Math.ceil((x - s) / VOX - .5)), f = Math.min(e.nx - 1, Math.floor((x + s) / VOX - .5)), i = (iy * e.nz + iz) * e.nx + ix; ix <= f; ix++, i++) if (e.mat[i]) L.push(i); }
  return L;
}
