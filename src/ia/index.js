// Os bots. Uma decisão a fundo por vez, espalhadas no tempo; reflexos, mira e passos todo instante.
import { sorteio, limitar, TAU } from '../sim/base.js';
import { consciente } from '../sim/leis.js';
import { sistemas, comandoVazio, porId } from '../sim/mundo.js';
import { raio, noLugar } from '../sim/voxel.js';
import { moduloDe } from '../stands/comum.js';
import { nivelDe, pesosDe, NIVEIS, PESOS } from './parametros.js';
import { novaPersona } from './personalidade.js';
import { olhar, olharItens, entender, ameacas, acompanhar, reacao, angulo } from './percepcao.js';
import { ver, contexto, decidir, seguirCombo, mexerBotoes, mirar, soltarBotao, distanciaDe } from './habilidade.js';
import { escolherAlvo, objetivo, planejar, seguirBusca, esquivar, tregua, notaDe, rumoDoPasso } from './tatica.js';
import { desviar, grafoDe, QUEDA } from './caminho.js';

/* l.ia, dado puro: persona, dificuldade, mem {id: última visão}, sei {id: Stand descoberto, usos, dor/fiz por distância}, rancor, amigos, itens, sons, fila (o que ainda não passou do
   tempo de reação), obj (objetivo), alvo, rota, passo, ap (botão em uso), combo, vista/inc (para onde olha), util/fez (o que deu certo), prox (próxima decisão).
   Quem assume o corpo de um bot só precisa pôr l.bot = false; quem cria um lutador avulso não precisa preencher nada. */
export function prepararBot(w, l, o = {}) {
  const ia = l.ia ||= {}; ia.persona ||= novaPersona(w, o.persona); ia.dificuldade ||= o.dificuldade || w.partida.dificuldade || 'dificil'; if (o.pesos) ia.pesos = o.pesos;
  Object.assign(ia, { mem: {}, sei: {}, rancor: {}, amigos: {}, itens: [], sons: [], fila: [], vi: {}, util: {}, ruins: [], n: Math.floor(sorteio(w) * 60), prox: w.t + sorteio(w) * 0.25, vista: l.olhar, inc: 0, ex: 0, ey: 0, obj: null, alvo: null, rota: null, busca: null, passo: null, ap: null, combo: null, mv: null, travou: 0, ultT: w.t, px: l.x, pz: l.z, pT: w.t, ...ia.prontoAntes }); return ia;
}
const FINGE = { id: '-' };

function pensarFundo(w, l) {
  const ia = l.ia; ia.n++; olhar(w, l); if (ia.n % 2 || !l.stand) olharItens(w, l); if (ia.n % 5 === 0) tregua(w, l); const am = ia.am = ameacas(w, l); let a = escolherAlvo(w, l); ia.alvo = a?.id ?? null;
  ia.perigo = limitar((am.length ? 0.35 : 0) + (w.t - (ia.ferido ?? -99) < 2 ? 0.35 : 0) + (a?.visto ? 0.5 * (1 - (ia.vant ?? 0.5)) : 0), 0, 1); const ctx = contexto(w, l, a, am), P = pesosDe(l), o = objetivo(w, l, a, am, ctx); if (o.k === 'luta' || o.k === 'fugir' || o.k === 'cacar') ia.alvo = a?.id ?? null; else if (a && (!a.visto || a.dist > 20)) { a = ctx.alvo = null; ctx.dist = 99; ctx.ve = ctx.vis = false; } ctx.fuga = o.k === 'fugir'; ctx.perigo = ia.perigo;
  if (sorteio(w) < nivelDe(l).esquiva + 0.2) esquivar(w, l, am);
  if (ia.combo) seguirCombo(w, l, ctx); if (!ia.combo && !(l.tonto > 0)) { if (a || am.length || o.k === 'fugir' || ia.n % 4 === 0) decidir(w, l, ctx); if (ia.combo) seguirCombo(w, l, ctx); }
  if (ia.obj) planejar(w, l, ctx); if (ia.busca && ia.busca.v !== w.t) ia.busca = null; // mudou de ideia: não precisa mais do caminho
  if (o.k === 'luta' && a?.visto && a.dist < 9 && sorteio(w) < P.pulo / nivelDe(l).hz) ia.pular = w.t + 0.08;
  // o que a mira erra: treme mais quando o alvo acabou de aparecer ou cruza rápido
  const N = nivelDe(l), foco = a ? a.foco : 1, cruza = a ? Math.abs(a.vx * (a.z - l.z) - a.vz * (a.x - l.x)) / Math.max(1, a.dist) : 0, s = N.piso * (1 + 0.35 * Math.min(12, cruza)) + N.erro * Math.exp(-foco / N.foco) * (a ? 0.7 + cruza * 0.08 : 0.3), g = () => (sorteio(w) + sorteio(w) + sorteio(w) - 1.5) * 1.15; ia.ex = ia.ex * 0.65 + g() * s * 0.76; ia.ey = ia.ey * 0.65 + g() * s * 0.5;
  // decidiu que o Stand atual não serve: passa a aceitar outra flecha
  if (l.stand && ia.n % 40 === 0) { const sofreu = ia.dorTotal || 0, fez = Object.values(ia.sei).reduce((q, s) => q + s.fiz[0] + s.fiz[1] + s.fiz[2], 0); ia.descontente = sofreu > 80 && fez < sofreu * 0.25 && ia.persona.cobica > 0.4; }
}
// Para onde o corpo vai neste momento, com desvio. ~10 vezes por segundo.
function andar(w, l) {
  const ia = l.ia; if (ia.esq && w.t < ia.esq.ate) { ia.mv = { x: ia.esq.x, z: ia.esq.z, pulo: ia.esq.pulo }; ia.esq.pulo = false; return; } if (ia.parado || !ia.obj) { ia.mv = null; return; }
  let r; if (ia.bruto && w.t < ia.bruto.ate) r = moduloDe(l)?.forca >= 1500 ? { x: ia.bruto.x, z: ia.bruto.z, pulo: ia.travou > 1 } : desviar(w, l, Math.atan2(ia.bruto.x, ia.bruto.z), 1.6, ia.lado || 0, null, 7); else if (ia.quer) r = desviar(w, l, ia.quer.ang, 2.4, ia.lado || 0, notaDe(w, l, ia.quer.nota));
  else if (ia.passo) {
    const q = rumoDoPasso(l, ia.passo), dx = q.x - l.x, dz = q.z - l.z, d = Math.hypot(dx, dz); if (d < 0.35 && Math.abs(ia.passo.y - l.y) < 1.2) { ia.mv = null; if (ia.rota) ia.prox = Math.min(ia.prox, w.t); return; }
    r = desviar(w, l, Math.atan2(dx, dz), Math.min(2.4, Math.max(0.8, d + 0.2)), ia.lado || 0, null, ia.travou > 2 || ia.obj.k === 'zona' ? 7 : QUEDA); if (r.a && Math.abs(r.a) > 0.5) ia.lado = r.lado;
  } else { ia.mv = null; return; }
  ia.mv = r;
}
// Bater no que está na frente, ou no piso (dx = dz = 0), para abrir passagem.
function abrir(w, l, dx, dz) {
  const S = moduloDe(l), q = Math.hypot(dx, dz); if (!S || S.forca < 1500 || l.folego < 0.3) return; const b = q ? raio(w, l.x, l.y, l.z, dx / q, 0, dz / q, S.alcance + 0.6) || Math.hypot(l.vx, l.vz) < 1.5 && { x: l.x + dx / q * 1.4, z: l.z + dz / q * 1.4 } : { x: l.x, y: l.y - 3, z: l.z }; if (!b || b.chao) return; // sem parede à vista e mesmo assim parado: é entulho
  l.ia.ap = { b: S.botoes[0].id, modo: 'segurar', t: w.t, ate: 0, segura: 0.8, mira: { x: b.x, y: q ? l.y + 0.1 : b.y, z: b.z }, firme: false, solto: false, on: false, v: 0.9, alvo: null, limite: w.t + 0.4 };
}
// Anda, replaneja e continua no mesmo canto (piso desabado, entulho que a rota não conhece): larga o caminho e vai reto, abrindo parede; depois tenta outro lado e por fim o piso.
function insistir(w, l) {
  const ia = l.ia, k = ia.obj?.k, p = ia.obj?.p, a = ia.anc; if (w.t < (ia.bruto?.ate || 0)) { if (Math.hypot(l.vx, l.vz) < 1.5) abrir(w, l, ia.bruto.x, ia.bruto.z); return; }
  if (!a || !p || ia.parado || k === 'luta' || k === 'fugir' || Math.hypot(l.x - a.x, l.y - a.y, l.z - a.z) > 13 || Math.hypot(l.x - p.x, l.z - p.z) < 1.5 && Math.abs(l.y - (p.y ?? l.y)) < 1.5) { ia.anc = { x: l.x, y: l.y, z: l.z, t: w.t, t0: w.t + 11, n: 0, X: l.x, Y: l.y, Z: l.z }; return; }
  if (Math.hypot(l.x - a.X, l.y - a.Y, l.z - a.Z) > 6) { a.X = l.x; a.Y = l.y; a.Z = l.z; a.t = Math.max(a.t, Math.min(w.t, a.t0)); } // 9 s em 6 m, ou 20 s em 13 m
  if (w.t - a.t < 9) return; a.t = w.t - 5; a.n++; ia.rota = ia.busca = null; if (k === 'vagar' || k === 'investigar') { ia.obj = null; if (a.n < 3) return; } /* passeio: basta ir a outro lugar */ if (a.n % 4 === 1 || !a.g) a.g = a.n % 4 !== 1 || a.n > 1 ? sorteio(w) * TAU : Math.atan2(p.x - l.x, p.z - l.z); // três investidas para o mesmo lado cavam o mesmo buraco
  const g = a.g; ia.bruto = { x: Math.sin(g), z: Math.cos(g), ate: w.t + 2.6 };
  if (a.n % 4 === 0) { ia.bruto = null; abrir(w, l, 0, 0); } if (a.n >= 2 && k === 'item') { (ia.naoDa ||= {})[ia.obj.id] = w.t + 45; ia.obj = null; }
}
// Quer andar e não sai do lugar: pula, refaz a rota, evita a ligação, abre a parede e por fim muda de ideia.
function destravar(w, l) {
  const ia = l.ia; if (w.t - ia.pT < 0.7) return; const d = Math.hypot(l.x - ia.px, l.z - ia.pz), queria = ia.mv && !ia.parado; ia.px = l.x; ia.pz = l.z; ia.pT = w.t; insistir(w, l);
  if (!queria || d > (ia.quer ? 0.25 : 0.9) || l.tonto > 0) { ia.travou = Math.max(0, ia.travou - 0.5); return; } ia.travou++; const t = Math.floor(ia.travou);
  if (t === 1) { ia.pular = w.t + 0.1; ia.lado = -(ia.lado || 1); } else if (t === 2 || t === 5) { ia.rota = null; ia.lado = -(ia.lado || 1); ia.prox = w.t; } else if (t === 3 || t === 4) {
    const N = grafoDe(w); if (N && ia.rota && ia.passo) { let k = -1, md = 2; const p = ia.passo; for (let i = Math.max(0, ia.rota.i - 1); i <= ia.rota.i; i++) void i; for (let c = 0; c < N.n; c++) if (Math.abs(N.x[c] - p.x) + Math.abs(N.z[c] - p.z) + Math.abs(N.y[c] - p.y) < md) { md = Math.abs(N.x[c] - p.x) + Math.abs(N.z[c] - p.z) + Math.abs(N.y[c] - p.y); k = c; } if (k >= 0) { for (let e = N.ini[k]; e < N.ini[k + 1]; e++) { const j = N.viz[e]; if (Math.hypot(N.x[j] - l.x, N.z[j] - l.z) < 7) ia.ruins.push(Math.min(j, k) * 65536 + Math.max(j, k)); } if (ia.ruins.length > 40) ia.ruins.splice(0, ia.ruins.length - 40); } }
    ia.rota = null; if (ia.passo) abrir(w, l, ia.passo.x - l.x, ia.passo.z - l.z); // parede no caminho e força para abri-la
  } else if (t >= 6) { ia.travou = 0; ia.rota = null; ia.ruins = []; if (ia.obj?.k === 'item') (ia.naoDa ||= {})[ia.obj.id] = w.t + 40; if (ia.obj?.k === 'luta' || ia.obj?.k === 'cacar') (ia.larga ||= {})[ia.obj.id] = w.t + 6; const g = sorteio(w) * TAU; ia.esq = { x: Math.sin(g), z: Math.cos(g), ate: w.t + 0.8, pulo: true }; ia.obj = null; }
}
// Leva o olhar ao ponto desejado com atraso de mão humana. Devolve se já está alinhado.
function apontar(w, l, dt) {
  const ia = l.ia, N = nivelDe(l), ap = ia.ap, id = ap?.alvo ?? ia.alvo, o = id && ia.mem[id] && w.lutadores.find(q => q.id === id); if (o) acompanhar(w, l, o, ia.mem[id]); const m = id ? ia.mem[id] : null; let p = null, exato = false;
  if (ap?.mira) { const q = ap.mira; if (q.id) { const r = ia.mem[q.id]; if (r) { const e = Math.min(0.5, w.t - r.t); p = { x: r.x + r.vx * e + q.x, y: r.y + q.y, z: r.z + r.vz * e + q.z }; } } else p = q; }
  if (!p && m && (m.visto || w.t - m.t < 2.5) && w.t >= m.nota && (ap || ia.obj?.k === 'luta' || ia.obj?.k === 'fugir' && l.stand && ia.n % 12 < 4)) { const e = Math.min(0.6, w.t - m.t); p = { x: m.x + m.vx * (e + 0.05), y: m.y, z: m.z + m.vz * (e + 0.05) }; }
  if (!p && ia.virar) { if (w.t > ia.virar.ate) ia.virar = null; else p = { x: ia.virar.x, y: l.y, z: ia.virar.z }; }
  let g, h = 0, D = 10; if (p) { const dx = p.x - l.x, dy = p.y - l.y, dz = p.z - l.z, q = Math.hypot(dx, dz); D = Math.max(0.6, Math.hypot(q, dy)); g = Math.atan2(dx, dz) + ia.ex; h = Math.atan2(dy, q) + ia.ey; exato = true; }
  else { const base = ia.mv ? Math.atan2(ia.mv.x, ia.mv.z) : ia.vista, t = (w.t * 0.45 + (ia.n % 7) * 0.02 + (l.x * 0.01)) % 6; g = base + (ia.mv ? Math.sin(w.t * 1.3 + ia.persona.astucia * 6) * 0.7 + (t > 5.4 ? 2.4 : 0) : dt * 0.9); }
  const dif = angulo(g, ia.vista), k = 1 - Math.exp(-dt / N.giro), max = 13 * dt; ia.vista += limitar(dif * k, -max, max); if (ia.vista > 7 || ia.vista < -7) ia.vista = Math.atan2(Math.sin(ia.vista), Math.cos(ia.vista)); ia.inc += (h - ia.inc) * k;
  const c = Math.cos(ia.inc); l.cmd.mira = { x: l.x + Math.sin(ia.vista) * c * D, y: l.y + Math.sin(ia.inc) * D, z: l.z + Math.cos(ia.vista) * c * D }; return exato && Math.abs(dif) < Math.max(0.05, 0.4 / D) && Math.abs(h - ia.inc) < Math.max(0.07, 0.5 / D);
}
// O bot não viveu um trecho. Só tem pistas: onde estava, quanta vida tinha, onde estava o outro.
function acordar(w, l) {
  const ia = l.ia, f = ia.fora; ia.fora = null; const dt = w.t - f.t, dor = f.vida - l.vida, mexeu = Math.hypot(l.x - f.x, l.z - f.z); ia.fila.length = 0; for (const id in ia.mem) { const m = ia.mem[id]; if (m.visto) { m.visto = false; m.nota = w.t + reacao(w, l); m.foco = 0; } }
  if (dt < 0.2 || dor < 0.5 && mexeu < 1.2 && !ia.obj) return; ia.salto = w.t; if (dor > 0.5) ia.ferido = w.t; if (sorteio(w) > nivelDe(l).leitura) return; ia.suspeita = (ia.suspeita || 0) + 1; ia.desconfia = { em: w.t + reacao(w, l) + 0.06, dor: dor > 0.5, vista: ia.vista };
}
function reagirAoSalto(w, l) { // varrer em volta, começando pelas costas, e sair do lugar
  const ia = l.ia, d = ia.desconfia; if (w.t < d.em) return; ia.desconfia = null; const g = d.vista + Math.PI; ia.virar = { x: l.x + Math.sin(g) * 5, z: l.z + Math.cos(g) * 5, ate: w.t + 0.3 }; const s = sorteio(w) < 0.5 ? 1 : -1, r = desviar(w, l, d.vista + s * 1.2, 1.8); ia.esq = { x: r.x, z: r.z, ate: w.t + 0.35, pulo: sorteio(w) < 0.35 }; ia.combo = null; ia.ap = null; ia.prox = w.t + 0.08;
}
// O lugar onde ele está voltou no tempo e a memória ficou (ou veio de antes, d < 0): os relógios dela são acertados, e o que se tentou por último perde a graça.
function rebobinar(w, l) {
  const ia = l.ia, d = ia.ultT - w.t; ia.prox = w.t + sorteio(w) * 0.1; for (const k of ['pT', 'ladoT', 'ferido', 'pegando', 'espreitou', 'salto']) if (ia[k] !== undefined) ia[k] -= d; for (const id in ia.mem) { const m = ia.mem[id]; m.t = Math.min(m.t - d, w.t); m.visto = false; m.nota = w.t + reacao(w, l) * 1.6; m.foco = 0; m.prep = null; m.luta -= d; }
  for (const id in ia.sei) for (const b in ia.sei[id].usos) { if (d < 0) ia.sei[id].usos[b] -= d; if (ia.sei[id].usos[b] > w.t) delete ia.sei[id].usos[b]; } for (const id in ia.amigos) ia.amigos[id] -= d; for (const s of ia.sons) s.t -= d; ia.fila = []; ia.vi = {}; ia.esq = ia.virar = ia.combo = ia.ap = ia.rota = ia.busca = ia.andar = ia.bruto = ia.anc = ia.abrigo = ia.fora = ia.desconfia = null; ia.pular = 0; ia.pegar = 0; ia.obj = null; ia.maus = []; ia.semT = 0; ia.usei = {}; ia.comboT = {}; ia.naoDa = {}; ia.larga = {}; ia.jaEsq = {}; ia.tabu = {}; if (ia.ultimoBotao && nivelDe(l).leitura > 0.4) ia.tabu[ia.ultimoBotao] = w.t + 5;
}

export function pensar(w, dt) {
  w.iaCota = { g: 2, m: 1, n: 120 }; const eu = w.partida.eu && porId(w, w.partida.eu);
  for (let i = 0; i < w.lutadores.length; i++) {
    const l = w.lutadores[i]; if (!l.bot || l.morto || l.dono || l.copia) continue; const ia = l.ia?.mem ? l.ia : prepararBot(w, l); if (ia.voltou || w.t < ia.ultT - 0.05) { delete ia.voltou; rebobinar(w, l); } ia.ultT = w.t;
    if (l.ritmo === 0 || !consciente(w, l)) { ia.fora ||= { t: w.t, x: l.x, z: l.z, vida: l.vida }; continue; } if (ia.fora) acordar(w, l); if (ia.desconfia) reagirAoSalto(w, l);
    entender(w, l); if (ia.fila.length === 0 && ia.dorCega) ia.dorCega = 0;
    const N = nivelDe(l), longe = eu && !eu.morto ? Math.hypot(eu.x - l.x, eu.z - l.z) > 130 : false, calmo = !ia.alvo && !(w.t - (ia.ferido ?? -99) < 5);
    if (w.t >= ia.prox) { noLugar(w, l, () => pensarFundo(w, l)); ia.prox = w.t + (calmo ? longe ? 2.6 : 1.7 : longe ? 1.35 : 1) / N.hz * (0.85 + sorteio(w) * 0.3); }
    else if (ia.busca) noLugar(w, l, () => seguirBusca(w, l));
    if (ia.ap && ia.combo && !ia.ap.on && false) soltarBotao(l); if ((w.tick + i) % (calmo ? 8 : 5) === 0 || ia.esq && ia.mv && ia.mv.x !== ia.esq.x && w.t < ia.esq.ate) noLugar(w, l, () => andar(w, l)); noLugar(w, l, () => destravar(w, l));
    const alinhado = apontar(w, l, dt), c = l.cmd, mv = l.tonto > 0 ? null : ia.mv, passo = ia.obj?.k === 'luta' ? N.passoLuta : 1; c.mx = mv ? mv.x * passo : 0; c.mz = mv ? mv.z * passo : 0; c.corre = !!(mv && (ia.corre || ia.esq && w.t < ia.esq.ate)); c.pulo = !!(l.chao && (mv?.pulo || w.t < (ia.pular || 0))) || !l.chao && c.pulo && l.vy > 1; if (mv?.pulo && !l.chao) mv.pulo = false;
    mexerBotoes(w, l, alinhado); if (w.t < (ia.pegar || 0)) { const it = ia.obj?.k === 'item' ? ia.obj : null; if (it && (it.acao !== 'trocar' || ia.descontente)) c.b.pegar = true; }
  }
}
sistemas.pensar = pensar;
export { comandoVazio, NIVEIS, PESOS, FINGE, mirar, ver, distanciaDe };
