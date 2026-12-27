// A tela inteira: junta controles, câmera, HUD, menus e som. Lê o mundo e só escreve em `eu.cmd`.
import { criarAjustes } from './ajustes.js';
import { criarControles } from './controles.js';
import { criarCamera } from './camera.js';
import { criarPontaria } from './pontaria.js';
import { criarHud } from './hud.js';
import { criarMenus } from './menus.js';
import { nomeGolpe } from './resumos.js';
import { criarSom } from '../som/index.js';
import { comandoVazio, porId } from '../sim/mundo.js';
import * as C from '../stands/comum.js';
import { aindaVolta, espectador, ESPERA_MANDOM } from '../sim/partida.js';

/* criarTela({ raiz, aoComecar(op), aoReiniciar(op), aoSair(), aoPausar(bool), aoAjustar(ajustes), opcoes, retrato }) => {
  lerComando(eu)                  antes do passo: escreve eu.cmd
  atualizar(w, eu, info, dt)      depois do passo: câmera, HUD, som. info = { fatos, pulados, falta, apagado }
  parada(dt)                      quadro sem partida ou em pausa: anima o menu e a música
  camera, menu, hud, som, ajustes, controles, pausado, observado(w, eu)
}  op = { visual, nome, dificuldade }  */
export function criarTela({ raiz = document.getElementById('tela') || document.body.appendChild(document.createElement('div')), aoComecar, aoReiniciar, aoSair, aoPausar, aoAjustar, opcoes, retrato, relato } = {}) {
  raiz.id = 'tela'; raiz.textContent = ''; const ajustes = criarAjustes(), controles = criarControles({ ajustes }), camera = criarCamera({ ajustes }), pontaria = criarPontaria({ ajustes }), som = criarSom({ ajustes });
  const situacaoDe = (w, l) => { try { return C.moduloDe(l)?.situacao?.(w, l) || []; } catch { return []; } }, nomeDe = l => C.moduloDe(l)?.nomeDe?.(l) || C.moduloDe(l)?.nome || '', corDe = l => C.moduloDe(l)?.corDe?.(l) || C.moduloDe(l)?.cor || '#ffffff';
  let jogando = false, pausado = false, morto = false, assiste = null, assistindo = false, esperaFim = 0, adiada = false, ult = null, cmdTela = null, W = null, EU = null, lado = 0;
  const hud = criarHud(raiz, { ajustes, controles, moduloDe: C.moduloDe, botoesDe: C.botoesDe, podeArrancar: C.podeArrancar, situacaoDe, nomeDe, corDe, aoPausar: () => pausar(true), aoTrocar: d => trocar(d) });
  const menu = criarMenus(raiz, {
    ajustes, hud, som, opcoes, retrato, relato, stands: () => Object.values(C.STANDS),
    comecar(op, denovo) { reiniciar(); (denovo && aoReiniciar || aoComecar)?.(op); }, aoFechar(de) { if (de === 'pausa' || pausado) pausar(false); }, aoSair() { jogando = pausado = morto = assistindo = false; assiste = null; esperaFim = 0; ult = W = EU = null; controles.ativar(false); hud.morta(false); hud.espectador(null); hud.zerar(); som.zerar(); som.pausar(false); raiz.classList.remove('jogando'); aoSair?.(); },
    aoAssistir() { assistindo = true; ligarToque(); },
  });
  // A tela do jogador de pé fica ativa; com menu aberto, nada chega ao personagem.
  const ligarToque = () => controles.ativar(jogando && !pausado && !morto && !menu.aberto);
  function reiniciar() { jogando = true; pausado = morto = assistindo = false; adiada = false; assiste = W = EU = null; esperaFim = 0; ult = null; hud.zerar(); hud.espectador(null); hud.morta(false); som.zerar(); som.ligar(); som.pausar(false); raiz.classList.add('jogando'); marcarVolta(); medir(); controles.ativar(true); controles.prender(); if (matchMedia('(pointer:coarse)').matches && !ajustes.v.viuToque) ajustes.mudar({ viuToque: true }); camera.saltar(); pontaria.zerar(); lado = 0; }
  function pausar(v) { if (v === pausado || !jogando) { if (!v) ligarToque(); return; } if (v && (morto || menu.aberto)) return; if (v && !W) { adiada = true; return; } pausado = v; // montando a cidade: pausa assim que ela aparecer
    if (v) { controles.ativar(false); hud.direcional(); controles.libertar(); menu.mostrar('pausa'); } else { if (menu.aberto) menu.mostrar(null); marcarVolta(); ligarToque(); controles.prender(); } som.pausar(v); aoPausar?.(v); }
  function trocar(d) { if (!W || !EU) return; if (d === 0) { assistindo = false; hud.espectador(null); mostrarFim(); return; } assiste = espectador(W, assiste, d) || assiste; }

  function medir() { const r = raiz.getBoundingClientRect(), l = r.width || innerWidth, a = r.height || innerHeight; if (camera.largura === l && camera.altura === a && medir.ja) return; medir.ja = true; controles.tamanho(l, a); camera.tamanho(l, a); hud.tamanho(l, a); }
  addEventListener('resize', () => { const e = hud.empe(); medir(); menu.virou(e !== hud.empe()); }); try { new ResizeObserver(medir).observe(raiz); } catch { /* navegador antigo */ } document.fonts?.ready?.then(() => { medir.ja = false; medir(); });
  ajustes.aoMudar((v, o) => { if (['canhoto', 'tamanho', 'hud', 'opacidade', 'fixo', 'pos'].some(k => k in o)) hud.arrumar(); if (o.qualidade) aoAjustar?.(v); }); // o campo de visão é lido pela câmera
  controles.ligar(raiz);
  document.addEventListener('visibilitychange', () => { if (document.hidden && jogando && !morto) pausar(true); });
  // O gesto de voltar do celular pausa em vez de fechar a partida. Já em pausa, volta de verdade.
  const marcarVolta = () => { try { if (!history.state?.partida) history.pushState({ partida: 1 }, ''); } catch { /* quadro restrito */ } };
  addEventListener('popstate', () => { if (jogando && !pausado && !morto) pausar(true); });
  // assistindo: arrastar gira, toque curto passa para a próxima pessoa
  let ded = null; raiz.addEventListener('pointerdown', e => { if (assistindo && !menu.aberto && !e.target.closest('[data-ui]')) ded = { id: e.pointerId, x: e.clientX, y: e.clientY, a: 0 }; });
  addEventListener('pointermove', e => { if (ded?.id !== e.pointerId) return; const dx = e.clientX - ded.x, dy = e.clientY - ded.y; ded.a += Math.hypot(dx, dy); ded.x = e.clientX; ded.y = e.clientY; if (ded.a > 8) { camera.girar(dx * .0056, dy * .0056); lado = 4; } }); addEventListener('pointerup', e => { if (ded?.id !== e.pointerId) return; if (ded.a < 8) trocar(1); ded = null; });
  addEventListener('keydown', e => { if (!jogando) return; if (menu.aberto && e.code === 'Escape') { menu.voltar(); e.preventDefault(); } if (assistindo && !menu.aberto) { if (e.code === 'ArrowRight' || e.code === 'KeyD') trocar(1); if (e.code === 'ArrowLeft' || e.code === 'KeyA') trocar(-1); if (e.code === 'Escape') trocar(0); } });

  function lerComando(eu, cam = camera, dt = 1 / 60) {
    const t = controles.ler(dt); for (const a of controles.avisos()) { if (a === 'pausa') pausar(true); else if (a === 'mapa') hud.alternarMapa(); else if (a === 'manter') hud.manter(); else if (a === 'ombro') cam.trocarOmbro(); else if (a === 'soltouRato' && jogando && !pausado && !morto && !menu.aberto) pausar(true); }
    cmdTela = t; cam.toque = t.meio !== 'rato'; const k = (cam.toque ? cam.freio : 1) * (cam.apontar && !t.mirando ? ajustes.v.sensMira / 100 : 1); if (t.giroX || t.giroY) cam.girar(t.giroX * k, t.giroY * k); if (t.zoom !== 1) cam.aproximar(t.zoom);
    if (!eu) return null; if (eu.morto || !jogando || pausado) { eu.cmd = comandoVazio(); pontaria.zerar(); cam.apontar = false; return eu.cmd; }
    const m = cam.rumo(t.x, t.y), c = eu.cmd = { mx: m.mx, mz: m.mz, pulo: t.pulo, corre: t.corre, b: t.b, mira: cam.mira ? { x: cam.mira.x, y: cam.mira.y, z: cam.mira.z } : null };
    if (t.pegar) c.b[hud.solta ? 'arrancar' : hud.troca ? 'trocar' : 'pegar'] = true; if (cam.alvo) c.alvo = cam.alvo; return pontaria.comando(W, eu, cam, t, c, dt);
  }
  function mostrarFim() { const d = menu.dados || ult; if (d) menu.mostrar('fim', d); }
  function resultado(w, eu) {
    const J = w.lutadores.filter(l => l.participa || !w.partida.ativa), total = J.length, a = eu.ultimo?.autor && porId(w, eu.ultimo.autor);
    const lugar = eu.morto ? (eu.colocacao || 1 + J.filter(l => l.id !== eu.id && (!l.morto || l.mortoEm > eu.mortoEm)).length) : 1;
    return { lugar, total, abates: eu.abates, tempo: (eu.morto ? eu.mortoEm : w.t) - (w.partida.desde || 0), stand: ult?.stand || nomeDe(eu), causa: eu.morto && a && a.id !== eu.id ? `Derrubado por ${a.nome}` : eu.morto && eu.ultimo?.tipo === 'zona' ? 'Fora da área segura' : '', golpes: eu.morto ? (eu.golpes || []).filter(g => eu.mortoEm - g.t < 6 && g.n >= 1).slice(-4).reverse().map(g => ({ que: nomeGolpe(g.tipo), de: g.autor && g.autor !== eu.id ? porId(w, g.autor)?.nome || '' : '', n: Math.round(g.n) })) : [], acabou: !!w.partida.vencedor };
  }
  // Quanto falta para a queda ser definitiva, se houver um Mandom de pé
  const chanceDe = (w, eu) => aindaVolta(w, eu) ? Math.max(.1, ESPERA_MANDOM - (w.t - eu.mortoEm)) : 0;

  function atualizar(w, eu, info = {}, dt = 1 / 60) {
    if (!jogando) return parada(dt); W = w; EU = eu = eu && (porId(w, eu.id) || eu); const todos = info.fatos || w.eventos, fatos = info.pulados > 2 ? todos.filter(f => /^(morreu|entrega|zona)/.test(f.t) || f.tick >= w.tick - 2) : todos; // o que aconteceu no tempo não vivido não faz barulho agora
    if (!eu.morto && eu.stand) ult = { ...ult, stand: nomeDe(eu) };
    if (!eu.morto && morto) { morto = assistindo = false; assiste = null; esperaFim = 0; if (menu.tela === 'fim') menu.mostrar(null); hud.espectador(null); hud.morta(false); ligarToque(); hud.avisar('O tempo voltou!', 'tempo', 2.5); } // um Mandom desfez a queda
    if (eu.morto && !morto) { morto = true; esperaFim = 1.6; controles.ativar(false); controles.libertar(); hud.morta(true); assiste = eu.ultimo?.autor ?? null; }
    const ganhou = !eu.morto && w.partida.vencedor === eu.id;
    if (morto && w.partida.vencedor && assistindo && !esperaFim) { assistindo = false; hud.espectador(null); esperaFim = 1.5; }
    if (ganhou && !esperaFim && menu.tela !== 'fim') esperaFim = 2.2;
    if (esperaFim > 0 && (esperaFim -= dt) <= 0) { esperaFim = 0; controles.ativar(false); controles.libertar(); ult = resultado(w, eu); menu.mostrar('fim', ult); }
    if (menu.tela === 'fim') menu.chance(eu.morto ? chanceDe(w, eu) : 0);
    let quem = eu; if (morto) { quem = w.lutadores.find(l => l.id === assiste && !l.morto); if (!quem) { assiste = espectador(w, eu.id); quem = w.lutadores.find(l => l.id === assiste) || eu; } hud.espectador(assistindo && !menu.aberto && quem !== eu ? quem : null); if ((lado -= dt) <= 0) camera.assistir(quem, dt); }
    camera.fatos(fatos); camera.atualizar(w, quem, dt, { correndo: !!eu.cmd.corre && !morto, livre: morto, ajuda: !morto && cmdTela && cmdTela.meio !== 'rato' && ajustes.v.ajudaMira !== 'nao' ? { olhando: cmdTela.olhando || Object.keys(cmdTela.b).length > 0 } : null });
    som.fatos(w, eu, fatos); som.atualizar(w, eu, camera, dt, { modo: menu.tela === 'fim' ? 'fim' : 'jogo', ...(info.apagado === undefined ? {} : { apagado: info.apagado }) }); hud.atualizar(w, eu, camera, cmdTela, fatos, dt, { observa: quem, falta: info.falta, ponta: pontaria }); menu.quadro(dt); if (adiada) { adiada = false; pausar(true); }
  }
  function parada(dt = 1 / 60) { menu.quadro(dt); som.atualizar(null, null, camera, dt, { modo: jogando ? 'fim' : 'menu' }); }
  medir(); menu.mostrar('inicio');
  return { atualizar, lerComando, parada, camera, menu, hud, som, ajustes, controles, pontaria, pausar, medir, get pausado() { return pausado; }, get jogando() { return jogando; }, observado: () => assiste && morto ? assiste : EU?.id };
}
