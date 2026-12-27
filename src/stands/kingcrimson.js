// King Crimson: vê o resultado (Epitaph) e apaga o caminho até ele.
/* Estado para a tela, o som e a IA:
   w.tempo.apagado[id] = { dono, dur, max, fantasma: {x,y,z}, cmds, x, z, r }: tempo apagado em curso, num círculo que fica onde ele começou.
   Quem está no círculo perde o trecho (só `dono` o vive, com l.foraDoTempo); quem está fora vê tudo normal. Quem entra no meio perde dali em diante e segue
   com a intenção que trazia; quem sai volta a viver na hora. Se o dono sai do círculo, perde o foraDoTempo (é visto e tocado) até voltar para dentro.
   apagadoEm(w, coisa) (sim/area.js): em que trecho apagado ela está.
   w.tempo.destino = [{ id, quem, por, t, x, y, z, px, py, pz, tipo, visto }]: fatos que o mundo vai cumprir.
   campo { tipo: 'epitaph', soDe, imagens: [{ t, tipo, quem, por, n, x, y, z, cenas: [{ id, x, y, z, olhar, soco }] }], trilhas: { id: [x,y,z, ...] }, horizonte }
   l.cego (s): sangue nos olhos. l.stand.d: { apagando, armado, epitaph, perigo }
   Eventos: tempoApagado {quem, fase:'inicio'|'fim', dur, x, y, z, r}, visao {quem, soDe}, cegou {alvo, autor}, aparou {quem}, cumpriu {alvo} (um tiro 'estilhaco' com `busca` leva o que restou de uma previsão) */
import { limitar, dist, clonar } from '../sim/base.js';
import { fato, passo, sistemas, PUROS, novoId } from '../sim/mundo.js';
import { marcaAgora, desfazerAte } from '../sim/voxel.js';
import { criarAreaEm, dentroDe } from '../sim/area.js';
import * as F from '../sim/fisica.js';
import { registrar, lei, chamar, estocada, rumo, miraDe, lutador, ameaca, atras, preparando, pronto } from './comum.js';
import { consciente as vive } from '../sim/leis.js';

const ID = 'kingcrimson';
const vazio = o => { for (const k in o) return false; return true; };
// ---------- leis do tempo apagado ----------
// `foraDoTempo` é uma propriedade de quem está fora da história: qualquer poder pode dar ou respeitar.
const apagado = w => w.tempo.apagado && !vazio(w.tempo.apagado) ? w.tempo.apagado : null;
const fora = (w, o) => { if (!o) return false; if (o.foraDoTempo) return true; if (!o.dono || o.tipo === 'lutador' || !lutador(w, o.dono)?.foraDoTempo) return false; const A = w.tempo.apagado?.[o.dono]; return !A || dentroDe(w, A, o); }; // o que é dele também só escapa dentro do círculo
lei('contato', (w, a, b) => { if (!apagado(w)) return true; if (a?.atravessaApagado || b?.atravessaApagado) return true; const A = fora(w, a), B = fora(w, b); return A === B; }, -50);
lei('metrica', (w, a, b, d) => apagado(w) && !a.atravessaApagado && !b.atravessaApagado && fora(w, a) !== fora(w, b) ? Infinity : d, 100);
lei('dano', (w, alvo, d) => { if (alvo.foraDoTempo && d.tipo !== 'queda' && d.tipo !== 'zona') d.dano = 0; }, -50);
lei('consciencia', (w, l) => { const A = w.tempo.apagado; if (A && !l.foraDoTempo && !l.percebeApagado) for (const k in A) if (k !== l.id && dentroDe(w, A[k], l)) return false; return true; }); // o que a própria pessoa apagou ela sempre vive
// A intenção de alguém, congelada: é o que o corpo segue fazendo enquanto a pessoa não vive.
function intencao(o, l) { const c = o.cmd, m = c.mira, d = m && dist(m, l) < 3; return { mx: c.mx, mz: c.mz, pulo: c.pulo, corre: c.corre, b: { ...c.b }, mira: m ? { x: m.x, y: m.y, z: m.z } : null, segue: d ? { x: m.x - l.x, y: m.y - l.y, z: m.z - l.z } : null }; }
// Leis de comando não estragam o que a tela escreveu: o comando de verdade volta no fim do instante.
lei('comando', (w, l, c) => { if (!l.bot) l.cmdReal = { mx: c.mx, mz: c.mz, pulo: c.pulo, corre: c.corre, b: c.b, mira: c.mira }; }, -1000);
// Os outros seguem o que já tinham decidido, contra o fantasma de quem saiu do lugar.
lei('comando', (w, l, c) => {
  const A = apagado(w); if (!A || l.foraDoTempo || l.percebeApagado || l.morto) return;
  for (const k in A) {
    if (k === l.id) continue; const a = A[k]; if (!dentroDe(w, a, l)) { if (a.cmds[l.id]) delete a.cmds[l.id]; continue; } const g = a.cmds[l.id] ||= intencao(l, a.fantasma); l.cmdReal ??= { mx: c.mx, mz: c.mz, pulo: c.pulo, corre: c.corre, b: c.b, mira: c.mira };
    let mx = g.mx, mz = g.mz; const f = a.fantasma; if (g.segue) { const dx = f.x - l.x, dz = f.z - l.z; if (dx * dx + dz * dz < 1.7 && dx * mx + dz * mz > -.1) mx = mz = 0; }
    c.mx = mx; c.mz = mz; c.pulo = g.pulo; c.corre = g.corre; c.b = { ...g.b }; c.mira = g.segue ? { x: f.x + g.segue.x, y: f.y + g.segue.y, z: f.z + g.segue.z } : g.mira ? { ...g.mira } : null;
  }
}, 50);
function comecar(w, l) {
  const A = criarAreaEm(w, l), cmds = {}; for (const o of w.lutadores) if (o.id !== l.id && !o.morto && dentroDe(w, A, o)) cmds[o.id] = intencao(o, l);
  (w.tempo.apagado ||= {})[l.id] = { dono: l.id, dur: 0, max: l.stand.nivel ? 10 : 4, cmds, fantasma: { x: l.x, y: l.y, z: l.z, vx: l.vx, vz: l.vz }, ...A };
  l.foraDoTempo = true; l.stand.d.apagando = true; l.stand.d.solto = false; fato(w, 'tempoApagado', { x: l.x, y: l.y, z: l.z, quem: l.id, fase: 'inicio', deStand: true, r: A.r });
}
function terminar(w, l) {
  const a = w.tempo.apagado?.[l.id]; if (!a) return; delete w.tempo.apagado[l.id]; delete l.foraDoTempo; const d = l.stand?.d;
  fato(w, 'tempoApagado', { x: a.x, y: l.y, z: a.z, r: a.r, quem: l.id, fase: 'fim', dur: a.dur }); if (!d) return;
  d.apagando = false; l.stand.rec.apagar = l.stand.nivel ? 20 + a.dur * 2 : 16 + a.dur * 4; if (d.armado) { d.armado = false; if (d.sangueT) d.sangueT = 0; if (!l.morto) cortar(w, l); }
}
function cortar(w, l) { estocada(w, l, l.stand.nivel ? 14000 : 8200, { alcance: 3, tipo: 'corte' }); }

// ---------- destino ----------
// Um fato visto acontece, mas nunca mexe na vontade nem no corpo de quem foi visto: é a ameaça que acaba achando a pessoa.
// 1) O bot que ia bater corrige o rumo de leve. 2) Se mesmo assim o golpe não chegou na hora, um estilhaço de verdade sai do lugar
// de onde ele viria e procura a pessoa: a previsão se cumpre mais fraca. Parede, aparo e guarda seguram; só apagar aquele instante a desfaz.
export function destinar(w, f) { const D = w.tempo.destino ||= []; if (D.some(q => q.quem === f.quem && q.visto === f.visto && Math.abs(q.t - f.t) < 0.7)) return; D.push({ id: novoId(w, 'f'), ...f }); if (D.length > 24) D.shift(); }
lei('forca', (w, e, a) => {
  const D = w.tempo.destino; if (!D || !D.length || e.tipo !== 'lutador' || !e.bot || e.foraDoTempo) return;
  for (const f of D) {
    const T = f.t - w.t; if (f.por !== e.id || f.px === undefined || T <= 0.05 || T > 0.9) continue; const v = lutador(w, f.quem); if (!v || v.morto || v.foraDoTempo) continue;
    const dx = v.x + f.px - f.x - e.x, dz = v.z + f.pz - f.z - e.z, ax = 2 * (dx - e.vx * T) / (T * T), az = 2 * (dz - e.vz * T) / (T * T), n = Math.hypot(ax, az), k = Math.min(1, 6 / (n || 1)); a.x += ax * k; a.z += az * k;
  }
});
function cumprir(w, f) { // o que sobrou da previsão, com energia de verdade
  const v = lutador(w, f.quem); if (!v || v.morto) return; const de = lutador(w, f.por), X = de && !de.morto ? de.x : f.px ?? f.x, Y = de && !de.morto ? de.y + .2 : f.y + 1.2, Z = de && !de.morto ? de.z : f.pz ?? f.z;
  let dx = X - v.x, dy = Y - v.y, dz = Z - v.z, D = Math.hypot(dx, dy, dz); if (D < 1) { dx = Math.sin(v.olhar) * 2; dy = 1.5; dz = Math.cos(v.olhar) * 2; D = Math.hypot(dx, dy, dz); } const k = limitar(D, 1.6, 7) / D, x = v.x + dx * k, y = v.y + Math.max(.3, dy * k), z = v.z + dz * k;
  const E = 200 + 100 * (f.tipo === 'morreu' ? 18 : limitar(f.n * .3, 4, 18)), V = 42, d = Math.hypot(v.x - x, v.y - y, v.z - z) || 1;
  F.atirar(w, f.por && lutador(w, f.por) || null, { tipo: 'estilhaco', x, y, z, vx: (v.x - x) / d * V, vy: (v.y - y) / d * V, vz: (v.z - z) / d * V, r: .06, m: 2 * E / (V * V), vida: 1, busca: v.id }); fato(w, 'cumpriu', { x, y, z, alvo: v.id, soDe: f.visto });
}
lei('passo', (w, dt) => {
  const D = w.tempo.destino; if (D?.length) {
    for (const e of w.eventos) if (e.t === 'dano' && e.n > 3) for (const f of D) if (f.quem === e.alvo && f.t - w.t < 0.6) f.feito = true;
    if (!w.simulando) for (const f of D) if (f.tipo !== 'explode' && !f.feito && w.t > f.t + 0.1) { f.feito = true; if (!lutador(w, f.quem)?.foraDoTempo) cumprir(w, f); }
    w.tempo.destino = D.filter(f => f.t > w.t - (f.tipo === 'explode' ? 0.05 : 0.2) && !(Math.abs(f.t - w.t) < 0.3 && lutador(w, f.quem)?.foraDoTempo));
  }
  for (const t of w.tiros) if (t.busca && t.ritmo) { const v = lutador(w, t.busca); if (!v || v.morto || v.foraDoTempo) { delete t.busca; continue; } const x = v.x - t.x, y = v.y - t.y, z = v.z - t.z, d = Math.hypot(x, y, z) || 1, V = Math.hypot(t.vx, t.vy, t.vz), k = Math.min(1, dt * t.ritmo * 9); const nx = t.vx + (x / d * V - t.vx) * k, ny = t.vy + (y / d * V - t.vy) * k, nz = t.vz + (z / d * V - t.vz) * k, n = Math.hypot(nx, ny, nz) || 1; t.vx = nx / n * V; t.vy = ny / n * V; t.vz = nz / n * V; }
  const A = apagado(w); if (A) for (const k in A) { const a = A[k], f = a.fantasma, l = lutador(w, a.dono); if (!l || l.morto || l.stand?.id !== ID) { if (l) terminar(w, l); else delete A[k]; continue; } if (dentroDe(w, a, l)) l.foraDoTempo = true; else delete l.foraDoTempo; if (a.dur < 1.5) { f.x += f.vx * dt; f.z += f.vz * dt; } }
  for (const l of w.lutadores) { if (l.cmdReal) { Object.assign(l.cmd, l.cmdReal); delete l.cmdReal; } if (l.cego > 0 && vive(w, l)) { l.cego -= dt * l.ritmo; if (l.cego <= 0) delete l.cego; } }
}, 40);

// ---------- sangue nos olhos ----------
lei('contato', (w, a, b) => { const t = a?.cega ? a : b?.cega ? b : null, l = t === a ? b : a; if (t && l?.tipo === 'lutador' && !(l.cego > 0)) { l.cego = t.cega; fato(w, 'cegou', { x: l.x, y: l.y, z: l.z, alvo: l.id, autor: t.dono }); } return true; }, 60);
lei('visivel', (w, o, c) => o.cego > 0 && c !== o && c.x !== undefined && Math.hypot(c.x - o.x, c.z - o.z) > 2.2 ? false : undefined);

// ---------- Epitaph ----------
// Um pedaço pequeno do mundo corre à frente aos poucos, alguns instantes por quadro. Ele mora em `w.sonhos` (fora das fotos)
// e usa o cenário de verdade, que é desfeito a cada fatia.
const PERTO = 38, FATIA = 6;
function sonhar(w, l) {
  const cabe = o => Math.hypot(o.x - l.x, o.z - l.z) < PERTO, e = {}; for (const k of PUROS) if (!['lutadores', 'corpos', 'tiros', 'itens'].includes(k)) e[k] = clonar(w[k]);
  const L = w.lutadores.filter(o => !o.morto && cabe(o)).sort((a, b) => dist(a, l) - dist(b, l)).slice(0, 9);
  e.lutadores = L.map(clonar); e.corpos = w.corpos.filter(o => o.tipo !== 'caco' && Math.hypot(o.x - l.x, o.z - l.z) < 20 || !o.parado && cabe(o)).slice(0, 30).map(clonar); e.tiros = w.tiros.filter(cabe).map(clonar); e.itens = [];
  return { linha: w.linha, estado: e, resta: (l.stand.nivel ? 14 : 8) * 60, imagens: [], trilhas: {}, n: 0 };
}
function fatiar(w, S, id, n) {
  const real = {}, ev = w.eventos, linha = w.linha, sim = w.simulando, fim = w.fimDoSonho, partida = sistemas.partida, marca = marcaAgora(w), pe = w.proxEst; for (const k of PUROS) { real[k] = w[k]; w[k] = S.estado[k]; }
  w.corpos = w.corpos.filter(c => !c.est || w.est.has(c.est)); w.simulando = true; w.fimDoSonho = false; sistemas.partida = null; let acabou = false;
  try {
    for (let i = 0; i < n && S.resta > 0 && !acabou; i++, S.resta--, S.n++) {
      passo(w); const eu = lutador(w, id); if (!eu || w.fimDoSonho) { acabou = true; break; }
      if (S.n % 15 === 0) for (const o of w.lutadores) if (!o.morto) (S.trilhas[o.id] ||= []).push(o.x, o.y, o.z);
      for (const e of w.eventos) {
        if (e.t !== 'morreu' && !(e.t === 'dano' && e.n > 6)) continue; const v = lutador(w, e.alvo); if (!v || dist(v, eu) > 22 || S.imagens.length >= 3 && e.t !== 'morreu' || S.imagens.some(q => q.quem === e.alvo && q.tipo === e.t && w.t - q.t < 1.5)) continue; const p = e.autor && lutador(w, e.autor); S.imagens = S.imagens.filter(q => !(q.quem === e.alvo && w.t - q.t < 0.4 && !q.dita));
        S.imagens.push({ t: w.t, tipo: e.t, golpe: e.tipo, quem: e.alvo, por: p ? p.id : null, n: e.n || 0, x: v.x, y: v.y, z: v.z, ...(p ? { px: p.x, pz: p.z } : {}), cenas: w.lutadores.filter(o => dist(o, v) < 14).map(o => ({ id: o.id, x: o.x, y: o.y, z: o.z, olhar: o.olhar, vida: o.vida, soco: !!o.cmd.b.rajada })) });
        if (e.t === 'morreu' && e.alvo === id) { acabou = true; break; }
      }
    }
  } finally { for (const k of PUROS) { S.estado[k] = w[k]; } desfazerAte(w, marca); for (const k of PUROS) w[k] = real[k]; w.proxEst = pe; w.eventos = ev; w.linha = linha; w.simulando = sim; w.fimDoSonho = fim; sistemas.partida = partida; }
  if (acabou) S.resta = 0; return S.resta <= 0;
}
const campoDe = (w, l) => w.campos.find(c => c.tipo === 'epitaph' && c.dono === l.id);
function epitaph(w, l, h) {
  const d = l.stand.d; if (!d.epitaph) return; l.folego -= h * (l.stand.nivel ? 0.1 : 0.27); if (l.folego <= 0.02) { apagarVisao(w, l); return; }
  if (l.bot) { d.perigo = estimar(w, l); return; } if (w.simulando) return; // para bots, só uma conta barata do que já está no ar
  let c = campoDe(w, l); if (!c) w.campos.push(c = { id: novoId(w, 'k'), tipo: 'epitaph', dono: l.id, soDe: l.id, deStand: true, x: l.x, y: l.y, z: l.z, r: PERTO, vida: 1, imagens: [], trilhas: {}, horizonte: 0 }); c.x = l.x; c.y = l.y; c.z = l.z; c.imagens = c.imagens.filter(i => i.t > w.t - 0.2);
  const T = w.sonhos ||= {}; let S = T[l.id]; if (S && S.linha !== w.linha) S = null; if (!S) { if ((d.pausa = (d.pausa || 0) - h) > 0) return; S = T[l.id] = sonhar(w, l); }
  const fim = fatiar(w, S, l.id, FATIA); c.horizonte = S.n / 60;
  for (const i of S.imagens) { if (i.dita) continue; i.dita = true; if (!c.imagens.some(q => q.quem === i.quem && q.tipo === i.tipo && Math.abs(q.t - i.t) < 0.7)) c.imagens.push(clonar(i)); while (c.imagens.length > 3) c.imagens.shift(); const { cenas, ...f } = i; destinar(w, { ...f, visto: l.id }); fato(w, 'visao', { x: i.x, y: i.y, z: i.z, quem: l.id, soDe: l.id, em: i.t - w.t }); }
  c.trilhas = clonar(S.trilhas); if (fim) { delete T[l.id]; d.pausa = 0.4; }
  const meu = c.imagens.find(i => i.quem === l.id && i.t > w.t); d.perigo = meu ? meu.t - w.t : null; d.fatal = meu?.tipo === 'morreu';
}
function apagarVisao(w, l) { if (l.stand) { l.stand.d.epitaph = false; l.stand.d.perigo = null; } w.campos = w.campos.filter(c => !(c.tipo === 'epitaph' && c.dono === l.id)); if (w.sonhos) delete w.sonhos[l.id]; }
// Menor tempo até algo já lançado chegar no corpo.
function estimar(w, l) { let m = null; for (const t of w.tiros) { if (t.dono === l.id) continue; const x = l.x - t.x, y = l.y - t.y, z = l.z - t.z, vx = t.vx - l.vx, vy = t.vy - l.vy, vz = t.vz - l.vz, v2 = vx * vx + vy * vy + vz * vz || 1, q = (x * vx + y * vy + z * vz) / v2; if (q <= 0 || q > 1.2 || Math.hypot(x - vx * q, y - vy * q, z - vz * q) > 1) continue; if (m === null || q < m) m = q; } return m; }

registrar({
  id: ID, nome: 'King Crimson', grito: '', cor: '#CF2F50', alcance: 3, forca: 5600,
  botoes: [
    { id: 'rajada', nome: 'Soco', icone: 'soco', modo: 'segurar' }, // golpes únicos e pesados, não é rajada
    { id: 'golpe', nome: 'Corte', icone: 'golpe', modo: 'toque', recarga: 3.2, preparo: 0.35 },
    { id: 'apagar', nome: 'Apagar', icone: 'apagar', modo: 'toque', livre: true } /* toca para apagar, toca de novo para o tempo voltar */,
    { id: 'epitaph', nome: 'Epitaph', icone: 'olho', modo: 'toque', recarga: 0.4 },
    { id: 'sangue', nome: 'Sangue', icone: 'gota', modo: 'mira', recarga: 5, livre: true },
    { id: 'aparar', nome: 'Aparar', icone: 'escudo', modo: 'segurar' },
  ],
  impedido(w, l, b) { return b === 'sangue' && l.vida <= 6 || b === 'apagar' && !l.stand.d.apagando && (l.folego < 0.14 || !!l.stand.preparo); },
  usar(w, l, b, mira) {
    const d = l.stand.d;
    if (b === 'golpe') { if (d.apagando) { d.armado = true; chamar(l, 'armar', mira, 12); return true; } cortar(w, l); }
    else if (b === 'apagar') { if (d.apagando) { const a = w.tempo.apagado?.[l.id]; if (!a) { d.apagando = d.armado = false; return false; } if (l.ia?.ap?.b === 'apagar' && d.armado && a.dur < a.max - 0.4 && l.folego > 0.12 && !w.lutadores.some(o => o !== l && !o.morto && dist(o, l) < 2.7)) return false; d.solto = true; } /* o bot não solta o corte no vazio */ else { l.folego -= 0.12; comecar(w, l); } }
    else if (b === 'epitaph') { if (d.epitaph) apagarVisao(w, l); else { d.epitaph = true; d.pausa = 0; } }
    else if (b === 'sangue') {
      l.vida = Math.max(1, l.vida - 4); const m = rumo(l, l, mira), v = 17; for (let i = -2; i <= 2; i++) { const a = i * 0.07, x = m.x * Math.cos(a) + m.z * Math.sin(a), z = m.z * Math.cos(a) - m.x * Math.sin(a); F.atirar(w, l, { tipo: 'sangue', x: l.x + x * 0.6, y: l.y + 0.25, z: l.z + z * 0.6, vx: x * v, vy: m.y * v + 9.8 * Math.min(0.5, (m.d - 1) / v / 2), vz: z * v, r: 0.09, m: 0.02, vida: 1.5, cega: 1.5, atravessaApagado: true }); }
    } else if (b === 'aparar') d.aparando = true;
  },
  soltar(w, l, b) { if (b === 'aparar') l.stand.d.aparando = false; },
  passo(w, l, h) {
    const d = l.stand.d, a = w.tempo.apagado?.[l.id];
    if (a) { a.dur += h; l.folego = Math.max(0, l.folego - h * 0.26); if (d.armado) chamar(l, 'armar', miraDe(l), 0.3); if (a.dur >= a.max || l.folego <= 0.01 || (d.solto || d.reflexo > 0) && a.dur >= (d.reflexo || 0.5)) { d.reflexo = 0; terminar(w, l); } return; }
    epitaph(w, l, h);
    // nível 1: o reflexo apaga sozinho o instante em que a visão mostra a própria queda
    if (l.stand.nivel && d.epitaph && d.perigo !== null && d.perigo !== undefined && d.perigo < 0.3 && (d.fatal || l.bot) && pronto(l, 'apagar') && l.folego > 0.25 && !l.stand.preparo && !(l.tonto > 0)) { comecar(w, l); d.reflexo = l.bot ? 0 : Math.min(1, d.perigo + 0.45); return; }
    if (l.cmd.b.aparar && l.folego > 0.03) { l.folego -= h * 0.12; chamar(l, 'proteger', miraDe(l), 0.25); aparar(w, l); d.socoA = 0; return; }
    if (!l.cmd.b.rajada || l.tonto > 0 || l.stand.preparo || l.folego < 0.05) { d.socoA = 0; return; }
    chamar(l, 'golpe', miraDe(l), 0.6); d.socoA = (d.socoA || 0) + h; if (d.socoA > 0.14 && !(d.socoFim > w.t)) { d.socoFim = w.t + 0.42; l.folego -= 0.07; estocada(w, l, 2300, { alcance: 2.6, tipo: 'stand' }); }
  },
  acabar(w, l) { terminar(w, l); apagarVisao(w, l); },
  situacao(w, l) {
    const d = l.stand.d, a = w.tempo.apagado?.[l.id];
    return [{ botao: 'apagar', ligado: !!a, progresso: a ? 1 - a.dur / a.max : undefined, texto: a ? (a.max - a.dur).toFixed(1) : '' }, { botao: 'epitaph', ligado: !!d.epitaph, texto: d.perigo > 0 ? d.perigo.toFixed(1) : '' }, { botao: 'golpe', ligado: !!d.armado }, { botao: 'sangue', bloqueado: l.vida <= 6 }];
  },
  ia: {
    // Bater e sumir: sem o tempo apagado à mão, espera longe; com ele, encosta.
    distancia: (w, l, ctx) => !l.foraDoTempo && l.stand.rec.apagar > 1 && ctx.alvo?.dist > 3.5 && !(ctx.alvo.tonto > 0 || ctx.alvo.cego > 0) ? [9, 16] : [1.2, 2.6],
    // Dentro do tempo apagado só existe um lugar bom: as costas de quem se quer matar.
    passiva(w, l, ctx) { const a = ctx.alvo; return l.foraDoTempo && a && a.dist > 1.4 ? { ...atras(a, 1.3), valor: 3 } : null; },
    avaliar(w, l, ctx) {
      const r = [], a = ctx.alvo, d = l.stand.d, p = ameaca(ctx, 0.55), dist0 = ctx.dist ?? 99, ap = w.tempo.apagado?.[l.id];
      if (ap) { // dentro do trecho apagado: ir para trás do alvo, cegar, deixar o corte armado e só então deixar o tempo voltar
        if (!a) { if (ap.dur > 1.2) r.push({ botao: 'apagar', valor: 1, motivo: 'voltar' }); return r; }
        const dx = l.x - a.x, dz = l.z - a.z, n = Math.hypot(dx, dz) || 1, atrasDele = (Math.sin(a.olhar) * dx + Math.cos(a.olhar) * dz) / n < 0.1, longe = dist0 > 2.5, perigoso = ameaca(ctx, 0.25);
        if (!d.armado && pronto(l, 'golpe') && !l.stand.preparo) r.push({ botao: 'golpe', valor: 0.95, motivo: 'armar', mira: a, mover: atras(a, 1.3) }); if (dist0 < 6 && !(a.cego > 0) && pronto(l, 'sangue') && l.vida > 25) r.push({ botao: 'sangue', valor: 0.8, mira: a, motivo: 'cegar', mover: atras(a, 1.3) });
        if (!longe && !perigoso && !l.stand.preparo && (d.armado || !pronto(l, 'golpe')) && (atrasDele || ap.dur > 2.2) || ap.dur > ap.max - 0.4 || dist0 > 14 && ap.dur > 0.9) r.push({ botao: 'apagar', valor: 1, mira: a, motivo: 'só o resultado' }); else r.push({ botao: null, valor: 0, mover: atras(a, 1.3) }); return r;
      }
      const apaga = pronto(l, 'apagar') && l.folego > 0.3;
      if (p && apaga) r.push({ botao: 'apagar', valor: limitar(0.45 + p.E / 5000 + (100 - l.vida) / 300, 0, 1), motivo: 'escapar', mover: 'lado' });
      if (p && !apaga && p.E < 9000 && p.E > 250) r.push({ botao: 'aparar', valor: 0.75, segura: 0.4 + p.chegaEm, mira: p.origem, motivo: 'defender' });
      if (!a) { if (d.epitaph) r.push({ botao: 'epitaph', valor: 0.3, motivo: 'poupar fôlego' }); return r; }
      const comprometido = a.cmd.b.rajada || preparando(a) || a.tonto > 0; // o que se vê de fora: já está golpeando ou preparando
      if (ctx.vis && apaga && dist0 < 11 && comprometido && l.folego > 0.45) r.push({ botao: 'apagar', valor: 0.82, motivo: 'atacar no salto', mover: atras(a) });
      if (ctx.vis && apaga && dist0 > 3 && dist0 < 15 && l.folego > 0.5 && pronto(l, 'golpe')) r.push({ botao: 'apagar', valor: a.stand ? 0.74 : 0.6, motivo: 'encurtar sem existir', mover: atras(a) });
      if (ctx.vis && dist0 < 2.7) { r.push({ botao: 'golpe', valor: a.tonto > 0 || a.cego > 0 ? 0.92 : 0.66, mira: a }); r.push({ botao: 'rajada', valor: 0.6, mira: a, segura: 0.7 }); }
      if (ctx.vis && dist0 > 2 && dist0 < 7 && l.vida > 35 && !(a.cego > 0)) r.push({ botao: 'sangue', valor: 0.4, mira: { x: a.x + a.vx * dist0 / 17, y: a.y + 0.2, z: a.z + a.vz * dist0 / 17 } });
      const briga = dist0 < 14; if (!d.epitaph && briga && dist0 > 5 && l.folego > 0.75 && l.stand.nivel) r.push({ botao: 'epitaph', valor: 0.5, motivo: 'vigiar' }); else if (d.epitaph && (dist0 > 20 || l.folego < 0.4)) r.push({ botao: 'epitaph', valor: 0.55, motivo: 'poupar' });
      return r;
    },
    combos: [
      { nome: 'só o resultado', quando: (w, l, c) => c.vis && c.dist < 10 && pronto(l, 'apagar') && pronto(l, 'golpe') && l.folego > 0.5 && (c.alvo.cmd.b.rajada || preparando(c.alvo)) ? 0.9 : 0,
        passos: [{ botao: 'apagar', mover: (w, l, c) => atras(c.alvo, 1.2) }, { botao: 'golpe', espera: 0.05, mover: (w, l, c) => atras(c.alvo, 1.2), mira: (w, l, c) => c.alvo, se: (w, l) => !!l.foraDoTempo }, { botao: 'sangue', mover: (w, l, c) => atras(c.alvo, 1.2), mira: (w, l, c) => c.alvo, ate: (w, l, c) => !l.foraDoTempo || c.dist < 2.2 && l.stand.d.armado && !ameaca(c, 0.2), max: 2.6 }, { botao: 'apagar', mira: (w, l, c) => c.alvo, se: (w, l) => !!l.foraDoTempo }, { botao: 'rajada', espera: 0.15, segura: 0.9, mira: (w, l, c) => c.alvo, se: (w, l, c) => c.dist < 3 }] },
      { nome: 'cegar e cortar', quando: (w, l, c) => c.vis && c.dist < 5 && pronto(l, 'sangue') && pronto(l, 'golpe') && l.vida > 40 ? 0.6 : 0, passos: [{ botao: 'sangue', mira: (w, l, c) => c.alvo }, { botao: 'golpe', espera: 0.35, mover: (w, l, c) => atras(c.alvo), mira: (w, l, c) => c.alvo, se: (w, l, c) => c.dist < 2.8 }] },
    ],
  },
});
// A mão do Stand desvia o que vem num cone de 60° e tem até 2 kJ.
function aparar(w, l) {
  const m = rumo(l), s = l.s; for (const t of w.tiros) { if (t.dono === l.id) continue; const x = t.x - l.x, y = t.y - l.y, z = t.z - l.z, D = Math.hypot(x, y, z), v = Math.hypot(t.vx, t.vy, t.vz); if (D > 1.6 + v / 60 || 0.5 * t.m * v * v > 2000 || (x * m.x + y * m.y + z * m.z) / (D || 1) < 0.5 || t.vx * x + t.vy * y + t.vz * z >= 0) continue; const a = l.stand.d.lado = -(l.stand.d.lado || 1); t.vx = (m.z * a * 0.9 + m.x * 0.3) * v * 0.6; t.vz = (-m.x * a * 0.9 + m.z * 0.3) * v * 0.6; t.vy = Math.abs(t.vy) * 0.3 + 3; t.dono = l.id; fato(w, 'aparou', { x: t.x, y: t.y, z: t.z, quem: l.id }); }
}
