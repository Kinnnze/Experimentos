// O que aparece por cima do jogo. DOM + CSS; só o mini-mapa e a bússola são telas de pintura. Nada é reescrito sem mudar.
import { limitar } from '../sim/base.js';
import { enxerga } from '../sim/leis.js';
import { posFora } from '../sim/voxel.js';
import { icone } from './icones.js';
import { criarMapa, bairroEm, bairrosDe } from './mapa.js';
import { horaDe, formatar } from './relogio.js';
import { NOME_TECLA } from './controles.js';
import { ESQUIVA } from '../sim/fisica.js';
import { resumoDe } from './resumos.js';
import { ARMAS } from '../sim/partida.js';

export const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
export const limpo = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mudou = new WeakMap();
const poe = (e, k, v) => { let m = mudou.get(e); if (!m) mudou.set(e, m = {}); if (m[k] === v) return false; m[k] = v; return true; };
export const texto = (e, v) => { if (poe(e, 't', v)) e.textContent = v; };
const classe = (e, c, v) => { if (poe(e, 'c' + c, !!v)) e.classList.toggle(c, !!v); };
const varr = (e, k, v) => { if (poe(e, k, v)) e.style.setProperty(k, v); };
const some = (e, v) => { if (e.hidden !== v) e.hidden = v; };
export const escuro = cor => { const m = /^#?(..)(..)(..)/.exec(cor || '') || [0, 'ff', 'ff', 'ff'], [r, g, b] = m.slice(1).map(q => parseInt(q, 16)); return r * .3 + g * .59 + b * .11 < 115; };

// Lugar de cada botão a partir do canto do polegar (para dentro, para cima), em px na escala 1.
export const SLOTS = {
  b0: { x: 48, y: 50, r: 34 }, pular: { x: 123, y: 35, r: 26 }, b1: { x: 109, y: 96, r: 26 }, b2: { x: 53, y: 127, r: 26 },
  b3: { x: 183, y: 86, r: 24 }, b4: { x: 158, y: 138, r: 24 }, b5: { x: 114, y: 172, r: 24 }, pegar: { x: 187, y: 30, r: 23 }, b6: { x: 60, y: 189, r: 24 }, cancelar: { x: 116, y: 230, r: 24 },
};
const TOPO = 58, ALTO = 230 + 24, LARGO = 187 + 23, R_MIN = 22; // R_MIN: nenhum alvo de toque fica menor que 44 px
// Peças que podem ser arrumadas. Lugar: [ax, ay, x, y], a partir da borda ax (e, m, d) e ay (t, m, b), para dentro, na escala 1.
// some: pode ser escondida. troca: muda de lado no modo canhoto. Nos botões e no analógico o lugar é o do centro.
export const PECAS = {
  mapa: { nome: 'Mini-mapa', some: 1, d: ['e', 't', 0, 0], e: ['e', 't', 0, 0] },
  bussola: { nome: 'Bússola', some: 1, d: ['m', 't', 0, 0], e: ['m', 't', 26, 44] },
  relogio: { nome: 'Relógio', some: 1, d: ['m', 't', 0, 22], e: ['m', 't', 26, 66] },
  zona: { nome: 'Aviso da área', d: ['m', 't', 0, 49], e: ['m', 't', 26, 93] },
  contas: { nome: 'De pé e abates', some: 1, d: ['d', 't', 46, 4], e: ['d', 't', 46, 4] },
  pausa: { nome: 'Pausa', d: ['d', 't', 0, 0], e: ['d', 't', 0, 0] },
  feed: { nome: 'Lista de quedas', some: 1, d: ['d', 't', 0, 45], e: ['d', 't', 0, 128] },
  cartao: { nome: 'Cartão do Stand', some: 1, troca: 1, d: ['e', 't', 0, 112], e: ['e', 't', 0, 154] },
  aviso: { nome: 'Avisos', some: 1, d: ['m', 't', 0, 96], e: ['m', 't', 0, 208] },
  vida: { nome: 'Vida e fôlego', d: ['m', 'b', 0, 4], e: ['e', 't', 4, 114] },
  oferta: { nome: 'Item ao alcance', troca: 1, d: ['m', 'b', -20, 50], e: ['m', 'm', 0, 86] },
  direcional: { nome: 'Analógico', troca: 1, r: 44, d: ['e', 'b', 100, 92], e: ['e', 'b', 84, 96] },
  pular: { nome: 'Pular' }, b0: { nome: 'Ataque' }, b1: { nome: 'Poder 2' }, b2: { nome: 'Poder 3' }, b3: { nome: 'Poder 4' }, b4: { nome: 'Poder 5' }, b5: { nome: 'Poder 6' }, b6: { nome: 'Arma na mão' }, pegar: { nome: 'Pegar' }, cancelar: { nome: 'Cancelar mira' },
};

const CURTO = { 'Vazio Ilimitado': 'Vazio', 'Soco com Azul': 'Soco azul', 'Rotação dourada': 'Dourada', 'Bites the Dust': 'Bites Dust', 'Soco de vida': 'Vida' }; // o nome inteiro aparece no cartão
export function criarHud(raiz, { ajustes, controles, moduloDe, botoesDe, situacaoDe, podeArrancar, nomeDe, corDe, aoPausar, aoTrocar }) {
  const peca = (id, x) => `<div class="peca" data-p="${id}">${x}</div>`, h = el('div', 'hud'); h.innerHTML = `
  <div class="vinheta"></div>
  ${peca('mapa', '<div class="mapa" data-ui role="button" aria-label="Abrir mapa"><canvas></canvas></div><span class="bairro"></span>')}
  ${peca('bussola', '<canvas class="bussola"></canvas>')}
  ${peca('relogio', '<div class="relogio" role="timer" aria-label="Relógio do universo"><b></b><i>:</i><b></b><i>,</i><b></b></div>')}
  ${peca('contas', '<div class="linha"><div class="conta vivos"><b></b><span>de pé</span></div><div class="conta abates"><b></b><span>abates</span></div></div>')}
  ${peca('pausa', `<button class="pausa" data-ui aria-label="Pausar">${icone('menu')}</button>`)}
  ${peca('feed', '<ul class="feed"></ul>')}
  ${peca('vida', '<div class="vida"><div class="nome"><span class="stand"></span><b class="num"></b></div><div class="barra"><i class="atras"></i><i class="cheia"></i></div><div class="folego"><i></i></div></div>')}
  <div class="cruz"><i></i><i></i><i></i><i></i><u></u><em></em></div><svg class="pontaria" aria-hidden="true"><path class="q"/><path class="f"/><path class="t"/><path class="m f"/><path class="m"/></svg><div class="alvo" hidden><span></span><div><i></i></div><b></b></div>
  <div class="numeros"></div><div class="rumos"></div>
  <div class="direcional" hidden><i></i></div><div class="trava" hidden>${icone('cadeado')}</div>
  <div class="botoes"></div>
  ${peca('oferta', '<div class="oferta" hidden><div class="txt"></div><button data-ui class="manter">Manter</button></div>')}
  ${peca('zona', '<div class="zona" hidden></div><div class="zona fora destino" role="alert" hidden></div>')}
  ${peca('cartao', '<div class="cartao" hidden></div>')}${peca('aviso', '<div class="aviso" role="status" hidden></div>')}
  <div class="espectador" hidden><button data-ui class="ant" aria-label="Anterior">‹</button><div><small>Assistindo</small><b></b></div><button data-ui class="prox" aria-label="Próximo">›</button><button data-ui class="sair">Resultado</button></div>
  <div class="mapao" data-ui hidden><canvas width="720" height="720"></canvas></div>`;
  raiz.append(h); const $ = s => h.querySelector(s), mapa = criarMapa(), cMini = $('.mapa canvas'), cBus = $('.bussola'), cMao = $('.mapao canvas');
  const R = { rel: [...h.querySelectorAll('.relogio b')], relogio: $('.relogio'), vivos: $('.vivos b'), abates: $('.abates b'), bairro: $('.bairro'), zona: $('.zona'), feed: $('.feed'), vida: $('.vida'), stand: $('.stand'), num: $('.num'), cheia: $('.cheia'), atras: $('.atras'), folego: $('.folego i'), cruz: $('.cruz'), alvo: $('.alvo'), alvoN: $('.alvo span'), alvoV: $('.alvo i'), alvoD: $('.alvo b'), cruzT: $('.cruz em'), pont: $('.pontaria'), pQ: $('.pontaria .q'), pF: $('.pontaria .f'), pT: $('.pontaria .t'), pMF: $('.pontaria .m.f'), pM: $('.pontaria .m:not(.f)'), dir: $('.direcional'), dirI: $('.direcional i'), trava: $('.trava'), botoes: $('.botoes'), oferta: $('.oferta'), ofertaT: $('.oferta .txt'), manter: $('.manter'), cartao: $('.cartao'), aviso: $('.aviso'), esp: $('.espectador'), espN: $('.espectador b'), mapao: $('.mapao'), vinheta: $('.vinheta') };
  let L = 640, A = 360, escala = 1, assinatura = '', bots = new Map(), editando = false, tMini = 0, tBus = 0, horaAnt = null, saltoT = 0, avisoT = 0, cartaoT = 0, vistos = new Set(), vidaAtras = 1, standAnt, ignorado = null, itemPerto = null, troca = false, marca = 0;
  const alternarMapa = v => { R.mapao.hidden = v === undefined ? !R.mapao.hidden : !v; };
  const manter = () => { if (itemPerto) ignorado = itemPerto.id; };
  // `pointerup` e não `click`: com vários dedos na tela o navegador não gera click para todos
  const tocou = (e, f) => { let id = null; e.addEventListener('pointerdown', q => { id = q.pointerId; }); e.addEventListener('pointerup', q => { if (q.pointerId === id) f(); id = null; }); e.addEventListener('click', q => { if (q.detail === 0) f(); }); };
  tocou($('.pausa'), () => aoPausar()); tocou($('.mapa'), () => alternarMapa()); tocou(R.mapao, () => alternarMapa(false)); tocou(R.manter, manter);
  tocou($('.ant'), () => aoTrocar(-1)); tocou($('.prox'), () => aoTrocar(1)); tocou($('.sair'), () => aoTrocar(0));

  // ---- botões
  const empe = () => A > L;
  const lado = () => empe() ? 'empe' : 'deitado', PE = {}; for (const e of h.querySelectorAll('.peca')) PE[e.dataset.p] = e;
  const medidas = {}, caixas = {}; let rascunho = null, borda = { t: 8, d: 10, b: 8, e: 10 }, escalaH = 1; // rascunho: { id, rec } enquanto a peça é arrastada
  const mexida = id => rascunho?.id === id ? rascunho.rec : ajustes.v.pos[lado()][id] || {};
  const lerBorda = () => { const s = getComputedStyle(h), q = n => parseFloat(s.getPropertyValue(n)) || 0; borda = { t: q('padding-top'), d: q('padding-right'), b: q('padding-bottom'), e: q('padding-left') }; };
  const VIRA = { e: 'd', d: 'e', m: 'm' }, virada = id => ajustes.v.canhoto && (PECAS[id].troca || SLOTS[id]); // o que muda de lado no canhoto é guardado como se fosse destro
  function lugarDe(id) { // [ax, ay, x, y] já do lado certo
    const p = mexida(id), b = SLOTS[id] ? ['d', 'b', SLOTS[id].x, SLOTS[id].y] : PECAS[id][empe() ? 'e' : 'd'], q = p.x === undefined ? [...b] : [p.ax || b[0], p.ay || b[1], p.x, p.y];
    if (virada(id)) { if (q[0] === 'm') q[2] = -q[2]; q[0] = VIRA[q[0]]; } return q;
  }
  const px = (a, v, i, f, T, k) => a === 'm' ? T / 2 + v * k : a === 'e' || a === 't' ? i + v * k : T - f - v * k, naTela = (v, m, i, f, T) => Math.max(i + m, Math.min(T - f - m, v));
  // Peça comum: presa pela borda mais perto, para crescer para dentro. O lugar é o dessa borda (ou o do meio).
  function porPeca(id) {
    const e = PE[id], p = mexida(id), k = escalaH * (p.k ?? 1), [ax, ay, x, y] = lugarDe(id); classe(e, 'fora', p.off && PECAS[id].some); varr(e, 'opacity', (p.o ?? 100) / 100);
    const w0 = e.offsetWidth, h0 = e.offsetHeight; if (w0 && h0) medidas[id] = [w0, h0]; const [w, a] = (medidas[id] || [0, 0]).map(v => v * k), fx = ax === 'm' ? 0 : ax === 'e' ? w / 2 : -w / 2, fy = ay === 'm' ? 0 : ay === 't' ? a / 2 : -a / 2;
    const cx = naTela(px(ax, x, borda.e, borda.d, L, escalaH) + fx, Math.min(w, L - borda.e - borda.d) / 2, borda.e, borda.d, L), cy = naTela(px(ay, y, borda.t, borda.b, A, escalaH) + fy, Math.min(a, A - borda.t - borda.b) / 2, borda.t, borda.b, A); caixas[id] = { x: cx, y: cy, w, h: a, k };
    varr(e, 'transform-origin', (ax === 'e' ? '0' : ax === 'd' ? '100%' : '50%') + ' ' + (ay === 't' ? '0' : ay === 'b' ? '100%' : '50%')); varr(e, 'transform', `translate(${Math.round((cx - fx) * 10) / 10}px,${Math.round((cy - fy) * 10) / 10}px) translate(${ax === 'e' ? 0 : ax === 'd' ? -100 : -50}%,${ay === 't' ? 0 : ay === 'b' ? -100 : -50}%) scale(${Math.round(k * 1000) / 1000})`);
  }
  const lugarBt = id => { const [ax, ay, x, y] = lugarDe(id), p = mexida(id), r = Math.max(R_MIN, (SLOTS[id]?.r ?? PECAS[id].r) * escala * (p.k ?? 1)), s = SLOTS[id] ? Math.min(escala, cabe) : escala; return { r, x: px(ax, x, borda.e, borda.d, L, s), y: px(ay, y, borda.t, borda.b, A, s), solto: p.x === undefined }; };
  let cabe = 9;
  function zonasAgora() { const z = []; for (const [id, b] of bots) if (!b.e.hidden || id === 'cancelar') z.push({ id, x: b.x, y: b.y, r: b.r, modo: b.modo }); controles.definirZonas(z); }
  function porBotoes() {
    escala = ajustes.v.tamanho / 100 * limitar(Math.min(L, A) / 400, .94, 1.3); cabe = Math.min((A - TOPO - borda.b) / ALTO, L * .62 / LARGO);
    const F = []; for (const id in SLOTS) F.push({ id, ...lugarBt(id) });
    const prende = q => { q.x = naTela(q.x, q.r + 3, borda.e - 6, borda.d - 6, L); q.y = naTela(q.y, q.r + 3, 4, 2, A); }; for (const q of F) prende(q);
    // Grandes demais para a tela, ou pequenos a ponto de baterem no tamanho mínimo de toque: os que não foram mexidos se afastam até deixarem de se cobrir.
    if (escala > cabe || F.some(q => q.solto && SLOTS[q.id].r * escala < R_MIN)) for (let n = 0; n < 60; n++) { let bate = false; for (const a of F) for (const b of F) { if (a === b || !b.solto) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.r + b.r + 5 - d; if (m <= .3) continue; bate = true; const f = m * (a.solto ? .5 : 1) / d; b.x += dx * f; b.y += dy * f; if (a.solto) { a.x -= dx * f; a.y -= dy * f; } } for (const q of F) prende(q); if (!bate) break; }
    for (const q of F) { caixas[q.id] = { x: q.x, y: q.y, r: q.r, w: q.r * 2, h: q.r * 2 }; for (const b of bots.values()) if (b.slot === q.id) { b.x = q.x; b.y = q.y; b.r = q.r; varr(b.e, '--r', q.r.toFixed(1)); varr(b.e, 'opacity', (mexida(q.id).o ?? ajustes.v.opacidade) / 100); varr(b.e, 'transform', `translate(${(q.x - q.r).toFixed(1)}px,${(q.y - q.r).toFixed(1)}px)`); } }
    const d = lugarBt('direcional'); d.r = Math.max(32, d.r); d.x = naTela(d.x, d.r + 4, borda.e - 6, borda.d - 6, L); d.y = naTela(d.y, d.r + 4, 0, 0, A); caixas.direcional = { x: d.x, y: d.y, r: d.r, w: d.r * 2, h: d.r * 2 }; varr(R.dir, 'opacity', (mexida('direcional').o ?? 100) / 100);
    controles.definirDirecional({ x: d.x, y: d.y, r: d.r, fixo: ajustes.v.fixo }); zonasAgora();
  }
  function arrumar() {
    lerBorda(); escalaH = ajustes.v.hud / 100 * limitar(Math.min(L, A) / 412, .94, 1.45); classe(h, 'canhoto', ajustes.v.canhoto); for (const id in PE) porPeca(id); porBotoes(); if (editando) descanso(); else telas();
  }
  function telas() { const d = Math.min(2, devicePixelRatio || 1); for (const c of [cMini, cBus]) { const q = c.getBoundingClientRect(), l = Math.round(q.width * d), a = Math.round(q.height * d); if (l && (c.width !== l || c.height !== a)) { c.width = l; c.height = a; } } }
  try { const ob = new ResizeObserver(l => { for (const i of l) porPeca(i.target.dataset.p); }); for (const id in PE) ob.observe(PE[id]); } catch { /* navegador antigo: fica onde estava */ }
  // Centro da peça em px → registro para guardar. Prende na borda do terço da tela em que ela está.
  function registro(id, x, y) {
    const c = caixas[id], r = c.r, ate = { ...mexida(id) }; let ax, ay, vx, vy, k;
    if (r) { k = SLOTS[id] ? Math.min(escala, cabe) : escala; ax = SLOTS[id] ? (virada(id) ? 'e' : 'd') : x < L / 2 ? 'e' : 'd'; ay = 'b'; vx = ax === 'e' ? x - borda.e : L - borda.d - x; vy = A - borda.b - y; }
    else { k = escalaH; ax = x < L * .36 ? 'e' : x > L * .64 ? 'd' : 'm'; ay = y < A * .36 ? 't' : y > A * .64 ? 'b' : 'm'; vx = ax === 'm' ? x - L / 2 : ax === 'e' ? x - c.w / 2 - borda.e : L - borda.d - x - c.w / 2; vy = ay === 'm' ? y - A / 2 : ay === 't' ? y - c.h / 2 - borda.t : A - borda.b - y - c.h / 2; }
    if (virada(id)) { if (ax === 'm') vx = -vx; ax = VIRA[ax]; } const n = v => Math.round(v / k * 10) / 10; return { ...ate, ax, ay, x: n(vx), y: n(vy) };
  }
  function criarBotao(id, slot, { nome, ic, cor, modo = 'toque', tecla }) {
    const e = el('div', 'bt ' + slot, `<div class="ic">${icone(ic)}</div><em></em><span>${limpo(nome)}</span>${tecla ? `<kbd>${tecla}</kbd>` : ''}`); e.dataset.id = id; e.style.setProperty('--cor', cor); if (escuro(cor)) e.classList.add('escuro');
    R.botoes.append(e); const b = { e, em: e.querySelector('em'), sp: e.querySelector('span'), slot, modo, nome }; bots.set(id, b); return b;
  }
  const ICARMA = { faca: 'faca', revolver: 'pistola', bastao: 'bastao', granada: 'bomba' };
  function lista(eu) { // os botões de agora: os do Stand, mais a arma que estiver na mão
    const a = eu?.arma, S = eu?.stand && moduloDe(eu), arma = a && { nome: ARMAS[a.tipo]?.nome || 'Arma', icone: ICARMA[a.tipo] || 'faca', modo: a.tipo === 'granada' ? 'mira' : 'segurar', recarga: 0 };
    if (!S) return [{ id: 'rajada', nome: 'Soco', icone: 'soco', modo: 'segurar', recarga: 0, ...arma }]; const l = botoesDe(eu).slice(0, 6); if (a) l.push({ ...arma, id: 'arma' }); return l; // a arma tem vaga própria (b6)
  }
  let ultEu = null;
  function montar(eu) {
    ultEu = eu; if (editando) return lista(eu);
    const S = eu?.stand && moduloDe(eu), l = lista(eu), as = (S ? eu.stand.id + eu.stand.nivel : '-') + (eu?.arma?.tipo || '') + l.map(b => b.id).join(); if (as === assinatura) return l; assinatura = as;
    R.botoes.textContent = ''; bots = new Map(); const cor = S ? corDe(eu) : '#ffffff';
    l.forEach((b, i) => criarBotao(b.id, b.id === 'arma' ? 'b6' : 'b' + i, { nome: CURTO[b.nome] || b.nome, ic: b.icone || b.id, cor: i ? '#ffffff' : cor, modo: b.modo, tecla: b.id === 'arma' ? 'T' : NOME_TECLA[i] })); varr(h, '--stand', cor);
    criarBotao('pular', 'pular', { nome: 'Pular', ic: 'salto', cor: '#ffd91a', tecla: 'Espaço' }); criarBotao('pegar', 'pegar', { nome: 'Pegar', ic: 'flecha', cor: '#4be38a', tecla: 'F' }).e.hidden = true; criarBotao('cancelar', 'cancelar', { nome: 'Cancelar', ic: 'x', cor: '#ff6b6b', tecla: 'X' }).e.hidden = true;
    controles.definirBotoes(l.map(b => b.id)); porBotoes(); return l;
  }
  // Na edição aparecem todas as vagas: o Stand de agora empresta nome e desenho às que usa.
  function montarTudo() {
    const S = ultEu?.stand && moduloDe(ultEu), l = lista(ultEu).filter(b => b.id !== 'arma'); R.botoes.textContent = ''; bots = new Map(); assinatura = '';
    for (let i = 0; i < 7; i++) { const b = l[i], arma = i === 6; criarBotao('v' + i, 'b' + i, { nome: arma ? 'Arma' : b ? CURTO[b.nome] || b.nome : i ? `Poder ${i + 1}` : 'Ataque', ic: arma ? 'faca' : b ? b.icone || b.id : 'mais', cor: i || !S ? '#ffffff' : corDe(ultEu) }); }
    criarBotao('pular', 'pular', { nome: 'Pular', ic: 'salto', cor: '#ffd91a' }); criarBotao('pegar', 'pegar', { nome: 'Pegar', ic: 'flecha', cor: '#4be38a' }); criarBotao('cancelar', 'cancelar', { nome: 'Cancelar', ic: 'x', cor: '#ff6b6b' });
  }
  const descanso = () => { const c = caixas.direcional; R.dir.hidden = false; R.dir.style.width = R.dir.style.height = c.r * 2 + 'px'; R.dir.style.transform = `translate(${c.x - c.r}px,${c.y - c.r}px)`; R.dirI.style.transform = ''; classe(R.dir, 'parado', !editando); classe(R.dir, 'corre', false); };
  function estado(w, eu, l, cmd) {
    const sit = eu.stand ? situacaoDe(w, eu) : [], st = eu.stand; for (const b of l) {
      const q = bots.get(b.id); if (!q) continue; const ar = eu.arma && (b.id === 'arma' || !st), s = sit.find(z => z.botao === b.id) || (ar ? { texto: eu.arma.tipo === 'bastao' ? '' : eu.arma.n, canto: 1 } : {}), rec = ar ? eu.arma.rec : st?.rec?.[b.id] || 0, total = ar ? ARMAS[eu.arma.tipo]?.rec || 1 : b.recarga || rec || 1, pre = st?.preparo?.botao === b.id ? st.preparo : null;
      const fal = rec > 0 ? limitar(rec / total, 0, 1) : 0, arco = pre ? 1 - pre.resta / pre.total : s.ligado && s.progresso !== undefined ? s.progresso : fal; let t = s.texto !== undefined && s.texto !== '' ? String(s.texto).replace('.', ',') : fal > 0 && !s.ligado ? (rec < 3 ? rec.toFixed(1).replace('.', ',') : '' + Math.ceil(rec)) : '';
      varr(q.e, '--p', Math.round(arco * 100) / 100); classe(q.e, 'recarrega', fal > 0 && !s.ligado && !pre); classe(q.e, 'ligado', s.ligado || pre); classe(q.e, 'bloqueado', s.bloqueado || b.folego && eu.folego < b.folego); const fala = /[a-zà-ú]{4,}/i.test(t || ''), nm = fala ? t[0].toUpperCase() + t.slice(1) : q.nome; if (fala) t = ''; if (poe(q.e, 'nm', nm)) q.sp.textContent = nm; texto(q.em, t); classe(q.e, 'comTexto', t); classe(q.e, 'soma', t && !(fal > 0) && !s.ligado && !pre); classe(q.e, 'aperta', controles.segurando(b.id));
    }
    { const p = bots.get('pular').e, f = limitar((eu.esquiva || 0) / ESQUIVA.recarga, 0, 1); classe(p, 'ligado', f > 0); if (f > 0) varr(p, '--p', Math.round((1 - f) * 50) / 50); } // o anel em volta do pulo enche; quando some, a esquiva está pronta
    for (const n of ['pular', 'pegar']) classe(bots.get(n).e, 'aperta', controles.segurando(n)); const c = bots.get('cancelar'), mostra = !!cmd?.mirando && !cmd.repetindo; some(c.e, !mostra); classe(c.e, 'aperta', cmd?.cancelando); classe(R.cruz, 'mira', cmd?.apontando || mostra);
  }

  // ---- direcional
  function direcional() {
    const d = controles.direcional, on = !!d && !d.trava, c = caixas.direcional; some(R.trava, !(d && (d.trava || d.pronta || d.corre))); classe(R.trava, 'presa', d?.trava || d?.pronta);
    if (on) { const m = Math.hypot(d.x - d.x0, d.y - d.y0), k = Math.min(1, d.r / (m || 1)); some(R.dir, false); classe(R.dir, 'parado', false); R.dir.style.width = R.dir.style.height = d.r * 2 + 'px'; R.dir.style.transform = `translate(${d.x0 - d.r}px,${d.y0 - d.r}px)`; R.dirI.style.transform = `translate(${(d.x - d.x0) * k}px,${(d.y - d.y0) * k}px)`; classe(R.dir, 'corre', d.corre); R.trava.style.transform = `translate(${d.x0 - 20}px,${Math.max(4, d.y0 - d.r * 2.5 - 20)}px)`; }
    else { if (dedo.matches && !d && c) descanso(); else some(R.dir, true); if (d && c) R.trava.style.transform = `translate(${c.x - 20}px,${c.y - 20}px)`; }
  }
  const dedo = matchMedia('(pointer:coarse)');

  // ---- números de dano e direção de onde veio
  const nums = Array.from({ length: 18 }, () => { const e = el('b'); $('.numeros').append(e); e.hidden = true; return { e, t: 9, n: 0 }; }), arcos = Array.from({ length: 5 }, () => { const e = el('i'); $('.rumos').append(e); e.style.opacity = 0; return { e, t: 9 }; });
  function numero(f) { // golpes seguidos no mesmo alvo somam no mesmo número
    let q = nums.find(n => n.id === f.alvo && n.t < .28); if (q) { q.n += f.n; q.t = Math.min(q.t, .06); } else { q = nums.reduce((a, b) => a.t > b.t ? a : b); q.n = f.n; q.t = 0; q.id = f.alvo; q.dx = (marca++ % 5 - 2) * 9; }
    q.x = f.x; q.y = f.y + .7; q.z = f.z; q.e.textContent = q.n < 1 ? q.n.toFixed(1).replace('.', ',') : Math.round(q.n); q.e.style.fontSize = limitar(15 + q.n * .5, 15, 34) + 'px';
  }
  function moverNumeros(cam, dt) {
    for (const q of nums) { if (q.t >= 1) { some(q.e, true); continue; } q.t += dt; const p = cam.projetar(q.x, q.y, q.z), v = p.frente && q.t < 1; some(q.e, !v); if (v) { q.e.style.transform = `translate(${p.x + q.dx}px,${p.y - 40 * (1 - (1 - q.t) ** 3)}px) translate(-50%,-50%) scale(${q.t < .1 ? 1.5 - q.t * 5 : 1})`; q.e.style.opacity = q.t > .7 ? (1 - q.t) / .3 : 1; } }
    for (const a of arcos) { if (a.t > 1.6) continue; a.t += dt; a.e.style.transform = `rotate(${cam.giro - Math.atan2(a.x - cam.x, a.z - cam.z)}rad)`; a.e.style.opacity = limitar((1.6 - a.t) * 1.2, 0, 1); }
  }

  // ---- fatos
  const nomeCor = l => `<b style="--c:${l?.stand && !escuro(corDe(l)) ? corDe(l) : '#fff'}">${limpo(l?.nome || '?')}</b>`, CAUSA = { zona: 'fora da área', area: 'fora da área', queda: 'na queda', explosao: 'na explosão', batida: 'na batida' };
  const pisca = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  function fatos(w, eu, lista) {
    for (const f of lista) {
      if (f.t === 'dano' && f.n > 0 && enxerga(w, eu, f)) {
        if (f.alvo === eu.id) { pisca(R.vinheta, 'dano'); const a = f.autor !== eu.id && w.lutadores.find(l => l.id === f.autor); if (a) { const q = arcos.find(z => z.autor === a.id && z.t < 1.6) || arcos.reduce((m, b) => m.t > b.t ? m : b); q.t = 0; q.autor = a.id; q.x = a.x; q.z = a.z; } if (cartaoT > .4) cartaoT = .4; }
        else if (f.autor === eu.id) { numero(f); pisca(R.cruz, 'acerto'); classe(R.cruz, 'forte', f.n >= 15); }
      }
      if (f.t === 'entrega') { mapa.marcar({ id: f.item, tipo: f.tipo, x: f.x, y: f.y, z: f.z }); avisar('Flecha dourada no mapa', 'ouro', 2.6); }
      if (f.t === 'voltouTempo' || f.t === 'poeira') { for (const li of [...R.feed.children]) { const v = w.lutadores.find(l => l.id === li.dataset.id); if (v && !v.morto) li.remove(); } if (/ fora!$/.test(R.aviso.textContent)) { avisoT = 0; R.aviso.hidden = true; } } // quedas desfeitas saem da lista
      if (f.t === 'prendeu' && f.alvo === eu.id) avisar(f.de === 'cobra' ? 'Pés presos pela cobra' : 'Pés presos pelas raízes', 'tempo', 1.4);
      if (f.t === 'zonaPerto') avisar('Área fecha em 15 s', 'tempo', 2.4);
      if (f.t === 'morreu') { const a = w.lutadores.find(l => l.id === f.autor), b = w.lutadores.find(l => l.id === f.alvo); if (b?.copia) { if (b.copia.dono === eu.id && b.copia.papel === 'outroEu') avisar('Um outro eu caiu', 'tempo', 1.6); } else if (b) { const li = el('li', b.id === eu.id || a?.id === eu.id ? 'meu' : '', a && a !== b ? `${nomeCor(a)}<span>derrubou</span>${nomeCor(b)}` : `${nomeCor(b)}<span>caiu ${CAUSA[f.tipo] || ''}</span>`); li.dataset.id = b.id; R.feed.prepend(li); setTimeout(() => li.remove(), 5000); while (R.feed.children.length > 4) R.feed.lastChild.remove(); if (a?.id === eu.id && b.id !== eu.id) avisar(`${limpo(b.nome)} fora!`, 'abate', 1.8); } }
    }
  }
  function avisar(html, cls = '', t = 3) { R.aviso.className = 'aviso ' + cls; R.aviso.innerHTML = html; R.aviso.hidden = false; avisoT = t; }

  // ---- cartão da flecha
  function cartao(eu, titulo) {
    const S = moduloDe(eu); if (!S) return; const l = botoesDe(eu).slice(0, 6); R.cartao.style.setProperty('--cor', corDe(eu)); classe(R.cartao, 'escuro', escuro(corDe(eu)));
    R.cartao.innerHTML = `<div class="grito" aria-hidden="true">${limpo(S.grito || 'ゴゴゴゴ')}</div><small>${titulo}</small><h2>${limpo(nomeDe(eu))}</h2><ul>${l.map(b => `<li>${icone(b.icone || b.id)}<b>${limpo(b.nome)}</b><span>${limpo(resumoDe(eu.stand.id, b))}</span></li>`).join('')}</ul>`;
    R.cartao.hidden = false; R.cartao.classList.remove('sai'); void R.cartao.offsetWidth; const k = eu.stand.id + '/' + eu.stand.nivel, novo = !vistos.has(k); vistos.add(k); classe(R.cartao, 'curto', !novo); cartaoT = novo ? 6 : 2.2; // a lista inteira só na primeira vez: depois ela tapa a luta à toa
  }

  // ---- mira: quem está marcado, por onde o golpe vai e onde ele cai
  const d1 = v => v.toFixed(1), traco = (e, v) => { if (poe(e, 'd', v)) e.setAttribute('d', v); };
  function linha3(cam, pts) { let d = '', solto = true; for (const p of pts) { const q = cam.projetar(p.x, p.y, p.z); if (!q.frente || q.d < 1.2) { solto = true; continue; } d += (solto ? 'M' : 'L') + d1(q.x) + ' ' + d1(q.y); solto = false; } return d; }
  function mirar(w, eu, cam, cmd, ponta) {
    const q = !eu.morto && cam.alvo && w.lutadores.find(z => z.id === cam.alvo), p = q && cam.projetar(q.x, q.y, q.z), on = !!(p?.frente && p.x > -20 && p.x < L + 20), e = !eu.morto && ponta?.estado || '', prev = !eu.morto && !cmd?.cancelando ? ponta?.previa : null; some(R.alvo, !on); let m = '';
    if (on) {
      const r = Math.max(13, Math.abs(cam.projetar(q.x, q.y + q.r, q.z).y - p.y) * 1.3 + 5), k = r * .5, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [a, b] of c) { const x = p.x + a * r - b * r * .1, y = p.y + b * r; m += `M${d1(x - a * k)} ${d1(y)}L${d1(x)} ${d1(y)}L${d1(x + b * k * .1)} ${d1(y - b * k)}`; } // cantoneiras inclinadas como as faixas do HUD
      texto(R.alvoN, q.nome + (q.stand && enxerga(w, eu, { deStand: true, quem: q.id }) === true ? ' · ' + nomeDe(q) : '')); varr(R.alvoV, '--v', Math.round(q.vida / q.vidaMax * 50) / 50); texto(R.alvoD, Math.round(Math.hypot(q.x - eu.x, q.y - eu.y, q.z - eu.z)) + ' m');
      const mw = (R.alvo.offsetWidth || 90) / 2 + 4; varr(R.alvo, 'transform', `translate(${d1(Math.max(mw, Math.min(L - mw, p.x)))}px,${d1(Math.max(44, p.y - r - 5))}px) translate(-50%,-100%)`);
    }
    traco(R.pM, m); traco(R.pMF, m); classe(R.cruz, 'temAlvo', on && cam.puxa > .66); classe(R.pont, 'quase', on && cam.toque && cam.puxa <= .66); for (const n of ['longe', 'tapado']) { classe(R.cruz, n, e === n); classe(R.pont, n, e === n); classe(R.alvo, n, e === n); } classe(R.pont, 'certo', prev?.bateu === 'pessoa' && prev.quem === cam.alvo);
    texto(R.cruzT, cmd?.cancelando ? '' : ponta?.apontando || e === 'tapado' && ponta?.ataque ? e === 'tapado' ? 'Parede na frente' : e === 'longe' ? 'Fora do alcance' : '' : '');
    let t = '', z = ''; if (prev) {
      if (prev.pts.length > 1) t = linha3(cam, prev.pts); const f = prev.fim, R0 = ponta.ataque?.R || (prev.bateu === 'parede' ? .35 : 0), chao = f.ny === undefined || Math.abs(f.ny) > .5;
      if (f && R0) { const c = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, u = Math.cos(a) * R0, v = Math.sin(a) * R0; c.push(chao ? { x: f.x + u, y: f.y + .06, z: f.z + v } : { x: f.x + f.nx * .05 - (f.nz || 0) * u, y: f.y + v, z: f.z + f.nz * .05 + (f.nx || 0) * u }); } z = linha3(cam, c); }
    }
    traco(R.pT, t); traco(R.pF, t); traco(R.pQ, z);
  }

  // ---- item ao alcance: vira botão só quando faz sentido
  const RARO = { trocar: 1, pegarTrocando: 1 };
  let solta = false;
  function itens(w, eu) {
    const o = eu.oferta, m = o && w.itens.find(i => i.id === o.item); if (!m) ignorado = null; itemPerto = m || null; let nome = '', sub = ''; troca = false;
    if (m && m.id !== ignorado) {
      const S = moduloDe(eu) && `<b>${limpo(nomeDe(eu))}</b>`, arma = limpo(ARMAS[m.dados?.arma]?.nome || 'Arma'), a = o.acao; troca = !!RARO[a];
      [nome, sub] = a === 'trocar' ? ['Trocar', `Trocar ${S}?`] : a === 'despertar' ? ['Pegar', 'A flecha dá um Stand'] : a === 'melhorar' ? ['Melhorar', `${S} fica mais forte`] : a === 'curar' ? ['Curar', 'Recupera vida'] : a === 'pegarTrocando' ? ['Trocar', `Trocar por <b>${arma}</b>?`] : ['Pegar', arma];
    }
    solta = !!podeArrancar?.(eu); if (solta) { nome = 'Arrancar'; sub = 'Solta a parte ferida (−25)'; troca = false; } // vem antes de qualquer item: é questão de segundos
    const b = bots.get('pegar'), on = !!nome; if (b.e.hidden === on) { b.e.hidden = !on; zonasAgora(); if (!on) controles.largar('pegar', 'some'); }
    if (on) { texto(b.sp, nome); const ic = solta ? 'x' : m.tipo === 'cura' ? 'coracao' : m.tipo === 'arma' ? ICARMA[m.dados?.arma] || 'pegar' : 'flecha'; if (poe(b.e, 'ic', ic)) b.e.querySelector('.ic').innerHTML = icone(ic); if (poe(R.ofertaT, 'h', sub)) R.ofertaT.innerHTML = sub; } some(R.oferta, !on); some(R.manter, !troca);
  }
  // ---- edição: cada peça mostra um exemplo do que costuma trazer
  let guardado = null;
  function exemplos(v) {
    if (!v) { for (const [e, filhos, hid, cls, st] of guardado || []) { e.replaceChildren(...filhos); e.hidden = hid; e.className = cls; e.style.cssText = st; } guardado = null; return; }
    const d = h.querySelector('.destino'), alvo = [R.feed, R.oferta, R.zona, d, R.cartao, R.aviso]; guardado = alvo.map(e => [e, [...e.childNodes], e.hidden, e.className, e.style.cssText]); const troca = (e, x) => { const t = document.createElement('template'); t.innerHTML = x; e.replaceChildren(t.content); e.hidden = false; };
    troca(R.feed, '<li><b>Hana</b><span>derrubou</span><b>Breno</b></li><li><b>Mirela</b><span>caiu na queda</span></li>'); troca(R.oferta, '<div class="txt">Trocar <b>Mandom</b>?</div><button class="manter">Manter</button>'); troca(R.zona, 'Área fecha em 15 s'); R.zona.className = 'zona'; d.hidden = true; troca(R.aviso, 'Área fecha em 15 s'); R.aviso.className = 'aviso tempo';
    const S = moduloDe(ultEu || {}), l = S ? botoesDe(ultEu).slice(0, 6) : []; if (S) R.cartao.style.setProperty('--cor', corDe(ultEu)); else { R.cartao.style.setProperty('--cor', '#ffb400'); R.cartao.className = 'cartao'; }
    troca(R.cartao, `<small>Flecha!</small><h2>${S ? limpo(nomeDe(ultEu)) : 'Nome do Stand'}</h2><ul>${(l.length ? l.map(b => [b.icone || b.id, b.nome, resumoDe(ultEu.stand.id, b)]) : ['soco', 'faca', 'escudo', 'estrela', 'salto', 'raio'].map((i, n) => [i, 'Poder ' + (n + 1), 'O que ele faz.'])).map(([i, a, b]) => `<li>${icone(i)}<b>${limpo(a)}</b><span>${limpo(b)}</span></li>`).join('')}</ul>`);
    if (!ultEu) { ['01', '24', '5'].forEach((t, i) => texto(R.rel[i], t)); texto(R.vivos, '30'); texto(R.abates, '0'); texto(R.num, '100'); texto(R.stand, 'Sem Stand'); texto(R.bairro, 'Rua das Lojas'); telas(); try { bussola({ campos: [], itens: [] }, { x: 0, z: 0, stand: { d: {} } }, { giro: 0 }); } catch { /* só um exemplo */ } }
  }
  const api = {
    raiz: h, mapa, direcional, avisar, cartao, alternarMapa, arrumar, montar, manter, empe, lado, mexida, registro, get caixas() { return caixas; },
    rascunhar(id, rec) { rascunho = id ? { id, rec } : null; if (!id) return arrumar(); if (PE[id]) porPeca(id); else { porBotoes(); descanso(); } },
    destacar(id) { for (const e of h.querySelectorAll('.escolhido')) e.classList.remove('escolhido'); if (!id) return; (PE[id] || (id === 'direcional' ? R.dir : [...bots.values()].find(b => b.slot === id)?.e))?.classList.add('escolhido'); },
    get bots() { return bots; }, get itemPerto() { return itemPerto; }, get solta() { return solta; }, get troca() { return troca; }, get editando() { return editando; }, get arrumando() { return editando === 'editar'; }, get escala() { return escala; },
    tamanho(l, a) { L = l; A = a; classe(h, 'empe', a > l); arrumar(); },
    zerar() { standAnt = undefined; ignorado = null; horaAnt = null; R.feed.textContent = ''; R.cartao.hidden = R.aviso.hidden = true; cartaoT = avisoT = saltoT = 0; vidaAtras = 1; assinatura = ''; ultEu = null; mapa.esquecer(); for (const q of nums) q.t = 9; for (const a of arcos) { a.t = 9; a.e.style.opacity = 0; } for (const e of [R.pM, R.pMF, R.pT, R.pF, R.pQ]) traco(e, ''); some(R.alvo, true); alternarMapa(false); },
    espectador(l) { const on = !!l; some(R.esp, !on); if (l) texto(R.espN, l.nome); },
    morta(v) { classe(h, 'morta', v); },
    // v: false, 'ver' (só mostra o tamanho das coisas) ou 'editar'
    editar(v) {
      v = v || false; if (v === editando) return; const antes = editando; editando = v; classe(h, 'editando', v); classe(h, 'arrumando', v === 'editar'); if (!v) rascunho = null;
      if (v && !antes) { alternarMapa(false); exemplos(true); montarTudo(); some(R.trava, true); } if (!v) { exemplos(false); api.destacar(null); some(R.dir, true); assinatura = ''; if (ultEu) montar(ultEu); } arrumar();
    },
    atualizar(w, eu, cam, cmd, lista, dt, { observa = eu, falta = false, ponta = null } = {}) {
      mapa.trabalhar(w); const l = montar(eu); direcional(); fatos(w, eu, lista); moverNumeros(cam, dt);
      // relógio: um salto maior que o quadro denuncia que o tempo foi mexido
      if (!falta) { const hora = horaDe(w); if (horaAnt !== null && Math.abs(hora - horaAnt) > .6 + dt * 2) saltoT = .7; horaAnt = hora; formatar(hora).forEach((v, i) => texto(R.rel[i], v)); } saltoT -= dt; classe(R.relogio, 'salto', saltoT > 0);
      texto(R.vivos, '' + w.lutadores.reduce((n, q) => n + (!q.morto && (q.participa || !w.partida.ativa)), 0)); texto(R.abates, '' + eu.abates);
      // vida: a faixa clara mostra o que acabou de sair
      const v = limitar(observa.vida / observa.vidaMax, 0, 1), baixa = v < .3 && !observa.morto; vidaAtras = v > vidaAtras ? v : Math.max(v, vidaAtras - dt * .35); varr(R.cheia, '--v', Math.round(v * 250) / 250); varr(R.atras, '--v', Math.round(vidaAtras * 100) / 100); texto(R.num, '' + Math.ceil(observa.vida)); classe(R.vida, 'baixa', baixa); classe(R.vinheta, 'baixa', baixa); varr(R.folego, '--v', Math.round((observa.folego ?? 1) * 50) / 50);
      const S = moduloDe(observa); texto(R.stand, S ? nomeDe(observa) : 'Sem Stand'); 
      if (!eu.morto) {
        estado(w, eu, l, cmd); itens(w, eu); mapa.notar(eu, cam); const s = eu.stand ? eu.stand.id + '/' + eu.stand.nivel : '';
        if (standAnt !== undefined && s && s !== standAnt) { const [i, n] = standAnt.split('/'); if (i !== eu.stand.id) cartao(eu, 'Flecha!'); else if (eu.stand.nivel > +n) cartao(eu, eu.stand.nivel > 1 ? 'Evolução!' : 'Flecha dourada!'); } standAnt = s;
      } else some(R.oferta, true);
      mirar(w, eu, cam, cmd, ponta);
      // área segura
      { const f = !eu.morto && (w.tempo.destino || []).find(q => q.tipo === 'explode' && q.quem === eu.id && q.t > w.t), D = h.querySelector('.destino'); some(D, !f); if (f) texto(D, `Destino: explodir em ${Math.ceil(f.t - w.t)} s. Derrube a Killer Queen antes`); } // só quem joga lembra do que ainda vai acontecer
      const p0 = posFora(w, observa), aqui = p0 === observa ? observa : { ...observa, ...p0 }, z = w.zona, d = z?.r ? Math.hypot(aqui.x - z.x, aqui.z - z.z) - z.r : -1, fora = d > 0 && !observa.morto, resta = z.falta; let zt = ''; if (fora) zt = `Volte para a área: ${Math.round(d)} m`; else if (z.fecha) zt = 'A área está fechando'; else if (resta > 0 && resta < 46) zt = `Área fecha em ${Math.ceil(resta)} s`; if (!zt) zt = lugarIdeal(w, eu); texto(R.zona, zt); some(R.zona, !zt); classe(R.zona, 'fora', fora); classe(R.vinheta, 'fora', fora);
      if ((tMini -= dt) <= 0) { tMini = .07; mapa.desenhar(cMini, aqui, cam, { m: 120 }); texto(R.bairro, bairroEm(w, aqui.x, aqui.z)); if (!R.mapao.hidden) mapa.desenhar(cMao, aqui, cam, { grande: true, giro: 0, m: w.lado, cx: w.lado / 2, cz: w.lado / 2, nomes: bairrosDe(w) }); }
      if ((tBus -= dt) <= 0) { tBus = .032; bussola(w, observa, cam); }
      if (avisoT > 0 && (avisoT -= dt) <= 0) R.aviso.hidden = true; if (cartaoT > 0) { if (cartaoT > 1.2 && cartaoT < 5.4 && !R.cartao.classList.contains('curto') && Object.values(eu.cmd?.b || {}).some(Boolean)) { R.cartao.classList.add('curto'); cartaoT = 1.2; } cartaoT -= dt; classe(R.cartao, 'sai', cartaoT < .35); if (cartaoT <= 0) R.cartao.hidden = true; }
    },
  };
  // C-MOON: o lugar onde a gravidade é ideal só aparece para quem o procura
  const meuLugar = (w, eu) => eu.stand && w.campos.find(c => c.tipo === 'lugar' && c.soDe === eu.id);
  // Sem Stand, a primeira coisa a fazer é achar uma flecha: a mais perto aparece na bússola e no aviso.
  const flechaPerto = (w, eu) => { if (eu.stand || eu.morto || eu.camada) return null; let m = null, D = 140; for (const i of w.itens) if (i.tipo === 'flecha') { const d = Math.hypot(i.x - eu.x, i.z - eu.z); if (d < D) { D = d; m = i; } } return m; };
  function lugarIdeal(w, eu) { const fl = flechaPerto(w, eu); if (fl) { const d = Math.hypot(fl.x - eu.x, fl.z - eu.z), h = fl.y - eu.y; return `Flecha a ${Math.round(d)} m${h > 2.5 ? ', mais acima' : h < -2.5 ? ', mais abaixo' : ''}`; } const c = meuLugar(w, eu); if (!c || eu.morto) return ''; const d = Math.hypot(c.x - eu.x, c.z - eu.z), k = eu.stand.d.subida || 0; return d > c.r ? `Lugar ideal a ${Math.round(d)} m` : k > .01 ? `Subida: ${Math.floor(k * 100)}%` : 'Falta a lua subir'; }
  function bussola(w, eu, cam) {
    const c = cBus.getContext('2d'), W = cBus.width, H = cBus.height, s = H / 25; if (!W) return; c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const vis = 1.15;
    const x = a => { const d = Math.atan2(Math.sin(cam.giro - a), Math.cos(cam.giro - a)); return Math.abs(d) > vis ? null : W / 2 + d / vis * W / 2; };
    for (let i = 0; i < 24; i++) { const q = x(-i * Math.PI / 12); if (q === null) continue; const n = i % 6 === 0 ? ['N', 'L', 'S', 'O'][i / 6] : i % 3 === 0 ? ['NE', 'SE', 'SO', 'NO'][(i - 3) / 6] : null; c.globalAlpha = limitar((1 - Math.abs(q / W * 2 - 1)) * 2.4, 0, 1); if (n) { c.font = `${(i % 6 ? 9 : 13) * s}px "Dela Gothic One",sans-serif`; c.lineWidth = 3.4 * s; c.strokeStyle = '#1b0f33'; c.strokeText(n, q, H * .36); c.fillStyle = i ? '#fff' : '#ff8fbc'; c.fillText(n, q, H * .36); } else { c.fillStyle = '#1b0f33'; c.fillRect(q - 1.8 * s, H * .16, 3.6 * s, H * .4); c.fillStyle = '#fff'; c.fillRect(q - .8 * s, H * .21, 1.6 * s, H * .3); } }
    const ponto = (px, pz, cor, t) => { const q = x(Math.atan2(px - eu.x, pz - eu.z)); if (q === null) return; c.globalAlpha = 1; c.beginPath(); c.moveTo(q, H * .98); c.lineTo(q - t * s, H * .7); c.lineTo(q + t * s, H * .7); c.closePath(); c.lineWidth = 2 * s; c.strokeStyle = '#1b0f33'; c.stroke(); c.fillStyle = cor; c.fill(); };
    const fl = flechaPerto(w, eu); if (fl) ponto(fl.x, fl.z, '#fff', 5.5); const lu = meuLugar(w, eu); if (lu) ponto(lu.x, lu.z, '#4be38a', 5.5); const z = w.zona; if (z?.r && Math.hypot(eu.x - z.x, eu.z - z.z) > z.r) ponto(z.x, z.z, '#ff2e7e', 5.5); for (const v of mapa.vistas.values()) if (/flecha/.test(v.tipo) && Math.hypot(v.x - eu.x, v.z - eu.z) < 90) ponto(v.x, v.z, v.tipo === 'flecha' ? '#fff' : '#ffd91a', 4); c.globalAlpha = 1;
  }
  return api;
}
