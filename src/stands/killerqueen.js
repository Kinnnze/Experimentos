// Killer Queen: qualquer coisa tocada vira bomba, uma por vez. Mão esquerda: Sheer Heart Attack. Flecha dourada: Bites the Dust.
/* Estado para a tela, o som e a IA:
   l.stand.d: { marca: { tipo: 'lutador'|'corpo'|'item'|'bloco'|'chao', id | est, i, x, y, z, Q }, gesto (s até o clique do polegar), sheer: id, poeira: { host, desde, perto, voltas, fatos, x, z, r } }: o círculo de Bites the Dust anda com a hospedeira. Só a dona sabe: sabe(w, l, 'marca').
   corpo { tipo: 'moeda' }, { tipo: 'sheer', sheer: true, dono, deStand, alvo, calor }, { tipo: 'bolha', dono, deStand }
   Quando ela morde, só o que está no círculo volta para a hora em que a bomba foi plantada; w.t não volta.
   w.ancoras[id] = { foto, host, voltas, inicio, fatos: [{ quem, em: s depois do começo }] } (fora das fotos). `inicio`: w.t em que a bomba foi plantada ou em que o círculo voltou a esse instante. Fato do destino com tipo 'explode' cumpre a explosão na hora marcada.
   Eventos: marcou {quem, soDe}, polegar {quem}, detonou {quem, x, y, z}, vaporizou {alvo, autor}, sheer {quem}, sheerMira {corpo, alvo}, sheerVoltou {quem}, bolha {quem},
   plantou {quem, host, soDe}, poeira {quem, host, alvo, s, x, y, z, r, pessoas} (já com o círculo no instante da âncora), destino {alvo} */
import { limitar, dist } from '../sim/base.js';
import { fato, novoId, vivos, fotografar, pedirVolta } from '../sim/mundo.js';
import { criarArea } from '../sim/area.js';
import { alturaEm, raio, solidoEm, ve, posFora } from '../sim/voxel.js';
import * as F from '../sim/fisica.js';
import { registrar, lei, chamar, estocada, rajada, rumo, lutador, mirado, ameaca, pronto } from './comum.js';
import { destinar } from './kingcrimson.js';

const ID = 'killerqueen', OBJETO = 240000, AR = 170000, TANQUE = 200000, PRAZO = 25, VOLTAS = 2, DESCANSO = 45, CHANCE = 10; // na obra volta cerca de 1 h; aqui, só até a hora em que a bomba foi plantada, para ninguém perder a partida
const ondeMarca = (w, m) => { if (!m) return null; if (m.tipo === 'lutador') { const a = lutador(w, m.id); return a && !a.morto ? a : null; } if (m.tipo === 'corpo') return w.corpos.find(c => c.id === m.id) || null; if (m.tipo === 'item') return w.itens.find(i => i.id === m.id) || null; if (m.tipo === 'bloco') { const e = w.est.get(m.est); return e && e.mat[m.i] ? m : null; } return m; };
lei('sabe', (w, l, assunto, alvo) => assunto === 'marca' ? !!l.stand && l.stand.id === ID && (!alvo || l.stand.d.marca?.id === alvo.id) : undefined);

// ---------- bomba primária ----------
function marcar(w, l, mira) {
  const d = l.stand.d, m = rumo(l, l, mira), frente = (o, f = 0.35) => { const D = dist(o, l) || 1; return ((o.x - l.x) * m.x + (o.y - l.y) * m.y + (o.z - l.z) * m.z) / D > f; };
  const pega = marca => { d.marca = { ...marca, em: w.t }; fato(w, 'marcou', { x: marca.x ?? l.x, y: marca.y ?? l.y, z: marca.z ?? l.z, quem: l.id, soDe: l.id, tipo: marca.tipo }); return true; };
  // gente: a mão precisa segurar. Dois toques seguidos, ou um em quem não reage
  const a = mirado(w, l, 2.9, 1); if (a) { const r = estocada(w, l, 360, { alcance: 2.6, tipo: 'toque', impulso: 0.15, blocos: false }), q = r?.alvos.find(k => k.id === a.id); if (q && q.E > 90) { const v = d.toque; if (a.tonto > 0 || a.vazio > 0 || a.ritmo === 0 || v && v.id === a.id && w.t - v.t < 1.6) { d.toque = null; return pega({ tipo: 'lutador', id: a.id, Q: 60000 }); } d.toque = { id: a.id, t: w.t }; } return true; }
  let o = null, D = 2.9; for (const i of w.itens) if (dist(i, l) < D && frente(i, 0)) { D = dist(i, l); o = { tipo: 'item', id: i.id, x: i.x, y: i.y, z: i.z, Q: OBJETO }; } if (o) return pega(o);
  for (const c of w.corpos) { if (c.dono && c.tipo !== 'pedaco') continue; const e = dist(c, l) - (c.rb || c.r); if (e < 1.6 && e < D && frente(c)) { D = e; o = { tipo: 'corpo', id: c.id, x: c.x, y: c.y, z: c.z, Q: OBJETO }; } } if (o) return pega(o);
  const b = raio(w, l.x, l.y + 0.2, l.z, m.x, m.y, m.z, 2.8); if (b) return pega(b.e ? { tipo: 'bloco', est: b.e.id, i: b.i, x: b.x + b.nx * 0.15, y: b.y + b.ny * 0.15, z: b.z + b.nz * 0.15, Q: OBJETO } : { tipo: 'chao', x: b.x, y: b.y + 0.15, z: b.z, Q: OBJETO });
  const v = limitar(m.d * 1.1 + 4, 7, 19), c = F.criarCorpo(w, { tipo: 'moeda', dono: l.id, autor: l.id, x: l.x + m.x * 0.6, y: l.y + 0.2, z: l.z + m.z * 0.6, vx: m.x * v, vy: m.y * v + 9.8 * m.d / v / 2, vz: m.z * v, r: 0.07, m: 0.012, quica: 0.35, vida: 60 }); return pega({ tipo: 'corpo', id: c.id, x: c.x, y: c.y, z: c.z, Q: OBJETO });
}
function detonar(w, l) {
  const d = l.stand.d, m = d.marca, o = ondeMarca(w, m); d.marca = null; if (!o) return; const x = o.x, y = o.y, z = o.z; fato(w, 'detonou', { x, y, z, quem: l.id });
  if (m.tipo === 'lutador') vaporizar(w, o, l.id, 'bomba'); else if (m.tipo === 'corpo') { if (o.tipo === 'carro') o.casco = (o.casco || 0) + 1e6; else if (!o.est && o.tipo !== 'prop' || o.m < 80) F.tirarCorpo(w, o); } else if (m.tipo === 'item') w.itens = w.itens.filter(i => i !== o);
  F.explodir(w, x, y, z, m.Q, { autor: l.id, tipo: 'bomba', stand: true });
}
function vaporizar(w, a, autor, tipo) { F.ferir(w, a, { E: 36000, autor, tipo, x: a.x, y: a.y, z: a.z }); if (a.morto) fato(w, 'vaporizou', { x: a.x, y: a.y, z: a.z, alvo: a.id, autor }); } // acoplada ao corpo, toda a energia entra
// Quem pega a coisa marcada detona sozinho.
lei('passo', (w, dt) => { for (const e of w.eventos.slice()) if (e.t === 'pegou') for (const l of w.lutadores) { const m = l.stand?.id === ID && l.stand.d.marca; if (m && m.tipo === 'item' && m.id === e.item && e.quem !== l.id) { const a = lutador(w, e.quem); l.stand.d.marca = null; if (a) { fato(w, 'detonou', { x: a.x, y: a.y, z: a.z, quem: l.id }); vaporizar(w, a, l.id, 'bomba'); F.explodir(w, a.x, a.y, a.z, 60000, { autor: l.id, tipo: 'bomba', stand: true }); } } } for (const c of w.corpos.slice()) { if (c.tipo === 'sheer') tanque(w, c, dt * c.ritmo); else if (c.tipo === 'bolha') bolha(w, c, dt * c.ritmo); } }, 15);

// ---------- Sheer Heart Attack ----------
const recente = (w, o, s) => o.ultimo && w.t - o.ultimo.t < s;
function calorDe(w, c) { // cada coisa quente chama; a distância apaga o chamado
  let m = 0, r = null; const ver = (o, q) => { const k = q * Math.exp(-dist(o, c) / 28); if (k > m) { m = k; r = o; } };
  for (const l of vivos(w)) if (l.id !== c.dono && (l.camada || 0) === (c.camada || 0)) ver(l, 1 + Math.min(0.5, Math.hypot(l.vx, l.vz) * 0.05 * (l.ritmo || 0)) + (l.cmd.b.rajada ? 0.35 : 0) + (recente(w, l, 2) ? 0.1 : 0));
  for (const o of w.corpos) if (o.tipo === 'bicho') ver(o, 1.55); else if (o.tipo === 'carro') { if (o.motor) ver(o, 1.35); else if (o.pavio > 0 || o.queimado && w.t - (o.crat || o.nasceu || 0) < 60) ver(o, 1.7); } for (const k of w.campos) if (k.fogo || k.quente) ver(k, k.quente || 1.8); return r;
}
function tanque(w, c, h) {
  const l = lutador(w, c.dono); if (!l || l.morto || l.stand?.id !== ID || c.fim) { F.tirarCorpo(w, c); return; } if (!(h > 0)) return; c.espera -= h; c.parado = false; c.sono = 0;
  if (w.tick % 10 === 0) { const q = calorDe(w, c); if ((q?.id ?? null) !== c.alvo) { c.alvo = q?.id ?? null; if (q) fato(w, 'sheerMira', { x: c.x, y: c.y, z: c.z, corpo: c.id, alvo: q.id, dono: c.dono, deStand: true }); } } const a = c.alvo && (lutador(w, c.alvo) || w.corpos.find(o => o.id === c.alvo) || w.campos.find(o => o.id === c.alvo)); if (!a || a.morto) { c.alvo = null; return; }
  const dx = a.x - c.x, dz = a.z - c.z, D = Math.hypot(dx, dz) || 1, chao = c.y - c.r < alturaEm(w, c.x, c.z) + 0.08 || c.toque || solidoEm(w, c.x, c.y - c.r - 0.1, c.z); c.giro = Math.atan2(dx, dz);
  const k = Math.min(1, (chao ? 8 : 1.5) * h), v = 9.5; c.vx += (dx / D * v - c.vx) * k; c.vz += (dz / D * v - c.vz) * k; if (Math.hypot(c.vx, c.vz) < 2.5 || Math.hypot(c.x - (c.ax ?? 1e9), c.z - (c.az ?? 1e9)) < 0.02) c.preso = (c.preso || 0) + h; else c.preso = 0; c.ax = c.x; c.az = c.z;
  if ((c.preso > 0.25 || a.y - c.y > 1 && D < 4) && c.vy < 5) { const f = raio(w, c.x, c.y, c.z, dx / D, 0, dz / D, 0.8); if (f?.e || chao) c.vy = 5.5; if (c.preso > 1.4 && f?.e && c.espera <= 0) { c.preso = 0; estourar(w, c, 120000); return; } } // sobe pela parede; se não dá, abre caminho
  if (c.espera <= 0 && dist(a, c) < c.r + (a.rb ? a.rb * 0.8 : a.r || 0.5) + 0.35) { estourar(w, c, TANQUE * (l.stand.nivel ? 1.6 : 1)); if (a.tipo === 'lutador' && a.morto) recolher(w, l, c); }
}
function estourar(w, c, E) { c.espera = 1.6; const v = [c.vx, c.vy, c.vz]; F.explodir(w, c.x, c.y, c.z, E, { autor: c.dono, tipo: 'sheer', stand: true, fonte: { tipo: 'explosao', dono: c.dono, de: c.id, x: c.x, y: c.y, z: c.z, vx: 0, vy: 0, vz: 0, r: 0.3, m: 1, camada: c.camada } }); c.vx = v[0] * 0.2; c.vy = 2; c.vz = v[2] * 0.2; }
function recolher(w, l, c) { fato(w, 'sheerVoltou', { x: c.x, y: c.y, z: c.z, quem: l.id }); F.tirarCorpo(w, c); if (l.stand?.id === ID) { l.stand.d.sheer = null; l.stand.rec.sheer = 14; } }
lei('contato', (w, a, b, c) => { // quase nada o fere, mas pancada forte chega na mão esquerda da dona
  const s = a?.sheer ? a : b?.sheer ? b : null; if (!s) return true; const o = s === a ? b : a; if (!o || o.de === s.id) return false; if (o.dono === s.dono && o.tipo === 'explosao') return true; if (c.E > 2500 && o.id !== s.dono && o.dono !== s.dono) { const l = lutador(w, s.dono); if (l && !l.morto && !(s.doi > w.t)) { s.doi = w.t + 0.4; F.ferir(w, l, { E: c.E * (l.stand.nivel ? 0.06 : 0.12), autor: o.tipo === 'lutador' ? o.id : o.dono, tipo: 'mao', x: l.x, y: l.y, z: l.z }); } } return true;
}, 30);

// ---------- bolha de ar ----------
function bolha(w, c, h) {
  const l = lutador(w, c.dono); if (!l || l.morto || l.stand?.id !== ID) { F.tirarCorpo(w, c); return; } if (!(h > 0) || c.fim) return; c.parado = false; c.sono = 0; const m = l.cmd.b.bolha && l.cmd.mira || c.rumo; if (l.cmd.b.bolha && l.cmd.mira) c.rumo = { x: m.x, y: m.y, z: m.z };
  const dx = m.x - c.x, dy = m.y - c.y, dz = m.z - c.z, D = Math.hypot(dx, dy, dz) || 1; if (D > 1.2) { const k = Math.min(1, 2.2 * h), v = 14; c.vx += (dx / D * v - c.vx) * k; c.vy += (dy / D * v - c.vy) * k; c.vz += (dz / D * v - c.vz) * k; } else c.chegou = (c.chegou || 0) + h;
  let bate = c.toque || c.chegou > 2; for (const a of vivos(w)) if (a.id !== l.id && dist(a, c) < c.r + a.r + 0.12 && F.podeTocar(w, c, a, { E: 1000 })) bate = true;
  if (bate && w.t - c.nasceu > 0.12 && l.stand.d.marca?.id === c.id) detonar(w, l);
}

// ---------- Bites the Dust ----------
const poeiraDe = (w, l) => l.stand?.id === ID && l.stand.d.poeira && w.ancoras?.[l.id] ? l.stand.d.poeira : null;
const circulo = (w, l, h) => { const p = posFora(w, h); return criarArea({ x: p.x, z: p.z, stand: l.stand }); };
function plantar(w, l) {
  const a = mirado(w, l, 3.4, 1.3); if (!a) return false; const d = l.stand.d; if (d.sheer) { const c = w.corpos.find(q => q.id === d.sheer); if (c) recolher(w, l, c); } d.marca = null; d.poeira = { host: a.id, desde: w.t, perto: null, ...circulo(w, l, a) }; if (l.s) { l.s.chamado = 0; l.s.fora = 0; }
  l.antes = { ...l.antes, poeira: true }; if (!w.simulando) (w.ancoras ||= {})[l.id] = { host: a.id, voltas: 0, inicio: w.t, fatos: [], foto: fotografar(w) }; fato(w, 'plantou', { x: a.x, y: a.y, z: a.z, quem: l.id, host: a.id, soDe: l.id }); return true;
}
function desfazer(w, l) { if (l.stand?.d) { l.stand.d.poeira = null; l.stand.rec.poeira = DESCANSO; } if (w.ancoras) delete w.ancoras[l.id]; if (w.tempo.destino) w.tempo.destino = w.tempo.destino.filter(f => !(f.tipo === 'explode' && f.por === l.id)); }
function morder(w, l, a) { // a miniatura entra no olho de quem descobriu; o que foi explodido vira destino
  const A = w.ancoras?.[l.id], host = l.stand.d.poeira?.host; if (!A || a.morto) return; vaporizar(w, a, l.id, 'poeira'); F.explodir(w, a.x, a.y + 0.2, a.z, 40000, { autor: l.id, tipo: 'poeira' }); if (!a.morto) return;
  A.fatos.push({ quem: a.id, por: l.id, em: Math.max(w.t - A.inicio, CHANCE), x: a.x, y: a.y, z: a.z, tipo: 'explode', visto: 'poeira' + l.id }); if (++A.voltas > VOLTAS || w.simulando) { if (!w.simulando) desfazer(w, l); else w.fimDoSonho = true; return; }
  const s = w.t - A.inicio, id = l.id, aid = a.id, B = A, area = circulo(w, l, lutador(w, host) || a); pedirVolta(w, { foto: A.foto, area, lembra: o => o.id === host, depois: (q, v) => {
    q.ancoras[id] = B; B.inicio = q.t; q.tempo.destino = (q.tempo.destino || []).filter(f => !(f.tipo === 'explode' && f.por === id)); for (const { em, ...f } of B.fatos) destinar(q, { ...f, t: q.t + em });
    const e = lutador(q, id); if (e?.stand) { e.stand.d.poeira ||= { host, perto: null }; Object.assign(e.stand.d.poeira, area, { desde: q.t, perto: null, morde: null }); e.stand.d.poeira.voltas = B.voltas; e.stand.d.poeira.fatos = B.fatos.map(f => ({ quem: f.quem, t: q.t + f.em })); e.stand.rec.poeira = 3; } fato(q, 'poeira', { ...area, y: e?.y ?? 0, quem: id, host, alvo: aid, s, pessoas: v.pessoas });
  } });
}
lei('dano', (w, l, d) => { // protege a hospedeira de tudo, até de quem a escolheu
  if (!w.ancoras || !(d.dano > 0) || d.tipo === 'zona') return; for (const k in w.ancoras) if (w.ancoras[k].host === l.id) { const dona = lutador(w, k); if (!poeiraDe(w, dona || {})) continue; d.dano = 0; const a = d.autor && d.autor !== k && d.autor !== l.id && lutador(w, d.autor); if (a) dona.stand.d.poeira.morde = a.id; return; }
}, 95);
lei('passo', (w, dt) => {
  for (const f of w.tempo.destino || []) if (f.tipo === 'explode' && Math.abs(f.t - w.t) < 0.009) { const a = lutador(w, f.quem), l = lutador(w, f.por); if (a && !a.morto && !a.foraDoTempo && a.ritmo !== 0 && l && !l.morto && poeiraDe(w, l)) { vaporizar(w, a, l.id, 'poeira'); F.explodir(w, a.x, a.y + 0.2, a.z, 40000, { autor: l.id, tipo: 'poeira' }); fato(w, 'destino', { x: a.x, y: a.y, z: a.z, alvo: a.id }); } }
  if (!w.ancoras) return;
  for (const k in w.ancoras) {
    const l = lutador(w, k); if (!l || l.morto || !l.stand?.d.poeira) { if (!w.simulando) delete w.ancoras[k]; continue; } const p = l.stand.d.poeira, h = lutador(w, p.host); if (!h || h.morto || w.t - p.desde > PRAZO) { if (!w.simulando) desfazer(w, l); continue; } Object.assign(p, circulo(w, l, h)); if (h.ritmo === 0) continue;
    if (p.morde) { const a = lutador(w, p.morde); p.morde = null; if (a && !a.morto) { morder(w, l, a); if (w.volta) return; } }
    let perto = null; for (const a of vivos(w)) if (a.id !== k && a.id !== p.host && dist(a, h) < 2.2 && ve(w, a, h)) { perto = a; break; } if (!perto) p.perto = null; else if (p.perto?.id !== perto.id) p.perto = { id: perto.id, t: 0 }; else if ((p.perto.t += dt) > 1.4) { p.perto = null; morder(w, l, perto); if (w.volta) return; }
  }
}, 25);

registrar({
  id: ID, nome: 'Killer Queen', nomeDe: l => l.stand?.d.poeira ? 'Bites the Dust' : 'Killer Queen', grito: 'しばっ', cor: '#EFE1ED', alcance: 2.6, forca: 3800,
  botoes: [
    { id: 'rajada', nome: 'Soco', icone: 'soco', modo: 'segurar' },
    { id: 'bomba', nome: 'Bomba', icone: 'bomba', modo: 'toque', recarga: 0.3 }, // com marca, o mesmo botão é o detonador
    { id: 'sheer', nome: 'Sheer Heart', icone: 'tanque', modo: 'toque', recarga: 1 },
    { id: 'bolha', nome: 'Bolha', icone: 'bolha', modo: 'segurar', recarga: 2.6, folego: 0.1 },
    { id: 'guarda', nome: 'Guarda', icone: 'escudo', modo: 'segurar' },
    { id: 'poeira', nome: 'Bites the Dust', icone: 'relogio', modo: 'toque', recarga: 90, nivel: 1 },
  ],
  impedido(w, l, b) { const d = l.stand.d; if (d.poeira && b !== 'poeira') return true; return b === 'bolha' && !!d.marca || b === 'bomba' && d.gesto > 0; },
  usar(w, l, b, mira) {
    const d = l.stand.d;
    if (b === 'bomba') { if (d.marca) { d.gesto = 0.15; chamar(l, 'polegar', null, 0.6); fato(w, 'polegar', { x: l.x, y: l.y, z: l.z, quem: l.id }); return; } return marcar(w, l, mira); }
    if (b === 'sheer') { const c = d.sheer && w.corpos.find(q => q.id === d.sheer); if (c) { if (dist(c, l) > 10) return false; recolher(w, l, c); return false; } const m = rumo(l, l, mira), n = F.criarCorpo(w, { tipo: 'sheer', sheer: true, dono: l.id, autor: l.id, deStand: true, x: l.x + m.x * 0.9, y: l.y + 0.1, z: l.z + m.z * 0.9, vx: m.x * 6, vy: 2, vz: m.z * 6, r: 0.3, m: 60, quica: 0.1, alvo: null, espera: 0.6, vida: l.stand.nivel ? 60 : 35 }); if (l.camada !== undefined) n.camada = l.camada; d.sheer = n.id; fato(w, 'sheer', { x: n.x, y: n.y, z: n.z, quem: l.id, corpo: n.id }); fato(w, 'grito', { x: n.x, y: n.y, z: n.z, quem: l.id, txt: 'コッチヲ見ロッ' }); return; }
    if (b === 'bolha') { const o = l.s && l.s.fora > 0.4 ? l.s : l, m = rumo(l, o, mira), c = F.criarCorpo(w, { tipo: 'bolha', dono: l.id, autor: l.id, deStand: true, x: o.x + m.x * 0.9, y: o.y + 0.1 + m.y * 0.9, z: o.z + m.z * 0.9, vx: m.x * 12, vy: m.y * 12, vz: m.z * 12, r: 0.34, m: 0.4, leve: 0, quica: 0.4, vida: 7, rumo: { x: mira.x, y: mira.y, z: mira.z } }); if (l.camada !== undefined) c.camada = l.camada; d.marca = { tipo: 'corpo', id: c.id, x: c.x, y: c.y, z: c.z, Q: AR * (l.stand.nivel ? 1.5 : 1), em: w.t }; chamar(l, 'golpe', mira, 0.6); fato(w, 'bolha', { x: c.x, y: c.y, z: c.z, quem: l.id, corpo: c.id, deStand: true }); return; }
    if (b === 'poeira') { if (d.poeira) desfazer(w, l); else plantar(w, l); return false; }
  },
  passo(w, l, h) {
    const d = l.stand.d; if (d.poeira) { if (!w.ancoras?.[l.id] && !w.simulando) d.poeira = null; if (l.s) l.s.chamado = 0; return; }
    if (d.marca && !ondeMarca(w, d.marca)) d.marca = null; if (d.sheer && !w.corpos.some(c => c.id === d.sheer)) { d.sheer = null; l.stand.rec.sheer = Math.max(l.stand.rec.sheer || 0, l.stand.nivel ? 7 : 14); }
    if (d.gesto > 0) { if (l.tonto > 0) d.gesto = 0; else if ((d.gesto -= h) <= 0) { d.gesto = 0; detonar(w, l); if (l.morto) return; } } // sem o gesto, não há detonação
    if (l.cmd.b.guarda && l.folego > 0.03) { l.folego -= h * 0.14; chamar(l, 'proteger', l.cmd.mira || null, 0.25); return; } const k = d.sheer ? 0.6 : 1; rajada(w, l, h, { E: (l.stand.nivel ? 1900 : 1200) * (d.sheer ? 0.85 : 1), cadencia: 9 * k }); // sem a mão esquerda, meia rajada
  },
  acabar(w, l) { const d = l.stand.d, c = d.sheer && w.corpos.find(q => q.id === d.sheer); if (c) F.tirarCorpo(w, c); if (!w.simulando) desfazer(w, l); },
  situacao(w, l) { const d = l.stand.d, m = ondeMarca(w, d.marca), A = d.poeira && w.t - d.poeira.desde; return [{ botao: 'bomba', ligado: !!m, texto: m ? 'detonar' : '' }, { botao: 'sheer', ligado: !!d.sheer, texto: d.sheer ? 'recolher' : '' }, { botao: 'poeira', ligado: !!d.poeira, progresso: d.poeira ? 1 - A / PRAZO : undefined, texto: d.poeira ? 'recolher' : '', bloqueado: !d.poeira && !mirado(w, l, 3.4, 1.3) }]; },
  ia: {
    distancia: (w, l, ctx) => l.stand.d.poeira ? [12, 26] : ctx.alvo?.tonto > 0.3 && ctx.alvo.dist < 8 ? [1.1, 2.4] : [5, 14],
    avaliar(w, l, ctx) {
      const r = [], a = ctx.alvo, D = ctx.dist ?? 99, d = l.stand.d, p = ameaca(ctx, 0.5), m = ondeMarca(w, d.marca); if (d.poeira) { const h = lutador(w, d.poeira.host); r.push({ botao: null, valor: 0, mover: 'longe' }); if (h && dist(h, l) < 6 && w.t - d.poeira.desde > 18) r.push({ botao: 'poeira', valor: 0.4 }); return r; }
      if (m && !(d.gesto > 0)) { // detonar por visão: alguém junto da marca e a dona longe o bastante
        const eu = d.marca.tipo === 'lutador' ? dist(m, l) : dist(m, l), alcance = d.marca.tipo === 'lutador' ? 9 : 1.35; let v = 0; if (d.marca.tipo === 'lutador') v = eu > 1.7 || l.vida > 55 ? 0.99 : 0.7; else for (const o of ctx.perto || (a ? [a] : [])) if (dist(o, m) < alcance + 0.4 && eu > 2.8) v = Math.max(v, 0.97); else if (dist(o, m) < alcance + 1 && eu > 3 && o.vida < 35) v = Math.max(v, 0.85); if (v) r.push({ botao: 'bomba', valor: v, motivo: 'polegar' }); else if (w.t - (d.marca.em || 0) > 14 && eu > 4) r.push({ botao: 'bomba', valor: 0.55, motivo: 'liberar a marca' });
      }
      if (p && p.chegaEm < 0.45 && l.folego > 0.15) r.push({ botao: 'guarda', valor: limitar(0.55 + p.E / 7000, 0, 0.9), segura: p.chegaEm + 0.25, mira: p.origem, motivo: 'defender' });
      if (l.stand.nivel && a && D < 3.2 && ctx.vis && pronto(l, 'poeira') && (l.vida < 60 || (ctx.perto?.length || 0) > 2)) r.push({ botao: 'poeira', valor: 0.93, mira: a, motivo: 'morder o pó', mover: 'longe' });
      if (!a) { if (!d.marca) { const i = w.itens.find(i => i.tipo !== 'cura' && dist(i, l) < 2.6); if (i) r.push({ botao: 'bomba', valor: 0.3, mira: i, motivo: 'armadilha' }); } return r; }
      if (!d.sheer && pronto(l, 'sheer') && D < 32 && D > 3.5) r.push({ botao: 'sheer', valor: 0.8 - (l.vida < 30 ? -0.1 : 0), mira: a, motivo: 'pressionar de longe' }); if (!ctx.vis) return r;
      if (!d.marca) {
        if (D < 2.9) r.push({ botao: 'bomba', valor: a.tonto > 0 || a.ritmo === 0 || d.toque?.id === a.id ? 0.96 : 0.74, mira: a, mover: 'perto' }); else if (D < 24 && l.folego > 0.2) r.push({ botao: 'bolha', valor: 0.66, mira: a, segura: Math.min(1.6, D / 12) }); if (D > 4 && D < 16) r.push({ botao: 'bomba', valor: 0.5, mira: { x: a.x + a.vx * 0.5, y: a.y - 0.3, z: a.z + a.vz * 0.5 }, motivo: 'moeda no caminho' });
      }
      if (D < 3) r.push({ botao: 'rajada', valor: 0.64, mira: a, segura: 0.6 }); return r;
    },
    combos: [
      { nome: 'toque fatal', quando: (w, l, c) => c.vis && c.dist < 2.8 && !l.stand.d.marca && !l.stand.d.poeira ? 0.8 : 0, passos: [{ botao: 'rajada', segura: 0.5, mover: 'perto', mira: (w, l, c) => c.alvo }, { botao: 'bomba', espera: 0.05, mira: (w, l, c) => c.alvo, mover: 'perto' }, { botao: 'bomba', espera: 0.36, mira: (w, l, c) => c.alvo, mover: 'perto', se: (w, l, c) => c.dist < 3.2 || l.stand.d.marca?.tipo === 'lutador' }, { botao: 'bomba', espera: 0.4, mover: 'longe', se: (w, l) => l.stand.d.marca?.tipo === 'lutador' }] },
      { nome: 'entre o tanque e a moeda', quando: (w, l, c) => c.vis && c.dist > 5 && c.dist < 18 && !l.stand.d.marca && !l.stand.d.sheer && !l.stand.d.poeira && pronto(l, 'sheer') ? 0.83 : 0, passos: [{ botao: 'sheer', mira: (w, l, c) => c.alvo }, { botao: 'bomba', espera: 0.35, mira: (w, l, c) => { const x = c.alvo.x - l.x, z = c.alvo.z - l.z, n = Math.hypot(x, z) || 1; return { x: c.alvo.x + x / n * 2.5, y: c.alvo.y - 0.3, z: c.alvo.z + z / n * 2.5 }; } }, { botao: 'bomba', espera: 1.3, se: (w, l, c) => { const m = ondeMarca(w, l.stand.d.marca); return !!m && dist(m, c.alvo) < 2 && dist(m, l) > 3; } }] },
    ],
  },
});
