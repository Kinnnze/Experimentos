// Som do jogo: gravações reais (sons/) empilhadas em camadas, postas no espaço pela câmera e abafadas pelo tempo. Só lê o mundo.
import { criarMusica } from './musica.js';
import { criarGravacoes } from './gravacoes.js';
import { TOMADAS, RECEITAS } from './receitas.js';
import { limitar, mistura } from '../sim/base.js';
import { MAT } from '../sim/materiais.js';
import { ritmoDe, enxerga, mesmaCamada } from '../sim/leis.js';
import { solidoEm, superficieEm, alturaEm, lugarDe, posFora, SUP } from '../sim/voxel.js';
import { alemDaArea, dentroDe, paradoEm } from '../sim/area.js';
import { criarTrens } from './trens.js';

// fato → som. `s`: receita; `v`: volume; `r`: alcance em metros; `livre`: não abafa com o tempo parado; `perto`: sempre junto do ouvido
const J = r => ({ r, livre: true, perto: true }); // ouvido no mapa inteiro, sem abafar
const raizE = (E, cheio, min, max) => limitar(Math.sqrt((E || 0) / cheio), min, max);
const FATOS = {
  // corpo e cidade
  dano: f => ({ s: /queda|batida|desab|esmag|carro|corpo|prop/.test(f.tipo || '') ? 'baque' : /tiro|bala|faca|unha|sangue|corte|caco|cutilada/.test(f.tipo || '') ? 'fura' : /zona|acido/.test(f.tipo || '') ? 'chia' : 'pancada', v: limitar(.3 + (f.n || 0) / 25, .3, 1), r: 45, vel: mistura(1.1, .8, limitar((f.n || 0) / 40, 0, 1)) }),
  soco: f => ({ s: f.serra ? 'serra' : f.arma === 'revolver' ? 'bala' : (f.E || 0) >= 2600 || f.forte ? 'murroForte' : (f.E || 400) < 700 ? 'murroLeve' : 'murro', v: limitar(.45 + (f.E || 400) / 6000, .45, 1), r: f.arma === 'revolver' ? 130 : 45, junto: .05 }),
  morreu: ['morreu', .9, 70], explosao: f => ({ s: f.tipo === 'bomba' ? 'detona' : 'explosao', v: raizE(f.E || 1e5, 4e5, .3, 1.2), r: 260 }),
  desabou: f => ({ s: 'desabar', v: limitar((f.m || 3000) / 20000, .3, 1), r: 160, junto: .5 }), baque: f => ({ s: f.E > 6e4 ? 'pousoDuro' : 'pouso', v: raizE(f.E, 2e5, .08, .9), r: 60, junto: .07 }), rachou: ['concretos', .5, 50], cratera: ['terras', .9, 70], estalo: ['madeiras', .4, 30], propCaiu: ['metais', .5, 50], cortou: ['corte', .5, 25],
  pulou: ['pulo', .4, 22], pousou: f => ({ s: f.E > 3500 ? 'pousoDuro' : 'pouso', v: raizE(f.E, 6000, .15, .8), r: 28 }), rolou: ['cambalhota', .5, 18], escalou: ['pulo', .3, 18], esquivou: ['esquiva', .6, 25], mergulhou: ['agua', .8, 40], bloqueou: ['desviou', .7, 35], aparou: ['aparou', .8, 35], rebateu: ['ricochete', .8, 40], gesto: null,
  // itens e partida
  pegou: f => /flecha/i.test(f.tipo) ? null : { s: 'pegar', v: .7, r: 16 }, curou: ['cura', .5, 20], stand: f => ({ s: (f.nivel || 1) > 1 ? 'melhorou' : 'flecha', v: 1, r: 45 }), trocou: null, zonaAviso: null, zonaPerto: ['sinoLuta', .6, 'j'], zonaFecha: ['aviso', .7, 'j'], entrega: ['entrega', .6, 'j'], caiu: null, fim: ['sinoLuta', .7, 'j'], buzina: ['buzina', .5, 70], miau: ['miau', .5, 25],
  // tiros
  tiro: f => f.tipo === 'bala' ? { s: 'bala', v: 1, r: 160 } : { s: 'arremesso', v: .6, r: 40 }, acertou: ['fura', .5, 40], ricochete: ['ricochete', .5, 40], furou: ['pedras', .4, 40], cravou: ['fura', .6, 35], bala: ['municao', .5, 12], vazio: ['vazioArma', .6, 15], facas: ['facas', .9, 45],
  // tempo: dentro do círculo, junto do ouvido; de fora, vem da borda (ver DE_AREA)
  tempoParou: ['parar', 1, 'j'], tempoVoltou: ['soltar', 1, 'j'], tempoApagado: f => ({ s: f.fase === 'fim' ? 'devolver' : 'apagar', v: 1, ...J(999) }), voltou: ['dimensao', .5, 30], voltouTempo: ['voltar', 1, 'j'], destino: ['ponteiro', .5, 45], girouPonteiro: ['ponteiro', .9, 30], relogioQuebrou: ['relogioQuebrou', .8, 30], acelerou: f => f.liga ? { s: 'acelerar', v: .8, ...J(999) } : null, subindo: null, ceu: ['vazio', 1, 'j'], visao: ['epitafio', .5, 'j'],
  // poderes
  preparou: ['gogo', .55, 45], usou: f => ({ s: 'vento', v: .35, r: 30 }), grito: null, interrompido: null, feridaAnda: null, sumiu: null, arrancou: ['fura', .5, 25], ergueu: ['ergue', .6, 35], lancou: ['vento', .9, 50], rolo: ['rolo', .9, 120], disco: ['disco', .7, 30], memoria: ['memoria', .6, 30], inverteu: ['avesso', .8, 50], avesso: ['avesso', .7, 40], gravidade: f => f.liga ? { s: 'gravidade', v: .9, r: 70 } : null, acido: ['acido', .7, 30], ilusao: ['ilusao', .6, 30], arranque: ['vento', .8, 40], mola: ['vento', .6, 40], cegou: ['fura', .6, 25],
  azul: ['azul', .8, 90], vermelho: ['vermelho', 1, 100], roxoNasceu: ['roxo', 1.1, 220], apagou: ['aniquilar', .8, 100], repulsao: ['repulsao', .7, 120], parouNoAr: ['infinito', .4, 20], infinito: null, passoAzul: ['azul', .5, 40], dominio: f => ({ s: f.fase === 'abre' ? 'vazio' : 'vidro', v: 1, r: 140 }), casca: ['vidros', .5, 60], blackflash: ['relampago', 1, 80],
  unha: ['unha', .7, 60], buraco: ['buraco', .4, 25], entrouBuraco: ['buraco', .5, 25], buracoEntrou: ['buraco', .5, 25], saiuBuraco: ['buraco', .5, 25], giroInfinito: ['act4', 1, 90], giroAnulado: null, cargaCheia: ['carga', .4, 12], patins: ['serra', .5, 25],
  polegar: ['polegar', .8, 22], detonou: null, marcou: ['marcou', .5, 15], plantou: ['marcou', .5, 15], bolha: ['bolha', .4, 25], vaporizou: ['vaporiza', .8, 45], sheer: ['sheer', .8, 35], sheerMira: null, sheerVoltou: ['engrena', .5, 20], bandeira: ['bandeira', .7, 35], atravessou: ['dimensao', .8, 45], trouxe: ['dimensao', .7, 45], trocouCorpo: ['dimensao', .9, 50], aniquilou: ['aniquilar', .9, 90], desfazendo: null, loveTrain: f => ({ s: f.ligado ? 'loveTrain' : 'dimensao', v: .8, r: 90 }), refletiu: ['aparou', .7, 45], reflexo: ['nasceu', .5, 25],
  pegouDisco: ['disco', .5, 25], zero: ['zero', 1, 80], zerado: ['zero', .6, 40], consciencia: ['ilusao', .6, 25], projetou: ['ilusao', .5, 20], tropecou: ['pouso', .5, 25], acidente: ['metais', .4, 35], vida: f => ({ s: f.especie === 'arvore' ? 'nasceu' : 'bicho', v: .6, r: 28 }), prendeu: ['nasceu', .7, 30], calamidade: ['calamidade', .5, 25], cumpriu: ['azar', .6, 25], tocou: null, fluxo: null, semSuperficie: null, poeira: f => f.pessoas ? { s: 'voltar', v: 1, ...J(999) } : { s: 'vento', v: .5, r: 30 },
};
// Nome desconhecido: a primeira pista que servir. Assim um fato novo já nasce com som.
const PISTAS = [
  [/aniquil/i, 'aniquilar', .9, 80], [/explo|bomba|deton/i, 'explosao', .9, 220], [/^acelera/i, 'acelerar', .9, 200], [/zerou|requiem|retornoZero/i, 'zero', .8, 60], [/calam|trov|azar/i, 'calamidade', .8, 120], [/bandeira/i, 'bandeira', .7, 40], [/dimens|portal/i, 'dimensao', .8, 60],
  [/trem|cortina/i, 'trem', .7, 50], [/act4/i, 'act4', .9, 80], [/unha|giro/i, 'unha', .7, 60], [/clone|vizinho/i, 'dimensao', .6, 40], [/broto|vida|planta|nasce/i, 'nasceu', .6, 40], [/chuva|agua/i, 'agua', .4, 40], [/tanque|motor/i, 'engrena', .7, 40], [/disp[ae]r|atir/i, 'bala', .7, 80], [/arremess|lanc|jog/i, 'arremesso', .6, 40], [/soco|golpe|choque|bat(eu|ida)/i, 'pancada', .6, 40], [/desvi/i, 'desviou', .6, 40], [/vidro/i, 'vidro', .7, 50], [/voa|dash|avanc|salt/i, 'vento', .5, 30], [/flecha/i, 'flecha', .8, 40],
];
function porPista(n) { for (const [re, s, v, r] of PISTAS) if (re.test(n)) return { s, v, r }; return null; }
export function somDoFato(f) {
  if (f.t in FATOS) { const m = FATOS[f.t]; if (typeof m === 'function') return m(f); return m && { s: m[0], v: m[1], ...(m[2] === 'j' ? J(999) : { r: m[2] }) }; }
  if (f.t === 'quebrou') return null; if (f.som) return { s: f.som, v: f.forca ?? .7, r: f.alcanceSom || 60 }; return porPista(f.t);
}
const DE_AREA = /^(tempoParou|tempoVoltou|tempoApagado|voltouTempo|acelerou|poeira)$/, LONGE = 260; // poderes com círculo; até quantos metros da borda ainda se ouvem
const PISO = { [SUP.grama]: 'passoGrama', [SUP.terra]: 'passoTerra', [SUP.areia]: 'passoTerra', [SUP.cratera]: 'passoTerra', [SUP.agua]: 'passoAgua', [SUP.madeira]: 'passoMadeira', [SUP.trilho]: 'passoMetal' };
const QUEBRA = { tijolo: 'pedras', telha: 'pedras', reboco: 'concretos', concreto: 'concretos', marmore: 'concretos', vidro: 'vidros', madeira: 'madeiras', tecido: 'madeiras', aco: 'metais', terra: 'terras' };
// Ouvir não é ver: sangue nos olhos ou a esfera do Vazio na frente não calam nada. O que separa é estar em outro lugar, ou ser só de outra pessoa.
const DE_FORA = /^(fim|zonaPerto|zonaFecha|entrega|dominio|casca)$/; // chegam a quem está num lugar fechado
export function ouve(w, o, c) { if (!o || c.id !== undefined && c.id === o.id || DE_FORA.test(c.t)) return true; if (!mesmaCamada(o, c)) return false; return enxerga(w, o.cego > 0 ? { ...o, cego: 0 } : o, { ...c, casca: true }) !== false; }
const MUNDO = .75, MAX = 26; // gravações soando ao mesmo tempo

export function criarSom({ ajustes }) {
  let ctx, saida, filtro, mundo, passa, abafado = false, gMus, fMus, musica, fundo, gFundo, estado = 'normal', tique = 0, passoTique = 0, bate = 0, ativas = [], intens = 0, tensao = 0, visto = 0;
  const ultimo = {}, tomada = {}, pes = new Map(), rajada = new Map(), bordas = new Map(), ouvido = { x: 0, y: 0, z: 0, dx: 1, dz: 0 };
  const grav = criarGravacoes({ musica: () => ajustes.v.musica > 0 }), { prontos } = grav;
  const trens = criarTrens({ tocar: (...a) => tocar(...a), ouvido });
  const sonda = { id: 'sonda', tipo: 'ouvido', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: .1, m: 1 };
  function ligar() {
    grav.baixar(); if (ctx) { acordar(); return; }
    const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; } acordar();
    // o mundo passa pelo compressor (comp) e abaixa quando o golpe é meu (mundo → passa); tudo junto ainda passa pelo limite de pico (teto)
    const comp = ctx.createDynamicsCompressor(), teto = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18; teto.threshold.value = -3; teto.knee.value = 0; teto.ratio.value = 20; teto.attack.value = .001; teto.release.value = .08; const folga = ctx.createGain(); folga.gain.value = .8; teto.connect(folga).connect(ctx.destination); // os compressores do navegador sobem o volume sozinhos
    saida = ctx.createGain(); saida.gain.value = 0; saida.connect(teto); filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 15500; filtro.connect(saida); mundo = ctx.createGain(); passa = ctx.createGain(); passa.gain.value = MUNDO; mundo.connect(comp).connect(passa).connect(filtro);
    gMus = ctx.createGain(); gMus.gain.value = 0; fMus = ctx.createBiquadFilter(); fMus.type = 'lowpass'; fMus.frequency.value = 15500; fMus.connect(gMus).connect(teto); musica = criarMusica(ctx, fMus, n => prontos[n]); volumes();
  }
  function acordar() { if (ctx && ctx.state !== 'running' && !globalThis.document?.hidden) ctx.resume?.()?.catch?.(() => { /* ainda sem toque: fica para o próximo */ }); }
  function volumes() { grav.faixas(); if (!ctx) return; saida.gain.setTargetAtTime(ajustes.v.volume / 100, ctx.currentTime, .05); gMus.gain.setTargetAtTime(ajustes.v.musica / 100 * .6, ctx.currentTime, .05); }
  ajustes.aoMudar(volumes);

  // Abre lugar: some primeiro o menos importante, depois o mais velho. Devolve se cabe.
  function cabe(n, prio, t) {
    ativas = ativas.filter(a => a.fim > t); let soma = n; for (const a of ativas) soma += a.n; if (soma <= MAX) return true;
    const sai = ativas.filter(a => a.prio < prio || a.prio === prio && t - a.t > .5).sort((a, b) => a.prio - b.prio || a.t - b.t);
    for (const a of sai) { sumir(a, t, .012); soma -= a.n; if (soma <= MAX) return true; } return false;
  }
  function sumir(a, t, em) { a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0, t, em); for (const s of a.fontes) try { s.stop(t + em * 6); } catch { /* já acabou */ } a.fim = 0; }
  function escolher(s) { const q = TOMADAS[s]; if (!q) return null; if (q === 1) return prontos[s] ? s : null; let i = Math.random() * q | 0; if (i === tomada[s]) i = (i + 1) % q; for (let k = 0; k < q; k++, i = (i + 1) % q) if (prontos[s + (i + 1)]) { tomada[s] = i; return s + (i + 1); } return null; }
  // Toca num ponto do mundo (p) ou no ouvido. Mais longe: mais baixo e mais abafado. prio: 0 passo, 1 mundo, 2 de quem joga, 3 em quem joga, 4 lei do mundo
  function tocar(nome, { v = 1, vel = 1, p = null, r = 40, livre: solto = false, junto = .06, prio = p ? 1 : 3, foco = false, firme = false } = {}) {
    if (!ctx || ctx.state !== 'running' || !ajustes.v.volume) return false; const t = ctx.currentTime, R = RECEITAS[nome] || (TOMADAS[nome] ? [{ s: nome }] : null), u = ultimo[nome], U = ultimo['meu ' + nome], pede = v;
    if (!R || U && t - U.t < junto && v < U.v * 1.5 || prio < 2 && u && t - u.t < junto && v < u.v * 1.5) return false; // repetido no mesmo instante: só um bem mais forte passa, e o som de outra pessoa não cala o de quem joga
    let lado = 0, longe = 0; if (p) { const x = p.x - ouvido.x, y = p.y - ouvido.y, z = p.z - ouvido.z, d = Math.hypot(x, y, z); longe = d / r; if (longe >= 1) return false; lado = (x * ouvido.dx + z * ouvido.dz) / Math.max(3, d); v *= (1 - longe) ** 1.6; }
    if (!(v >= .012)) return false; const usa = []; for (const c of R) { if (c.perto && longe > c.perto || c.longe && longe < c.longe || c.v * v < .02) continue; const n = escolher(c.s), b = n && (c.rev ? grav.rev(n) : prontos[n]); if (b) usa.push([c, b]); }
    if (!usa.length || !cabe(usa.length, prio, t)) return false; ultimo[(prio < 2 ? '' : 'meu ') + nome] = { t, v: pede };
    if (foco) { passa.gain.cancelScheduledValues(t); passa.gain.setTargetAtTime(MUNDO * .35, t, .008); passa.gain.setTargetAtTime(MUNDO, t + .2, .15); } // o resto do mundo dá passagem ao meu golpe
    const g = ctx.createGain(); g.gain.value = Math.min(1.3, v) * (.92 + Math.random() * .16); let fim = g; if (longe > .1) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = mistura(15000, 650, Math.sqrt(longe)); g.connect(f); fim = f; }
    if (p && ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s.pan.value = limitar(lado, -.85, .85); fim.connect(s); fim = s; } fim.connect(solto ? saida : prio < 2 ? mundo : filtro);
    const k = vel * (firme ? 1 : .95 + Math.random() * .1), voz = { nome, g, prio, t, n: usa.length, fim: t, fontes: [] };
    for (const [c, b] of usa) {
      const s = ctx.createBufferSource(), h = ctx.createGain(), q = limitar(k * (c.vel || 1), .25, 4), em = t + (c.em || 0), cheio = b.duration / q, de = c.rev && c.dur ? Math.max(0, b.duration - c.dur * q) : c.de || 0, dura = Math.min(c.dur || 99, cheio - de / q), V = c.v ?? 1;
      s.buffer = b; s.playbackRate.value = q; s.connect(h).connect(g); const sobe = c.sobe || (de ? .02 : 0); if (sobe) { h.gain.setValueAtTime(0, em); h.gain.linearRampToValueAtTime(V, em + Math.min(sobe, dura * .5)); } else h.gain.setValueAtTime(V, em);
      if (c.dur && !c.rev && dura < cheio - .02) { const some = Math.min(.35, dura * .5); h.gain.setValueAtTime(V, em + dura - some); h.gain.linearRampToValueAtTime(0, em + dura); } s.start(em, de); s.stop(em + dura + .01); voz.fontes.push(s); voz.fim = Math.max(voz.fim, em + dura);
    }
    ativas.push(voz); return true;
  }
  const naCidade = (w, o) => o?.camada ? { id: o.id, ...posFora(w, o), y: o.y } : o;
  // Som que nasce dentro de um tempo parado não sai de lá: quem está fora não ouve
  const presoLa = (w, o, c) => { if (!w.tempo.parado || c.x === undefined || DE_FORA.test(c.t)) return false; const P = paradoEm(w, c); return !!P && !!o && !dentroDe(w, P, o); };
  // Atravessar a borda andando. Quem já estava lá quando o poder nasceu ou acabou não atravessou nada.
  function atravessar(w, o) {
    const agora = new Set(); for (const q of ['parado', 'apagado', 'acelerado']) { const A = w.tempo[q]; for (const k in A || {}) { const a = A[k]; if (a.r === undefined || !o) continue; const i = q + k + ' ' + o.id, d = alemDaArea(a, naCidade(w, o)), era = bordas.get(i); agora.add(i); const e = era === undefined ? d <= 0 : era ? d <= .5 : d <= -.5; if (era !== undefined && era !== e) tocar('borda', { v: .7, vel: e ? .8 : 1.2, livre: true, junto: .35, prio: 3 }); bordas.set(i, e); } }
    if (bordas.size > agora.size) for (const i of bordas.keys()) if (!agora.has(i)) bordas.delete(i);
  }
  // Caído e assistindo, ouve-se de onde a câmera está
  function quemOuve(w, eu) { if (!eu?.morto) return eu; let m = eu, d = 1e9; for (const l of w.lutadores) if (!l.morto) { const q = Math.hypot(l.x - ouvido.x, l.y - ouvido.y, l.z - ouvido.z); if (q < d) { d = q; m = l; } } return m; }
  function fatos(w, eu, lista) {
    if (!ctx || !lista.length) return; const quebras = {}, id = eu?.id, t = ctx.currentTime, obs = quemOuve(w, eu);
    for (const f of lista) {
      if (!ouve(w, obs, f)) continue; const deArea = DE_AREA.test(f.t) && f.r !== undefined; if (!deArea && presoLa(w, obs, f)) continue;
      if (f.t === 'quebrou') { const c = QUEBRA[MAT[(f.mat || 0) & 15]?.nome] || 'pedras', d = Math.hypot(f.x - ouvido.x, f.y - ouvido.y, f.z - ouvido.z), q = quebras[c] ||= { n: 0, d: 1e9 }; q.n += f.n || 1; if (d < q.d) { q.d = d; q.p = f; } continue; }
      const s = somDoFato(f); if (!s) continue; const emMim = id !== undefined && f.alvo === id, meu = id !== undefined && (f.quem === id || f.autor === id || f.dono === id);
      if (deArea) { const o = naCidade(w, obs), d = o && !f.pessoas?.includes(o.id) ? alemDaArea(f, o) : -1; if (d > 0) { const k = f.r / (f.r + d); tocar(s.s, { v: s.v * .8, p: { x: f.x + (o.x - f.x) * k, y: o.y, z: f.z + (o.z - f.z) * k }, r: LONGE, prio: 2 }); continue; } } // de fora, o poder soa na borda dele
      if (f.t === 'fim' && f.vencedor === id) s.s = 'vitoria', s.v = .9;
      if (f.t === 'morreu' && !f.copia && id !== undefined) { if (f.alvo === id) tocar('derrota', { v: .9, livre: true, prio: 4 }); else if (f.autor === id) tocar('abate', { v: .75, prio: 3 }); }
      if (/^(dano|morreu)$/.test(f.t) && f.autor === id && f.alvo !== id) s.r = Math.max(s.r, 170); // acertar de longe também se ouve
      if (f.t === 'soco') { const u = rajada.get(f.quem) ?? -9; rajada.set(f.quem, t); if (rajada.size > 80) rajada.clear(); if (t - u < .2 && s.s === 'murro') s.s = 'murroLeve'; } // em rajada, estalos secos
      tocar(s.s, { v: s.v * (emMim ? 1.15 : 1), vel: s.vel || 1, p: s.perto || f.x === undefined ? null : f, r: s.r, livre: s.livre, junto: s.junto, prio: s.livre ? 4 : emMim ? 3 : meu ? 2 : 1, foco: (emMim || meu) && /^(dano|soco|morreu|bloqueou|aparou|desviou)$/.test(f.t) });
      if (/explosao|dano/.test(f.t) && f.x !== undefined) { const d = Math.hypot(f.x - ouvido.x, f.z - ouvido.z); tensao = Math.min(1, tensao + (emMim ? .5 : f.autor === id ? .3 : .12) * limitar(1 - d / 60, 0, 1)); }
    }
    for (const c in quebras) { const q = quebras[c]; tocar(c, { v: Math.min(1, .3 + Math.sqrt(q.n) * .12), p: q.p, r: 70, vel: mistura(1.12, .75, Math.min(1, q.n / 60)) }); if (q.n > 90) tocar('desabar', { v: Math.min(1, q.n / 300), p: q.p, r: 150, junto: 1.2 }); }
  }
  // `modo`: 'menu' | 'jogo' | 'fim'
  function atualizar(w, eu, cam, dt, { modo = 'jogo', apagado = !!w?.tempo.apagado?.[eu?.id] && dentroDe(w, w.tempo.apagado[eu.id], eu) } = {}) {
    if (visto < 2 && (visto += dt) >= 2) grav.baixar(); // o menu já está de pé há 2 s: hora de buscar as gravações
    if (!ctx) return; const t = ctx.currentTime;
    if (!fundo && prontos.cidade) { fundo = ctx.createBufferSource(); fundo.buffer = prontos.cidade; fundo.loop = true; gFundo = ctx.createGain(); gFundo.gain.value = 0; fundo.connect(gFundo).connect(mundo); fundo.start(); }
    if (modo !== 'jogo' || !w) { musica.atualizar(.2, dt, 1); if (estado !== 'normal') { estado = 'normal'; filtro.frequency.setTargetAtTime(15500, t, .1); fMus.frequency.setTargetAtTime(abafado ? 350 : 15500, t, .1); } gFundo?.gain.setTargetAtTime(.1, t, .5); return; }
    ouvido.x = cam.x; ouvido.y = cam.y; ouvido.z = cam.z; ouvido.dx = cam.dir.x; ouvido.dz = cam.dir.z;
    const obs = quemOuve(w, eu); const onde = obs || cam; sonda.x = onde.x; sonda.y = onde.y; sonda.z = onde.z; sonda.camada = obs?.camada; atravessar(w, obs); trens.atualizar(w, obs, dt, o => presoLa(w, obs, o)); const ritmo = ritmoDe(w, sonda), novo = ritmo === 0 ? 'parado' : apagado ? 'apagado' : ritmo > 1.3 ? 'rapido' : ritmo < .7 ? 'lento' : 'normal';
    if (novo !== estado) { filtro.frequency.setTargetAtTime({ parado: 300, apagado: 750, lento: 1500 }[novo] || 15500, t, .1); fMus.frequency.setTargetAtTime({ parado: 160, apagado: 500, lento: 1400 }[novo] || 15500, t, .12); estado = novo; tique = .45; passoTique = .4; }
    // tempo parado: o relógio vai desacelerando até não se ouvir mais nada
    if (estado === 'parado' && passoTique < 2.2 && (tique -= dt) <= 0) { tocar('tique', { v: 1.05 - passoTique * .35, vel: 1.1 - passoTique * .15, livre: true, prio: 4 }); tique = passoTique *= 1.35; }
    if (gFundo) { gFundo.gain.setTargetAtTime(estado === 'parado' || lugarDe(w, obs) ? 0 : .3, t, .15); fundo.playbackRate.setTargetAtTime(limitar(ritmo ** .3 || .5, .5, 3), t, .2); }
    if (eu && !eu.morto && eu.vida < eu.vidaMax * .25 && (bate -= dt) <= 0) { bate = 1.05; tocar('coracao', { v: .5, prio: 2 }); }
    tensao = Math.max(0, tensao - dt * .07); let perto = 0, n = 0; const passos = [];
    for (const l of w.lutadores) {
      if (l.morto) continue; n++; const d = Math.hypot(l.x - cam.x, l.y - cam.y, l.z - cam.z); if (d > 60 || !ouve(w, obs, l) || presoLa(w, obs, l)) continue; if (l.id !== eu?.id && d < 40) perto = Math.max(perto, 1 - d / 40);
      if (d < 26) passos.push(l);
    }
    for (const l of passos) {
      let q = pes.get(l.id); if (!q) pes.set(l.id, q = { x: l.x, z: l.z, a: 0, chao: true, vy: 0 }); const m = Math.hypot(l.x - q.x, l.z - q.z); q.x = l.x; q.z = l.z; if (l.chao && m < 3) q.a += m; const sou = l.id === eu?.id;
      if (l.chao && !q.chao && q.vy < -3.5) tocar(q.vy < -11 ? 'pousoDuro' : 'pouso', { p: l, v: limitar(-q.vy / 16, .15, .8), r: 26, prio: sou ? 2 : 0 }); q.chao = l.chao; q.vy = l.vy; const v = Math.hypot(l.vx, l.vz);
      if (q.a > 1.15 + v * .13) { q.a = 0; tocar(piso(w, l), { p: l, v: (sou ? .34 : .6) * limitar(.6 + v / 14, .6, 1.1), r: 24, junto: .03, prio: sou ? 1 : 0 }); }
    }
    if (pes.size > 80) pes.clear();
    const z = w.zona, fora = eu && !eu.morto && z?.r && Math.hypot(eu.x - z.x, eu.z - z.z) > z.r ? .25 : 0, ferido = eu && !eu.morto ? (1 - eu.vida / eu.vidaMax) * .15 : 0;
    intens = limitar(.12 + perto * .3 + tensao * .55 + fora + ferido + (n < 6 ? .18 : 0), 0, 1); musica.atualizar(intens, dt, ritmo);
  }
  function piso(w, l) { if (lugarDe(w, l)) return 'passoConcreto'; if (l.y - l.r > alturaEm(w, l.x, l.z) + .3) { const v = solidoEm(w, l.x, l.y - l.r - .15, l.z), m = MAT[v & 15]?.som; return m === 'madeira' ? 'passoMadeira' : m === 'metal' ? 'passoMetal' : 'passoConcreto'; } return PISO[superficieEm(w, l.x, l.z)] || 'passoConcreto'; }
  if (globalThis.document) {
    document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : acordar(); });
    // o celular só solta o áudio depois de um toque, e às vezes o tira de volta (ligação, segundo plano): qualquer toque religa
    for (const e of ['pointerup', 'touchend', 'keydown']) document.addEventListener(e, () => { if (ctx?.state !== 'running') ligar(); }, { capture: true, passive: true });
  }
  return { ligar, tocar, fatos, atualizar, zerar() { pes.clear(); rajada.clear(); tensao = 0; bate = 0; bordas.clear(); trens.zerar(); if (ctx) for (const a of ativas) if (a.fim && a.nome !== 'clique') sumir(a, ctx.currentTime, .06); } /* a partida que acabou não soa na próxima */, pausar(v) { abafado = !!v; if (ctx) fMus.frequency.setTargetAtTime(v ? 350 : 15500, ctx.currentTime, .1); }, get estado() { return estado; }, get intensidade() { return intens; }, get prontos() { return Object.keys(prontos).length; }, get vozes() { return ativas.filter(a => a.fim > ctx.currentTime).length; }, get contexto() { return ctx; }, receitas: Object.keys(RECEITAS) };
}
