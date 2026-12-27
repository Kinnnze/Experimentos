// Wonder of U (Toru): perseguir ou atacar é pedir uma desgraça. O azar é um orçamento de energia que só aparece em batidas de verdade.
/* Leis:
   Azar (0 a 3, um por perseguidor): sobe com atos (andar na direção dele, mirar atacando, acertá-lo, ver as costas do doutor) e cai parado ou indo embora. Se é ele quem se aproxima, não sobe.
   Toque: em qualquer contato do azarado com matéria, E += azar·190·(m/1 g)^0,2, e cada joule gasta azar (E/3000). Nada em volta, nada acontece.
   Trajetória: coisas soltas perto ganham 6·azar m/s² rumo a ele; blocos já rachados cedem; tiros dele mesmo voltam.
   Demora: batida com mais de 20 kg só vira ferida 0,8 s depois, e nesse tempo passa para quem ele encostar.
   CAMPOS (w.campos)
     calamidade { dono, soDe: dono, x,y,z, r: até onde a lei alcança (25 m; com a flecha dourada, 115 m), alvos: { id: { azar, viu, x,y,z } }, resto: s que a lei ainda vale depois da morte (nível 1) }
     fluxo { dono, x,y,z, r, vida, presa } (nível 1, a calamidade em área que persegue; soDe dono: os outros só veem os acidentes)
     projecao { dono, soDe: id da vítima, x,y,z, vida, r } (o doutor de costas, só para um)
   CORPOS: 'inseto' (pedra viva, 0,5 kg, pula no alvo) e qualquer corpo com `maldito` { dono, ate }: carrega o azar adiante.
   l.s: { disfarce: 'medico', paraTodos: true }: todos veem um homem, com ou sem Stand; quase ninguém sabe que é Stand.
   l.stand.d: { aparar (w.t até quando), passeio: { x,y,z, dx,dz, ate } | null, fios: [{ id, azar }] (só dele), seq }
   EVENTOS: calamidade {alvo, E, m, x,y,z, soDe dono} · acidente {alvo, x,y,z, E} (todos: baque seco, sem culpado) · tropecou {alvo} · aparou {quem, E, dx,dy,dz} · tocou {quem, corpo} · projetou {quem, para, soDe} · refletiu {quem, x,y,z → px,py,pz} · fluxo {quem, soDe} */
import { limitar, sorteio, TAU } from '../sim/base.js';
import { fato, novoId, vivos } from '../sim/mundo.js';
import { RAIO_DOURADO, naArea } from '../sim/area.js';
import { lei, mesmaCamada } from '../sim/leis.js';
import { raio, solidoEm, alturaEm, superficieEm, SUP, ve, perto } from '../sim/voxel.js';
import { MAT, M } from '../sim/materiais.js';
import * as F from '../sim/fisica.js';
import { registrar, rumo, chamar, socoDoStand, ferirAndando } from './comum.js';

const POR_AZAR = 190, GASTA = 1 / 3000, LONGE = [25, 45], CORRIDA = 9, ALCANCE_PASSEIO = 60;
const achar = (w, id) => w.lutadores.find(l => l.id === id);
const campoDe = (w, id) => w.campos.find(c => c.tipo === 'calamidade' && c.dono === id);
export function azarDe(w, id) { let m = 0; for (const c of w.campos) if (c.tipo === 'calamidade' && c.alvos[id]) m = Math.max(m, c.alvos[id].azar); return m; }
function somar(w, c, l, v) { const a = c.alvos[l.id] ||= { azar: 0, viu: w.t, x: l.x, y: l.y, z: l.z }; a.azar = limitar(a.azar + v, 0, 3); }
const extra = (azar, m) => azar * POR_AZAR * Math.pow(Math.max(0.05, m * 1000), 0.2);

// ---------- perseguir ----------
function medir(w, c, l, dt) { // l = dono
  const n1 = l.stand.nivel >= 1, lim = c.r = n1 ? RAIO_DOURADO : LONGE[0]; // quem sai do círculo deixa de alimentar o azar, e ele escorre depressa
  const alvosDele = [l]; if (l.s && l.s.fora > 0.5) alvosDele.push(l.s);
  for (const v of w.lutadores) {
    if (v === l || v.morto || v.copia?.dono === l.id) continue; let a = c.alvos[v.id], soma = 0; const d0 = Math.hypot(v.x - l.x, v.y - l.y, v.z - l.z); if (!v.ritmo) continue;
    if (d0 < lim || a) {
      if ((w.tick + (+v.id.slice(1) || 0)) % 12 === 0 && d0 < 60 && mesmaCamada(v, l) && ve(w, v, l)) (a ||= c.alvos[v.id] = { azar: 0, viu: w.t, x: v.x, y: v.y, z: v.z }).viu = w.t; // perseguir é intenção: precisa saber que ele está ali
      if (a && w.t - a.viu < (n1 ? 5 : 3)) for (const o of alvosDele) {
        const x = o.x - v.x, y = o.y - v.y, z = o.z - v.z, d = Math.hypot(x, y, z) || 1; if (d > lim) continue; const vem = Math.max(0, (v.vx * x + v.vz * z) / d) / CORRIDA, vontade = v.cmd.mx * x + v.cmd.mz * z > 0 ? 1 : 0; let s = 0.42 * Math.min(1.5, vem) * vontade; const m = v.cmd.mira, b = v.cmd.b;
        if (m) { const mx = m.x - v.x, my = m.y - v.y, mz = m.z - v.z, k = Math.hypot(mx, my, mz) || 1; if ((mx * x + my * y + mz * z) / (k * d) > 0.985) { let ataca = false; for (const q in b) if (b[q]) ataca = true; if (ataca) s += 0.3; } }
        if (o !== l && d < 25 && (Math.sin(o.giro ?? l.olhar) * x + Math.cos(o.giro ?? l.olhar) * z) / d > 0.6 && Math.abs(Math.sin(v.olhar) * x + Math.cos(v.olhar) * z) / d > 0.7) s += 0.2; // ver as costas do doutor
        soma = Math.max(soma, s);
      }
    }
    if (!a) { if (soma > 0) somar(w, c, v, soma * dt); continue; } a.x = v.x; a.y = v.y; a.z = v.z; a.azar = limitar(a.azar + (soma > 0.04 ? soma : naArea(c, v) ? -0.25 : -1) * dt * v.ritmo, 0, 3); if (a.azar <= 0 && w.t - a.viu > 4) delete c.alvos[v.id];
  }
}

// ---------- colisões ----------
// O golpe que chega ao azarado, seja o que for, bate mais forte. O próprio soco dele numa parede também é batida.
lei('contato', (w, a, b, c) => {
  if (!w.campos.length || !(c.E > 0)) return; const aparo = b.tipo === 'lutador' || b.tipo === 'stand' ? achar(w, b.dono ?? b.id) : null;
  if (aparo?.stand?.id === 'wonderofu' && aparo.stand.d.aparar > w.t && c.E <= 3000 && c.E > 20 && a.dono !== aparo.id && a.id !== aparo.id) { devolverGolpe(w, aparo, a, c); return false; }
  for (const [l, o] of [[a, b], [b, a]]) {
    if (l.tipo !== 'lutador' || l.morto || o.tipo === 'golpe' && o.dono === l.id) continue; const az = azarDe(w, l.id); if (az < 0.05) { if (o.maldito && o.maldito.ate > w.t && o.maldito.dono !== l.id && c.E > 5) amaldicoar(w, l, o.maldito.dono, 0.8, o); continue; }
    if (l === a && c.tipo !== 'choque') { if (b.tipo !== 'lutador') castigar(w, l, extra(az, 1) * 0.6, 1, c); continue; } // a mão dele contra a matéria
    if (c.tipo === 'choque' && c.vrel < 1.2) continue; const m = c.tipo === 'choque' || o.furou ? o.m : 1, mais = Math.min(extra(az, m), az / GASTA); if (c.tipo !== 'choque') { c.E += mais; gastar(w, l, mais, m); } else castigar(w, l, mais, m, c);
  }
}, 30);
function gastar(w, l, E, m, p = l) { for (const c of w.campos) if (c.tipo === 'calamidade' && c.alvos[l.id]) { c.alvos[l.id].azar = Math.max(0, c.alvos[l.id].azar - E * GASTA); fato(w, 'calamidade', { x: p.x, y: p.y, z: p.z, alvo: l.id, E, m, soDe: c.dono }); } fato(w, 'acidente', { x: p.x, y: p.y, z: p.z, alvo: l.id, E }); }
function donoDoAzar(w, l) { let m = 0, d; for (const c of w.campos) if (c.tipo === 'calamidade' && c.alvos[l.id]?.azar > m) { m = c.alvos[l.id].azar; d = c.dono; } return d; }
function castigar(w, l, E, m, p) {
  if (l.ferindo === w.tick || E < 60) return; if (w.t - (l.azarT ?? -9) < 0.22) return; l.azarT = w.t; const autor = donoDoAzar(w, l); gastar(w, l, E, m, p);
  if (m > 20) ferirAndando(w, l, { s: 0.45, v: 0.5625, E: E + 200, autor, tipo: 'calamidade' }); else (l.azares ||= []).push({ E: E + 200, autor }); // guarda para depois do choque: ferir no meio dele mudaria o par
}
function amaldicoar(w, l, dono, v, o) { const c = campoDe(w, dono); if (c) { somar(w, c, l, v); c.alvos[l.id].viu = w.t; if (o) o.maldito.ate = 0; } }
lei('dano', (w, l, d) => { // cair e bater em parede também são batidas
  if (d.proprio || !(d.E > 0) || d.tipo !== 'queda' && d.tipo !== 'batida') return; const az = azarDe(w, l.id); if (az < 0.05) return; const e = Math.min(extra(az, 60), az * 2500); d.dano += e / 100; d.autor ??= donoDoAzar(w, l); gastar(w, l, e, 60);
}, -10);
function devolverGolpe(w, l, a, c) {
  l.stand.d.aparar = 0; const q = rumo(l), v = Math.hypot(a.vx || 0, a.vy || 0, a.vz || 0); if (a.furou) { a.vx = q.x * v; a.vy = q.y * v; a.vz = q.z * v; a.dono = l.id; a.furou = []; } else if (a.m && a.tipo !== 'golpe') { const o = a.tipo === 'stand' ? achar(w, a.dono) || a : a, p = Math.sqrt(2 * c.E * o.m); F.empurrar(w, o, q.x * p, p * 0.15, q.z * p); if (o.tipo === 'lutador') o.tonto = Math.max(o.tonto, 0.45); }
  if (c.E > 1400) F.criarCorpo(w, { tipo: 'cabo', x: l.x + q.x * 0.7, y: l.y + 0.2, z: l.z + q.z * 0.7, vx: q.x * Math.sqrt(c.E / 0.4), vy: 2, vz: q.z * Math.sqrt(c.E / 0.4), r: 0.13, m: 0.4, vida: 5, autor: l.id }); // o cabo da bengala voa com metade da energia
  fato(w, 'aparou', { x: l.x + q.x * 0.7, y: l.y, z: l.z + q.z * 0.7, quem: l.id, E: c.E, dx: q.x, dy: q.y, dz: q.z });
}
// ---------- trajetória: o mundo se inclina para cima de quem persegue ----------
lei('forca', (w, e, a) => {
  if (e.tipo === 'lutador' || !w.campos.length || e.semChoque) return;
  for (const c of w.campos) if (c.tipo === 'calamidade') for (const id in c.alvos) {
    const t = c.alvos[id], k = t.azar; if (k < 0.25) continue; const x = t.x - e.x, y = t.y - e.y, z = t.z - e.z, n = Math.hypot(x, y, z) || 1; if (n > 12 || n < 0.3) continue; if (e.furou && e.dono !== id && e.dono !== undefined) continue;
    const g = 6 * k * (e.furou ? 12 : 1) * (e.maldito?.ate > w.t ? 1.6 : 1); a.x += x / n * g; a.y += y / n * g * 0.5 + (y > -1 ? 1.5 * k : 0); a.z += z / n * g; // um empurrãozinho para cima vence o atrito
  }
});
function acidentes(w, c, dt) {
  for (const id in c.alvos) {
    const t = c.alvos[id], v = achar(w, id); if (!v || v.morto) { delete c.alvos[id]; continue; } if (t.azar < 0.3 || !v.ritmo) continue; const s = Math.hypot(v.vx, v.vz);
    if (v.chao && s > 5.5 && !(v.tonto > 0) && sorteio(w) < 0.35 * (t.azar - 0.6) * dt) { v.tonto = 0.45; v.vy = 1.8; const g = v.giro3 ||= { x: 0, y: 0, z: 0 }; g.x += v.vz / v.r * 0.7; g.z -= v.vx / v.r * 0.7; const e = extra(t.azar, 60) * 0.45; fato(w, 'tropecou', { x: v.x, y: v.y - v.r, z: v.z, alvo: id }); castigar(w, v, e, 60, v); } // a pressa vira giro
    if ((w.tick + (+id.slice(1) || 0)) % 6 === 0) { // o que já estava por um fio cede: raios procuram bloquinhos rachados ou frágeis por perto
      for (let i = 0; i < 4; i++) { const a = sorteio(w) * TAU, u = sorteio(w) * 0.9, q = Math.sqrt(1 - u * u), b = raio(w, v.x, v.y + 0.3, v.z, Math.cos(a) * q, u, Math.sin(a) * q, 8); if (!b?.e) continue; const m = b.e.mat[b.i] & 15, rachado = b.e.dano ? b.e.dano[b.i] / 255 : 0; if (rachado < 0.05 && m !== M.vidro && m !== M.telha && m !== M.tecido) continue; const E = Math.min(MAT[m].aguenta, 100 * t.azar * 0.4 * (1 + rachado * 4)), n = Math.hypot(v.x - b.x, v.z - b.z) || 1; F.baterBloco(w, b.e, b.i, E, { autor: c.dono, vx: (v.x - b.x) / n * 4, vy: 1, vz: (v.z - b.z) / n * 4 }); t.azar = Math.max(0, t.azar - E * GASTA * 0.3); }
      if (t.azar > 1.2 && s > 2) for (const o of w.corpos) if (o.tipo === 'carro' && !o.motor && !o.queimado && o.parado && Math.hypot(o.x - v.x, o.z - v.z) < 11 && Math.abs(o.y - v.y) < 2 && sorteio(w) < 0.12) { o.freio = false; F.acordar(o); const n = Math.hypot(v.x - o.x, v.z - o.z) || 1; F.empurrar(w, o, (v.x - o.x) / n * o.m * 3, 0, (v.z - o.z) / n * o.m * 3); o.autor = c.dono; t.azar -= 0.15; break; } // o freio de mão solta
    }
    for (const o of v.feridas || []) if (o.tipo === 'calamidade') for (const q of w.lutadores) if (q !== v && !q.morto && q.id !== c.dono && mesmaCamada(q, v) && Math.hypot(q.x - v.x, q.y - v.y, q.z - v.z) < q.r + v.r + 0.12) { o.E *= 0.5; ferirAndando(w, q, { ...o, id: 'f' + w.proximo++ }); o.tipo = 'calamidadeDividida'; break; }
  }
}

lei('passo', (w, dt) => {
  for (const l of w.lutadores) if (l.azares) { const L = l.azares; delete l.azares; for (const q of L) { if (l.morto) break; l.ferindo = w.tick; F.ferir(w, l, { E: q.E, autor: q.autor, tipo: 'calamidade', x: l.x, y: l.y, z: l.z }); } delete l.ferindo; }
  if (!w.campos.length) return;
  for (const c of w.campos.slice()) {
    if (c.tipo === 'calamidade') {
      const l = achar(w, c.dono), vivo = l && !l.morto && l.stand?.id === 'wonderofu'; if (vivo) { c.x = l.x; c.y = l.y; c.z = l.z; medir(w, c, l, dt); c.nivel = l.stand.nivel; for (const e of w.eventos) if (e.t === 'dano' && e.alvo === l.id && e.autor && e.autor !== l.id) { const v = achar(w, e.autor); if (v) { somar(w, c, v, 0.5); c.alvos[v.id].viu = w.t; } } else if (e.t === 'morreu' && e.alvo === l.id) c.assassino = e.autor; }
      else { c.assassino ??= w.eventos.find(e => e.t === 'morreu' && e.alvo === c.dono)?.autor ?? l?.ultimo?.autor; if (!c.nivel || !l?.morto || (c.resto = (c.resto ?? 12) - dt) <= 0) { w.campos = w.campos.filter(q => q !== c); continue; } const v = c.assassino && achar(w, c.assassino); c.soDe = c.dono; for (const id in c.alvos) { const o = achar(w, id); if (o && !naArea(c, o) && (c.alvos[id].azar -= dt) <= 0) delete c.alvos[id]; } if (v && !v.morto && naArea(c, v)) { somar(w, c, v, 0.45 * dt); Object.assign(c.alvos[v.id], { x: v.x, y: v.y, z: v.z }); } } // a calamidade é lei natural: continua sem ele
      acidentes(w, c, dt);
    } else if (c.tipo === 'fluxo') {
      const l = achar(w, c.dono); if (!l || (c.vida -= dt) <= 0) { w.campos = w.campos.filter(q => q !== c); continue; } const k = campoDe(w, c.dono); if (!k) continue; let p = achar(w, c.presa); if (!p || p.morto) p = null; if (!p) for (const v of w.lutadores) if (v !== l && !v.morto && Math.hypot(v.x - c.x, v.z - c.z) < 40 && (!p || Math.hypot(v.x - c.x, v.z - c.z) < Math.hypot(p.x - c.x, p.z - c.z))) p = v;
      if (p) { c.presa = p.id; const x = p.x - c.x, z = p.z - c.z, n = Math.hypot(x, z) || 1, u = Math.min(n, 4 * dt); c.x += x / n * u; c.z += z / n * u; c.y = p.y; const fx = c.x - k.x, fz = c.z - k.z, D = Math.hypot(fx, fz), R = Math.max(0, k.r - c.r); if (D > R) { c.x = k.x + fx / D * R; c.z = k.z + fz / D * R; } } // o fluxo não passa da borda da lei
      for (const v of w.lutadores) if (v !== l && !v.morto && v.copia?.dono !== l.id && Math.hypot(v.x - c.x, v.z - c.z) < c.r && Math.abs(v.y - c.y) < 8) { somar(w, k, v, (0.1 + 0.32 * Math.min(1, Math.hypot(v.vx, v.vz) / CORRIDA)) * dt); k.alvos[v.id].viu = w.t; }
    } else if (c.tipo === 'projecao') { // anda de costas para longe da vítima; ir atrás é persegui-lo
      const l = achar(w, c.dono), v = achar(w, c.soDe); if (!l || !v || v.morto || (c.vida -= dt) <= 0) { w.campos = w.campos.filter(q => q !== c); continue; } const x = c.x - v.x, z = c.z - v.z, n = Math.hypot(x, z) || 1; c.x = limitar(c.x + x / n * 1.6 * dt, 1, w.lado - 1); c.z = limitar(c.z + z / n * 1.6 * dt, 1, w.lado - 1); c.y = alturaEm(w, c.x, c.z) + 0.5; c.giro = Math.atan2(x, z); const k = campoDe(w, c.dono); if (!k) continue; const vem = (v.vx * x + v.vz * z) / n, m = v.cmd.mira; let s = vem > 1 && v.cmd.mx * x + v.cmd.mz * z > 0 ? 0.5 * vem / CORRIDA : 0; if (m && ((m.x - v.x) * x + (m.z - v.z) * z) / ((Math.hypot(m.x - v.x, m.z - v.z) || 1) * n) > 0.98) for (const q in v.cmd.b) if (v.cmd.b[q]) { s += 0.4; break; } if ((Math.sin(v.olhar) * x + Math.cos(v.olhar) * z) / n > 0.8 && n < 25) s += 0.2; if (s) { somar(w, k, v, s * dt); k.alvos[v.id].viu = w.t; }
    }
  }
  for (const o of w.corpos) if (o.tipo === 'inseto') { // pedra viva: espera, sente o azar e pula
    const c = campoDe(w, o.dono); let p = null, m = 14; if (c) for (const id in c.alvos) { const v = achar(w, id); if (v && !v.morto && mesmaCamada(v, o)) { const n = Math.hypot(v.x - o.x, v.y - o.y, v.z - o.z) - c.alvos[id].azar * 2; if (n < m) { m = n; p = v; } } }
    if (!p) for (const v of w.lutadores) if (!v.morto && v.id !== o.dono && v.copia?.dono !== o.dono) { const n = Math.hypot(v.x - o.x, v.y - o.y, v.z - o.z); if (n < m) { m = n; p = v; } }
    if (p && (o.pula = (o.pula || 0) - dt) <= 0) { o.pula = 0.55 + sorteio(w) * 0.5; const x = p.x - o.x, z = p.z - o.z, n = Math.hypot(x, z) || 1, v = Math.min(11, 4 + n); F.acordar(o); o.vx = x / n * v; o.vz = z / n * v; o.vy = 2.5 + Math.max(0, p.y - o.y); }
  }
});
lei('visivel', (w, obs, o) => o.paraTodos ? true : undefined, -20); // um dos raros Stands que qualquer pessoa vê: parece um homem
lei('sabe', (w, l, assunto, alvo) => {
  if (assunto === 'azar') return alvo?.id !== undefined && l.id === alvo.id && l.stand?.id === 'wonderofu';
  if (assunto === 'stand' && alvo?.s?.paraTodos && alvo.id !== l.id) return (l.vida < 45 && azarDe(w, l.id) > 0.8); // só quem já apanhou muito desconfia
  if (assunto === 'autor' && (alvo?.tipo === 'calamidade' || alvo?.tipo === 'calamidadeDividida')) return false; // a vítima só vê acidentes
});

// ---------- reflexos ----------
const brilha = m => m === M.vidro || m === M.aco;
function refletor(w, p, r) { // vidro, metal ou água perto de um ponto
  if (superficieEm(w, p.x, p.z) === SUP.agua) return { x: p.x, y: alturaEm(w, p.x, p.z), z: p.z, nx: 0, ny: 1, nz: 0 }; let m = null, d = r;
  for (const o of w.corpos) if (o.tipo === 'carro') { const n = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) - 1; if (n < d) { d = n; const k = Math.hypot(p.x - o.x, p.z - o.z) || 1; m = { x: o.x, y: o.y, z: o.z, nx: (p.x - o.x) / k, ny: 0, nz: (p.z - o.z) / k, longe: (o.rb || 2) }; } }
  const y0 = Math.max(p.y, alturaEm(w, p.x, p.z) + 0.6), L = []; perto(w, p.x, p.z, r, e => { for (const [n, i] of F.blocosPerto(e, p.x - e.x, y0 - e.y, p.z - e.z, r, m => brilha(m & 15))) L.push([n, e, i]); }); L.sort((a, b) => a[0] - b[0] || a[1].id - b[1].id || a[2] - b[2]);
  for (let k = 0; k < L.length && k < 24; k++) { // o brilho mais próximo que se vê daqui
    const [, e, i] = L[k], x = e.x + (i % e.nx + 0.5) * 0.5 - p.x, y = e.y + ((i / (e.nx * e.nz) | 0) + 0.5) * 0.5 - y0, z = e.z + ((i / e.nx | 0) % e.nz + 0.5) * 0.5 - p.z, n = Math.hypot(x, y, z) || 1e-6; if (n > d + 0.5) break;
    const b = raio(w, p.x, y0, p.z, x / n, y / n, z / n, n); if (b?.e && brilha(b.e.mat[b.i] & 15) && Math.hypot(b.nx, b.nz) > 0.5) { m = b; break; }
  } return m;
}
function saida(w, l, mira) { const q = rumo(l, l, mira), max = Math.min(25, q.d + 4); let m = null, md = 1e9; let base = 0; for (let i = 0; i < 4; i++) { const b = raio(w, l.x + q.x * base, l.y + 0.2 + q.y * base, l.z + q.z * base, q.x, q.y, q.z, max - base); if (!b) { base = max; break; } base += b.d; if (!b.e || (b.e.mat[b.i] & 15) !== M.vidro || base > max - 0.8) break; base += 0.75; } // vidro não tampa a vista
   for (const k of [base - 0.8, base * 0.66, base * 0.4]) { if (k < 5) continue; const p = { x: l.x + q.x * k, y: l.y + 0.3 + q.y * k, z: l.z + q.z * k }, r = refletor(w, p, 8); if (r) { const d = Math.hypot(r.x - mira.x, r.y - mira.y, r.z - mira.z); if (d < md && Math.hypot(r.x - l.x, r.z - l.z) > 4 && Math.hypot(r.x - l.x, r.z - l.z) < 27) { md = d; m = r; } } if (m) break; } return m; }

function sequencia(w, l, h) {
  const d = l.stand.d; if (!l.cmd.b.rajada || l.tonto > 0 || l.folego < 0.03) { d.seq = 0; return; } const q = rumo(l), a = Math.min(1.6, Math.max(0.6, q.d - 0.9)); chamar(l, 'bengala', { x: l.x + q.x * (a + 0.9), y: l.y + q.y * (a + 0.9), z: l.z + q.z * (a + 0.9) }, 0.6); if (l.s) l.s.giro = l.olhar; d.passeio = null;
  l.folego = Math.max(0, l.folego - 0.16 * h); d.seq = (d.seq || 0.5) + h * 4; if (d.seq < 1) return; d.seq -= 1; d.golpes = (d.golpes || 0) + 1; socoDoStand(w, l, d.golpes % 4 === 0 ? 1900 : 1100, { alcance: 1.3, raio: 0.5, tipo: 'bengala', impulso: d.golpes % 4 === 0 ? 1.4 : 0.4 });
}

registrar({
  id: 'wonderofu', nome: 'Wonder of U', grito: 'ワンダーオブU', cor: '#c49a2a', alcance: ALCANCE_PASSEIO, forca: 1700, nivelMax: 1,
  botoes: [
    { id: 'rajada', nome: 'Bengala', icone: 'bengala', modo: 'segurar' },
    { id: 'aparar', nome: 'Aparar', icone: 'escudo', modo: 'toque', recarga: 3.5, folego: 0.06 },
    { id: 'tocar', nome: 'Tocar', icone: 'mao', modo: 'mira', recarga: 6, folego: 0.12 },
    { id: 'diretor', nome: 'Diretor', icone: 'costas', modo: 'mira', recarga: 14, folego: 0.12 },
    { id: 'reflexo', nome: 'Reflexo', icone: 'espelho', modo: 'mira', recarga: 9, folego: 0.18 },
    { id: 'lei', nome: 'Lei natural', icone: 'raio', modo: 'toque', recarga: 80, folego: 0.4, nivel: 1, preparo: 0.5 },
  ],
  iniciar(w, l) { l.stand.d = { aparar: 0, passeio: null, fios: [], seq: 0, golpes: 0 }; Object.assign(l.s, { disfarce: 'medico', paraTodos: true, quem: l.id }); w.campos = w.campos.filter(c => !(c.tipo === 'calamidade' && c.dono === l.id)); w.campos.push({ id: novoId(w, 'k'), tipo: 'calamidade', dono: l.id, quem: l.id, soDe: l.id, x: l.x, y: l.y, z: l.z, r: 0, alvos: {}, nivel: l.stand.nivel }); },
  usar(w, l, b, mira) {
    const d = l.stand.d, q = rumo(l, l, mira);
    if (b === 'aparar') { d.aparar = w.t + 0.35; chamar(l, 'proteger', { x: l.x + q.x * 1.2, y: l.y, z: l.z + q.z * 1.2 }, 0.5); return; }
    if (b === 'tocar') { let m = 2.6, o = null; for (const c of w.corpos) { if (c.tipo === 'inseto' || c.semChoque) continue; const x = c.x - l.x, y = c.y - l.y, z = c.z - l.z, n = Math.hypot(x, y, z) - (c.rb || c.r) * 0.7; if (n < m + ((x * q.x + z * q.z) > 0 ? 1.2 : 0)) { m = n; o = c; } }
      if (!o) { const x = l.x + q.x * 1.3, z = l.z + q.z * 1.3; o = F.criarCorpo(w, { tipo: 'caco', x, y: Math.max(l.y, alturaEm(w, x, z) + 0.3), z, r: 0.14, m: 3, mat: M.concreto, vida: 14, autor: l.id }); } // arranca uma pedra do chão
      o.maldito = { dono: l.id, ate: w.t + 12 }; chamar(l, 'apontar', o, 0.7); fato(w, 'tocou', { x: o.x, y: o.y, z: o.z, quem: l.id, corpo: o.id, soDe: l.id }); return; }
    if (b === 'diretor') { let v = null, m = 0.9; for (const o of vivos(w)) { if (o === l || o.copia || !mesmaCamada(o, l)) continue; const x = o.x - l.x, y = o.y - l.y, z = o.z - l.z, n = Math.hypot(x, y, z) || 1, k = (x * q.x + y * q.y + z * q.z) / n; if (n < 60 && k > m) { m = k; v = o; } } if (!v) return false; const a = v.olhar + (sorteio(w) - 0.5) * 0.8; let r = 7; const p = raio(w, v.x, v.y + 0.3, v.z, Math.sin(a), 0, Math.cos(a), r); if (p) r = Math.max(2.5, p.d - 0.4); const x = v.x + Math.sin(a) * r, z = v.z + Math.cos(a) * r; w.campos = w.campos.filter(c => !(c.tipo === 'projecao' && c.dono === l.id)); w.campos.push({ id: novoId(w, 'k'), tipo: 'projecao', dono: l.id, soDe: v.id, x, y: alturaEm(w, x, z) + 0.5, z, r: 0.5, vida: 6, giro: a }); fato(w, 'projetou', { x, y: l.y, z, quem: l.id, para: v.id, soDe: l.id }); d.passeio = null; return; }
    if (b === 'reflexo') { const r = refletor(w, { x: l.x, y: l.y + 0.2, z: l.z }, 3.2); if (!r) return false; const s = saida(w, l, mira); if (!s) return false; const f = (s.longe || 0) * 0.8 + l.r + 0.15, px = s.x + s.nx * f, pz = s.z + s.nz * f; let py = Math.max(s.y + s.ny * f, alturaEm(w, px, pz) + l.r); if (solidoEm(w, px, py, pz)) return false; fato(w, 'refletiu', { x: l.x, y: l.y, z: l.z, quem: l.id, px, py, pz }); l.x = px; l.y = py; l.z = pz; l.vx = s.nx * 2; l.vy = 0; l.vz = s.nz * 2; l.chao = false; if (l.s) { l.s.x = px; l.s.y = py; l.s.z = pz; l.s.vx = l.s.vy = l.s.vz = 0; } return; }
    if (b === 'lei') { const c = campoDe(w, l.id); let p = null, m = 0; if (c) for (const id in c.alvos) if (c.alvos[id].azar > m) { m = c.alvos[id].azar; p = id; } w.campos.push({ id: novoId(w, 'k'), tipo: 'fluxo', dono: l.id, quem: l.id, soDe: l.id, x: l.x, y: l.y, z: l.z, r: 9, vida: 9, presa: p }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + l.olhar; F.criarCorpo(w, { tipo: 'inseto', dono: l.id, autor: l.id, x: l.x + Math.sin(a) * 0.9, y: l.y + 0.3, z: l.z + Math.cos(a) * 0.9, vx: Math.sin(a) * 4, vy: 4, vz: Math.cos(a) * 4, r: 0.13, m: 0.5, vida: 14, quica: 0.4, pula: 0.6 }); } fato(w, 'fluxo', { x: l.x, y: l.y, z: l.z, quem: l.id, soDe: l.id }); }
  },
  passo(w, l, h) {
    const d = l.stand.d, c = campoDe(w, l.id), s = l.s; sequencia(w, l, h); if (w.tick % 6 === 0) d.fios = c ? Object.keys(c.alvos).filter(id => c.alvos[id].azar > 0.05).map(id => ({ id, azar: c.alvos[id].azar })) : [];
    if (l.cmd.b.rajada || d.aparar > w.t || !s) return; // o doutor passeia sozinho, sempre de costas para quem o segue, sem nunca correr
    let p = null, m = 40; if (c) for (const id in c.alvos) { const a = c.alvos[id], v = achar(w, id); if (v && w.t - a.viu < 4) { const n = Math.hypot(v.x - l.x, v.z - l.z); if (n < m) { m = n; p = v; } } }
    if (p && !d.passeio) d.passeio = { x: l.x, z: l.z, ate: 0 }; const g = d.passeio; if (!g) return; if (!p) { if ((g.ate += h) > 3) { d.passeio = null; s.alvo = null; return; } } else { g.ate = 0; const x = g.x - p.x, z = g.z - p.z, n = Math.hypot(x, z) || 1, u = n < 14 ? 1.5 * h : 0; g.x = limitar(g.x + x / n * u, 1, w.lado - 1); g.z = limitar(g.z + z / n * u, 1, w.lado - 1); s.giro = Math.atan2(x, z); }
    if (Math.hypot(g.x - l.x, g.z - l.z) > 18) { g.x = l.x; g.z = l.z; } const x = g.x - l.x, z = g.z - l.z, n = Math.hypot(x, z); if (n > 0.8) chamar(l, 'caminhar', { x: g.x + x / n * 0.9, y: alturaEm(w, g.x, g.z) + 0.55, z: g.z + z / n * 0.9 }, 0.4); else chamar(l, 'parado', null, 0.4);
  },
  acabar(w, l) { w.campos = w.campos.filter(c => c.dono !== l.id || !['projecao', 'fluxo'].includes(c.tipo) && !(c.tipo === 'calamidade' && !(l.morto && l.stand.nivel >= 1))); },
  situacao(w, l) { const d = l.stand.d, m = Math.max(0, ...d.fios.map(f => f.azar)); return [{ botao: 'rajada', progresso: m / 3, texto: m > 0.1 ? 'azar ' + m.toFixed(1) : undefined }, { botao: 'aparar', ligado: d.aparar > w.t }, { botao: 'tocar' }, { botao: 'diretor', ligado: w.campos.some(c => c.tipo === 'projecao' && c.dono === l.id) }, { botao: 'reflexo' }, { botao: 'lei', ligado: w.campos.some(c => c.tipo === 'fluxo' && c.dono === l.id) }]; },
  ia: {
    distancia: (w, l, ctx) => { const c = campoDe(w, l.id), z = ctx.alvo && c?.alvos[ctx.alvo.id]?.azar || 0; return ctx.alvo?.tonto > 0.5 && ctx.vida > 0.4 ? [1, 2] : z > 1.2 ? [7, 14] : [12, 24]; }, // ele quer ser seguido: perto o bastante para tentar, longe o bastante para correr
    avaliar(w, l, ctx) {
      const r = [], d = l.stand.d, a = ctx.alvo, pr = ctx.pronto, am = (ctx.ameacas || []).filter(q => q.t < 0.32), c = campoDe(w, l.id), az = a && c?.alvos[a.id]?.azar || 0, ini = ctx.inimigos || [];
      const golpe = am.find(q => q.E > 80 && q.E < 3000); if (pr('aparar') && (golpe || a && a.dist < 3.2 && a.visto && !(a.tonto > 0) && (a.ataca || a.preparo || a.dist < 2.3))) r.push({ botao: 'aparar', valor: golpe ? 0.93 : a.ataca || a.preparo ? 0.84 : 0.66, mira: a || golpe, motivo: 'devolver com a bengala' });
      if (pr('reflexo') && (am.some(q => q.E >= 3000) || a && (a.dist < 6 || az > 0.8 && a.dist < 14))) { // só pensa nisso com um espelho por perto e outro onde sair: fugindo, ou às costas de quem o segue
        const o = a || am[0], x = l.x - o.x, z = l.z - o.z, n = Math.hypot(x, z) || 1, aperto = am.length || a.dist < 6 && (ctx.vida < 0.75 || ini.filter(i => i.dist < 7).length > 1), m = refletor(w, { x: l.x, y: l.y + 0.2, z: l.z }, 3.2) && [0, 0.7, -0.7, 1.5, -1.5].map(g => ({ x: l.x + (x * Math.cos(g) + z * Math.sin(g)) / n * 18, y: l.y + 1, z: l.z + (z * Math.cos(g) - x * Math.sin(g)) / n * 18 })).find(p => saida(w, l, p));
        if (m) r.push({ botao: 'reflexo', valor: am.some(q => q.E >= 3000) ? 0.92 : aperto ? 0.82 : 0.6, mira: m, firme: true, motivo: 'sair pelo vidro' });
      }
      if (!a) return r;
      if (pr('diretor') && a.dist > 6 && a.dist < 55 && a.visto && az < 1.8) r.push({ botao: 'diretor', valor: 0.62 + (a.costas ? -0.1 : 0.05), mira: a, motivo: 'dar as costas para ele seguir' });
      if (pr('tocar') && a.dist > 4 && a.dist < 26) { const o = w.corpos.find(q => q.m > 2 && q.tipo !== 'inseto' && !q.maldito && Math.hypot(q.x - l.x, q.z - l.z) < 3.4 + (q.rb || 0) * 0.6), caminho = o && ((o.x - l.x) * (a.x - l.x) + (o.z - l.z) * (a.z - l.z)) > 0; r.push({ botao: 'tocar', valor: o ? caminho ? 0.68 : 0.56 : 0.4, mira: o ? { x: o.x, y: o.y, z: o.z } : a, motivo: 'azar no caminho dele' }); }
      if (pr('lei') && (a.dist < 30 && az > 0.4 || ini.length > 1 && a.dist < 35)) r.push({ botao: 'lei', valor: 0.72 + Math.min(0.2, az * 0.1), motivo: 'o fluxo já escolheu' });
      if (a.dist < 2.4 && a.visto) r.push({ botao: 'rajada', valor: a.tonto > 0 ? 0.8 : 0.52, segura: a.tonto > 0 ? 1.4 : 0.55, motivo: 'jogar no entulho' });
      return r;
    },
    // Para onde ele quer ir: ficar cercado de coisas que quebram e caem.
    passiva(w, l, ctx) { if (!ctx.alvo || ctx.dist < 6) return null; let m = 0, p = null; for (const o of w.corpos) if (o.tipo === 'carro' || o.tipo === 'prop') { const n = Math.hypot(o.x - l.x, o.z - l.z); if (n < 22 && n > 3) { const v = Math.min(3, o.m / 300) / (1 + n * 0.08); if (v > m) { m = v; p = { x: o.x, y: o.y, z: o.z }; } } } return p; },
    combos: [
      { nome: 'Siga o doutor', valor: 0.76, quando: (w, l, x) => !!x.alvo && x.ve && x.pronto('diretor') && x.pronto('tocar') && x.alvo.dist > 7 && x.alvo.dist < 24, aborta: (w, l, x) => !x.alvo || x.alvo.dist < 3, passos: [{ botao: 'tocar', mira: (w, l, x) => x.alvo, andar: 'longe' }, { botao: 'diretor', mira: (w, l, x) => x.alvo, andar: 'longe' }, { andar: 'longe', ate: (w, l, x) => (campoDe(w, l.id)?.alvos[x.alvo.id]?.azar || 0) > 1.4, max: 4 }] },
      { nome: 'Deixar vir', valor: 0.7, quando: (w, l, x) => !!x.alvo && x.alvo.dist < 5 && x.alvo.dist > 2 && x.pronto('aparar') && l.folego > 0.3, aborta: (w, l, x) => !x.alvo, passos: [{ andar: 'parado', ate: (w, l, x) => x.alvo.dist < 2.5 || x.ameacas.some(q => q.t < 0.3), max: 1.1 }, { botao: 'aparar', mira: (w, l, x) => x.alvo, andar: 'parado' }, { botao: 'rajada', segura: 1.1, mira: (w, l, x) => x.alvo, andar: 'perto' }, { botao: 'reflexo', mira: (w, l, x) => ({ x: l.x + (l.x - x.alvo.x) * 5, y: l.y + 1, z: l.z + (l.z - x.alvo.z) * 5 }), andar: 'longe' }] },
      { nome: 'Lei natural', valor: 0.84, nivel: 1, quando: (w, l, x) => !!x.alvo && l.stand.nivel >= 1 && x.pronto('lei') && x.alvo.dist > 5 && x.alvo.dist < 28, aborta: (w, l, x) => !x.alvo, passos: [{ botao: 'lei', andar: 'longe' }, { botao: 'diretor', mira: (w, l, x) => x.alvo, andar: 'longe' }, { andar: 'longe', ate: (w, l, x) => x.alvo.tonto > 0 || x.alvo.dist < 4, max: 5 }] },
    ],
  },
});

