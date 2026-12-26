// O que fazer agora: objetivo, alvo, distância, lado, cobertura e rota.
import { TAU, sorteio, limitar, dist, distXZ, RAIO } from '../sim/base.js';
import { alturaEm } from '../sim/voxel.js';
import { fato } from '../sim/mundo.js';
import { moduloDe } from '../stands/comum.js';
import { acaoDoItem, foraDaZona, pontosDeItem, ETAPAS } from '../sim/partida.js';
import { nivelDe, pesosDe } from './parametros.js';
import { notado, avista, ve, angulo } from './percepcao.js';
import { ver, distanciaDe, distanciaDoOutro } from './habilidade.js';
import { desviar, abrirMalha, seguirMalha, pelaCidade, podeReto, grafoDe, pesDe, piso, corposPerto, QUEDA } from './caminho.js';

const forca = (vida, stand, nivel, arma, folego = 0.7) => vida / 100 * (stand ? 1 + 0.35 * nivel : arma ? 0.55 : 0.38) * (0.65 + 0.35 * folego);
export function vantagem(w, l, a) {
  if (!a) return 1; const P = pesosDe(l), eu = forca(l.vida, l.stand, l.stand?.nivel || 0, l.arma, l.folego), ele = forca(a.vida, a.stand || l.ia.sei[a.id]?.vulto, a.nivel, a.arma); let v = eu / (eu + ele + 1e-6);
  let recarrega = false; for (const k in a.recarga) if (a.recarga[k] > 1.5) recarrega = true; if (recarrega) v += P.punir * 0.5; if (a.tonto > 0 || a.costas) v += 0.1; let outros = 0; for (const id in l.ia.mem) if (id !== a.id && l.ia.mem[id].visto && !(l.ia.amigos[id] > w.t) && Math.hypot(l.ia.mem[id].x - l.x, l.ia.mem[id].z - l.z) < 25) outros++;
  return v - outros * 0.06;
}
export function escolherAlvo(w, l) {
  const ia = l.ia, p = ia.persona; let m = null, mv = 0;
  for (const id in ia.mem) {
    if (ia.amigos[id] > w.t || ia.larga?.[id] > w.t) continue; const a = ver(w, l, id); if (!a || a.idade > 14) continue;
    let v = 1.15 / (1 + a.dist / 16) + (a.visto ? 0.28 : 0) - a.idade * 0.05 + (1 - a.vida / 100) * 0.3 + (a.tonto > 0 ? 0.18 : 0) + Math.min(0.4, (ia.rancor[id] || 0) / 90) + (a.luta ? p.astucia * 0.2 : 0) + (ia.alvo === id ? 0.24 : 0) + (ia.quemBateu === id && w.t - (ia.ferido ?? -99) < 4 ? 0.35 : 0) - Math.max(0, a.y - l.y - 3) * 0.05;
    if (p.honra > 0.8 && !(ia.rancor[id] > 0) && !a.stand && !ia.sei[id]?.vulto && l.stand) v -= 0.35; if (v > mv) { mv = v; m = a; }
  }
  return m;
}

// ---------- objetivo ----------
const tempoAte = (l, d) => d / 7;
function zonaPede(w, l) { // [urgência 0..1.4, destino]
  const Z = w.zona; if (Z.fase === undefined) return [0, null]; const alvo = Z.alvo || Z, d = Math.hypot(l.x - alvo.x, l.z - alvo.z) - alvo.r * 0.88, fora = foraDaZona(w, l); if (d <= 0 && fora < 0) return [0, null];
  const ate = Z.fecha ? Z.falta * 0.5 : Z.falta + (ETAPAS[Z.fase]?.[1] || 0) * 0.4, folga = ate - tempoAte(l, Math.max(0, d)) * 1.35; const u = fora > -1 ? 1.4 : folga < 0 ? 1.25 : folga < 14 ? 0.8 : 0.1 + 0.3 * (1 - Math.min(1, folga / 90)); if (u <= 0) return [0, null];
  const ia = l.ia; if (!ia.zp || ia.zp.f !== Z.fase) { const a = sorteio(w) * TAU, r = Math.sqrt(sorteio(w)) * 0.7; ia.zp = { f: Z.fase, x: Math.sin(a) * r, z: Math.cos(a) * r }; }
  return [u, { x: limitar(alvo.x + ia.zp.x * alvo.r, 4, w.lado - 4), z: limitar(alvo.z + ia.zp.z * alvo.r, 4, w.lado - 4) }];
}
const dentro = (w, x, z, m = 0.92) => { const Z = w.zona, A = Z.fecha && Z.alvo ? Z.alvo : Z; return Z.fase === undefined || Math.hypot(x - A.x, z - A.z) < A.r * m; };
function vagar(w, l) { // lugares onde costuma haver item, dentro da área; sem mapa, um ponto qualquer
  const ia = l.ia, pts = w.itensPts ||= pontosDeItem(w), n = pts.length; let m = null, mv = -1e9; const alvo = w.zona.alvo || w.zona;
  for (let i = 0; i < 14; i++) { let p; if (n) p = pts[Math.floor(sorteio(w) * n)]; else { const a = sorteio(w) * TAU, d = 15 + sorteio(w) * 45; p = { x: l.x + Math.sin(a) * d, z: l.z + Math.cos(a) * d }; p.y = alturaEm(w, limitar(p.x, 0, w.lado), limitar(p.z, 0, w.lado)) + RAIO; }
    if (p.x < 4 || p.z < 4 || p.x > w.lado - 4 || p.z > w.lado - 4 || !dentro(w, p.x, p.z)) continue; const d = distXZ(p, l), v = -Math.abs(d - 45) * 0.02 - Math.hypot(p.x - alvo.x, p.z - alvo.z) / Math.max(30, alvo.r) * (w.partida.restam > 10 ? 0.15 : w.partida.restam > 3 ? 0.6 : 2.5) - Math.abs(p.y - l.y) * (0.05 - ia.persona.ousa * 0.03) - (ia.fui || []).filter(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 22).length * 0.8; if (v > mv) { mv = v; m = p; } }
  return m ? { x: m.x, y: m.y, z: m.z } : null;
}
export function objetivo(w, l, a, ameacas, ctx) {
  const ia = l.ia, p = ia.persona, P = pesosDe(l), L = [], vant = a ? vantagem(w, l, a) : 1, ferido = w.t - (ia.ferido ?? -99), vida = l.vida / l.vidaMax, S = moduloDe(l); ia.vant = vant; const põe = (k, v, o = {}) => L.push({ k, v: v + (ia.obj?.k === k && (ia.obj.id ?? null) === (o.id ?? null) ? 0.12 : 0), ...o });
  const [u, zp] = zonaPede(w, l); if (zp) põe('zona', u, { p: zp, corre: u > 0.7 });
  if (a) {
    const fugindo = ia.obj?.k === 'fugir', lim = (fugindo ? P.volta : P.recuo) - (p.cora - 0.5) * 0.22; const podeFinal = a.vida < 20 && a.dist < 8 && a.visto;
    const naFrente = a.dist < 5 && a.visto && !l.stand; if (vant < lim && (vida < 0.62 || !l.stand && (a.stand || ia.sei[a.id]?.vulto)) && !podeFinal && a.idade < 7 && (w.partida.restam > 2 || vida < 0.4) && !(a.dist < 2.2 && a.vida < l.vida)) põe('fugir', 1.02 + (lim - vant), { id: a.id, corre: true });
    const cedo = limitar((w.partida.restam - 3) / 12, 0, 1), calma = ferido < 5 || (ia.rancor[a.id] || 0) > 15 ? 0 : cedo * (1.3 - p.agro); // no começo poucos procuram briga: primeiro se armar
    const raio = l.stand ? 46 - 20 * calma : 14, chama = l.stand ? 0.52 + p.agro * 0.22 : naFrente ? 0.5 : 0.18; if (a.dist < raio && a.idade < 5) põe('luta', chama + (ferido < 4 ? 0.3 : 0) - 0.5 * calma * Math.min(1, a.dist / 14) + (a.visto ? 0.1 : 0) - a.dist / 220 + (vant - 0.5) * 0.5 + (w.partida.restam <= 3 ? 0.4 : 0), { id: a.id });
    else if (l.stand) põe('cacar', 0.28 - 0.26 * calma + p.agro * 0.25 + (a.luta ? p.astucia * 0.2 : 0) + (vant - 0.5) * 0.3 - a.idade * 0.02 + (w.partida.restam <= 4 ? 0.35 : 0), { id: a.id, p: { x: a.x, y: a.y, z: a.z }, corre: a.dist > 40 });
  }
  for (const i of ia.itens) {
    const acao = acaoDoItem(w, l, { ...i, dados: { arma: i.arma } }); if (!acao || ia.naoDa?.[i.id] > w.t || !dentro(w, i.x, i.z, 1.05)) continue; const d = Math.hypot(i.x - l.x, i.z - l.z) + Math.abs(i.y - l.y) * 2.5; let v = 0;
    if (acao === 'despertar') v = 1.0 - d / 170; else if (acao === 'melhorar') v = 0.86 + p.cobica * 0.15 - d / 330; else if (acao === 'curar') v = (1 - vida) * 1.15 - d / 110; else if (acao === 'trocar') v = ia.descontente ? 0.34 - d / 120 : 0; else if (acao === 'juntar') v = 0.3 - d / 80; else if (acao === 'pegar') v = (l.stand ? 0.26 : 0.55) + p.cobica * 0.12 - d / 80;
    if (v > 0.05) põe('item', v, { id: i.id, p: i, acao, corre: acao === 'despertar' || acao === 'melhorar' });
  }
  const som = ia.sons.filter(s => w.t - s.t < 7 && s.f > 0.5).sort((x, y) => x.d - y.d)[0]; if (som && l.stand && vida > 0.45 && dentro(w, som.x, som.z)) põe('investigar', (w.partida.restam > 12 ? 0.08 : 0.2) + p.agro * 0.2 + p.astucia * 0.14 - som.d / 260 + (w.partida.restam <= 6 ? 0.25 : 0), { p: som });
  const q = S?.ia?.passiva?.(w, l, ctx); if (q) põe('lugar', q.valor ?? (a ? 0.4 : 0.6), { p: q, corre: true });
  if (l.stand && p.paciente > 0.55 && !a && ia.sons.length && w.t > (ia.espreitou ?? -99) + 40) põe('espreitar', 0.24 + p.paciente * 0.2, { ate: w.t + 9 });
  if (vida < 0.55 && ferido > 3 && (!a || a.idade > 3)) põe('descansar', 0.62 - vida * 0.5, {}); põe('vagar', l.stand ? 0.2 : 0.42, {});
  let m = L[0]; for (const o of L) if (o.v > m.v) m = o; const velho = ia.obj;
  if (velho && velho.k === m.k && (velho.id ?? null) === (m.id ?? null)) { Object.assign(velho, m, { ate: velho.ate ?? m.ate, p: m.p || velho.p }); if (velho.ate && w.t > velho.ate) { if (velho.k === 'espreitar') ia.espreitou = w.t; ia.obj = null; } } else { ia.obj = m; ia.obj.desde = w.t; if (m.k !== 'luta' || velho?.k !== 'cacar') ia.rota = null; }
  return ia.obj || (ia.obj = { k: 'vagar', v: 0.1, desde: w.t });
}

// ---------- rota ----------
const p3 = (r, k) => r.p[Math.min(r.i, r.p.length / 3 - 1) * 3 + k];
function novaRota(w, l, D, p) { if (!p.chegou && distXZ(l, D) < 30) l.ia.semSaida = (l.ia.semSaida || 0) + 1; else l.ia.semSaida = 0; const r = l.ia.rota = { p: Array.from(p, v => Math.round(v * 100) / 100), i: 0, para: { x: D.x, y: D.y, z: D.z }, t: w.t, ids: null }; if (p.chegou) r.p.push(D.x, D.y, D.z); return r; }
/* A busca de perto leva alguns instantes: `ia.busca` (dado puro) guarda { s: até onde foi, D: destino, de: de onde saiu, resto: caminho pela cidade que vem depois, v: última vez que alguém quis }.
   As de todos os bots dividem a cota de casas do instante (w.iaCota.n). */
function procurar(w, l, a, limite, raio, D, p) {
  l.ia.busca = { s: abrirMalha(l, a, limite, raio), D: { x: D.x, y: D.y, z: D.z }, de: { x: l.x, z: l.z }, resto: p ? Array.from(p) : null, chegou: !!p?.chegou, no: p?.ids?.[0], v: w.t }; seguirBusca(w, l, 40);
}
export function seguirBusca(w, l, minimo = 0) {
  const ia = l.ia, B = ia.busca, n = Math.max(minimo, w.iaCota.n); if (n <= 0) return; const antes = B.s.limite, q = seguirMalha(w, B.s, n); w.iaCota.n -= antes - B.s.limite; if (q === undefined) return;
  ia.busca = null; let p = q;
  if (B.resto && !q?.chegou && Math.hypot(q ? q[q.length - 3] - B.resto[0] : 9, q ? q[q.length - 1] - B.resto[2] : 9) > 1.2) { ia.maus = [...(ia.maus || []).filter(m => m[1] > w.t), [B.no, w.t + 20]].slice(-8); if ((ia.semSaida = (ia.semSaida || 0) + 1) > 6) ia.semT = w.t + 1.2; return; } // o começo da rota está do outro lado de uma parede: na próxima, sai por outro ponto
  if (B.resto) { p = (q || []).concat(B.resto); p.chegou = B.chegou; } if (!p) return; const r = novaRota(w, l, B.D, p); if (!minimo) ia.passo = { x: r.p[0], y: r.p[1], z: r.p[2] };
}
export function irPara(w, l, D) { // escreve ia.passo = próximo ponto a pisar
  const ia = l.ia; if (D.y === undefined) D = { x: D.x, y: alturaEm(w, D.x, D.z) + RAIO, z: D.z }; const d = distXZ(l, D); if (d < 13 && Math.abs(D.y - l.y) < 6 && podeReto(w, l, D, 13)) { ia.passo = { x: D.x, y: D.y, z: D.z }; ia.rota = null; return true; }
  let r = ia.rota; if (r && (Math.hypot(r.para.x - D.x, r.para.z - D.z) > Math.max(3, d * 0.2) || Math.abs(r.para.y - D.y) > 3 || w.t - r.t > 14 || r.i * 3 >= r.p.length && (w.t - r.t > 1.2))) r = null;
  if (r && Math.hypot(p3(r, 0) - l.x, p3(r, 2) - l.z) < 0.7 && Math.abs(p3(r, 1) - l.y) > 1.5) { r = null; ia.perdido = w.t + 4; } // embaixo ou em cima do ponto: a rota não serve daqui
  // empurrado para longe da rota (golpe, tempo apagado): se o próximo ponto só dá voltando para trás, a rota já não vale
  if (r && ia.mv && Math.abs(ia.mv.a || 0) > 1.7) { if ((ia.torto = (ia.torto || 0) + 1) > 3) { r = null; ia.torto = 0; } } else ia.torto = 0;
  if (!r) {
    const B = ia.busca; if (B && Math.hypot(B.D.x - D.x, B.D.z - D.z) <= Math.max(3, d * 0.2) && Math.abs(B.D.y - D.y) <= 3 && distXZ(l, B.de) < 4) { B.v = w.t; ia.passo ||= { x: D.x, y: D.y, z: D.z }; return false; } ia.busca = null; // ainda procurando
    const G = grafoDe(w); let p = null; if (G && (d > 20 || Math.abs(D.y - l.y) > 2.5 || ia.travou % 2 || ia.semSaida % 2) && w.iaCota.g > 0) { w.iaCota.g--; p = pelaCidade(w, l, D, ia.ruins, 3000, ia.maus?.filter(m => m[1] > w.t).map(m => m[0])); if (p && p.solto && distXZ(l, { x: p[0], z: p[2] }) > 1.2) { if (w.t < ia.semT) { ia.passo = { x: D.x, y: D.y, z: D.z }; return false; } /* cercado: não procura toda hora */ if (w.iaCota.m <= 0) return false; /* outro bot está usando a busca: tenta já já, sem ir reto na parede */ w.iaCota.m--; const perdido = ia.perdido > w.t; procurar(w, l, { x: p[0], y: p[1], z: p[2] }, perdido ? 1100 : 600, perdido ? 24 : 16, D, p); r = ia.rota; } else if (p) r = novaRota(w, l, D, p); }
    if (!p && w.iaCota.m > 0 && (!G || d < 24)) { w.iaCota.m--; procurar(w, l, D, G ? 700 : 900, G ? 22 : 30, D, null); r = ia.busca || ia.rota?.t !== w.t ? null : ia.rota; p = r; }
    if (ia.busca || !r) { if (!ia.rota) ia.passo = { x: D.x, y: D.y, z: D.z }; return false; }
  }
  const p = r.p, n = p.length / 3, em = i => ({ x: p[i * 3], y: p[i * 3 + 1], z: p[i * 3 + 2] }); while (r.i < n - 1 && Math.hypot(p[r.i * 3] - l.x, p[r.i * 3 + 2] - l.z) < 0.85 && Math.abs(p[r.i * 3 + 1] - l.y) < 1.7) r.i++;
  // atalho só no mesmo andar: numa escada, cortar a quina joga a pessoa no lance de baixo
  const plano = (a, b) => Math.abs(p[a * 3 + 1] - p[b * 3 + 1]) < 0.8;
  for (let k = Math.min(n - 1, r.i + 2); k > r.i; k--) { let ok = Math.abs(p[k * 3 + 1] - l.y) < 0.8; for (let q = r.i; ok && q < k; q++) ok = plano(q, q + 1); if (ok && podeReto(w, l, em(k), 12)) { r.i = k; break; } }
  if (r.i >= n - 1 && Math.hypot(p[n * 3 - 3] - l.x, p[n * 3 - 1] - l.z) < 0.85) { r.i = n; ia.passo = { x: D.x, y: D.y, z: D.z }; return true; } const i = Math.min(r.i, n - 1), q = ia.passo = em(i); if (i > 0 && !plano(i - 1, i)) q.de = em(i - 1); return true;
}
// Num lance de escada, o alvo é um ponto logo adiante sobre a linha dele, e não a ponta: assim o corpo não escorrega para o lance vizinho.
export function rumoDoPasso(l, q) {
  if (!q.de) return q; const dx = q.x - q.de.x, dz = q.z - q.de.z, L = Math.hypot(dx, dz); if (L < 1.5) return q; const t = ((l.x - q.de.x) * dx + (l.z - q.de.z) * dz) / L, fora = Math.abs((l.x - q.de.x) * dz - (l.z - q.de.z) * dx) / L;
  const a = limitar(t + (fora > 0.45 ? 0.35 : 1.6), 0, L) / L; return { x: q.de.x + dx * a, y: q.y, z: q.de.z + dz * a };
}
// Lugar para sumir da vista de `a`: perto, fora da linha e longe dele.
function cobertura(w, l, a) {
  let m = null, mv = -1e9; const base = Math.atan2(l.x - a.x, l.z - a.z); for (const g of [0, 0.7, -0.7, 1.3, -1.3]) for (const r of [6, 13]) {
    const x = l.x + Math.sin(base + g) * r, z = l.z + Math.cos(base + g) * r; if (x < 3 || z < 3 || x > w.lado - 3 || z > w.lado - 3) continue; const f = piso(w, x, pesDe(l), z, 1); if (f !== f) continue; const q = { x, y: f + RAIO, z };
    const v = (ve(w, a, q) ? 0 : 1.2) - Math.abs(g) * 0.15 - r * 0.02 + (dentro(w, x, z) ? 0 : -1.5) + Math.hypot(x - a.x, z - a.z) * 0.02; if (v > mv) { mv = v; m = q; }
  } return mv > 0.7 ? m : null;
}
export function fugirDe(w, l, a) {
  const ia = l.ia; if (!ia.abrigo || w.t > ia.abrigo.ate || distXZ(l, ia.abrigo) < 1.2) {
    let q = cobertura(w, l, a), cob = !!q; if (!q) { const Z = w.zona.alvo || w.zona, g = Math.atan2(l.x - a.x, l.z - a.z); q = { x: l.x + Math.sin(g) * 30, z: l.z + Math.cos(g) * 30 }; if (!dentro(w, q.x, q.z)) { const s = sorteio(w) < 0.5 ? 1.4 : -1.4; q = { x: l.x + Math.sin(g + s) * 25, z: l.z + Math.cos(g + s) * 25 }; if (!dentro(w, q.x, q.z)) q = { x: Z.x, z: Z.z }; } q.x = limitar(q.x, 4, w.lado - 4); q.z = limitar(q.z, 4, w.lado - 4); }
    ia.abrigo = { ...q, ate: w.t + (cob ? 3 : 5) };
  } irPara(w, l, ia.abrigo);
}

// ---------- mover na luta ----------
export function moverNaLuta(w, l, ctx) {
  const ia = l.ia, a = ctx.alvo, P = pesosDe(l), N = nivelDe(l), dx = a.x - l.x, dz = a.z - l.z, d = Math.hypot(dx, dz) || 1, fr = Math.atan2(dx, dz); let [mi, ma] = distanciaDe(w, l, ctx);
  // o que já doeu ou funcionou nesta luta muda a distância
  const s = ia.sei[a.id]; if (s && N.leitura > 0.5) { const t = s.dor[0] + s.dor[1] + s.dor[2]; if (t > 25 && ma > 3) { const pior = s.dor[0] > s.dor[1] ? 0 : 1; if (s.dor[pior] > t * 0.6 && s.dor[pior] > s.fiz[pior] * 1.3) { if (pior === 0) mi = Math.max(mi, Math.min(ma, 5)); else ma = Math.max(mi + 1, Math.min(ma, 5)); } } }
  const forte = Object.values(a.recarga).some(t => t > 1.2), aberto = a.tonto > 0 || a.preparo && a.preparoT > 0.25 && a.dist < 8 || a.costas || forte && N.leitura > 0.5, [oi, oa] = distanciaDoOutro(a.stand);
  if (aberto) { ma = Math.max(mi + 0.3, mi + (ma - mi) * (1 - P.colar)); } // hora de encurtar
  if (w.t > (ia.ladoT ?? 0)) { ia.lado = sorteio(w) < 0.62 ? -(ia.lado || 1) : ia.lado || 1; const atira = N.leitura > 0.4 && (a.arma || distanciaDoOutro(a.stand)[1] > 6) && a.dist > 4; ia.ladoT = w.t + P.troca * (0.5 + sorteio(w)) * (atira ? 0.5 : 1); } // contra quem atira, mudar de lado mais vezes
  let ang, forcaR = 0; const an = ia.andar && w.t < ia.andar.ate ? ia.andar.k : null, lado = ia.lado || 1;
  if (an && typeof an === 'object') { ang = Math.atan2(an.x - l.x, an.z - l.z); if (Math.hypot(an.x - l.x, an.z - l.z) < 0.5) return { parado: true }; }
  else if (an === 'parado') return { parado: true }; else if (an === 'perto') ang = d < 0.95 ? fr + 1.4 * lado : fr; else if (an === 'longe' || an === 'tras') ang = fr + Math.PI + 0.25 * lado; else if (an === 'lado') ang = fr + 1.45 * lado; else if (an === 'costas') { const o = a.olhar, x = a.x - Math.sin(o) * 1.3, z = a.z - Math.cos(o) * 1.3; ang = Math.atan2(x - l.x, z - l.z); if (Math.hypot(x - l.x, z - l.z) < 0.6) return { parado: true }; }
  else if (ia.ap && ia.ap.modo === 'segurar' && ma < 2.4 && (!ia.ap.mira || ia.ap.mira.id === a.id) && a.dist < 5) { if (d < 0.95) return { parado: true }; ang = fr; } // batendo: ir junto com o alvo
  else if (a.preparo && !aberto && N.leitura > 0.6 && d < oa + 5 && a.preparoT < 0.6) ang = fr + Math.PI - 0.5 * lado;
  else if (d > ma) { const longe = Math.min(1, (d - ma) / 8), naMiraDele = a.stand && oa > ma + 3 && !aberto; ang = fr + lado * (longe * 0.35 + (naMiraDele ? 0.6 : 0.1)) * P.lateral; forcaR = 1; }
  else if (d < mi) ang = fr + Math.PI + 0.45 * lado; else ang = fr + lado * (Math.PI / 2 - (d - (mi + ma) / 2) / Math.max(0.6, ma - mi) * 0.9);
  // preferências que mudam a direção sem mandar sozinhas: um vetor somado e a distância preferida do outro. Dado puro: vai nas fotos.
  let gx = 0, gz = 0; if (a.parede < 5 && ma < 4) { gx += P.parede * 0.3 * dx / d; gz += P.parede * 0.3 * dz / d; }
  for (const o of ctx.inimigos) if (o.id !== a.id && o.dist < 14) { const q = Math.hypot(o.x - l.x, o.z - l.z) || 1; gx -= 0.35 * (o.x - l.x) / q; gz -= 0.35 * (o.z - l.z) / q; }
  for (const m of ctx.ameacas) if (m.area && m.t < 1) { const q = Math.hypot(m.x - l.x, m.z - l.z) || 1; gx -= 0.9 * (m.x - l.x) / q; gz -= 0.9 * (m.z - l.z) / q; }
  const resp = a.stand && !aberto && (oa < mi || oi > ma) ? [a.x, a.z, oi, oa, P.respeito * 0.5] : null, nota = { gx, gz, resp };
  return { ang, nota, corre: N.leitura > 0.4 || d > ma + 1.5 || d < mi, forcaR };
}
export const notaDe = (w, l, n) => (x, z) => { // quanto vale andar para (x, z)
  let v = x * n.gx + z * n.gz; const X = l.x + x * 2.5, Z = l.z + z * 2.5; if (!dentro(w, X, Z, 1)) v -= 1.2; if (n.resp) { const [ax, az, oi, oa, p] = n.resp, nd = Math.hypot(ax - X, az - Z); if (nd > oi && nd < oa) v -= p; } return v;
};
// Escapar do que vem: sai pelo lado mais curto da linha, ou pula. Devolve true quando há esquiva a fazer.
export function esquivar(w, l, ameacas) {
  const ia = l.ia, N = nivelDe(l); if (ia.esq && w.t < ia.esq.ate) return true; for (const m of ameacas) {
    if (m.tipo === 'preparo' || m.E < 230 && !m.area || m.t < 0.04 || m.t > (m.area ? 1.3 : 0.75)) continue; if ((ia.jaEsq ||= {})[m.id] !== undefined) continue; ia.jaEsq[m.id] = w.t; if (sorteio(w) > N.esquiva) continue;
    const v = Math.hypot(m.vx, m.vz), ex = l.x - m.x, ez = l.z - m.z; let x, z; if (v < 2 || m.area > 2) { const q = Math.hypot(ex, ez) || 1; x = ex / q; z = ez / q; } else { const c = (m.vx * ez - m.vz * ex) >= 0 ? 1 : -1; x = m.vz / v * -c; z = m.vx / v * c; x = -x; z = -z; const lado = x * ex + z * ez; if (lado < 0) { x = -x; z = -z; } }
    let g = Math.atan2(x, z); const r = desviar(w, l, g, 1.8); if (r.livre < 0.8) { g += Math.PI; const q = desviar(w, l, g, 1.8); if (q.livre > r.livre) Object.assign(r, q); }
    ia.esq = { x: r.x, z: r.z, ate: w.t + Math.min(0.55, m.t + 0.12), pulo: l.chao && (m.y < l.y + 0.1 || r.livre < 1 || m.area > 2) && m.t < 0.6 }; return true;
  }
  if (ia.jaEsq && ia.n % 16 === 0) for (const k in ia.jaEsq) if (w.t - ia.jaEsq[k] > 4) delete ia.jaEsq[k]; return false;
}

// ---------- decidir para onde ir ----------
export function planejar(w, l, ctx) {
  const ia = l.ia, o = ia.obj, a = ctx.alvo; ia.quer = null; ia.corre = !!o.corre; ia.parado = false;
  if (o.k === 'luta' && a) {
    if (a.visto || a.idade < 0.5 && a.dist < 6) { const q = moverNaLuta(w, l, ctx); ia.rota = null; if (q.parado) ia.parado = true; else { ia.quer = q; ia.corre = q.corre; } if (Math.abs(a.y - l.y) > 2.6 && a.dist > distanciaDe(w, l, ctx)[1]) { ia.quer = null; irPara(w, l, a); } }
    else { const [, ma] = distanciaDe(w, l, ctx); if (ia.persona.paciente > 0.7 && a.idade > 1.5 && a.idade < 4 && ma < 4) ia.parado = true; else { irPara(w, l, a); ia.corre = a.dist > 6; } } // atrás da parede: ir até a última posição
    if (a.idade > 4.5 || !a.visto && a.dist < 2) { ia.mem[a.id].t -= 3; } return;
  }
  if (o.k === 'fugir' && a) return fugirDe(w, l, a);
  if (o.k === 'espreitar') { ia.parado = true; return; } if (o.k === 'descansar') { const q = a || ia.sons[ia.sons.length - 1]; if (q && !ia.abrigado) { fugirDe(w, l, { x: q.x, y: q.y ?? l.y, z: q.z }); if (w.t - o.desde > 4) ia.abrigado = true; } else ia.parado = true; return; } ia.abrigado = false;
  if (o.k === 'vagar') { if (!o.p || distXZ(l, o.p) < 2 && Math.abs(l.y - o.p.y) < 2 || w.t - o.desde > 40) { if (o.p) { (ia.fui ||= []).push([Math.round(o.p.x), Math.round(o.p.z)]); if (ia.fui.length > 6) ia.fui.shift(); } o.p = vagar(w, l); o.desde = w.t; ia.rota = null; } if (!o.p) { ia.parado = true; return; } ia.corre = !l.stand || sorteio(w) < 0.7; }
  if (o.k === 'investigar' && distXZ(l, o.p) < 6 || o.k === 'cacar' && a && a.dist < 3 && !a.visto) { ia.sons = ia.sons.filter(s => s !== o.p); if (a && o.k === 'cacar') ia.mem[a.id].t -= 8; ia.obj = null; return; }
  if (o.k === 'item') { const i = o.p; if (distXZ(l, i) < 1.5 && Math.abs(l.y - i.y) < 1.6) { if (w.t - (ia.pegando ?? 0) > 2) ia.pegando = w.t; ia.pegar = w.t + 0.12; if (w.t - ia.pegando > 1.2) (ia.naoDa ||= {})[i.id] = w.t + 25; } }
  // aproveitar briga alheia: espera por perto até um dos dois enfraquecer
  if (o.k === 'cacar' && a?.luta && a.vida > 45 && ia.persona.astucia > 0.6 && a.dist < 26 && a.dist > 12 && nivelDe(l).leitura > 0.4) { ia.parado = true; return; }
  if (o.p) irPara(w, l, o.p); else ia.parado = true;
}

// ---------- trégua ----------
export function tregua(w, l) {
  const ia = l.ia, p = ia.persona; if (w.partida.restam <= 4 || !w.partida.ativa) { ia.amigos = {}; return; }
  for (const id in ia.amigos) if (ia.amigos[id] < w.t) delete ia.amigos[id]; else { const a = ver(w, l, id); if (a && p.honra < 0.25 && a.visto && a.dist < 9 && (a.vida < 45 || a.costas && sorteio(w) < 0.03)) { delete ia.amigos[id]; ia.rancor[id] = 1; } }
  if (p.leal < 0.7 || p.agro > 0.62 || Object.keys(ia.amigos).length) return;
  for (const id in ia.mem) { const a = ver(w, l, id); if (!a || !a.visto || a.dist > 28 || a.dist < 5 || ia.rancor[id] > 0 || (ia.acenei ||= {})[id]) continue; ia.acenei[id] = 1; if (sorteio(w) < 0.3) { ia.amigos[id] = w.t + 35 + sorteio(w) * 45; fato(w, 'gesto', { x: l.x, y: l.y, z: l.z, quem: l.id, para: id, gesto: 'aceno' }); return; } }
}
export { angulo, avista, notado, dist, corposPerto, QUEDA };
