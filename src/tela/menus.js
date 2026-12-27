// Capa, criação da bolinha, ajuda, ajustes, pausa, fim e edição dos botões.
import { el, limpo } from './hud.js';
import { icone } from './icones.js';
import { formatar } from './relogio.js';
import { desenharRetrato } from './retrato.js';
import { criarEditor } from './editor.js';
import { desenharPrevia } from './previa.js';
import { resumoDe, SOBRE } from './resumos.js';
import { NIVEIS } from '../ia/parametros.js';
import { OPCOES, VISUAL_PADRAO, visualAleatorio } from '../cena/bonecos/visual.js';

const DIF = Object.entries(NIVEIS).map(([i, n]) => [i, n.nome]);
// Cada linha da criação: [chave do visual, título, opções]
const O = OPCOES, LINHAS = [['pele', 'Pele', O.pele], ['cabelo', 'Cabelo', O.cabelo], ['corCabelo', 'Cor do cabelo', O.corCabelo], ['olhos', 'Olhos', O.olhos], ['corOlhos', 'Cor dos olhos', O.corOlhos], ['chapeu', 'Chapéu', O.chapeu], ['corChapeu', 'Cor do chapéu', O.corRoupa], ['roupa', 'Roupa', O.roupa], ['cor1', 'Cor da roupa', O.corRoupa], ['cor2', 'Segunda cor', O.corRoupa], ['padrao', 'Estampa', O.padrao], ['costas', 'Costas', O.costas], ['corCostas', 'Cor das costas', O.corRoupa], ['acess', 'Acessório', O.acess], ['marca', 'Marca', O.marca]].filter(l => l[2]);
const GERAL = [
  ['flecha', 'Flechas', 'Todo mundo começa sem Stand. Uma flecha dá um dos 10 Stands, por sorteio. Com Stand, ela troca.'],
  ['estrela', 'Flecha dourada', 'Rara. Melhora o Stand atual e libera poderes novos.'],
  ['dominio', 'Área segura', 'Fecha aos poucos. Fora dela, a vida cai sem parar.'],
  ['bomba', 'Cidade', 'Tudo quebra. Sem apoio, prédio desaba, e o que cai machuca.'],
  ['relogio', 'Relógio', 'O número no topo é a hora do mundo. Se saltar ou travar, alguém mexeu no tempo.'],
  ['coracao', 'Uma vida', 'Caiu, acabou. Só um Mandom ainda de pé pode desfazer a queda, em até 6 segundos.'],
];
const TOQUE = [['Mover', 'Polegar no lado esquerdo. Até o fim, corre. Para cima do cadeado, corre sozinho.'], ['Câmera', 'Arrastar o lado direito, até por cima dos botões. Dois dedos mudam a distância.'], ['Atacar', 'Segurar e arrastar ao mesmo tempo ataca e mira.'], ['Poder de mira', 'Um toque atira em quem está marcado. Segurar mostra o caminho, soltar usa. Revólver repete segurando. Arrastar até Cancelar desiste.']];
const TECLADO = [['Mover', 'W A S D. Shift corre, Espaço pula.'], ['Câmera', 'Mouse ou setas. A roda muda a distância, B troca o ombro.'], ['Atacar', 'Clique. Os outros poderes: botão direito ou Q, E, R, C, V.'], ['Pegar', 'F pega ou troca, G mantém o Stand. M abre o mapa, Esc pausa.'], ['Controle', 'RT e LT, X, Y, RB, LB usam os poderes. A pula, B pega.']];

// Fora de criarMenus de propósito: a bolinha salva no aparelho é lida logo na abertura.
const lista = l => l.map(i => Array.isArray(i) ? { id: i[0], nome: i[1] } : { id: i, cor: i });
export function arrumarVisual(v) { if (!v || typeof v !== 'object') return visualAleatorio(); const r = { ...VISUAL_PADRAO, ...v }; for (const [k, , l] of LINHAS) if (!lista(l).some(i => i.id === r[k])) r[k] = VISUAL_PADRAO[k]; return r; }
export function criarMenus(raiz, { relato = () => '', ajustes, hud, som, retrato, stands = () => [], comecar, aoFechar, aoSair, aoAssistir, aoEditar }) {
  const m = el('div', 'menu'); m.dataset.ui = ''; m.hidden = true; raiz.append(m);
  const previa = el('canvas', 'previa'); previa.hidden = true; raiz.prepend(previa); const barra = el('div', 'barraEditar'); let editor = null, tEspia = 0;
  let tela = null, pilha = [], cv = null, dados = null, tempo = 0, fimT = 0, visual = arrumarVisual(ajustes.v.visual), abaAjuda = 'geral', dica = null;
  // Cor de algo que a bolinha não está usando não aparece na lista: escolher não mudaria nada.
  const DEPENDE = { corChapeu: v => v.chapeu !== 'nenhum', corCostas: v => v.costas !== 'nada', corCabelo: v => v.cabelo !== 'careca' }, serve = k => DEPENDE[k]?.(visual) ?? true;
  let giro = .35, giroA = .35, girando = null; // a bolinha gira com o dedo e vira de costas sozinha ao escolher algo das costas
  const sortear = () => { visual = visualAleatorio(); };
  const bt = (acao, nome, cls = '', ic = '') => `<button type="button" data-a="${acao}" class="${cls}">${ic ? icone(ic) : ''}<span>${nome}</span></button>`;
  const cab = t => `<header>${bt('voltar', 'Voltar', 'volta')}<h2>${t}</h2></header>`;
  const toque = () => matchMedia('(pointer:coarse)').matches || ajustes.v.viuToque, empe = () => innerHeight > innerWidth;
  const cheia = () => !!(document.fullscreenElement || document.webkitFullscreenElement), podeCheia = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  async function telaCheia(deitar) { try { if (!cheia()) await (raiz.ownerDocument.documentElement.requestFullscreen?.({ navigationUI: 'hide' }) ?? document.documentElement.webkitRequestFullscreen?.()); else if (!deitar) return void await document.exitFullscreen?.(); if (deitar) await screen.orientation?.lock?.('landscape'); } catch { /* o navegador não deixou: segue igual */ } }
  const GOGO = '<div class="gogo" aria-hidden="true"><i>ゴ</i><i>ゴ</i><i>ゴ</i><i>ゴ</i></div>';
  const convite = () => empe() && toque() && !ajustes.v.viuGirar ? `<div class="convite">${icone('girar')}<p>Deitado, a cidade aparece mais.</p>${podeCheia() ? bt('deitar', 'Virar') : ''}${bt('semGirar', 'Não', 'fraco')}</div>` : '';

  const TELAS = {
    inicio: () => `<div class="capa">${GOGO}<div class="quadro"><canvas class="retrato"></canvas></div><div class="lado"><h1><span>Bolinhas</span> <span>Bizarras</span></h1><p class="chamada">30 entram na cidade. Um fica de pé.</p>
      ${bt('jogar', 'Jogar', 'grande')}<div class="dif" role="radiogroup" aria-label="Dificuldade">${DIF.map(([i, n]) => `<button type="button" role="radio" aria-checked="${ajustes.v.dificuldade === i}" data-a="dif" data-v="${i}">${n}</button>`).join('')}</div>
      <nav>${bt('criar', 'Bolinha', '', 'clone')}${bt('ajuda', 'Como funciona', '', 'olho')}${bt('ajustes', 'Ajustes', '', 'ajustes')}${bt('editar', 'Arrumar a tela', '', 'mover')}${podeCheia() ? bt('cheia', cheia() ? 'Sair da tela cheia' : 'Tela cheia', '', 'tela') : ''}</nav></div>${convite()}</div>`,
    criar: () => `${cab('Bolinha')}<div class="criar"><div class="quadro"><canvas class="retrato"></canvas>${bt('sortear', 'Sortear')}</div><div class="rolar"><label class="campoNome"><span>Nome</span><input type="text" maxlength="14" placeholder="Você" value="${limpo(ajustes.v.nome)}" data-nome autocomplete="off"></label>
      ${LINHAS.map(([k, n, l]) => `<fieldset data-l="${k}" ${serve(k) ? '' : 'hidden'}><legend>${n}</legend><div class="fichas">${lista(l).map(i => `<button type="button" data-a="vis" data-k="${k}" data-v="${i.id}" aria-pressed="${visual[k] === i.id}" ${i.cor ? `class="cor" style="--c:${i.cor}" aria-label="${i.cor}"` : ''}>${i.nome || ''}</button>`).join('')}</div></fieldset>`).join('')}</div></div>`,
    ajuda: () => { const S = stands(), s = S.find(q => q.id === abaAjuda); return `${cab('Como funciona')}<div class="abas">${[['geral', 'O jogo'], ['controles', 'Controles']].map(([i, n]) => `<button type="button" data-a="aba" data-v="${i}" aria-pressed="${abaAjuda === i}">${n}</button>`).join('')}${S.map(q => `<button type="button" data-a="aba" data-v="${q.id}" aria-pressed="${abaAjuda === q.id}" style="--c:${q.cor}">${limpo(q.nome)}</button>`).join('')}</div><div class="rolar">${s ? ajudaStand(s) : abaAjuda === 'controles' ? `<dl class="tab">${(toque() ? TOQUE : TECLADO).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : `<ul class="regras">${GERAL.map(([i, a, b]) => `<li>${icone(i)}<div><b>${a}</b><p>${b}</p></div></li>`).join('')}</ul>`}</div>`; },
    ajustes: () => { const v = ajustes.v, r = (k, n, a, b, p = 5, u = '%') => `<label class="faixa"><span>${n}</span><input type="range" min="${a}" max="${b}" step="${p}" value="${v[k]}" data-k="${k}"><output>${v[k]}${u}</output></label>`, c = (k, n) => `<label class="chave"><span>${n}</span><input type="checkbox" role="switch" data-k="${k}" ${v[k] ? 'checked' : ''}><i></i></label>`, e = (k, n, l) => `<div class="escolha"><span>${n}</span><div>${l.map(([i, t]) => `<button type="button" data-a="esc" data-k="${k}" data-v="${i}" aria-pressed="${String(v[k]) === i}">${t}</button>`).join('')}</div></div>`;
      return `${cab('Ajustes')}<div class="rolar grade"><section><h3>Som</h3>${r('volume', 'Efeitos', 0, 100)}${r('musica', 'Música', 0, 100)}<p class="credito">Música: “C-Funk” e “Just Nasty”, Kevin MacLeod (incompetech.com), CC BY 4.0</p></section><section><h3>Câmera</h3>${r('sens', 'Sensibilidade', 20, 300)}${r('sensMira', 'Sensibilidade na mira', 20, 200)}${r('campo', 'Campo de visão', 50, 85, 1, '°')}${r('tremor', 'Tremor', 0, 100, 10)}${e('ajudaMira', 'Ajuda de mira no toque', [['nao', 'Sem'], ['fraca', 'Fraca'], ['normal', 'Normal'], ['forte', 'Forte']])}${c('ombro', 'Câmera no ombro')}${c('inverterY', 'Inverter para cima e para baixo')}</section><section><h3>Tela</h3>${r('hud', 'Tamanho do HUD', 60, 160)}${r('tamanho', 'Tamanho dos botões', 70, 150)}${r('opacidade', 'Opacidade dos botões', 30, 100)}${c('fixo', 'Analógico parado no lugar')}${c('canhoto', 'Canhoto')}<div class="par">${bt('editar', 'Arrumar a tela', '', 'mover')}${bt('padraoBt', 'Restaurar', 'fraco')}</div></section><section><h3>Imagem</h3>${e('qualidade', 'Qualidade', [['auto', 'Automática'], ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']])}${podeCheia() ? bt('cheia', cheia() ? 'Sair da tela cheia' : 'Tela cheia') : ''}<p class="credito">${relato()}</p></section></div>`; },
    pausa: () => `<div class="caixa"><h2>Pausa</h2>${bt('continuar', 'Continuar', 'grande')}<nav>${bt('ajuda', 'Como funciona', '', 'olho')}${bt('ajustes', 'Ajustes', '', 'ajustes')}${bt('editar', 'Arrumar a tela', '', 'mover')}${bt('sair', 'Sair da partida', 'fraco')}</nav>${convite()}</div>`,
    fim: () => { const d = dados; return `<div class="caixa fim ${d.lugar === 1 ? 'venceu' : ''}">${d.lugar === 1 ? GOGO : ''}<div class="lugar"><b>${d.lugar}<sup>º</sup></b><span>de ${d.total}</span></div><h2>${d.lugar === 1 ? 'De pé até o fim!' : d.causa ? limpo(d.causa) : 'Fim da linha'}</h2><p class="chance" hidden></p><dl class="placar"><div><dt>Abates</dt><dd>${d.abates}</dd></div><div><dt>Tempo de pé</dt><dd>${formatar(d.tempo).slice(0, 2).join(':')}</dd></div><div><dt>Stand</dt><dd>${limpo(d.stand || 'Nenhum')}</dd></div></dl>${d.golpes?.length ? `<div class="golpes"><h3>Últimos golpes</h3><ul>${d.golpes.map(g => `<li><b>${limpo(g.que)}</b><span>${limpo(g.de)}</span><i>−${g.n}</i></li>`).join('')}</ul></div>` : ''}${bt('jogar', 'Jogar de novo', 'grande')}<nav>${d.lugar > 1 && !d.acabou ? bt('assistir', 'Assistir', '', 'olho') : ''}${bt('menu', 'Início', 'fraco')}</nav></div>`; },
    editar: () => '',
  };
  // Um Stand pode mudar de nome a cada fase: cada fase mostra só os botões que ganha
  const FASE = ['', 'Flecha dourada', 'Evolução'];
  function ajudaStand(s) {
    const max = Math.max(...s.botoes.map(b => b.nivel || 0)), fases = []; for (let n = 0; n <= max; n++) { const l = s.botoes.filter(b => b.nivel === n); if (l.length) fases.push([n, s.nomeDe?.({ stand: { id: s.id, nivel: n, d: {} } }) || s.nome, l]); }
    return `<div class="ajudaStand" style="--cor:${s.cor}">${SOBRE[s.id] ? `<p>${SOBRE[s.id]}</p>` : ''}${fases.map(([n, nome, l]) => `<h3>${limpo(nome)}${n ? `<small>${FASE[n]}</small>` : ''}</h3><ul>${l.map(b => `<li>${icone(b.icone || b.id)}<div><b>${limpo(b.nome)}</b><p>${limpo(resumoDe(s.id, b))}</p></div></li>`).join('')}</ul>`).join('')}</div>`;
  }

  function mostrar(t, d) {
    if (d) dados = d; const antes = tela; tela = t; hud.editar(t === 'editar' && 'editar'); fundo(t === 'editar'); clearTimeout(tEspia); if (!t) { m.hidden = true; m.innerHTML = ''; cv = null; aoFechar(antes); return; }
    m.hidden = false; m.className = 'menu t-' + t; m.innerHTML = TELAS[t](); cv = m.querySelector('.retrato'); fimT = 0; m.scrollTop = 0; const ab = m.querySelector('.abas [aria-pressed=true]'); if (ab) ab.parentElement.scrollLeft = ab.offsetLeft - 90; aoEditar?.(t === 'editar'); if (t === 'editar') { editor ||= criarEditor(raiz, barra, { ajustes, hud }); m.replaceChildren(barra); editor.abrir(); }
  }
  // Atrás das peças: a partida pausada, se houver; senão, uma cena desenhada.
  function fundo(v) { if (!v || raiz.classList.contains('jogando')) { previa.hidden = true; return; } previa.hidden = false; desenharPrevia(previa, visual); }
  // Mexer num tamanho mostra o resultado na hora: o menu some e fica só a régua.
  function espiar(i) {
    clearTimeout(tEspia); if (!m.classList.contains('espiar')) { m.classList.add('espiar'); hud.editar('ver'); fundo(true); } i.closest('.faixa,.chave').classList.add('viva');
    tEspia = setTimeout(() => { if (tela !== 'ajustes') return; m.classList.remove('espiar'); for (const e of m.querySelectorAll('.viva')) e.classList.remove('viva'); hud.editar(false); fundo(false); }, 1100);
  }
  const abrir = t => { pilha.push(tela); mostrar(t); }, voltar = () => { const t = pilha.pop(); mostrar(t ?? (dados ? 'fim' : 'inicio')); };
  const refazer = () => { const r = m.querySelector('.rolar'), y = r?.scrollTop, f = document.activeElement, a = f && m.contains(f) && f.dataset.a ? `[data-a="${f.dataset.a}"][data-v="${f.dataset.v}"]` : null; mostrar(tela); const n = m.querySelector('.rolar'); if (n && y) n.scrollTop = y; if (a) try { m.querySelector(a)?.focus({ preventScroll: true }); } catch { /* nada */ } };
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, v = b.dataset.v; som.ligar(); som.tocar('clique', { v: .5, vel: a === 'voltar' ? .8 : 1 });
    if (a === 'jogar') { pilha = []; const o = { visual: { ...visual }, nome: ajustes.v.nome.trim() || 'Você', dificuldade: ajustes.v.dificuldade }; ajustes.mudar({ visual: { ...visual } }); const de = tela; dados = null; mostrar(null); comecar(o, de === 'fim'); }
    else if (a === 'dif') { ajustes.mudar({ dificuldade: v }); refazer(); }
    else if (['criar', 'ajuda', 'ajustes'].includes(a)) abrir(a); else if (a === 'editar') abrir('editar'); else if (a === 'voltar' || a === 'pronto') { ajustes.mudar({ visual: { ...visual } }); voltar(); }
    else if (a === 'continuar') { pilha = []; mostrar(null); } else if (a === 'sair' || a === 'menu') { pilha = []; dados = null; aoSair(); mostrar('inicio'); }
    else if (a === 'assistir') { mostrar(null); aoAssistir(); }
    else if (a === 'vis') { visual[b.dataset.k] = v; for (const q of m.querySelectorAll(`[data-k="${b.dataset.k}"]`)) q.setAttribute('aria-pressed', q === b); for (const q of m.querySelectorAll('[data-l]')) q.hidden = !serve(q.dataset.l); giro = /costas/i.test(b.dataset.k) ? Math.PI + .5 : .35; } else if (a === 'sortear') { sortear(); refazer(); }
    else if (a === 'aba') { abaAjuda = v; refazer(); } else if (a === 'esc') { ajustes.mudar({ [b.dataset.k]: v }); refazer(); }
    else if (a === 'cheia') telaCheia(false); else if (a === 'deitar') { ajustes.mudar({ viuGirar: true }); telaCheia(true); b.closest('.convite').remove(); } else if (a === 'semGirar') { ajustes.mudar({ viuGirar: true }); b.closest('.convite').remove(); }
    else if (a === 'padraoBt') { ajustes.mudar({ pos: { deitado: {}, empe: {} }, tamanho: 100, hud: 100, opacidade: 90, fixo: false, canhoto: false }); refazer(); }
  });
  m.addEventListener('input', e => { const i = e.target; if (i.dataset.nome !== undefined) return ajustes.mudar({ nome: i.value }); const k = i.dataset.k; if (!k) return; if (['hud', 'tamanho', 'opacidade', 'canhoto'].includes(k)) espiar(i); ajustes.mudar({ [k]: i.type === 'checkbox' ? i.checked : +i.value }); const o = i.parentElement.querySelector('output'); if (o) o.textContent = i.value + (k === 'campo' ? '°' : '%'); });
  m.addEventListener('change', e => { if (['volume'].includes(e.target.dataset.k)) som.tocar('pancada', { v: .8 }); });

  m.addEventListener('pointerdown', e => { if (tela === 'criar' && e.target.closest('.quadro') && !e.target.closest('button')) girando = { id: e.pointerId, x: e.clientX, g: giro }; });
  addEventListener('pointermove', e => { if (girando?.id === e.pointerId) giro = girando.g + (e.clientX - girando.x) * .012; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (girando?.id === e.pointerId) girando = null; });
  document.addEventListener('fullscreenchange', () => { if (tela === 'inicio' || tela === 'ajustes') refazer(); });

  return {
    raiz: m, mostrar(t, d) { pilha = []; mostrar(t, d); }, get tela() { return tela; }, get aberto() { return !!tela; }, get visual() { return visual; }, get dados() { return dados; }, telaCheia,
    // `chance`: segundos em que a queda ainda pode ser desfeita (0 = definitiva)
    chance(s) { const p = m.querySelector('.chance'); if (!p) return; const t = s > 0 ? `Um Mandom ainda pode voltar o tempo: ${Math.ceil(s)} s` : ''; if (p.textContent !== t) p.textContent = t; p.hidden = !t; },
    voltar() { if (tela === 'pausa') mostrar(null); else if (tela && tela !== 'inicio' && tela !== 'fim') voltar(); },
    quadro(dt) { tempo += dt; if (!cv) return; const q = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.round(q.width * d), H = Math.round(q.height * d); if (W && (cv.width !== W || cv.height !== H)) { cv.width = W; cv.height = H; } if (!W) return; giroA += (giro - giroA) * Math.min(1, dt * 7); const c = cv.getContext('2d');
      if (tela === 'criar') { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); if (!retrato?.(cv, visual, tempo, dt, { giro: giroA, lado: 1.06, y: .5 })) desenharRetrato(cv, visual, tempo); return; }
      if (tempo < .5 || !retrato) return desenharRetrato(cv, visual, tempo); // a capa aparece primeiro, o boneco 3D chega logo depois
      desenharRetrato(cv, visual, tempo, true); c.setTransform(1, 0, 0, 1, 0, 0); if (!retrato(cv, visual, tempo, dt, { giro: .3 + Math.sin(tempo * .8) * .16, lado: .88, x: .42, y: .6 })) desenharRetrato(cv, visual, tempo); },
    virou(lado) { if (tela === 'editar') { fundo(true); if (lado) editor.abrir(); else editor.por(); } else if (lado && (tela === 'inicio' || tela === 'pausa')) refazer(); },
  };
}
