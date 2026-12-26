// Som do jogo: amostras CC0 + síntese, posicionado pela câmera e abafado pelo tempo. Só lê o mundo.
import { SONS } from './dados.js';
import { criarMusica } from './musica.js';
import { limitar, mistura } from '../sim/base.js';
import { MAT } from '../sim/materiais.js';
import { ritmoDe, enxerga } from '../sim/leis.js';
import { solidoEm, superficieEm, alturaEm } from '../sim/voxel.js';

// fato → som. `s`: amostra ou receita; `v`: volume; `r`: alcance em metros; `livre`: não abafa com o tempo parado; `perto`: sempre junto do ouvido
const J = r => ({ r, livre: true, perto: true }); // ouvido no mapa inteiro, sem abafar
const FATOS = {
  // corpo e cidade
  dano: f => ({ s: /queda|batida|desab|carro|corpo/.test(f.tipo || '') ? 'baque' : /tiro|bala|faca|unha|sangue/.test(f.tipo || '') ? 'fura' : f.tipo === 'zona' ? 'chia' : 'pancada', v: limitar(.25 + (f.n || 0) / 25, .25, 1), r: 45, vel: mistura(1.15, .75, limitar((f.n || 0) / 40, 0, 1)) }),
  soco: f => ({ s: 'murro', v: limitar(.3 + (f.E || 400) / 5000, .3, 1), r: 42, junto: .05 }), morreu: ['morreu', .8, 70], explosao: f => ({ s: 'explosao', v: limitar(Math.sqrt((f.E || 1e5) / 4e5), .3, 1.3), r: 260 }),
  desabou: f => ({ s: 'desabar', v: limitar((f.m || 3000) / 20000, .3, 1), r: 160, junto: .5 }), baque: f => ({ s: 'pouso', v: limitar(Math.sqrt((f.E || 0) / 2e5), .08, .9), r: 60, junto: .07 }), rachou: ['pedras', .5, 50], cratera: ['terras', .9, 70], estalo: ['madeiras', .4, 30], propCaiu: ['metais', .5, 50], cortou: ['fura', .5, 25],
  pulou: ['pulo', .3, 22], pousou: f => ({ s: 'pouso', v: limitar(Math.sqrt((f.E || 0) / 6000), .15, .8), r: 28 }), rolou: ['vento', .4, 18], escalou: ['pulo', .25, 18], mergulhou: ['agua', .8, 40], bloqueou: ['desviou', .6, 35], aparou: ['desviou', .8, 35], rebateu: ['desviou', .8, 40], gesto: null,
  // itens e partida
  pegou: f => /flecha/i.test(f.tipo) ? null : { s: 'pegar', v: .7, r: 16 }, curou: ['cura', .5, 20], stand: ['flecha', 1, 45], trocou: null, zonaAviso: null, zonaPerto: ['aviso', .55, 'j'], zonaFecha: ['aviso', .75, 'j'], entrega: ['entrega', .7, 'j'], caiu: null, fim: ['flecha', .9, 'j'], buzina: ['buzina', .5, 70], miau: ['miau', .4, 25],
  // tiros
  tiro: f => f.tipo === 'bala' ? { s: 'bala', v: .9, r: 160 } : { s: 'arremesso', v: .55, r: 40 }, acertou: ['fura', .5, 40], ricochete: ['desviou', .5, 40], furou: ['pedras', .4, 40], cravou: ['fura', .5, 35], bala: ['engrena', .4, 12], facas: ['arremesso', .8, 45],
  // tempo: quem está fora dele escuta, no mapa inteiro
  tempoParou: ['parar', 1, 'j'], tempoVoltou: ['soltar', 1, 'j'], tempoApagado: f => ({ s: f.fase === 'fim' ? 'devolver' : 'apagar', v: 1, ...J(999) }), voltou: ['dimensao', .5, 30], voltouTempo: ['voltar', 1, 'j'], destino: ['voltar', .5, 45], girouPonteiro: ['tique', .9, 30], relogioQuebrou: ['vidros', .7, 30], acelerou: f => f.liga ? { s: 'acelerar', v: .8, r: 200 } : null, subindo: null, ceu: ['zero', 1, 'j'], visao: ['epitafio', .35, 'j'],
  // poderes
  preparou: ['gogo', .55, 45], usou: f => ({ s: 'vento', v: .3, r: 30 }), grito: null, interrompido: null, feridaAnda: null, sumiu: null, arrancou: ['fura', .5, 25], ergueu: ['terras', .5, 35], lancou: ['vento', .9, 50], rolo: ['desabar', .8, 120], disco: ['zero', .6, 30], memoria: ['zero', .5, 30], inverteu: ['desviou', .8, 50], avesso: ['dimensao', .7, 40], gravidade: f => f.liga ? { s: 'infinito', v: .9, r: 70 } : null, acido: ['chia', .7, 30], ilusao: ['dimensao', .5, 30], arranque: ['vento', .8, 40], mola: ['vento', .6, 40], cegou: ['fura', .6, 25],
  azul: ['azul', .8, 90], vermelho: ['vermelho', 1, 100], roxoNasceu: ['roxo', 1.1, 220], apagou: ['aniquilar', .8, 100], repulsao: ['explosao', .7, 120], parouNoAr: ['infinito', .3, 20], infinito: null, passoAzul: ['azul', .5, 40], dominio: f => ({ s: f.fase === 'abre' ? 'vazio' : 'vidro', v: 1, r: 140 }), vazio: ['clique', .3, 15], blackflash: ['relampago', 1, 80],
  unha: ['unha', .7, 60], buraco: ['zero', .4, 25], entrouBuraco: ['zero', .5, 25], buracoEntrou: ['zero', .5, 25], saiuBuraco: ['zero', .5, 25], giroInfinito: ['act4', .9, 90], giroAnulado: null, cargaCheia: ['act4', .35, 12], patins: ['vento', .5, 25],
  polegar: ['clique', .8, 22], bolha: ['agua', .3, 25], vaporizou: ['chia', .8, 45], sheer: ['engrena', .8, 35], sheerVoltou: ['engrena', .5, 20], atravessou: ['dimensao', .8, 45], trouxe: ['dimensao', .7, 45], trocouCorpo: ['dimensao', .9, 50], loveTrain: f => ({ s: f.ligado ? 'flecha' : 'dimensao', v: .8, r: 90 }), refletiu: ['desviou', .7, 45], reflexo: ['infinito', .3, 25],
  pegouDisco: ['zero', .5, 25], zero: ['zero', 1, 80], zerado: ['zero', .6, 40], consciencia: ['epitafio', .6, 25], projetou: ['epitafio', .4, 20], tropecou: ['pouso', .5, 25], acidente: ['metais', .4, 35], vida: ['cura', .4, 25], calamidade: ['aviso', .3, 20], poeira: ['vento', .5, 30],
};
// Nome desconhecido: a primeira pista que servir. Assim um fato novo já nasce com som.
const PISTAS = [
  [/aniquil/i, 'aniquilar', .9, 80], [/explo|bomba|deton/i, 'explosao', .9, 220], [/^acelera/i, 'acelerar', .9, 200], [/zerou|requiem|retornoZero/i, 'zero', .8, 60], [/calam|trov|azar/i, 'calamidade', .8, 120], [/dimens|portal|bandeira/i, 'dimensao', .8, 60],
  [/trem|cortina/i, 'trem', .7, 50], [/act4/i, 'act4', .9, 80], [/unha|giro/i, 'unha', .7, 60], [/clone|vizinho/i, 'vizinho', .7, 40], [/broto|vida|planta|nasce/i, 'nasceu', .6, 40], [/chuva|agua/i, 'agua', .4, 40], [/tanque|motor/i, 'engrena', .7, 40], [/disp[ae]r|atir/i, 'tiro', .7, 80], [/arremess|lanc|jog/i, 'arremesso', .6, 40], [/soco|golpe|choque|bat(eu|ida)/i, 'pancada', .6, 40], [/desvi/i, 'desviou', .6, 40], [/vidro/i, 'vidro', .7, 50], [/voa|dash|avanc|salt/i, 'vento', .5, 30], [/flecha/i, 'flecha', .8, 40],
];
function porPista(n) { for (const [re, s, v, r] of PISTAS) if (re.test(n)) return { s, v, r, livre: r === 999, perto: r === 999 }; return null; }
export function somDoFato(f) {
  if (f.t in FATOS) { const m = FATOS[f.t]; if (typeof m === 'function') return m(f); return m && { s: m[0], v: m[1], ...(m[2] === 'j' ? J(999) : { r: m[2] }) }; }
  if (f.t === 'quebrou') return null; if (f.som) return { s: f.som, v: f.forca ?? .7, r: f.alcanceSom || 60 }; return porPista(f.t);
}
const PISO = { 0: [900, .5], 1: [2600, .7], 2: [3000, .8], 3: [700, .6], 4: [1500, .45], 5: [500, 1], 6: [2600, .7], 7: [2600, .7], 8: [3300, .9], 9: [4200, .8], 10: [1300, 1], 11: [600, .7], 12: [3000, .8] };

export function criarSom({ ajustes }) {
  let ctx, saida, filtro, livre, gMus, fMus, musica, ruido, fundo, gFundo, estado = 'normal', tique = 0, vozes = 0, intens = 0, tensao = 0;
  const prontos = {}, ultimo = {}, pes = new Map(), ouvido = { x: 0, y: 0, z: 0, dx: 1, dz: 0 };
  const sonda = { id: 'sonda', tipo: 'relogio', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: .1, m: 1 };
  async function ligar() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume?.(); return; }
    const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A({ latencyHint: 'interactive' }); } catch { return; } ctx.resume?.();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.release.value = .18; comp.connect(ctx.destination);
    saida = ctx.createGain(); saida.connect(comp); filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 19000; filtro.connect(saida); livre = saida;
    gMus = ctx.createGain(); fMus = ctx.createBiquadFilter(); fMus.type = 'lowpass'; fMus.frequency.value = 19000; fMus.connect(gMus).connect(comp);
    ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruido.getChannelData(0); let s = 1234567; for (let i = 0; i < d.length; i++) { s = Math.imul(s, 48271) % 2147483647; d[i] = ((s >>> 0) % 20001) / 10000 - 1; }
    musica = criarMusica(ctx, fMus, ruido); musica.ligar(); volumes();
    for (const [n, b] of Object.entries(SONS)) { try { prontos[n] = await ctx.decodeAudioData(Uint8Array.from(atob(b), q => q.charCodeAt(0)).buffer); } catch { /* fica a síntese */ } }
    if (prontos.cidade) { fundo = ctx.createBufferSource(); fundo.buffer = prontos.cidade; fundo.loop = true; gFundo = ctx.createGain(); gFundo.gain.value = 0; fundo.connect(gFundo).connect(filtro); fundo.start(); }
  }
  function volumes() { if (!ctx) return; saida.gain.setTargetAtTime(ajustes.v.volume / 100, ctx.currentTime, .05); gMus.gain.setTargetAtTime(ajustes.v.musica / 100 * .9, ctx.currentTime, .05); }
  ajustes.aoMudar(volumes);

  // ---- síntese: sopro(ruído filtrado que desliza) e tom(oscilador que desliza)
  const sopro = (d, t, { dur, de, ate = de, tipo = 'lowpass', q = 1, v = 1, ataque = .002 }) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, ate), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(d); s.start(t, Math.random() * 1.5); s.stop(t + dur + .02); };
  const tom = (d, t, { dur, de, ate = de, tipo = 'sine', v = 1, ataque = .002 }) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(d); o.start(t); o.stop(t + dur + .02); };
  const RECEITAS = {
    pancada(d, t, k) { tom(d, t, { dur: .13, de: 210 * k, ate: 48, v: .9 }); sopro(d, t, { dur: .06, de: 3200 * k, ate: 500, v: .55 }); sopro(d, t, { dur: .16, de: 420, ate: 120, v: .5 }); },
    murro(d, t, k) { tom(d, t, { dur: .06, de: 260 * k, ate: 90, v: .5 }); sopro(d, t, { dur: .045, de: 2600 * k, ate: 700, tipo: 'bandpass', v: .7 }); },
    fura(d, t, k) { sopro(d, t, { dur: .05, de: 5200 * k, ate: 1200, tipo: 'bandpass', v: .8 }); tom(d, t, { dur: .08, de: 420, ate: 90, v: .5 }); },
    explosao(d, t, k, longe) { sopro(d, t, { dur: 1.7, de: mistura(2600, 380, longe), ate: 60, v: 1 }); tom(d, t, { dur: .8, de: 95 * k, ate: 26, v: 1 }); if (longe < .5) sopro(d, t, { dur: .09, de: 8000, ate: 2500, tipo: 'highpass', v: .55 }); for (let i = 0; i < 5; i++) sopro(d, t + .25 + i * .13 + Math.random() * .1, { dur: .07, de: 900 + Math.random() * 1800, tipo: 'bandpass', q: 3, v: .16 }); },
    desabar(d, t) { sopro(d, t, { dur: 2.2, de: 500, ate: 70, v: .9, ataque: .15 }); tom(d, t, { dur: 1.6, de: 60, ate: 28, v: .8, ataque: .1 }); for (let i = 0; i < 9; i++) sopro(d, t + i * .16 + Math.random() * .12, { dur: .12, de: 300 + Math.random() * 1500, ate: 200, tipo: 'bandpass', q: 2, v: .4 }); },
    vidros(d, t, k) { sopro(d, t, { dur: .12, de: 7000, tipo: 'highpass', v: .5 }); for (let i = 0; i < 7; i++) tom(d, t + i * .028 + Math.random() * .05, { dur: .16, de: (2400 + Math.random() * 4200) * k, v: .1, tipo: 'triangle' }); },
    pedras(d, t, k) { sopro(d, t, { dur: .22, de: 1300 * k, ate: 160, v: .8 }); for (let i = 0; i < 4; i++) sopro(d, t + .04 + i * .05 * Math.random(), { dur: .05, de: 700 + Math.random() * 1600, tipo: 'bandpass', q: 4, v: .4 }); },
    madeiras(d, t, k) { for (let i = 0; i < 4; i++) sopro(d, t + i * .022 + Math.random() * .02, { dur: .06, de: (500 + Math.random() * 900) * k, tipo: 'bandpass', q: 9, v: 1 }); tom(d, t, { dur: .08, de: 180 * k, ate: 90, v: .4 }); },
    metais(d, t, k) { for (const f of [410, 1033, 1719, 2577]) tom(d, t, { dur: .5, de: f * k, v: .13, tipo: 'triangle' }); sopro(d, t, { dur: .04, de: 4000, tipo: 'highpass', v: .4 }); },
    terras(d, t, k) { sopro(d, t, { dur: .2, de: 600 * k, ate: 110, v: .8 }); },
    vento(d, t, k) { sopro(d, t, { dur: .2, de: 500 * k, ate: 1900 * k, tipo: 'bandpass', q: 1.4, v: .5, ataque: .05 }); },
    pouso(d, t, k) { tom(d, t, { dur: .1, de: 130 * k, ate: 50, v: .8 }); sopro(d, t, { dur: .09, de: 900, ate: 200, v: .4 }); },
    passo(d, t, k, l, [f, v]) { sopro(d, t, { dur: .055, de: f * k, ate: f * .3, tipo: 'bandpass', q: .8, v: v * .6 }); tom(d, t, { dur: .05, de: 110 * k, ate: 60, v: .3 }); },
    pegar(d, t) { [660, 990].forEach((f, i) => tom(d, t + i * .07, { dur: .14, de: f, v: .3, tipo: 'triangle' })); },
    cura(d, t) { [523, 659, 784].forEach((f, i) => tom(d, t + i * .08, { dur: .3, de: f, v: .22 })); },
    aviso(d, t) { for (let i = 0; i < 2; i++) for (const f of [146, 220, 311]) tom(d, t + i * .42, { dur: .36, de: f, v: .17, tipo: 'sawtooth', ataque: .02 }); },
    clique(d, t, k) { tom(d, t, { dur: .05, de: 520 * k, ate: 760 * k, v: .25, tipo: 'triangle' }); sopro(d, t, { dur: .02, de: 4000, tipo: 'highpass', v: .15 }); },
    flecha(d, t) { sopro(d, t, { dur: .12, de: 6000, ate: 900, tipo: 'bandpass', v: .8 }); for (const [i, f] of [146.8, 220, 293.7, 349.2, 440].entries()) tom(d, t + .1 + i * .045, { dur: 1.2, de: f * 2, v: .13, tipo: 'sawtooth', ataque: .02 }); tom(d, t + .1, { dur: 1, de: 73, ate: 55, v: .7 }); sopro(d, t + .1, { dur: 1.3, de: 400, ate: 7000, tipo: 'highpass', v: .12, ataque: .5 }); },
    gogo(d, t) { for (let i = 0; i < 4; i++) { tom(d, t + i * .24, { dur: .22, de: 58, ate: 40, v: .55, ataque: .03 }); sopro(d, t + i * .24, { dur: .2, de: 190, ate: 90, v: .5, ataque: .03 }); } },
    chia(d, t) { sopro(d, t, { dur: .5, de: 5200, ate: 1500, tipo: 'highpass', v: .35, ataque: .05 }); },
    agua(d, t) { sopro(d, t, { dur: .5, de: 1600, ate: 300, tipo: 'bandpass', v: .8 }); for (let i = 0; i < 4; i++) tom(d, t + .05 + i * .06, { dur: .09, de: 300 + Math.random() * 300, ate: 800, v: .12 }); },
    bala(d, t, k, longe) { sopro(d, t, { dur: .05, de: 7000, tipo: 'highpass', v: 1 - longe * .6 }); sopro(d, t, { dur: .3, de: 1500 * k, ate: 150, v: .9 }); tom(d, t, { dur: .12, de: 160, ate: 45, v: .8 }); },
    engrena(d, t, k) { for (let i = 0; i < 2; i++) { sopro(d, t + i * .05, { dur: .025, de: 3200 * k, tipo: 'bandpass', q: 6, v: 1 }); tom(d, t + i * .05, { dur: .03, de: 900 * k, v: .25, tipo: 'square' }); } },
    entrega(d, t) { for (const [i, f] of [392, 523, 784].entries()) tom(d, t + i * .11, { dur: .5, de: f, v: .2, tipo: 'triangle', ataque: .01 }); },
    epitafio(d, t) { tom(d, t, { dur: .6, de: 880, ate: 830, v: .18, ataque: .08 }); tom(d, t, { dur: .6, de: 1245, ate: 1170, v: .1, ataque: .08 }); },
    relampago(d, t) { sopro(d, t, { dur: .5, de: 5000, ate: 200, v: .8 }); },
  };
  // Toca num ponto do mundo (p) ou no ouvido. Mais longe: mais baixo e mais abafado.
  function tocar(nome, { v = 1, vel = 1, p = null, r = 40, livre: solto = false, junto = .06, extra } = {}) {
    if (!ctx || ctx.state !== 'running' || !ajustes.v.volume) return false; const t = ctx.currentTime; if (t - (ultimo[nome] ?? -1) < junto || vozes > 26) return false;
    let lado = 0, longe = 0; if (p) { const x = p.x - ouvido.x, y = p.y - ouvido.y, z = p.z - ouvido.z, d = Math.hypot(x, y, z); longe = d / r; if (longe >= 1) return false; lado = (x * ouvido.dx + z * ouvido.dz) / Math.max(3, d); v *= (1 - longe) ** 1.6; }
    if (v < .012) return false; const R = RECEITAS[nome], b = prontos[nome]; if (!R && !b) return false; ultimo[nome] = t; vozes++; setTimeout(() => vozes--, 380);
    const g = ctx.createGain(); g.gain.value = Math.min(1.3, v); let fim = g; if (longe > .12) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = mistura(15000, 700, Math.sqrt(longe)); g.connect(f); fim = f; }
    if (p && ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s.pan.value = limitar(lado, -.85, .85); fim.connect(s); fim = s; } fim.connect(solto ? livre : filtro);
    const k = vel * (.94 + Math.random() * .12); if (R) R(g, t, k, longe, extra); else { const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = limitar(k, .4, 2.5); s.connect(g); s.start(t); } return true;
  }
  const CLASSE = { vidro: 'vidros', madeira: 'madeiras', pedra: 'pedras', metal: 'metais', terra: 'terras' };
  function fatos(w, eu, lista) {
    if (!ctx || !lista.length) return; const quebras = {};
    for (const f of lista) {
      if (!enxerga(w, eu, f)) continue;
      if (f.t === 'quebrou') { const c = CLASSE[MAT[(f.mat || 0) & 15]?.som] || 'pedras', d = Math.hypot(f.x - ouvido.x, f.y - ouvido.y, f.z - ouvido.z), q = quebras[c] ||= { n: 0, d: 1e9 }; q.n++; if (d < q.d) { q.d = d; q.p = f; } continue; }
      const s = somDoFato(f); if (s) { tocar(s.s, { v: s.v, vel: s.vel || 1, p: s.perto || f.x === undefined ? null : f, r: s.r, livre: s.livre, junto: s.junto }); if (/explosao|dano/.test(f.t) && f.x !== undefined) { const d = Math.hypot(f.x - ouvido.x, f.z - ouvido.z); tensao = Math.min(1, tensao + (f.alvo === eu?.id ? .5 : f.autor === eu?.id ? .3 : .12) * limitar(1 - d / 60, 0, 1)); } }
    }
    for (const c in quebras) { const q = quebras[c]; tocar(c, { v: Math.min(1, .3 + Math.sqrt(q.n) * .12), p: q.p, r: 70, vel: mistura(1.15, .7, Math.min(1, q.n / 60)) }); if (q.n > 90) tocar('desabar', { v: Math.min(1, q.n / 300), p: q.p, r: 150, junto: 1.2 }); }
  }
  // `modo`: 'menu' | 'jogo' | 'fim'
  function atualizar(w, eu, cam, dt, { modo = 'jogo', apagado = !!w?.tempo.apagado?.[eu?.id] } = {}) {
    if (!ctx) return; if (modo !== 'jogo' || !w) { musica.atualizar(modo === 'menu' ? .5 : .3, dt, 1); gFundo?.gain.setTargetAtTime(.1, ctx.currentTime, .5); return; }
    ouvido.x = cam.x; ouvido.y = cam.y; ouvido.z = cam.z; ouvido.dx = cam.dir.x; ouvido.dz = cam.dir.z;
    sonda.x = cam.x; sonda.y = cam.y; sonda.z = cam.z; const ritmo = ritmoDe(w, sonda), t = ctx.currentTime, novo = ritmo === 0 ? 'parado' : apagado ? 'apagado' : ritmo > 1.3 ? 'rapido' : ritmo < .7 ? 'lento' : 'normal';
    if (novo !== estado) { filtro.frequency.setTargetAtTime({ parado: 300, apagado: 750, lento: 1500 }[novo] || 19000, t, .1); fMus.frequency.setTargetAtTime({ parado: 160, apagado: 500, lento: 1400 }[novo] || 19000, t, .12); estado = novo; tique = 0; }
    if (estado === 'parado' && (tique -= dt) <= 0) { tique = 1; tocar('tique', { v: .8, livre: true }); }
    if (gFundo) { gFundo.gain.setTargetAtTime(estado === 'parado' ? 0 : .3, t, .15); fundo.playbackRate.setTargetAtTime(limitar(ritmo ** .3 || .5, .5, 3), t, .2); }
    tensao = Math.max(0, tensao - dt * .07); let perto = 0, n = 0; const passos = [];
    for (const l of w.lutadores) {
      if (l.morto) continue; n++; const d = Math.hypot(l.x - cam.x, l.y - cam.y, l.z - cam.z); if (d > 60 || !enxerga(w, eu, l)) continue; if (l.id !== eu?.id && d < 40) perto = Math.max(perto, 1 - d / 40);
      if (d < 26) passos.push(l);
    }
    for (const l of passos) { let q = pes.get(l.id); if (!q) pes.set(l.id, q = { x: l.x, z: l.z, a: 0, chao: true, vy: 0 }); const m = Math.hypot(l.x - q.x, l.z - q.z); q.x = l.x; q.z = l.z; if (l.chao && m < 3) q.a += m; if (l.chao && !q.chao && q.vy < -3.5) tocar('pouso', { p: l, v: limitar(-q.vy / 16, .15, .8), r: 26 }); q.chao = l.chao; q.vy = l.vy; const v = Math.hypot(l.vx, l.vz); if (q.a > 1.15 + v * .13) { q.a = 0; tocar('passo', { p: l, v: l.id === eu?.id ? .32 : .6, r: 24, junto: .03, extra: piso(w, l) }); } }
    if (pes.size > 80) pes.clear();
    const z = w.zona, fora = eu && !eu.morto && z?.r && Math.hypot(eu.x - z.x, eu.z - z.z) > z.r ? .25 : 0, ferido = eu && !eu.morto ? (1 - eu.vida / eu.vidaMax) * .15 : 0;
    intens = limitar(.12 + perto * .3 + tensao * .55 + fora + ferido + (n < 6 ? .18 : 0), 0, 1); musica.atualizar(intens, dt, ritmo);
  }
  function piso(w, l) { if (l.y - l.r > alturaEm(w, l.x, l.z) + .3) { const v = solidoEm(w, l.x, l.y - l.r - .15, l.z), m = MAT[v & 15]?.som; return m === 'madeira' ? PISO[10] : m === 'metal' ? PISO[9] : PISO[8]; } return PISO[superficieEm(w, l.x, l.z)] || PISO[1]; }
  if (globalThis.document) document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  return { ligar, tocar, fatos, atualizar, zerar() { pes.clear(); tensao = 0; }, pausar(v) { if (ctx) fMus.frequency.setTargetAtTime(v ? 350 : 19000, ctx.currentTime, .1); }, get estado() { return estado; }, get intensidade() { return intens; }, get prontos() { return Object.keys(prontos).length; }, get contexto() { return ctx; }, receitas: Object.keys(RECEITAS) };
}
