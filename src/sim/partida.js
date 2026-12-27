// A partida: quem nasce onde, itens, flechas, área segura, quedas e o fim.
import { TAU, RAIO, VIDA, sorteio, entre, escolher, limitar, distXZ } from './base.js';
import { lei, ritmoDe, sabe } from './leis.js';
import { sistemas, criarLutador, novoId, fato, anotarPego } from './mundo.js';
import { criarAreaEm, alemDaArea } from './area.js';
import { alturaEm, solidoEm, superficieEm, SUP, lugarDe, posFora } from './voxel.js';
import * as F from './fisica.js';
import { STANDS, moduloDe, darStand, melhorar, rumo } from '../stands/comum.js';
import { batizar } from '../ia/personalidade.js';

/* w.partida = { ativa, viva, vencedor, desde, total, dificuldade, eu, ordem: [ids, do primeiro a cair ao último], pendente, fimEm }
   w.zona = { x, z, r, alvo: {x,z,r}|null, dano, fase, fecha: bool, falta: s até mudar, total: s desta etapa }
   w.itens = [{ id, tipo, x, y, z, vy, dados }]
   l.arma = { tipo, n, rec } · l.oferta = { item, tipo, acao } o que o botão pegar faria agora · l.colocacao */
export const ETAPAS = [ // espera, fechamento, raio final (fração do primeiro), dano por segundo fora
  [130, 60, 0.62, 0.8], [90, 50, 0.38, 1.4], [70, 45, 0.23, 2.4], [50, 40, 0.13, 4], [35, 35, 0.07, 6.5], [25, 30, 0.028, 10], [15, 35, 0, 15],
];
export const ARMAS = {
  faca: { nome: 'Facas', n: 6, rec: 0.35, alcance: 22, v: 32 }, revolver: { nome: 'Revólver', n: 6, rec: 0.55, alcance: 70, v: 260 },
  bastao: { nome: 'Bastão', n: 40, rec: 0.55, alcance: 1.5, v: 0 }, granada: { nome: 'Granadas', n: 2, rec: 1, alcance: 24, v: 17 },
};
export const PEGA = 1.6, ESPERA_MANDOM = 6;
export const participantes = w => w.lutadores.filter(l => l.participa);
const emPe = w => { let n = 0; for (const l of w.lutadores) if (l.participa && !l.morto) n++; return n; };

// ---------- lugares ----------
const xyz = p => Array.isArray(p) ? { x: p[0], y: p[1], z: p[2] } : p;
export const pontosDeItem = w => (w.pontosDeItem || w.cidade?.pontosDeItem || []).map(xyz);
export const pontosDeNascimento = w => (w.pontosDeNascimento || w.cidade?.pontosDeNascimento || []).map(xyz);
export function pontoLivre(w, x, z, r = RAIO) {
  const y = alturaEm(w, x, z) + RAIO; if (w.terreno.sup && superficieEm(w, x, z) === SUP.agua) return null;
  for (const a of [-r, 0, r]) for (const b of [-r, 0, r]) for (const c of [-0.1, 0.35, 1]) if (solidoEm(w, x + a, y + c, z + b)) return null; return { x, y, z };
}
function qualquer(w, margem = 6, centro = null, raio = 0) {
  for (let i = 0; i < 60; i++) {
    let x, z; if (centro) { const a = sorteio(w) * TAU, d = Math.sqrt(sorteio(w)) * raio; x = centro.x + Math.sin(a) * d; z = centro.z + Math.cos(a) * d; } else { x = entre(w, margem, w.lado - margem); z = entre(w, margem, w.lado - margem); }
    if (x < 2 || z < 2 || x > w.lado - 2 || z > w.lado - 2) continue; const p = pontoLivre(w, x, z, 0.8); if (p) return p;
  }
  return { x: limitar(centro?.x ?? w.lado / 2, 2, w.lado - 2), y: alturaEm(w, w.lado / 2, w.lado / 2) + RAIO, z: limitar(centro?.z ?? w.lado / 2, 2, w.lado - 2) };
}
// Escolhe `n` pontos espalhados: cada um é o mais longe dos já escolhidos entre alguns sorteados.
function espalhar(w, pontos, n, ja = [], k = 12) {
  const r = []; for (let i = 0; i < n; i++) {
    let m = null, md = -1; for (let j = 0; j < k; j++) {
      const p = pontos.length ? escolher(w, pontos) : qualquer(w); if (r.includes(p)) continue; let d = 1e9; for (const q of r) d = Math.min(d, distXZ(p, q)); for (const q of ja) d = Math.min(d, distXZ(p, q)); if (d > md) { md = d; m = p; }
    }
    if (m) r.push(m);
  }
  return r;
}

// ---------- itens ----------
export function criarItem(w, tipo, p, dados = {}, por) { const i = { // por: de quem caiu
    id: novoId(w, 'i'), tipo, x: p.x, y: p.y, z: p.z, vy: 0, dados, ...(por ? { por } : {}) }; w.itens.push(i); return i; }
const armaSorteada = w => { const s = sorteio(w), t = s < .32 ? 'faca' : s < .62 ? 'revolver' : s < .82 ? 'bastao' : 'granada'; return { arma: t, n: ARMAS[t].n }; };
export const standsPossiveis = l => Object.keys(STANDS).filter(id => id !== l?.stand?.id && !STANDS[id].foraDaFlecha);
export function acaoDoItem(w, l, i) { // o que este item faria por `l` agora (null: nada)
  if (i.tipo === 'flecha') return l.stand ? 'trocar' : 'despertar';
  if (i.tipo === 'flechaDourada') return l.stand && l.stand.nivel < (moduloDe(l)?.nivelFlecha ?? moduloDe(l)?.nivelMax ?? 1) ? 'melhorar' : null;
  if (i.tipo === 'cura') return l.vida < l.vidaMax - 1 ? 'curar' : null;
  if (i.tipo === 'arma') return !l.arma ? 'pegar' : l.arma.tipo === i.dados.arma ? 'juntar' : 'pegarTrocando'; return null;
}
function usarItem(w, l, i, acao) {
  const k = w.itens.indexOf(i); if (k < 0) return; w.itens.splice(k, 1); anotarPego(w, i, l); const antes = l.stand?.id;
  fato(w, 'pegou', { x: i.x, y: i.y, z: i.z, quem: l.id, item: i.id, tipo: i.tipo, acao, dados: i.dados });
  if (acao === 'trocar' || acao === 'despertar') { const L = standsPossiveis(l); if (L.length) darStand(w, l, escolher(w, L), 0); if (antes) fato(w, 'trocou', { x: l.x, y: l.y, z: l.z, quem: l.id, de: antes, para: l.stand?.id }); }
  else if (acao === 'melhorar') melhorar(w, l);
  else if (acao === 'curar') { const n = Math.min(i.dados.n || 45, l.vidaMax - l.vida); l.vida += n; fato(w, 'curou', { x: l.x, y: l.y, z: l.z, alvo: l.id, n }); }
  else if (acao === 'juntar') l.arma.n += i.dados.n;
  else { if (l.arma) largarArma(w, l); l.arma = { tipo: i.dados.arma, n: i.dados.n, rec: 0 }; }
}
function largarArma(w, l) { if (l.arma?.n > 0) criarItem(w, 'arma', soltar(w, l, 0.7), { arma: l.arma.tipo, n: l.arma.n }, l.id); l.arma = null; }
const soltar = (w, q, d) => { const l = posFora(w, q), a = sorteio(w) * TAU, x = limitar(l.x + Math.sin(a) * d, 1, w.lado - 1), z = limitar(l.z + Math.cos(a) * d, 1, w.lado - 1); return solidoEm(w, x, l.y, z) ? { x: l.x, y: l.y, z: l.z } : { x, y: l.y, z }; };
const DE_ENCOSTAR = { despertar: 1, melhorar: 1, curar: 1, juntar: 1, pegar: 1 }; // o resto troca algo que a pessoa já tem: só com o botão
// Índice dos itens (x e z nunca mudam): por casa de 8 m, e em 12 turnos para conferir o apoio. Só atalho: refeito sempre que a lista muda.
const indices = new WeakMap();
function indiceDe(w) {
  const L = w.itens; let I = indices.get(L); if (I && I.n === L.length && I.ult === L[L.length - 1]) return I; I = { n: L.length, ult: L[L.length - 1], casas: new Map(), turnos: Array.from({ length: 12 }, () => []), caindo: new Set() };
  for (const i of L) { const c = Math.floor(i.z / 8) * 4096 + Math.floor(i.x / 8), l = I.casas.get(c); if (l) l.push(i); else I.casas.set(c, [i]); i.n ??= +i.id.slice(1) || 0; I.turnos[i.n % 12].push(i); if (i.vy) I.caindo.add(i); } indices.set(L, I); return I;
}
const SONDA = { id: '', tipo: 'item', x: 0, y: 0, z: 0 }; // mede o tempo que passa no lugar de um item
function itens(w, dt) {
  const I = indiceDe(w);
  const cair = i => { // caem quando o apoio some
    SONDA.x = i.x; SONDA.y = i.y; SONDA.z = i.z; const h = dt * ritmoDe(w, SONDA); if (!h) return; const base = i.y - 0.3; if (base > alturaEm(w, i.x, i.z) + 0.02 && !solidoEm(w, i.x, base - 0.05, i.z)) { i.vy -= 9.8 * h; i.y = Math.max(alturaEm(w, i.x, i.z) + 0.3, i.y + i.vy * h); I.caindo.add(i); } else { i.vy = 0; I.caindo.delete(i); }
  };
  for (const i of [...I.caindo]) cair(i); for (const i of I.turnos[(12 - w.tick % 12) % 12]) if (!i.vy) cair(i);
  for (let k = 0; k < w.lutadores.length; k++) {
    const l = w.lutadores[k]; if (!l.participa || l.morto || l.ritmo === 0 || lugarDe(w, l)) continue;
    const bt = !!(l.cmd.b.trocar || l.cmd.b.pegar || l.cmd.pegar), aperta = bt && !l.jaPegou; l.jaPegou = bt; if (!aperta && (w.tick + k) % 4) continue; let m = null, md = PEGA, ma = null; const J = indiceDe(w);
    for (let z = Math.floor((l.z - PEGA) / 8); z <= Math.floor((l.z + PEGA) / 8); z++) for (let x = Math.floor((l.x - PEGA) / 8); x <= Math.floor((l.x + PEGA) / 8); x++) for (const i of J.casas.get(z * 4096 + x) || []) { const dx = i.x - l.x, dz = i.z - l.z; if (dx > md || dx < -md || dz > md || dz < -md) continue; const d = Math.hypot(dx, i.y - l.y, dz); if (d >= md) continue; const a = acaoDoItem(w, l, i); if (a) { m = i; md = d; ma = a; } }
    l.oferta = m ? { item: m.id, tipo: m.tipo, acao: ma } : null;
    if (m && (aperta || DE_ENCOSTAR[ma] && md < 1.1)) { usarItem(w, l, m, ma); l.oferta = null; }
  }
}

// ---------- armas simples ----------
function armas(w, dt) {
  for (const l of w.lutadores) {
    const a = l.arma; if (!a || l.morto) continue; const h = dt * l.ritmo; if (!h) continue; a.rec = Math.max(0, a.rec - h);
    const ap = !!l.cmd.b.arma; if (!ap || a.rec > 0 || l.tonto > 0) continue; const A = ARMAS[a.tipo], m = rumo(l), dt0 = RAIO + 0.25;
    a.rec = A.rec; const o = { x: l.x + m.x * dt0, y: l.y + 0.1 + m.y * dt0, z: l.z + m.z * dt0 };
    if (a.tipo === 'bastao') { F.socar?.(w, l, { x: l.x, y: l.y, z: l.z }, m, A.alcance, 0.4, 900, { tipo: 'bastao' }); fato(w, 'soco', { x: o.x, y: o.y, z: o.z, quem: l.id, E: 900, dx: m.x, dy: m.y, dz: m.z, arma: 'bastao' }); }
    else {
      const T = a.tipo === 'faca' ? { tipo: 'faca', r: 0.06, m: 0.16, dano: 11, vida: 6 } : a.tipo === 'revolver' ? { tipo: 'bala', r: 0.03, m: 0.0155, dano: 19, vida: 2 } : { tipo: 'granada', r: 0.09, m: 0.45, vida: 4, explode: 90000, quica: 0.35 }, up = a.tipo === 'granada' ? 0.22 : 0;
      F.atirar(w, l, { ...o, vx: m.x * A.v + l.vx, vy: (m.y + up) * A.v + l.vy, vz: m.z * A.v + l.vz, ...T });
    }
    if (--a.n <= 0) l.arma = null;
  }
}
// Sem Stand, o botão de ataque usa a arma que estiver na mão.
lei('comando', (w, l, c) => { if (l.arma && !l.stand && c.b.rajada) { c.b.arma = true; c.b.rajada = false; } });

// ---------- área segura ----------
const novoAlvo = (w, Z, f) => { const r = w.partida.raio0 * ETAPAS[f][2], s = Math.max(0, Z.r - r), a = sorteio(w) * TAU, d = Math.sqrt(sorteio(w)) * s * 0.9; return { x: limitar(Z.x + Math.sin(a) * d, 12, w.lado - 12), z: limitar(Z.z + Math.cos(a) * d, 12, w.lado - 12), r }; };
function zona(w, dt) {
  const Z = w.zona, h = dt; /* a área e o relógio são da partida inteira: nenhum círculo os para, apressa ou devolve */ if (Z.fase === undefined || Z.fase >= ETAPAS.length && !Z.fecha) { dano(w, dt); return; }
  if (h) {
    Z.falta -= h;
    if (Z.fecha) { const k = Math.min(1, h / Math.max(h, Z.falta + h)); Z.x += (Z.alvo.x - Z.x) * k; Z.z += (Z.alvo.z - Z.z) * k; Z.r += (Z.alvo.r - Z.r) * k; }
    if (Z.falta <= 0) {
      if (!Z.fecha) { Z.fecha = true; Z.falta = Z.total = ETAPAS[Z.fase][1]; Z.dano = ETAPAS[Z.fase][3]; fato(w, 'zonaFecha', { x: Z.alvo.x, y: 0, z: Z.alvo.z, fase: Z.fase, r: Z.alvo.r }); }
      else { Z.x = Z.alvo.x; Z.z = Z.alvo.z; Z.r = Z.alvo.r; Z.fecha = false; Z.fase++; if (Z.fase < ETAPAS.length) { avisarZona(w); entrega(w); } else { Z.alvo = null; Z.falta = 0; } }
    } else if (!Z.fecha && Z.falta < 15 && Z.falta + h >= 15) fato(w, 'zonaPerto', { x: Z.alvo.x, y: 0, z: Z.alvo.z, falta: 15 });
  }
  dano(w, dt);
}
function avisarZona(w) { const Z = w.zona; Z.falta = Z.total = ETAPAS[Z.fase][0]; Z.fecha = false; Z.alvo = novoAlvo(w, Z, Z.fase); Z.dano = ETAPAS[Math.max(0, Z.fase - 1)][3]; fato(w, 'zonaAviso', { x: Z.alvo.x, y: 0, z: Z.alvo.z, r: Z.alvo.r, fase: Z.fase, falta: Z.falta }); }
export const foraDaZona = (w, l) => { const p = posFora(w, l); return Math.hypot(p.x - w.zona.x, p.z - w.zona.z) - w.zona.r; };
function dano(w, dt) {
  const Z = w.zona; if (!(Z.dano > 0)) return;
  for (const l of w.lutadores) {
    if (l.morto || !l.participa || l.ritmo === 0 || foraDaZona(w, l) <= 0) { if (l.fora) l.fora = 0; continue; }
    l.fora = (l.fora || 0) + dt * l.ritmo; if (l.fora >= 0.5) { l.fora -= 0.5; F.ferir(w, l, { dano: Z.dano * 0.5, tipo: 'zona', x: l.x, y: l.y, z: l.z }); }
  }
}
// A cada etapa caem suprimentos dentro da próxima área; todos ficam sabendo onde.
function entrega(w) {
  const Z = w.zona, pts = pontosDeItem(w).filter(p => Math.hypot(p.x - Z.alvo.x, p.z - Z.alvo.z) < Z.alvo.r * 0.9);
  const um = () => pts.length ? { ...escolher(w, pts) } : qualquer(w, 6, Z.alvo, Z.alvo.r * 0.85);
  if (Z.fase <= 5) { const i = criarItem(w, 'flechaDourada', um()); fato(w, 'entrega', { x: i.x, y: i.y, z: i.z, item: i.id, tipo: i.tipo }); (w.partida.entregas ||= []).push(i.id); }
  for (let k = 0; k < Math.max(1, 5 - Z.fase); k++) criarItem(w, 'cura', um(), { n: 45 }); for (let k = 0; k < 3 - (Z.fase >> 1); k++) criarItem(w, 'flecha', um());
}

// ---------- vida, quedas e fim ----------
// Ninguém cai do nada. Cada pessoa tem um fôlego de 45 de dano, que volta a 20 por segundo; o que passa disso não entra, venha de um golpe
// gigante, de uma laje, de vários de uma vez ou de tudo o que bateu com o tempo parado. Da vida cheia até cair passam pelo menos uns 3 s.
// Só ficam de fora a área que fecha e o que a pessoa vê chegando: destino do Bites the Dust e o encontro de dois eus.
const SEM_FREIO = { zona: 1, aniquilacao: 1, duplicata: 1, arrancar: 1, destino: 1, btd: 1 }, INTEIRO = 45, PARADO = 55, ESVAZIA = 20;
lei('dano', (w, l, d) => {
  if (!w.partida.ativa || !l.participa || !(d.dano > 0)) return;
  if (!(d.proprio || SEM_FREIO[d.tipo])) { const preso = l.ritmo === 0, p = l.pancada && w.t >= l.pancada.t ? Math.max(0, l.pancada.n - (preso && l.guardado ? 0 : w.t - l.pancada.t) * ESVAZIA) : 0; d.dano = Math.max(0, Math.min(d.dano, (preso ? PARADO : INTEIRO) - p)); // para quem está no tempo parado, a parada toda é um golpe só: o fôlego não volta enquanto isso
    l.pancada = { n: p + d.dano, t: w.t }; }
  if (d.dano > 0.05) { // os últimos golpes, somados por autor e tipo, para a pessoa saber o que a derrubou
    const L = l.golpes ||= [], u = L.find(g => g.tipo === d.tipo && g.autor === (d.autor ?? null) && w.t - g.t < 2 && w.t >= g.t); if (u) { u.n += d.dano; u.t = w.t; } else { L.push({ tipo: d.tipo, autor: d.autor ?? null, n: d.dano, t: w.t }); if (L.length > 6) L.shift(); }
  }
}, 100);
function recuperar(w, dt) { for (const l of w.lutadores) if (l.participa && !l.morto && l.vida < l.vidaMax && l.ritmo && w.t - (l.ultimo?.t ?? -99) > 10) l.vida = Math.min(l.vidaMax, l.vida + 0.8 * dt * Math.min(2, l.ritmo)); }
// Alguém de pé que ainda pode desfazer a queda de `q`: tem um Mandom, e `q` caiu dentro do círculo dele (com a folga do que se anda nesse tempo).
export const mandomVivo = (w, q) => w.lutadores.some(l => !l.morto && l.participa && l.stand && (l.stand.id === 'mandom' || moduloDe(l)?.desfazMortes) && (!q || alemDaArea(criarAreaEm(w, l), posFora(w, q)) < 12));
export const aindaVolta = (w, l) => l.morto && w.t - l.mortoEm < ESPERA_MANDOM && mandomVivo(w, l); // a tela de quem caiu usa isto
function quedas(w) {
  const P = w.partida;
  for (const l of w.lutadores) if (l.participa && l.morto && !l.colocacao) {
    l.colocacao = emPe(w) + 1; P.ordem.push(l.id); l.oferta = null; largarArma(w, l);
    if (l.nivelAntes > 0) criarItem(w, 'flechaDourada', soltar(w, l, 0.9), {}, l.id); if (l.vidaMax) criarItem(w, 'cura', soltar(w, l, 0.8), { n: 25 }, l.id);
    fato(w, 'caiu', { x: l.x, y: l.y, z: l.z, quem: l.id, autor: l.ultimo?.autor ?? null, lugar: l.colocacao, restam: emPe(w) });
  } else if (l.participa && !l.morto) l.nivelAntes = l.stand ? l.stand.nivel : 0; // comum.js tira o Stand de quem morre
  const vivosAgora = participantes(w).filter(l => !l.morto); P.restam = vivosAgora.length;
  if (P.vencedor || vivosAgora.length > 1) { P.pendente = false; return; }
  P.pendente = w.lutadores.some(l => l.participa && aindaVolta(w, l)); if (P.pendente) return;
  const v = vivosAgora[0] || w.lutadores.find(l => l.id === P.ordem[P.ordem.length - 1]); if (!v) return;
  v.colocacao = 1; P.vencedor = v.id; P.viva = false; P.fimEm = w.t; P.total = w.t - P.desde; fato(w, 'fim', { x: v.x, y: v.y, z: v.z, vencedor: v.id });
}
// Itens e área agem antes dos passos dos Stands, para `pegou` e `dano` serem vistos por eles.
lei('passo', (w, dt) => { if (!w.partida.ativa) return; itens(w, dt); armas(w, dt); zona(w, dt); recuperar(w, dt); }, -50);
sistemas.partida = (w, dt) => { if (w.partida.ativa) quedas(w); };

export function iniciarPartida(w, { bots = 29, dificuldade = 'dificil', eu = null, flechas, douradas, curas, armas: nArmas, ritmo = 1 } = {}) {
  F.ensaiar?.(); const n = bots + (eu ? 1 : 0), nasce = espalhar(w, pontosDeNascimento(w), n, [], 16), escala = Math.min(1.5, w.lado / 640);
  w.zona = { id: 'zona', tipo: 'zona', x: w.lado / 2, y: 0, z: w.lado / 2, vx: 0, vy: 0, vz: 0, r: w.lado * 0.72, alvo: null, dano: 0, fase: 0, fecha: false, falta: 0, total: 0 };
  w.partida = { ativa: true, viva: true, vencedor: null, desde: w.t, total: 0, dificuldade, eu: null, ordem: [], pendente: false, restam: n, raio0: w.lado * 0.72 };
  const nomes = batizar(w, bots, eu?.nome);
  if (eu) { const l = criarLutador(w, { ...nasce[0], nome: eu.nome || 'Você', visual: eu.visual || {}, bot: false }); l.participa = true; w.partida.eu = l.id; }
  for (let i = 0; i < bots; i++) { const l = criarLutador(w, { ...nasce[i + (eu ? 1 : 0)], nome: nomes[i].nome, bot: true, visual: {} }); l.participa = true; l.ia = { persona: nomes[i].persona, dificuldade }; }
  const P = pontosDeItem(w), usados = [], fora = P.filter(p => p.onde && p.onde !== 'dentro'), por = (tipo, q, dados, L = P) => { for (const p of espalhar(w, L.length ? L : P, q, usados.slice(-120), 5)) { usados.push(p); criarItem(w, tipo, p, dados ? dados() : {}); } };
  for (const l of w.lutadores) if (l.participa && flechas === undefined) { const c = (fora.length ? fora : P).filter(p => { const d = distXZ(p, l); return d > 14 && d < 50; }); criarItem(w, 'flecha', c.length ? escolher(w, c) : qualquer(w, 6, l, 40)); } // ninguém nasce longe demais da primeira flecha
  { const q = flechas ?? Math.round(n * 3.4), f = Math.round(q * 0.6); por('flecha', f, null, fora); por('flecha', q - f); } por('flechaDourada', douradas ?? Math.max(1, Math.round(5 * escala))); por('cura', curas ?? Math.round(n * 1.6), () => ({ n: 45 })); por('arma', nArmas ?? Math.round(n * 1.5), () => armaSorteada(w));
  avisarZona(w); return w.partida;
}
// Quem a câmera segue depois da queda: primeiro quem derrubou, depois passa pelos vivos.
export function espectador(w, id, passo = 1) {
  const v = participantes(w).filter(l => !l.morto); if (!v.length) return null; const i = v.findIndex(l => l.id === id); if (i >= 0) return passo ? v[(i + passo + v.length) % v.length].id : id;
  const eu = w.lutadores.find(l => l.id === id), a = v.find(l => l.id === eu?.ultimo?.autor); return (a || v[0]).id;
}
export { VIDA, sabe };
