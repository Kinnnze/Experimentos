// O que aparece por cima do jogo. DOM + CSS; só o mini-mapa e a bússola são telas de pintura. Nada é reescrito sem mudar.
import { limitar } from '../sim/base.js';
import { enxerga } from '../sim/leis.js';
import { posFora } from '../sim/voxel.js';
import { icone } from './icones.js';
import { criarMapa, bairroEm, bairrosDe } from './mapa.js';
import { horaDe, formatar } from './relogio.js';
import { NOME_TECLA } from './controles.js';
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
  b0: { x: 66, y: 68, r: 42 }, pular: { x: 150, y: 41, r: 31 }, b1: { x: 139, y: 117, r: 31 }, b2: { x: 75, y: 155, r: 31 },
  b3: { x: 222, y: 101, r: 28 }, b4: { x: 190, y: 169, r: 28 }, b5: { x: 131, y: 214, r: 28 }, pegar: { x: 222, y: 33, r: 25 }, b6: { x: 58, y: 232, r: 28 }, cancelar: { x: 58, y: 232, r: 29 },
};
const MAX_Y = 232 + 29;

const CURTO = { 'Vazio Ilimitado': 'Vazio', 'Soco com Azul': 'Soco azul', 'Rotação dourada': 'Dourada', 'Bites the Dust': 'Bites Dust', 'Soco de vida': 'Vida' }; // o nome inteiro aparece no cartão
export function criarHud(raiz, { ajustes, controles, moduloDe, botoesDe, situacaoDe, podeArrancar, nomeDe, corDe, aoPausar, aoTrocar }) {
  const h = el('div', 'hud'); h.innerHTML = `
  <div class="vinheta"></div>
  <div class="topo">
    <div class="esq"><div class="mapa" data-ui role="button" aria-label="Abrir mapa"><canvas></canvas></div><span class="bairro"></span></div>
    <div class="centro"><canvas class="bussola"></canvas><div class="relogio" role="timer" aria-label="Relógio do universo"><b></b><i>:</i><b></b><i>,</i><b></b></div><div class="zona" hidden></div><div class="zona fora destino" role="alert" hidden></div></div>
    <div class="dir"><div class="linha"><div class="conta vivos"><b></b><span>de pé</span></div><div class="conta abates"><b></b><span>abates</span></div><button class="pausa" data-ui aria-label="Pausar">${icone('menu')}</button></div><ul class="feed"></ul></div>
  </div>
  <div class="vida"><div class="nome"><span class="stand"></span><b class="num"></b></div><div class="barra"><i class="atras"></i><i class="cheia"></i></div><div class="folego"><i></i></div></div>
  <div class="cruz"><i></i><i></i><i></i><i></i><u></u></div><div class="alvo" hidden><span></span><div><i></i></div></div>
  <div class="numeros"></div><div class="rumos"></div>
  <div class="direcional" hidden><i></i></div><div class="trava" hidden>${icone('cadeado')}</div>
  <div class="botoes"></div>
  <div class="oferta" hidden><div class="txt"></div><button data-ui class="manter">Manter</button></div>
  <div class="cartao" hidden></div><div class="aviso" role="status" hidden></div>
  <div class="espectador" hidden><button data-ui class="ant" aria-label="Anterior">‹</button><div><small>Assistindo</small><b></b></div><button data-ui class="prox" aria-label="Próximo">›</button><button data-ui class="sair">Resultado</button></div>
  <div class="mapao" data-ui hidden><canvas width="720" height="720"></canvas></div>`;
  raiz.append(h); const $ = s => h.querySelector(s), mapa = criarMapa(), cMini = $('.mapa canvas'), cBus = $('.bussola'), cMao = $('.mapao canvas');
  const R = { rel: [...h.querySelectorAll('.relogio b')], relogio: $('.relogio'), vivos: $('.vivos b'), abates: $('.abates b'), bairro: $('.bairro'), zona: $('.zona'), feed: $('.feed'), vida: $('.vida'), stand: $('.stand'), num: $('.num'), cheia: $('.cheia'), atras: $('.atras'), folego: $('.folego i'), cruz: $('.cruz'), alvo: $('.alvo'), alvoN: $('.alvo span'), alvoV: $('.alvo i'), dir: $('.direcional'), dirI: $('.direcional i'), trava: $('.trava'), botoes: $('.botoes'), oferta: $('.oferta'), ofertaT: $('.oferta .txt'), manter: $('.manter'), cartao: $('.cartao'), aviso: $('.aviso'), esp: $('.espectador'), espN: $('.espectador b'), mapao: $('.mapao'), vinheta: $('.vinheta') };
  let L = 640, A = 360, escala = 1, assinatura = '', bots = new Map(), editando = false, tMini = 0, tBus = 0, horaAnt = null, saltoT = 0, avisoT = 0, cartaoT = 0, vidaAtras = 1, standAnt, ignorado = null, itemPerto = null, troca = false, marca = 0;
  const alternarMapa = v => { R.mapao.hidden = v === undefined ? !R.mapao.hidden : !v; };
  const manter = () => { if (itemPerto) ignorado = itemPerto.id; };
  // `pointerup` e não `click`: com vários dedos na tela o navegador não gera click para todos
  const tocou = (e, f) => { let id = null; e.addEventListener('pointerdown', q => { id = q.pointerId; }); e.addEventListener('pointerup', q => { if (q.pointerId === id) f(); id = null; }); e.addEventListener('click', q => { if (q.detail === 0) f(); }); };
  tocou($('.pausa'), () => aoPausar()); tocou($('.mapa'), () => alternarMapa()); tocou(R.mapao, () => alternarMapa(false)); tocou(R.manter, manter);
  tocou($('.ant'), () => aoTrocar(-1)); tocou($('.prox'), () => aoTrocar(1)); tocou($('.sair'), () => aoTrocar(0));

  // ---- botões
  const empe = () => A > L;
  const lugar = slot => { const p = ajustes.v.pos[empe() ? 'empe' : 'deitado'][slot], b = SLOTS[slot]; return { x: p?.x ?? b.x, y: p?.y ?? b.y, r: b.r * (p?.k ?? 1) }; };
  const canto = () => { const s = getComputedStyle(h), q = n => parseFloat(s.getPropertyValue(n)) || 0; return { lado: q(ajustes.v.canhoto ? 'padding-left' : 'padding-right'), baixo: q('padding-bottom') }; };
  function zonasAgora() { const z = []; for (const [id, b] of bots) if (!b.e.hidden || id === 'cancelar') z.push({ id, x: b.x, y: b.y, r: b.r, modo: b.modo }); controles.definirZonas(z); }
  function arrumar() {
    const q = canto(), can = ajustes.v.canhoto; escala = ajustes.v.tamanho / 100 * limitar(Math.min(L, A) / 380, .92, 1.3); escala = Math.min(escala, (A - 104) / MAX_Y, L * .7 / 252); // sempre abaixo do topo e sem tapar o direcional
    classe(h, 'canhoto', can); varr(h, '--op', ajustes.v.opacidade / 100); varr(h, '--largo', Math.round(252 * escala + q.lado) + 'px');
    for (const b of bots.values()) { const p = lugar(b.slot), r = p.r * escala, x0 = p.x * escala + q.lado; b.x = limitar(can ? x0 : L - x0, r + 2, L - r - 2); b.y = limitar(A - q.baixo - p.y * escala, r + 2, A - r - 2); b.r = r; b.e.style.width = b.e.style.height = r * 2 + 'px'; b.e.style.transform = `translate(${b.x - r}px,${b.y - r}px)`; }
    zonasAgora();
  }
  function criarBotao(id, slot, { nome, ic, cor, modo = 'toque', tecla }) {
    const e = el('div', 'bt ' + slot, `<div class="ic">${icone(ic)}</div><em></em><span>${limpo(nome)}</span>${tecla ? `<kbd>${tecla}</kbd>` : ''}`); e.dataset.id = id; e.style.setProperty('--cor', cor); if (escuro(cor)) e.classList.add('escuro');
    R.botoes.append(e); const b = { e, em: e.querySelector('em'), sp: e.querySelector('span'), slot, modo, nome }; bots.set(id, b); return b;
  }
  const ICARMA = { faca: 'faca', revolver: 'pistola', bastao: 'bastao', granada: 'bomba' };
  function lista(eu) { // os botões de agora: os do Stand, mais a arma que estiver na mão
    const a = eu?.arma, S = eu?.stand && moduloDe(eu), arma = a && { nome: ARMAS[a.tipo]?.nome || 'Arma', icone: ICARMA[a.tipo] || 'faca', modo: 'segurar', recarga: 0 };
    if (!S) return [{ id: 'rajada', nome: 'Soco', icone: 'soco', modo: 'segurar', recarga: 0, ...arma }]; const l = botoesDe(eu).slice(0, 6); if (a) l.push({ ...arma, id: 'arma' }); return l;
  }
  function montar(eu) {
    const S = eu?.stand && moduloDe(eu), l = lista(eu), as = (S ? eu.stand.id + eu.stand.nivel : '-') + (eu?.arma?.tipo || '') + l.map(b => b.id).join(); if (as === assinatura) return l; assinatura = as;
    R.botoes.textContent = ''; bots = new Map(); const cor = S ? corDe(eu) : '#ffffff';
    l.forEach((b, i) => criarBotao(b.id, 'b' + i, { nome: CURTO[b.nome] || b.nome, ic: b.icone || b.id, cor: i ? '#ffffff' : cor, modo: b.modo, tecla: b.id === 'arma' ? 'T' : NOME_TECLA[i] })); varr(h, '--stand', cor);
    criarBotao('pular', 'pular', { nome: 'Pular', ic: 'salto', cor: '#ffd91a', tecla: 'Espaço' }); criarBotao('pegar', 'pegar', { nome: 'Pegar', ic: 'flecha', cor: '#4be38a', tecla: 'F' }).e.hidden = true; criarBotao('cancelar', 'cancelar', { nome: 'Cancelar', ic: 'x', cor: '#ff6b6b', tecla: 'X' }).e.hidden = true;
    controles.definirBotoes(l.map(b => b.id)); arrumar(); return l;
  }
  function estado(w, eu, l, cmd) {
    const sit = eu.stand ? situacaoDe(w, eu) : [], st = eu.stand; for (const b of l) {
      const q = bots.get(b.id); if (!q) continue; const ar = eu.arma && (b.id === 'arma' || !st), s = sit.find(z => z.botao === b.id) || (ar ? { texto: eu.arma.tipo === 'bastao' ? '' : eu.arma.n, canto: 1 } : {}), rec = ar ? eu.arma.rec : st?.rec?.[b.id] || 0, total = ar ? ARMAS[eu.arma.tipo]?.rec || 1 : b.recarga || rec || 1, pre = st?.preparo?.botao === b.id ? st.preparo : null;
      const fal = rec > 0 ? limitar(rec / total, 0, 1) : 0, arco = pre ? 1 - pre.resta / pre.total : s.ligado && s.progresso !== undefined ? s.progresso : fal; let t = s.texto !== undefined && s.texto !== '' ? String(s.texto).replace('.', ',') : fal > 0 && !s.ligado ? (rec < 3 ? rec.toFixed(1).replace('.', ',') : '' + Math.ceil(rec)) : '';
      varr(q.e, '--p', Math.round(arco * 100) / 100); classe(q.e, 'recarrega', fal > 0 && !s.ligado && !pre); classe(q.e, 'ligado', s.ligado || pre); classe(q.e, 'bloqueado', s.bloqueado || b.folego && eu.folego < b.folego); const fala = /[a-zà-ú]{4,}/i.test(t || ''), nm = fala ? t[0].toUpperCase() + t.slice(1) : q.nome; if (fala) t = ''; if (poe(q.e, 'nm', nm)) q.sp.textContent = nm; texto(q.em, t); classe(q.e, 'comTexto', t); classe(q.e, 'soma', t && !(fal > 0) && !s.ligado && !pre); classe(q.e, 'aperta', controles.segurando(b.id));
    }
    for (const n of ['pular', 'pegar']) classe(bots.get(n).e, 'aperta', controles.segurando(n)); const c = bots.get('cancelar'), mostra = !!cmd?.mirando; some(c.e, !mostra); classe(c.e, 'aperta', cmd?.cancelando); classe(R.cruz, 'mira', mostra);
  }

  // ---- direcional
  function direcional() {
    const d = controles.direcional, on = !!d && !d.trava; some(R.dir, !on); some(R.trava, !(d && (d.trava || d.pronta || d.corre))); classe(R.trava, 'presa', d?.trava || d?.pronta);
    if (on) { const m = Math.hypot(d.x - d.x0, d.y - d.y0), k = Math.min(1, d.r / (m || 1)); R.dir.style.cssText = `width:${d.r * 2}px;height:${d.r * 2}px;transform:translate(${d.x0 - d.r}px,${d.y0 - d.r}px)`; R.dirI.style.transform = `translate(${(d.x - d.x0) * k}px,${(d.y - d.y0) * k}px)`; classe(R.dir, 'corre', d.corre); R.trava.style.transform = `translate(${d.x0 - 20}px,${Math.max(4, d.y0 - d.r * 2.5 - 20)}px)`; }
    else if (d) R.trava.style.transform = `translate(${ajustes.v.canhoto ? L - 96 : 56}px,${A - 150}px)`;
  }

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
        else if (f.autor === eu.id) { numero(f); pisca(R.cruz, 'acerto'); }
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
    R.cartao.hidden = false; R.cartao.classList.remove('sai'); void R.cartao.offsetWidth; cartaoT = 7;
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
  const api = {
    raiz: h, mapa, avisar, cartao, alternarMapa, arrumar, montar, manter, canto, lugar, empe,
    get bots() { return bots; }, get itemPerto() { return itemPerto; }, get solta() { return solta; }, get troca() { return troca; }, get editando() { return editando; }, get escala() { return escala; },
    tamanho(l, a) { L = l; A = a; classe(h, 'empe', a > l); const d = Math.min(2, devicePixelRatio || 1); for (const c of [cMini, cBus]) { const q = c.getBoundingClientRect(); if (q.width) { c.width = Math.round(q.width * d); c.height = Math.round(q.height * d); } } arrumar(); },
    zerar() { standAnt = undefined; ignorado = null; horaAnt = null; R.feed.textContent = ''; R.cartao.hidden = R.aviso.hidden = true; cartaoT = avisoT = saltoT = 0; vidaAtras = 1; assinatura = ''; mapa.esquecer(); for (const q of nums) q.t = 9; for (const a of arcos) { a.t = 9; a.e.style.opacity = 0; } alternarMapa(false); },
    espectador(l) { const on = !!l; some(R.esp, !on); if (l) texto(R.espN, l.nome); },
    morta(v) { classe(h, 'morta', v); },
    editar(v) { editando = v; classe(h, 'editando', v); if (!bots.size) montar(null); bots.get('pegar').e.hidden = bots.get('cancelar').e.hidden = !v; for (const b of bots.values()) { classe(b.e, 'recarrega', false); classe(b.e, 'bloqueado', false); texto(b.em, ''); classe(b.e, 'comTexto', false); } arrumar(); },
    atualizar(w, eu, cam, cmd, lista, dt, { observa = eu, falta = false } = {}) {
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
      // quem está na mira
      const q = !eu.morto && cam.alvo && w.lutadores.find(z => z.id === cam.alvo), on = !!q; some(R.alvo, !on); classe(R.cruz, 'alvo', on); if (on) { texto(R.alvoN, q.nome + (q.stand && enxerga(w, eu, { deStand: true, quem: q.id }) === true ? ' · ' + nomeDe(q) : '')); varr(R.alvoV, '--v', Math.round(q.vida / q.vidaMax * 50) / 50); }
      // área segura
      { const f = !eu.morto && (w.tempo.destino || []).find(q => q.tipo === 'explode' && q.quem === eu.id && q.t > w.t), D = h.querySelector('.destino'); some(D, !f); if (f) texto(D, `Destino: explodir em ${Math.ceil(f.t - w.t)} s. Derrube a Killer Queen antes`); } // só quem joga lembra do que ainda vai acontecer
      const p0 = posFora(w, observa), aqui = p0 === observa ? observa : { ...observa, ...p0 }, z = w.zona, d = z?.r ? Math.hypot(aqui.x - z.x, aqui.z - z.z) - z.r : -1, fora = d > 0 && !observa.morto, resta = z.falta; let zt = ''; if (fora) zt = `Volte para a área: ${Math.round(d)} m`; else if (z.fecha) zt = 'A área está fechando'; else if (resta > 0 && resta < 46) zt = `Área fecha em ${Math.ceil(resta)} s`; if (!zt) zt = lugarIdeal(w, eu); texto(R.zona, zt); some(R.zona, !zt); classe(R.zona, 'fora', fora); classe(R.vinheta, 'fora', fora);
      if ((tMini -= dt) <= 0) { tMini = .07; mapa.desenhar(cMini, aqui, cam, { m: 120 }); texto(R.bairro, bairroEm(w, aqui.x, aqui.z)); if (!R.mapao.hidden) mapa.desenhar(cMao, aqui, cam, { grande: true, giro: 0, m: w.lado, cx: w.lado / 2, cz: w.lado / 2, nomes: bairrosDe(w) }); }
      if ((tBus -= dt) <= 0) { tBus = .032; bussola(w, observa, cam); }
      if (avisoT > 0 && (avisoT -= dt) <= 0) R.aviso.hidden = true; if (cartaoT > 0) { cartaoT -= dt; classe(R.cartao, 'sai', cartaoT < .35); if (cartaoT <= 0) R.cartao.hidden = true; }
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
