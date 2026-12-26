// O que cada bot sabe. Só entra aqui o que ele viu, ouviu ou sentiu, com atraso de reação e incerteza.
import { sorteio, limitar } from '../sim/base.js';
import { enxerga, sabe, consciente, mesmaCamada, lei } from '../sim/leis.js';
import { raio, ve } from '../sim/voxel.js';
import { STANDS } from '../stands/comum.js';
import { nivelDe } from './parametros.js';

export const ALCANCE = 130, CONE = 1.75; // rad para cada lado: a câmera livre mostra um pouco mais que os olhos
export const reacao = (w, l) => { const [a, b] = nivelDe(l).reacao, i = l.ia; return (a + sorteio(w) * (b - a)) * (i.obj?.k === 'luta' ? 1 : 1.25); };
export const angulo = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const noCone = (l, x, z, cone = CONE) => Math.abs(angulo(Math.atan2(x - l.x, z - l.z), l.ia.vista ?? l.olhar)) < cone;
export function avista(w, l, o, d = Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z)) { // linha livre, do olho ao corpo ou ao topo dele
  const olho = { x: l.x, y: l.y + 0.25, z: l.z }; if (ve(w, olho, o)) return true; return d < 60 && ve(w, olho, { x: o.x, y: o.y + 0.42, z: o.z });
}
const novaMem = o => ({ x: o.x, y: o.y, z: o.z, vx: 0, vy: 0, vz: 0, t: -99, desde: 0, nota: 0, visto: false, inc: 0, vida: 100, tonto: 0, chao: true, costas: false, luta: -99, prep: null, perto: 0 });
export function lembrar(l, o) { return l.ia.mem[o.id] ||= novaMem(o); }
export function saberDe(l, id) { return l.ia.sei[id] ||= { stand: null, nivel: 0, usos: {}, dor: [0, 0, 0], fiz: [0, 0, 0] }; }
export const faixa = d => d < 4 ? 0 : d < 11 ? 1 : 2;

// Olhar em volta. Chamado a cada decisão.
export function olhar(w, l) {
  const ia = l.ia, t = w.t, perto = []; let raios = 9;
  for (const o of w.lutadores) {
    if (o === l || o.morto) { if (o !== l && ia.mem[o.id]) delete ia.mem[o.id]; continue; }
    const dx = o.x - l.x, dz = o.z - l.z, d2 = dx * dx + dz * dz, m = ia.mem[o.id]; if (d2 > ALCANCE * ALCANCE) { if (m) m.visto = false; continue; } perto.push([d2, o]);
  }
  perto.sort((a, b) => a[0] - b[0]);
  for (const [d2, o] of perto) {
    const d = Math.sqrt(d2 + (o.y - l.y) ** 2); let m = ia.mem[o.id], v = false;
    if (d < 1.6 && mesmaCamada(l, o)) v = enxerga(w, l, o) === true; else if (raios > 0 && noCone(l, o.x, o.z) && (d < 70 || m?.visto || (ia.n + (d2 | 0)) % 3 === 0) && enxerga(w, l, o) === true) { raios--; v = avista(w, l, o, d); }
    if (!v) { if (m) { m.visto = false; m.inc = Math.min(25, 0.5 + (t - m.t) * 2.2); if (t - m.t > 25) delete ia.mem[o.id]; } continue; }
    m ||= lembrar(l, o); if (!m.visto) { const some = t - m.t; m.visto = true; m.desde = t; if (some > 0.6) m.nota = t + reacao(w, l) * (1 + d / 120); m.foco = some < 1.5 ? (m.foco || 0) * 0.6 : 0; }
    else if (Math.hypot(o.x - m.x - m.vx * (t - m.t), o.z - m.z - m.vz * (t - m.t)) > 3 + 6 * (t - m.t)) { m.nota = t + reacao(w, l); m.foco = 0; m.pulou = t; } // apareceu em outro lugar
    ler(w, l, o, m, d);
  }
  let n = 0; for (const k in ia.mem) n++; if (n > 9) { const ks = Object.keys(ia.mem).sort((a, b) => ia.mem[b].t - ia.mem[a].t); for (const k of ks.slice(9)) delete ia.mem[k]; }
}
export function ler(w, l, o, m, d) {
  const dt = Math.min(0.5, w.t - m.t), k = Math.min(1, dt / (0.05 + nivelDe(l).reacao[0] * 0.6)); m.vx += (o.vx - m.vx) * k; m.vy += (o.vy - m.vy) * k; m.vz += (o.vz - m.vz) * k; m.x = o.x; m.y = o.y; m.z = o.z; m.t = w.t; m.inc = 0;
  m.vida = o.vida; m.tonto = o.tonto; m.chao = o.chao; m.arma = o.arma?.tipo || null; if (o.socoT > 0 || o.s?.fora > 0.5 && o.s.poseT < 1.5 && (o.s.pose === 'rajada' || o.s.pose === 'golpe')) m.ataca = w.t + 0.35; m.costas = Math.abs(angulo(o.olhar, Math.atan2(l.x - o.x, l.z - o.z))) > 1.9; if (m.prep && w.t > m.prep.ate) m.prep = null;
  if (o.s && o.s.fora > 0.3 && d < 60) { const s = saberDe(l, o.id); if (enxerga(w, l, { ...o.s, deStand: true, quem: o.id }) === true && sabe(w, l, 'stand', o) !== false) { s.stand = o.stand?.id ?? null; s.nivel = o.stand?.nivel ?? 0; } else s.vulto = true; }
}
export const notado = (w, m) => m.t > -90 && w.t >= m.nota;
// O alvo em foco é acompanhado todo instante enquanto a última olhada confirmou a linha livre.
export function acompanhar(w, l, o, m) {
  if (!m.visto || o.morto || w.t < m.nota || enxerga(w, l, o) !== true) return; const dt = w.t - m.t; if (dt <= 0) return;
  if (Math.hypot(o.x - m.x - m.vx * dt, o.z - m.z - m.vz * dt) > 2.5) { m.nota = w.t + reacao(w, l); m.foco = 0; m.pulou = w.t; m.visto = false; l.ia.prox = 0; return; }
  const k = Math.min(1, dt / (0.05 + nivelDe(l).reacao[0] * 0.6)); m.vx += (o.vx - m.vx) * k; m.vy += (o.vy - m.vy) * k; m.vz += (o.vz - m.vz) * k; m.x = o.x; m.y = o.y; m.z = o.z; m.t = w.t; m.foco = (m.foco || 0) + dt; m.tonto = o.tonto; m.chao = o.chao;
}

// ---------- itens ----------
export function olharItens(w, l) {
  const ia = l.ia; let m = null, md = 60; // o brilho de um item se nota a até 11 m mesmo atrás de parede
  for (let k = ia.itens.length - 1; k >= 0; k--) { const i = ia.itens[k]; if (Math.hypot(i.x - l.x, i.z - l.z) < 5 && !w.itens.some(q => q.id === i.id)) ia.itens.splice(k, 1); }
  for (const i of w.itens) { const dx = i.x - l.x, dz = i.z - l.z; if (dx > md || dx < -md || dz > md || dz < -md) continue; const d = Math.hypot(dx, dz); if (d < md && !ia.itens.some(q => q.id === i.id) && !(ia.naoViu || []).includes(i.id) && (d < 11 || noCone(l, i.x, i.z)) && enxerga(w, l, i)) { md = d; m = i; } }
  if (!m) { if (sorteio(w) < 0.3) ia.naoViu = []; return; }
  if (md < 11 && Math.abs(m.y - l.y) < 2.5 || ve(w, { x: l.x, y: l.y + 0.3, z: l.z }, { x: m.x, y: m.y + 0.2, z: m.z })) { ia.itens.push({ id: m.id, tipo: m.tipo, x: m.x, y: m.y, z: m.z, arma: m.dados?.arma }); if (ia.itens.length > 10) { ia.itens.sort((a, b) => Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z)); ia.itens.length = 10; } }
  else { (ia.naoViu ||= []).push(m.id); if (ia.naoViu.length > 8) ia.naoViu.shift(); }
}

// ---------- ouvir, sentir e entender ----------
const RUIDO = { explosao: 170, tiro: 95, soco: 34, quebrou: 42, usou: 48, preparou: 40, dano: 26, morreu: 55, stand: 50, grito: 55, desabou: 200, gesto: 25, interrompido: 30 };
function ouvir(w) {
  if (!w.eventos.length) return; const bots = w.lutadores.filter(l => l.bot && !l.morto && l.ia.mem); if (!bots.length) return; let quebras = 0; const acorda = new Map();
  for (const e of w.eventos) {
    if (e.t === 'entrega') { for (const l of bots) if (!l.ia.itens.some(i => i.id === e.item)) l.ia.itens.push({ id: e.item, tipo: e.tipo, x: e.x, y: e.y, z: e.z }); continue; }
    const R = RUIDO[e.t]; if (!R || e.t === 'quebrou' && quebras++ > 1) continue; const quem = e.quem ?? e.autor ?? e.dono;
    for (const l of bots) {
      const eu = e.alvo === l.id; if (quem === l.id && e.t !== 'dano') continue; const d = Math.hypot(e.x - l.x, e.y - l.y, e.z - l.z); if (d > R && !eu) continue;
      let c = acorda.get(l); if (c === undefined) acorda.set(l, c = l.ritmo !== 0 && consciente(w, l)); if (!c) { if (eu) l.ia.dorCega = (l.ia.dorCega || 0) + (e.n || 0); continue; } const v = eu ? true : enxerga(w, l, e); if (v === false) continue;
      const vejo = quem && l.ia.mem[quem]?.visto; if (l.ia.fila.length > 24) l.ia.fila.shift();
      if (e.t === 'dano' && e.autor === l.id) { const m = l.ia.mem[e.alvo]; if (m) { saberDe(l, e.alvo).fiz[faixa(Math.hypot(m.x - l.x, m.z - l.z))] += e.n; l.ia.acertou = w.t; if (l.ia.ultimoBotao) { const u = l.ia.util[l.ia.ultimoBotao] ||= [0, 0]; u[1] += e.n; } } continue; }
      l.ia.fila.push({ t: w.t + reacao(w, l) + (d > 60 ? d / 340 : 0), k: e.t, x: e.x, y: e.y, z: e.z, d, eu, quem: vejo || eu ? quem : undefined, vejo: !!vejo, botao: v === true && vejo ? e.botao : undefined, stand: v === true && vejo ? e.stand : undefined, n: e.n, tipo: e.tipo, alvo: vejo ? e.alvo : undefined, para: e.para, em: w.t });
    }
  }
}
lei('passo', ouvir, 1000);
// Aplica o que já passou do tempo de reação.
export function entender(w, l) {
  const ia = l.ia, F = ia.fila; if (!F.length) return; let mudou = false;
  for (let k = 0; k < F.length; k++) {
    const e = F[k]; if (e.t > w.t) continue; F.splice(k--, 1); const o = e.quem && w.lutadores.find(q => q.id === e.quem);
    if (e.k === 'dano' && e.eu) {
      ia.ferido = w.t; ia.dorTotal = (ia.dorTotal || 0) + e.n; mudou = true; ia.acidentes = (ia.acidentes || []).filter(t => w.t - t < 6);
      if (o && o !== l && sabe(w, l, 'autor', e) !== false && e.tipo !== 'zona') { culpar(w, l, o, e.n); const m = lembrar(l, o), d = Math.hypot(o.x - l.x, o.z - l.z); saberDe(l, o.id).dor[faixa(d)] += e.n; if (!m.visto) { const r = d * 0.18; m.x = o.x + (sorteio(w) - 0.5) * r; m.y = o.y; m.z = o.z + (sorteio(w) - 0.5) * r; m.t = w.t; m.inc = r; ia.virar = { x: m.x, z: m.z, ate: w.t + 0.9 }; } } else if (e.tipo !== 'zona') ia.acidentes.push(w.t);
      continue;
    }
    if ((e.k === 'usou' || e.k === 'preparou') && o) {
      const s = saberDe(l, o.id); if (e.stand) { s.stand = e.stand; } if (e.botao) { const m = ia.mem[o.id]; if (e.k === 'usou') { s.usos[e.botao] = e.em; if (m) m.prep = null; } else if (m) { const b = STANDS[s.stand]?.botoes.find(q => q.id === e.botao); m.prep = { botao: e.botao, ate: e.em + (b?.preparo || 0.5) }; } mudou = true; }
      continue;
    }
    if (e.k === 'interrompido' && o && ia.mem[o.id]) { ia.mem[o.id].prep = null; continue; }
    if (e.k === 'gesto' && e.para === l.id && o) { const p = ia.persona; if (!((ia.rancor[o.id] || 0) > 5) && (p.leal > 0.35 || p.astucia > 0.8)) ia.amigos[o.id] = w.t + 30 + sorteio(w) * 50; continue; }
    if (o && ia.mem[o.id] && (e.k === 'dano' || e.k === 'soco')) { ia.mem[o.id].luta = w.t; if (e.alvo && ia.mem[e.alvo]) ia.mem[e.alvo].luta = w.t; }
    if (!e.vejo) { const r = 1 + e.d * 0.1; ia.sons.push({ x: e.x + (sorteio(w) - 0.5) * r * 2, y: e.y, z: e.z + (sorteio(w) - 0.5) * r * 2, t: w.t, d: e.d, f: e.k === 'explosao' || e.k === 'desabou' ? 1 : e.k === 'quebrou' ? 0.3 : 0.7 }); if (ia.sons.length > 5) ia.sons.shift(); if (e.d < 14 && !ia.virar) ia.virar = { x: e.x, z: e.z, ate: w.t + 0.6 }; }
  }
  if (mudou) ia.prox = Math.min(ia.prox, w.t);
}
export function culpar(w, l, o, n) {
  const ia = l.ia; ia.rancor[o.id] = Math.min(200, (ia.rancor[o.id] || 0) + n * ia.persona.rancor); if (ia.amigos[o.id]) delete ia.amigos[o.id]; ia.quemBateu = o.id;
}

// ---------- ameaças ---------- [{ tipo, t, x,y,z, vx,vy,vz, E, autor, area }], da mais próxima no tempo para a mais longe
export function ameacas(w, l) {
  const ia = l.ia, r = [], V = ia.vi, agora = w.t; const atraso = nivelDe(l).reacao;
  const nota = (o, k) => { let v = V[k]; if (v === undefined) { const d = Math.hypot(o.x - l.x, o.z - l.z); if (enxerga(w, l, o) === false || !(d < 9 || noCone(l, o.x, o.z)) || d > 3 && !ve(w, l, o)) return false; v = V[k] = Math.round((agora + atraso[0] + sorteio(w) * (atraso[1] - atraso[0])) * 1000) / 1000; } return agora >= v; };
  const ver = (o, k, rr, area, E) => {
    const dx = o.x - l.x, dy = o.y - l.y, dz = o.z - l.z, vx = o.vx * (o.ritmo ?? 1) - l.vx, vy = o.vy * (o.ritmo ?? 1) - (l.chao ? 0 : l.vy), vz = o.vz * (o.ritmo ?? 1) - l.vz; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > 4900) return; const g = l.chao ? -9.8 * (o.leve ?? 1) : 0;
    let t = -1, mais = 1e9; const v2 = vx * vx + vy * vy + vz * vz; if (v2 < 6) { if (area && d2 < area * area) { t = 0.3; mais = 0; } else return; }
    else for (let q = Math.min(1.5, Math.max(0.03, -(dx * vx + dy * vy + dz * vz) / v2)), i = 0; i < 2; i++) { const px = dx + vx * q, py = dy + vy * q + g * q * q / 2, pz = dz + vz * q, n = Math.hypot(px, py, pz); if (n < mais) { mais = n; t = q; } q = Math.max(0.03, q * 0.85); }
    if (t < 0 || t > 1.5 || mais > rr + (area || 0) + 0.45 + 0.55) return; if (!nota(o, k)) return; r.push({ tipo: o.tipo, id: o.id, t, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, E, autor: o.dono ?? o.autor, area: area || 0 });
  };
  for (const o of w.tiros) { if (o.dono === l.id && !(o.explode && o.idade > 0.4) || !mesmaCamada(l, o)) continue; ver(o, o.id, o.r, o.explode ? Math.min(6, Math.cbrt(o.explode / 1000)) : 0, o.explode || 0.5 * o.m * (o.vx * o.vx + o.vy * o.vy + o.vz * o.vz)); }
  for (const o of w.corpos) { if (o.parado || o.m < 12) continue; const v2 = o.vx * o.vx + o.vy * o.vy + o.vz * o.vz; if (v2 < 12 || !mesmaCamada(l, o)) continue; ver(o, o.id, (o.rb || o.r) * 0.8, 0, 0.5 * o.m * v2); }
  for (const id in ia.mem) { const m = ia.mem[id]; if (m.prep && m.visto && notado(w, m)) r.push({ tipo: 'preparo', t: Math.max(0, m.prep.ate - agora), x: m.x, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0, E: 3000, autor: id, botao: m.prep.botao, area: 0 }); }
  if (ia.n % 8 === 0) for (const k in V) if (V[k] < agora - 4) delete V[k]; return r.sort((a, b) => a.t - b.t);
}
export { ve, raio, limitar, noCone };
