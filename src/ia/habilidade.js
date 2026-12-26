// Que botão apertar, quando e por quanto tempo. O módulo do Stand diz o que cada poder vale agora; aqui entram risco, reserva, aprendizado e sequência.
import { leis } from '../sim/leis.js';
import { sorteio, limitar, dist } from '../sim/base.js';
import { raio } from '../sim/voxel.js';
import { STANDS, botoesDe, moduloDe, podeUsar } from '../stands/comum.js';
import { ARMAS } from '../sim/partida.js';
import { nivelDe, pesosDe } from './parametros.js';
import { notado, saberDe, faixa } from './percepcao.js';

// ---------- o que o bot enxerga da situação ----------
export function ver(w, l, id) { // retrato de um inimigo pela memória
  const ia = l.ia, m = ia.mem[id]; if (!m || !notado(w, m)) return null; const idade = w.t - m.t, s = ia.sei[id], q = Math.min(idade, 1.2), x = m.x + m.vx * q, z = m.z + m.vz * q, L = nivelDe(l).leitura; const o = w.lutadores.find(p => p.id === id);
  const r = { id, x, y: m.y, z, vx: m.vx, vy: m.vy, vz: m.vz, r: 0.45, m: 60, tipo: 'lutador', dist: Math.hypot(x - l.x, m.y - l.y, z - l.z), visto: m.visto, ve: m.visto, idade, inc: m.inc, vida: m.vida, vidaMax: 100, tonto: idade < 0.4 ? m.tonto : 0, chao: m.chao, costas: m.costas && idade < 0.5, luta: w.t - m.luta < 2.5, olhar: idade < 0.5 && o ? o.olhar : Math.atan2(m.vx, m.vz), arma: m.arma || null,
    stand: s?.stand || null, nivel: s?.nivel || 0, preparo: m.prep && w.t < m.prep.ate ? m.prep.botao : null, preparoT: m.prep ? m.prep.ate - w.t : 0, cego: idade < 0.5 ? o?.cego || 0 : 0, ritmo: m.visto ? o?.ritmo ?? 1 : 1, morto: false, camada: o?.camada, ataca: w.t < m.ataca, cmd: { b: {} }, foco: m.foco || 0, recarga: {}, parede: 99 };
  if (r.ataca || r.preparo) r.cmd.b.rajada = true; if (m.arma && r.ataca) r.cmd.b.arma = true; if (o && idade < 0.5) for (const k of ['vazio', 'disco', 'baixo', 'avesso', 'guardado', 'azul', 'queimado', 'foraDoTempo']) if (o[k] !== undefined) r[k] = o[k]; // o que se vê no corpo dele
  if (s && STANDS[s.stand]) for (const b of STANDS[s.stand].botoes) if (b.recarga > 3 && s.usos[b.id] !== undefined && L > 0.3) { const f = s.usos[b.id] + b.recarga - w.t; if (f > 0) r.recarga[b.id] = f; } return r;
}
export function contexto(w, l, alvo, ameacas) {
  const ia = l.ia, inimigos = []; for (const id in ia.mem) { if (ia.amigos[id] > w.t) continue; const a = alvo?.id === id ? alvo : ver(w, l, id); if (a && a.idade < 6) inimigos.push(a); } inimigos.sort((a, b) => a.dist - b.dist);
  if (alvo && alvo.visto && alvo.dist < 25) { const dx = alvo.x - l.x, dz = alvo.z - l.z, d = Math.hypot(dx, dz) || 1, r = raio(w, alvo.x, alvo.y, alvo.z, dx / d, 0, dz / d, 7); alvo.parede = r ? r.d : 99; }
  const c = {
    alvo, inimigos, ameacas, dist: alvo ? alvo.dist : 99, ve: !!alvo?.visto, vis: !!alvo?.visto, vidaAlvo: alvo ? alvo.vida : 100, perto: inimigos.filter(q => q.dist < 14), vida: l.vida / l.vidaMax, folego: l.folego, perigo: ia.perigo || 0, fuga: ia.obj?.k === 'fugir', nivel: l.stand?.nivel || 0, sorte: () => sorteio(w), leitura: nivelDe(l).leitura,
    pronto: id => { const b = botoesDe(l).find(q => q.id === id); return !!b && podeUsar(w, l, b); },
    prever: (a, t = 0.3) => ({ x: a.x + a.vx * t, y: a.chao ? a.y : Math.max(a.y - 6, a.y + a.vy * t - 4.9 * t * t), z: a.z + a.vz * t }),
    mirar: (a, v = 1e4, cai = 0) => mirar(l, a, v, cai),
  };
  for (const a of ameacas) a.chegaEm = a.t; return c; // dois nomes para o mesmo tempo
}
// Onde apontar para algo a `v` m/s chegar no alvo, contando a queda do tiro. O erro de mira do bot entra em `apontar`.
export function mirar(l, a, v, cai = 0) {
  let t = a.dist / v; for (let i = 0; i < 3; i++) t = Math.min(2, Math.hypot(a.x + a.vx * t - l.x, a.y - l.y, a.z + a.vz * t - l.z) / v);
  return { x: a.x + a.vx * t, y: (a.chao ? a.y : Math.max(a.y - 5, a.y + a.vy * t - 4.9 * t * t)) + (cai ? 4.9 * cai * t * t : 0), z: a.z + a.vz * t };
}
export const distanciaDe = (w, l, ctx) => { const [a, b] = faixaDe(w, l, ctx); return b <= 3.3 ? [Math.min(a, 0.95), Math.max(1.5, b * 0.65)] : [a, b]; }; // de perto, colar: um passo a menos e o golpe não chega
const faixaDe = (w, l, ctx) => {
  const S = moduloDe(l), d = S?.ia?.distancia; if (typeof d === 'function') return d(w, l, ctx) || [1, 2.5]; if (d) return d;
  if (l.arma && !S) return l.arma.tipo === 'bastao' ? [0.9, 1.7] : l.arma.tipo === 'revolver' ? [8, 22] : l.arma.tipo === 'faca' ? [5, 13] : [9, 18]; return S ? [Math.max(0.9, S.alcance * 0.4), S.alcance + 0.8] : [0.8, 1.4];
};
export const distanciaDoOutro = s => { const d = STANDS[s]?.ia?.distancia; return Array.isArray(d) ? d : s ? [1, (STANDS[s]?.alcance || 2) + 1] : [0.8, 1.5]; };

// ---------- escolher ----------
const usoRecente = (l, id) => (l.ia.usei?.[id] ?? -99);
function opcoes(w, l, ctx) {
  const S = moduloDe(l), a = ctx.alvo, r = []; let feito = false;
  if (S?.ia?.avaliar) { const v = S.ia.avaliar(w, l, ctx); if (v) { for (const o of v) if (o && o.valor > 0) r.push(o); feito = true; } }
  if (S && !feito && a?.visto && a.dist < S.alcance + 1.2) r.push({ botao: S.botoes[0].id, valor: 0.6, segura: 0.8 }); // Stand sem leitura própria: só a rajada
  if (!S && a?.visto && a.dist < 1.75 && !l.arma) r.push({ botao: 'rajada', valor: 0.6, segura: 0.12 });
  if (l.arma && a?.visto) { // arma na mão ajuda também quem tem Stand, quando ele está longe
    const A = ARMAS[l.arma.tipo], t = l.arma.tipo, d = a.dist; if (l.arma.rec <= 0) {
      if (t === 'bastao' && d < 2) r.push({ botao: 'arma', valor: S ? 0.3 : 0.62, segura: 0.1 });
      else if (t !== 'bastao' && d < A.alcance && !(t === 'granada' && d < 6)) r.push({ botao: 'arma', valor: (S ? 0.36 : 0.6) + (a.tonto > 0 ? 0.15 : 0) - (d / A.alcance) * 0.15, segura: 0.1, mira: mirar(l, a, A.v, t === 'granada' ? 0.25 : 1), firme: true });
    }
  }
  if (S && a && a.dist < 26) cenario(w, l, ctx, r); for (const f of leis.ideia) f(w, l, ctx, r); return r;
}
// Usar a cidade: jogar um carro, abrir a parede entre os dois, quebrar o piso de quem está em cima ou embaixo.
function cenario(w, l, ctx, r) {
  const S = moduloDe(l), a = ctx.alvo, b = S.botoes[0].id, L = ctx.leitura; if (S.forca < 2000 || l.folego < 0.35 || L < 0.4) return; const dx = a.x - l.x, dz = a.z - l.z, dh = Math.hypot(dx, dz) || 1, dy = a.y - l.y;
  if (a.dist > 4 && a.visto) for (const c of w.corpos) { if (c.m < 60 || c.m > 2200 || c.tipo === 'caco') continue; const ex = c.x - l.x, ez = c.z - l.z, d = Math.hypot(ex, ez), R = c.rb || c.r; if (d > R + S.alcance || d < 0.4 || Math.abs(c.y - l.y) > 2) continue; if ((ex * dx + ez * dz) / (d * dh) > 0.9) { r.push({ botao: b, valor: 0.44, segura: 0.5, mira: { x: c.x, y: c.y + 0.1, z: c.z }, motivo: 'arremessar' }); break; } }
  if (a.idade < 3 && dy < -2 && dy > -9 && dh < 2.2 && l.chao) r.push({ botao: b, valor: 0.5, segura: 0.7, mira: { x: l.x + dx * 0.1, y: l.y - 3, z: l.z + dz * 0.1 }, motivo: 'abrir o chão' });
  else if (a.idade < 4 && !a.visto && a.dist < 7 && Math.abs(dy) < 1.5) r.push({ botao: b, valor: 0.42, segura: 0.6, mira: { x: a.x, y: a.y, z: a.z }, motivo: 'abrir a parede' });
  else if (a.idade < 3 && dy > 4 && dh < 9) { const q = raio(w, l.x, l.y + 0.2, l.z, dx / dh, 0, dz / dh, S.alcance + 0.5); if (q && !q.chao) r.push({ botao: b, valor: 0.46, segura: 0.9, mira: { x: q.x, y: l.y + 0.2, z: q.z }, motivo: 'derrubar' }); }
}
export function decidir(w, l, ctx) {
  const ia = l.ia, N = nivelDe(l), P = pesosDe(l), S = moduloDe(l), a = ctx.alvo; if (ia.combo) return; let m = null, mv = P.limiar;
  for (const o of opcoes(w, l, ctx)) {
    const b = o.botao === 'arma' || !S ? null : S.botoes.find(q => q.id === o.botao); if (b && (!botoesDe(l).includes(b) || !podeUsar(w, l, b))) continue; let v = o.valor;
    const custo = b ? b.folego : 0; if (custo > 0.1 && l.folego - custo < P.reserva && v < 0.8) v *= 0.7; if (b?.recarga > 14 && a && a.vida < 18 && ctx.vida > 0.5 && v < 0.85) v *= 0.75; // não gastar o grande em quem já caiu
    const u = ia.util[o.botao]; if (u && u[0] > 2) v *= 1 + P.aprende * limitar(u[1] / u[0] / 14 - 0.5, -0.5, 0.5); if (ia.tabu?.[o.botao] > w.t) v *= 0.75;
    v += (sorteio(w) - 0.5) * N.ruido; if (v > mv) { mv = v; m = o; }
  }
  // sequências do módulo
  if (S?.ia?.combos && N.combo > 1 && (a || ctx.ameacas.length)) for (let i = 0; i < S.ia.combos.length; i++) {
    const c = S.ia.combos[i]; if (c.nivel > l.stand.nivel || (ia.comboT?.[c.nome] ?? -9) > w.t) continue; let q = c.quando ? c.quando(w, l, ctx) : false; if (!q) continue; if (typeof q !== 'number') q = c.valor ?? 0.7; const p0 = c.passos.find(p => p.botao), b0 = p0 && S.botoes.find(q => q.id === p0.botao); if (b0 && (!botoesDe(l).includes(b0) || !podeUsar(w, l, b0))) continue;
    const f = ia.fez?.[c.nome]; let v = q * P.combo * (0.55 + 0.45 * N.leitura) + (sorteio(w) - 0.5) * N.ruido; if (f && f[0] > 1) v *= 1 + P.aprende * limitar(f[1] / f[0] / 25 - 0.4, -0.4, 0.4); if (v > mv) { mv = v; m = { combo: i, nome: c.nome }; }
  }
  if (!m) return; if (m.combo !== undefined) { ia.combo = { stand: S.id, i: m.combo, p: 0, fase: 'antes', t: w.t, alvo: a?.id ?? null, vida: a?.vida ?? 0, ini: w.t }; soltarBotao(l); return; }
  apertar(w, l, m, a);
}
const relativo = (mira, a) => !mira ? null : a && dist(mira, a) < 5 ? { id: a.id, x: mira.x - a.x, y: mira.y - a.y, z: mira.z - a.z } : { x: mira.x, y: mira.y, z: mira.z };
export function apertar(w, l, o, a) {
  const ia = l.ia, b = moduloDe(l)?.botoes.find(q => q.id === o.botao), modo = o.botao === 'arma' ? 'toque' : b?.modo || 'toque', ap = ia.ap; let s = o.segura ?? (modo === 'segurar' ? 0.7 : modo === 'mira' ? 0.16 : 0.1); if (modo === 'mira') s = Math.max(0.1, s);
  if (ap && ap.b === o.botao && !ap.solto) { if (modo === 'segurar') { ap.ate = Math.max(ap.ate, w.t + s); ap.mira = relativo(o.mira, a); } return; } // já está apertado: só estica
  if (ap && ap.v > (o.valor ?? 1) + 0.12 && w.t < ap.ate) return;
  ia.ap = { b: o.botao, modo, t: w.t, ate: 0, segura: s, mira: relativo(o.mira, a), firme: o.firme ?? (modo !== 'segurar' && !!a), solto: false, on: false, v: o.valor ?? 1, alvo: a?.id ?? null, limite: w.t + 0.55 }; if (o.mover || o.andar) ia.andar = { k: o.mover || o.andar, ate: w.t + Math.max(0.5, s) };
}
export function soltarBotao(l) { l.ia.ap = null; }
// Todo instante: aperta, segura e solta. A mira precisa ter chegado antes do disparo quando `firme`.
export function mexerBotoes(w, l, alinhado) {
  const ia = l.ia, b = l.cmd.b = {}, ap = ia.ap; if (ia.mirando && ap?.b !== ia.mirando) { b['nao_' + ia.mirando] = true; ia.mirando = null; } if (!ap) return; // desistiu no meio da mira: guarda o tiro em vez de soltar para qualquer lado
  if (!ap.on) { // há sempre um instante solto antes de apertar de novo
    if (l.antes[ap.b]) return; if (ap.modo === 'mira') { ap.on = true; ap.ate = w.t + ap.segura; } else if (ap.firme && !alinhado && w.t < ap.limite) return; else { ap.on = true; ap.ate = w.t + ap.segura; }
    ap.t = w.t; (ia.util[ap.b] ||= [0, 0])[0]++; ia.ultimoBotao = ap.b;
  }
  if (w.t < ap.ate || ap.modo === 'mira' && !alinhado && w.t < ap.limite + ap.segura) { if (l.tonto > 0 && ap.modo === 'mira') b['nao_' + ap.b] = true; b[ap.b] = true; if (ap.modo === 'mira') ia.mirando = ap.b; return; } if (ap.modo === 'mira' && ap.alvo && !ia.mem[ap.alvo]) b['nao_' + ap.b] = true; ia.mirando = null; ia.ap = null; (ia.usei ||= {})[ap.b] = w.t;
}

// ---------- sequências ---------- ia.combo = { stand, i, p: passo, fase: 'antes'|'aperta'|'depois', t }
export function seguirCombo(w, l, ctx) {
  const ia = l.ia, k = ia.combo; if (!k) return; const S = moduloDe(l), c = S && S.id === k.stand ? S.ia.combos[k.i] : null, a = ctx.alvo;
  const fim = ok => { (ia.comboT ||= {})[c?.nome] = w.t + (ok ? 1.2 : 2.2); if (c) { const f = (ia.fez ||= {})[c.nome] ||= [0, 0]; f[0]++; if (a && k.alvo === a.id) f[1] += Math.max(0, k.vida - a.vida); } ia.combo = null; ia.andar = null; if (!ok && ia.ap && !ia.ap.on) ia.ap = null; };
  if (!c || l.tonto > 0 || w.t - k.ini > 14 || k.alvo && (!a || a.id !== k.alvo || a.idade > 2.5) || k.p >= Math.min(c.passos.length, nivelDe(l).combo) || c.aborta?.(w, l, ctx)) return fim(k.p >= c?.passos.length); const p = c.passos[k.p], anda = p.mover ?? p.andar;
  if (k.fase === 'antes') {
    if (p.se && !p.se(w, l, ctx)) return fim(false); if (anda) ia.andar = { k: typeof anda === 'function' ? anda(w, l, ctx) : anda, ate: w.t + 3 }; else ia.andar = null; if (p.pulo) ia.pular = w.t + 0.1;
    // na forma sem `ate`, `espera` vem antes do aperto (convenção de comum.js); com `ate`, a espera é depois
    if (p.espera && !p.ate && w.t - k.t < p.espera) return; if (p.botao) { const b = S.botoes.find(q => q.id === p.botao); if (!b || !podeUsar(w, l, b)) { if (w.t - k.t > (p.espera && !p.ate ? p.espera : 0) + 0.8) return fim(false); return; } ia.ap = null; apertar(w, l, { botao: p.botao, segura: p.segura || undefined, mira: p.mira?.(w, l, ctx), valor: 1 }, a); }
    k.fase = 'aperta'; k.t = w.t; return;
  }
  if (k.fase === 'aperta') { if (ia.ap) { if (p.mira) ia.ap.mira = relativo(p.mira(w, l, ctx), a); if (w.t - k.t > 5 + (p.segura || 0)) return fim(false); return; } if (l.stand.preparo) return; k.fase = 'depois'; k.t = w.t; }
  if (p.ate) { const ja = p.ate(w, l, ctx); if (!ja) { if (w.t - k.t > (p.max ?? 2)) return fim(false); return; } if (p.espera && w.t - k.t < p.espera) return; }
  k.p++; k.fase = 'antes'; k.t = w.t; if (k.p >= c.passos.length) fim(true);
}
export { faixa, saberDe };
