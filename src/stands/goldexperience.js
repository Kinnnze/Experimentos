// Gold Experience: dá vida ao que toca. Com a flecha dourada, Requiem: a ação de quem ataca volta ao zero.
/* Estado para a tela, o som e a IA:
   corpo { tipo: 'bicho', especie: 'mosca'|'cobra'|'sapo'|'escorpiao', dono, alvo, reflete }: golpe nele volta para quem bateu
   campo { tipo: 'broto', dono, est, x, y, z, etapa, alto }: árvore nascendo (a construção `est`, tipo 'arvore', ganha bloquinhos de baixo para cima)
   l.mente = { resta, total }: soco de vida; a mente corre, o corpo não acompanha (só a vítima vê em câmera lenta)
   l.raizes = { resta, x, y, z, por }: raízes ou uma cobra seguram os pés ali; os braços seguem livres e uma pancada forte arrebenta
   l.zero = { t, dur, poses: [x,y,z,olhar, ...], por }: a pessoa refaz o próprio caminho de trás para a frente
   l.percebeApagado: vive o tempo apagado. l.stand.rec.zero: segundos até o retorno a zero voltar a valer
   Eventos: vida {quem, especie|'arvore', de}, reflexo {alvo, autor, E}, consciencia {quem, alvo}, curou {alvo, n}, zero {quem, alvo, dur}, zerado {alvo}, prendeu {quem, alvo, de: 'arvore'|'cobra'} */
import { limitar, dist, sorteio, clonar } from '../sim/base.js';
import { fato, novoId, vivos } from '../sim/mundo.js';
import { alturaEm, perto, solidoEm, raio, criarEstrutura, mexerBloco, ind } from '../sim/voxel.js';
import { bloco } from '../sim/materiais.js';
import * as F from '../sim/fisica.js';
import * as FQ from '../sim/fisicaQuebra.js';
import { registrar, lei, chamar, estocada, rajada, rumo, lutador, mirado, ameaca, preparando, pronto, antecipar } from './comum.js';

const ID = 'goldexperience', requiem = l => l?.stand?.id === ID && l.stand.nivel >= 1;
// ---------- bichos ----------
const BICHO = { mosca: { r: 0.13, leve: 0, v: 9, E: 260, m: 0.3 }, cobra: { r: 0.2, leve: 1, v: 8, E: 620, m: 4 }, sapo: { r: 0.32, leve: 1, v: 7, E: 520, m: 9 }, escorpiao: { r: 0.16, leve: 1, v: 6, E: 900, m: 1.5 } };
function nascer(w, l, especie, x, y, z, m, alvo, de = null) {
  const meus = w.corpos.filter(c => c.tipo === 'bicho' && c.dono === l.id); if (meus.length >= 5) F.tirarCorpo(w, meus[0]); const B = BICHO[especie];
  const c = F.criarCorpo(w, { tipo: 'bicho', especie, dono: l.id, autor: l.id, reflete: true, x, y: Math.max(y, alturaEm(w, x, z) + B.r), z, vy: 3, r: B.r, m: limitar(m, 0.2, 40), leve: B.leve, vida: 24, quica: 0.1, alvo, pica: 0.6, pulo: 0.3, giro: l.olhar }); if (l.camada !== undefined) c.camada = l.camada;
  fato(w, 'vida', { x, y, z, quem: l.id, especie, de }); return c;
}
function darVida(w, l, mira) {
  const o = l.s && l.s.fora > 0.4 ? l.s : l, m = rumo(l, o, mira); chamar(l, 'plantar', { x: l.x + m.x * 2, y: l.y - 0.2, z: l.z + m.z * 2 }, 0.8);
  let k = -1, d = 3.4; w.tiros.forEach((t, i) => { const q = dist(t, l); if (t.dono !== l.id && !t.deStand && q < d) { d = q; k = i; } }); // um tiro no ar também é matéria; o que nasce volta para quem o soltou
  if (k >= 0) { const t = w.tiros[k]; w.tiros.splice(k, 1); nascer(w, l, 'mosca', t.x, t.y, t.z, 0.3, t.dono, t.tipo); return; }
  let c = null, D = 3.2; for (const q of w.corpos) { if (q.dono || q.m > 160 || q.deStand || q.seguradoPor) continue; const e = Math.min(dist(q, l), dist(q, o)); if (e < D) { D = e; c = q; } }
  const a = mirado(w, l, 26, 3); if (c) { const dono = c.autor && c.autor !== l.id ? c.autor : a?.id; F.tirarCorpo(w, c); nascer(w, l, c.m < 1.2 ? 'mosca' : c.m < 14 ? 'cobra' : 'sapo', c.x, c.y, c.z, c.m, dono, c.tipo); return; }
  const x = l.x + m.x * 1.3, z = l.z + m.z * 1.3; if (solidoEm(w, x, l.y, z)) return false; nascer(w, l, sorteio(w) < 0.75 ? 'cobra' : 'sapo', x, l.y - 0.1, z, 6, a?.id, 'chao');
}
// Quem bate na vida recebe o próprio golpe. Explosão e coisas sem dono não contam.
lei('contato', (w, a, b, c) => {
  const v = a?.reflete ? a : b?.reflete ? b : null; if (!v) return true; const o = v === a ? b : a; if (!o || o.tipo === 'explosao') return true; if (v === a && c.tipo === 'picada') return true; const q = o.tipo === 'lutador' ? o.id : o.dono; if (!q || c.tipo === 'choque') return true; if (q === v.dono) return false;
  const l = lutador(w, q); if (l && c.E > 60) { F.ferir(w, l, { E: c.E, autor: v.dono, tipo: 'reflexo', x: l.x, y: l.y, z: l.z }); fato(w, 'reflexo', { x: v.x, y: v.y, z: v.z, alvo: q, autor: v.dono, E: c.E }); } return false;
}, 20);
function prender(w, dono, a, s, de) { if (a.id === dono || a.morto || a.foraDoTempo || a.ritmo === 0 || a.raizes || w.t - a.soltou < 1) return; fato(w, 'prendeu', { x: a.x, y: a.y - a.r, z: a.z, quem: dono, alvo: a.id, de }); a.raizes = { resta: s, x: a.x, y: a.y, z: a.z, por: dono }; }
// Pés presos: a planta puxa de volta com até 2,7 kN. Quem é arremessado a mais de 6,5 m/s arrebenta tudo.
lei('forca', (w, e, a) => { const q = e.raizes; if (!q) return; const x = (q.x - e.x) * 70 - e.vx * 14, z = (q.z - e.z) * 70 - e.vz * 14, n = Math.hypot(x, z), k = Math.min(1, 45 / (n || 1)); a.x += x * k; a.z += z * k; });
lei('comando', (w, l, c) => { if (l.raizes) { c.mx *= 0.15; c.mz *= 0.15; c.corre = false; c.pulo = false; } }, 22);
function viver(w, c, h) { // vontade própria: caça quem o originou, ou ronda quem o fez
  const B = BICHO[c.especie], l = lutador(w, c.dono); let a = c.alvo && lutador(w, c.alvo); if (!a || a.morto || dist(a, c) > 45) { a = null; c.alvo = null; if ((w.tick + (+c.id.slice(1) || 0)) % 20 === 0) { let m = 14; for (const o of vivos(w)) if (o.id !== c.dono && dist(o, c) < m) { m = dist(o, c); c.alvo = o.id; } } }
  const g = a || l; if (!g || g.morto) return; const D = Math.hypot(g.x - c.x, g.z - c.z) || 1; let x = (g.x - c.x) / D, z = (g.z - c.z) / D; if (!a && D < 2.5) x = z = 0; c.giro = Math.atan2(x, z); c.parado = false; c.sono = 0; c.pica -= h; const chao = c.y - c.r < alturaEm(w, c.x, c.z) + 0.06 || c.toque;
  if (B.leve === 0) { const q = Math.min(1, 6 * h), s = Math.sin(w.t * 9 + c.nasceu) * 2; c.vx += (x * B.v + z * s - c.vx) * q; c.vz += (z * B.v - x * s - c.vz) * q; c.vy += (limitar(g.y + 0.3 - c.y, -1, 1) * 6 - c.vy) * q; }
  else if (c.especie === 'sapo') { c.pulo -= h; if (chao && c.pulo <= 0) { c.pulo = 0.45 + sorteio(w) * 0.5; const r = (sorteio(w) - 0.5) * 0.7, k = Math.min(1, D / 4 + 0.25); c.vx = (x * Math.cos(r) - z * Math.sin(r)) * B.v * k; c.vz = (z * Math.cos(r) + x * Math.sin(r)) * B.v * k; c.vy = 4.6; } }
  else if (chao) { const s = Math.sin(w.t * 7) * 0.35, q = Math.min(1, 9 * h); c.vx += ((x + z * s) * B.v - c.vx) * q; c.vz += ((z - x * s) * B.v - c.vz) * q; if (Math.hypot(c.vx, c.vz) < 1.2 && D > 1.5) { c.preso = (c.preso || 0) + h; if (c.preso > 0.5) { c.vy = 5.5; c.preso = 0; } } }
  if (a && c.pica <= 0 && dist(a, c) < a.r + c.r + 0.35) { const n = dist(a, c) || 1; c.pica = 1.1; F.socar(w, c.dono, { x: c.x, y: c.y, z: c.z }, { x: (a.x - c.x) / n, y: (a.y - c.y) / n, z: (a.z - c.z) / n }, 0.5, 0.2, B.E, { tipo: 'picada', fonte: c, ignora: [c.id, c.dono], blocos: false, impulso: 0.5 }); if (c.especie === 'cobra' && w.eventos.some(e => e.t === 'dano' && e.alvo === a.id && e.tipo === 'picada')) prender(w, c.dono, a, 1.1, 'cobra'); }
}

// ---------- árvore ----------
const TRONCO = bloco('madeira', 1), FOLHA = bloco('tecido', 2), NX = 9, NY = 15;
function plantar(w, l, mira) {
  const m = rumo(l, l, mira), D = Math.min(13, Math.hypot(mira.x - l.x, mira.z - l.z)), q = Math.hypot(m.x, m.z) || 1; const x = Math.round((l.x + m.x / q * D) * 2) / 2, z = Math.round((l.z + m.z / q * D) * 2) / 2; if (x < 4 || z < 4 || x > w.lado - 4 || z > w.lado - 4) return false; let base = alturaEm(w, x, z);
  const b = raio(w, x, l.y + 1.5, z, 0, -1, 0, 12); if (b && b.e) base = b.y; for (const c of w.corpos) if (c.tipo !== 'caco' && !c.dono && c.m <= 1500 && Math.hypot(c.x - x, c.z - z) < 1.3 && Math.abs(c.y - base) < 2.5) { F.tirarCorpo(w, c); break; } // carro ou poste no lugar: a própria matéria vira madeira
  const e = criarEstrutura(w, { x: x - NX / 4, y: Math.floor(base * 2) / 2 - 0.5, z: z - NX / 4, nx: NX, ny: NY, nz: NX, tipo: 'arvore', info: { viva: true, dono: l.id } });
  w.campos.push({ id: novoId(w, 'k'), tipo: 'broto', dono: l.id, est: e.id, x, y: base, z, etapa: 0, alto: 0, t: 0 }); chamar(l, 'plantar', { x, y: base, z }, 0.9); fato(w, 'vida', { x, y: base, z, quem: l.id, especie: 'arvore' }); return true;
}
function brotar(w, c, h) { // 15 kN para cima em 0,45 s: abre caminho no tijolo e ergue quem estiver em cima
  const e = w.est.get(c.est); if (!e) { c.vida = 0; return; } c.t += h; const ate = Math.min(NY, Math.ceil(c.t / 0.45 * NY)), m = NX >> 1;
  for (; c.etapa < ate; c.etapa++) {
    const y = c.etapa; for (let k = 0; k < NX; k++) for (let i = 0; i < NX; i++) {
      const dx = i - m, dz = k - m, n = dx * dx + dz * dz, copa = (y - 10.5) ** 2 * 0.9 + n; let v = 0; if (y < 13 && n === 0 || y < 9 && n === 1 || y === 9 && n <= 4 && (dx === 0 || dz === 0)) v = TRONCO; else if (y > 6 && copa < 15 && (copa < 9 || (i * 7 + k * 5 + y * 3) % 4)) v = FOLHA; if (!v) continue;
      const X = e.x + (i + 0.5) / 2, Y = e.y + (y + 0.5) / 2, Z = e.z + (k + 0.5) / 2; if (solidoEm(w, X, Y, Z)) { let livre = false; perto(w, X, Z, 0.1, o => { if (o === e || livre) return; const [b] = FQ.blocosPerto(o, X - o.x, Y - o.y, Z - o.z, 0.45); if (b && v === TRONCO) { FQ.baterBloco(w, o, b[1], 1900, { autor: c.dono, vy: 5 }); livre = !solidoEm(w, X, Y, Z); } }); if (!livre) continue; }
      mexerBloco(w, e, ind(e, i, y, k), v);
    }
  }
  c.alto = e.y + c.etapa / 2; for (const o of [...vivos(w), ...w.corpos]) { const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d > 0.9 + o.r || o.y > c.alto + 1.2 || o.y < c.y - 1 || o.m > 6000) continue; const f = 15000 * h; F.empurrar(w, o, d > 0.05 ? dx / d * f * 0.25 : 0, Math.min(f, o.m * Math.max(0, 11 - o.vy)), d > 0.05 ? dz / d * f * 0.25 : 0); if (o.tipo === 'lutador' && o.id !== c.dono) { o.tonto = Math.max(o.tonto, 0.35); o.y = Math.max(o.y, Math.min(c.alto + o.r, o.y + 0.25)); } }
  if (c.etapa >= 3) for (const o of vivos(w)) if (!o.raizes && !c.pegou?.[o.id] && Math.hypot(o.x - c.x, o.z - c.z) < 3.1 && Math.hypot(o.x - c.x, o.z - c.z) > 0.9 + o.r && (o.chao || o.y - c.y < 0.6) && Math.abs(o.y - c.y) < 1.4 && F.podeTocar(w, c, o, { E: 300 })) { (c.pegou ||= {})[o.id] = true; prender(w, c.dono, o, 1.9, 'arvore'); } // as raízes saem em volta
  if (c.etapa >= NY) { e.orig = null; c.vida = 0; } // a carga de projeto é a da árvore adulta
}

// ---------- soco de vida ----------
lei('ritmo', (w, e, r) => e.mente ? r * 0.3 : r, 50);
// ---------- retorno ao zero ----------
// Devolve só o ator ao instante anterior à intenção dele: posição, embalo, fôlego, Stand e tudo que ele tinha posto no mundo.
const agindo = (f, id) => { const a = f.lutadores.find(o => o.id === id); if (!a || a.morto) return true; for (const k in a.cmd.b) if (a.cmd.b[k]) return true; if (preparando(a)) return true; for (const k in f.tempo) { const v = f.tempo[k]; if (v && typeof v === 'object' && !Array.isArray(v) && v[id]) return true; } return false; };
function zerar(w, l, a, d) {
  const H = w.fotos.filter((q, k, F) => q.tick <= w.tick && q.tick !== F[k + 1]?.tick); // logo depois de uma volta no tempo há duas fotos do mesmo instante: vale a última
  let i = H.length - 1; const fim = Math.max(0, i - 50), topo = i; let f = null; for (; i >= fim; i--) { const q = H[i]; if (agindo(q, a.id) || d.tiro && q.tiros.some(t => t.id === d.tiro)) continue; f = q; break; } if (!f) f = H[fim]; const v = f?.lutadores.find(o => o.id === a.id); if (!v || v.morto) return false;
  const poses = [a.x, a.y, a.z, a.olhar]; for (let k = topo; k >= Math.max(i, fim); k--) { const o = H[k].lutadores.find(q => q.id === a.id); if (o) poses.push(o.x, o.y, o.z, o.olhar); } const tempo = {}; for (const k in w.tempo) { const T = w.tempo[k]; if (T && typeof T === 'object' && !Array.isArray(T) && T[a.id]) tempo[k] = f.tempo[k]?.[a.id] ? clonar(f.tempo[k][a.id]) : null; }
  // o que ele criou desde então nunca existiu
  const eram = new Set(); for (const L of [f.tiros, f.corpos, f.campos]) for (const o of L) eram.add(o.id); w.tiros = w.tiros.filter(t => t.dono !== a.id || eram.has(t.id)); w.campos = w.campos.filter(c => c.dono !== a.id || eram.has(c.id) || c.est); for (const c of w.corpos.slice()) if (c.dono === a.id && !eram.has(c.id)) F.tirarCorpo(w, c);
  for (const k in tempo) if (tempo[k]) w.tempo[k][a.id] = tempo[k]; else delete w.tempo[k][a.id];
  a.zero = { t: 0, dur: limitar(poses.length / 4 * 0.05, 0.35, 0.9), poses, por: l.id, antes: clonar(v) }; a.livreNoTempo = 0; delete a.foraDoTempo; l.stand.rec.zero = 14; fato(w, 'zero', { x: a.x, y: a.y, z: a.z, quem: l.id, alvo: a.id, dur: a.zero.dur }); return true;
}
const FICA = new Set(['ia', 'cmd', 'antes', 'vida', 'abates', 'ultimo', 'colocacao', 'arma', 'visual', 'nome', 'mortoEm', 'participa', 'cmdReal']);
function chegarAoZero(w, a) { const v = a.zero.antes; for (const k in a) if (!FICA.has(k) && !(k in v)) delete a[k]; for (const k in v) if (!FICA.has(k)) a[k] = clonar(v[k]); delete a.zero; delete a.guardado; for (const c of w.corpos) if (c.seguradoPor === a.id && a.stand?.d.carga !== c.id) delete c.seguradoPor; /* largou o que ainda não tinha pegado */ a.vx = a.vy = a.vz = 0; a.tonto = Math.max(a.tonto || 0, 0.5); a.semVontade = 0.9; a.ritmo = 1; fato(w, 'zerado', { x: a.x, y: a.y, z: a.z, alvo: a.id }); }
lei('ritmo', (w, e, r) => e.zero ? 0 : r, 200);
lei('dano', (w, l, d) => {
  if (!(d.dano > 0) || !d.autor || d.autor === l.id) return; const a = lutador(w, d.autor); if (a?.zero) { d.dano = 0; return; } // o que ele fez não acontece
  if (!requiem(l) || !a || a.morto || l.stand.rec.zero > 0 || d.dano < 4 && l.vida > d.dano) return; if (zerar(w, l, a, d)) d.dano = 0;
}, 100);
lei('comando', (w, l, c) => { if (l.semVontade > 0) { c.b = {}; c.mx *= 0.3; c.mz *= 0.3; c.pulo = false; } if (l.stand?.preparo?.botao === 'curar') { c.mx = c.mz = 0; c.pulo = false; } }, 30);

lei('passo', (w, dt) => {
  for (const l of w.lutadores) {
    if (l.morto) continue; if (l.raizes && l.ritmo > 0 && ((l.raizes.resta -= dt * l.ritmo) <= 0 || Math.hypot(l.vx, l.vz) > 6.5 || l.foraDoTempo || l.y > l.raizes.y + 0.6 || Math.hypot(l.x - l.raizes.x, l.z - l.raizes.z) > 2)) { delete l.raizes; l.soltou = w.t; } if (l.semVontade > 0 && (l.semVontade -= dt * l.ritmo) <= 0) delete l.semVontade; if (l.mente && l.ritmo > 0 && (l.mente.resta -= dt) <= 0) delete l.mente;
    const z = l.zero; if (z) { z.t += dt; const n = z.poses.length / 4 - 1, q = Math.min(1, z.t / z.dur) * n, i = Math.min(n - 1, Math.floor(q)), k = q - i; if (n > 0) { const P = z.poses, a = i * 4, b = a + 4; l.x = P[a] + (P[b] - P[a]) * k; l.y = P[a + 1] + (P[b + 1] - P[a + 1]) * k; l.z = P[a + 2] + (P[b + 2] - P[a + 2]) * k; l.olhar = P[b + 3]; } l.vx = l.vy = l.vz = 0; if (z.t >= z.dur) chegarAoZero(w, l); }
  }
  for (const c of w.corpos.slice()) if (c.tipo === 'bicho' && c.ritmo > 0) viver(w, c, dt * c.ritmo);
  let some = false; for (const c of w.campos) if (c.tipo === 'broto') { const r = w.tempo.parado; let p = false; if (r) for (const k in r) p = true; if (!p) brotar(w, c, dt); if (c.vida === 0) some = true; } if (some) w.campos = w.campos.filter(c => c.tipo !== 'broto' || c.vida !== 0);
  for (const e of w.eventos.slice()) if ((e.t === 'cravou' || e.t === 'acertou') && e.tipo === 'pedra') { const l = lutador(w, e.dono); if (l && !w.eventos.some(q => q.t === 'vida' && q.quem === l.id && q.especie === 'escorpiao')) nascer(w, l, 'escorpiao', e.x - (e.vx || 0) * 0.002, e.y + 0.2, e.z - (e.vz || 0) * 0.002, 1.5, e.alvo && lutador(w, e.alvo) ? e.alvo : undefined, 'pedra'); }
}, 10);

const lento = (w, l, a) => !!a && l.stand.d.lento?.id === a.id && w.t < l.stand.d.lento.ate; // o próprio soco dela pegou
registrar({
  id: ID, nome: 'Gold Experience', nomeDe: l => requiem(l) ? 'Gold Experience Requiem' : 'Gold Experience', corDe: l => requiem(l) ? '#A546C4' : '#DCA042', grito: '無駄', cor: '#DCA042', alcance: 2, forca: 2600,
  botoes: [
    { id: 'rajada', nome: 'Muda', icone: 'soco', modo: 'segurar' },
    { id: 'soco', nome: 'Soco de vida', icone: 'golpe', modo: 'toque', recarga: 6, preparo: 0.25 },
    { id: 'arvore', nome: 'Árvore', icone: 'folha', modo: 'mira', recarga: 6, folego: 0.08 },
    { id: 'bicho', nome: 'Bicho', icone: 'cobra', modo: 'toque', recarga: 3.5 },
    { id: 'curar', nome: 'Curar', icone: 'coracao', modo: 'toque', recarga: 11, preparo: 1.2 },
    { id: 'pedra', nome: 'Pedra', icone: 'escorpiao', modo: 'mira', recarga: 2.5, nivel: 1 },
  ],
  iniciar(w, l) { if (requiem(l)) l.percebeApagado = true; }, melhorar(w, l) { l.percebeApagado = true; if (l.s) { l.s.pose = 'surgir'; l.s.poseT = 0; l.s.chamado = 3; } },
  impedido(w, l, b) { return b === 'curar' && l.vida >= l.vidaMax - 1; },
  usar(w, l, b, mira) {
    if (b === 'arvore') return plantar(w, l, mira); if (b === 'bicho') return darVida(w, l, mira);
    if (b === 'soco') { const r = estocada(w, l, 1100, { alcance: 2.8, tipo: 'vida', impulso: 0.5 }); for (const q of r?.alvos || []) { const a = lutador(w, q.id); if (a && !a.morto && q.E > 200) { a.mente = { resta: 1.6, total: 1.6 }; l.stand.d.lento = { id: a.id, ate: w.t + 1.5 }; fato(w, 'consciencia', { x: a.x, y: a.y, z: a.z, quem: l.id, alvo: a.id }); } } }
    else if (b === 'curar') { const c = w.corpos.find(q => !q.dono && q.m >= 1 && q.m < 60 && dist(q, l) < 2.5); if (c) F.tirarCorpo(w, c); const n = Math.min(30, l.vidaMax - l.vida); l.vida += n; fato(w, 'curou', { x: l.x, y: l.y, z: l.z, alvo: l.id, n }); }
    else if (b === 'pedra') { const o = l.s && l.s.fora > 0.4 ? l.s : l, m = rumo(l, o, mira), v = 280; F.atirar(w, l, { tipo: 'pedra', x: o.x + m.x * 0.7, y: o.y + m.y * 0.7, z: o.z + m.z * 0.7, vx: m.x * v, vy: m.y * v, vz: m.z * v, r: 0.05, m: 0.055, vida: 2, fura: 2200 }); chamar(l, 'apontar', mira, 0.6); }
  },
  passo(w, l, h) { if (l.stand.preparo?.botao === 'curar') chamar(l, 'curar', l, 0.3); rajada(w, l, h, requiem(l) ? { E: 1250, cadencia: 12 } : { E: 1050, cadencia: 13 }); },
  acabar(w, l) { delete l.percebeApagado; },
  situacao(w, l) { const n = w.corpos.reduce((s, c) => s + (c.tipo === 'bicho' && c.dono === l.id ? 1 : 0), 0), r = [{ botao: 'bicho', texto: n ? String(n) : '' }]; if (requiem(l)) { const q = l.stand.rec.zero || 0; r.push({ botao: 'zero', ligado: q <= 0, progresso: 1 - q / 14, texto: q > 0 ? String(Math.ceil(q)) : '' }); } return r; },
  ia: {
    distancia: [1.2, 2.8],
    avaliar(w, l, ctx) {
      const atrasDele = (a, d) => { const x = a.x - l.x, z = a.z - l.z, n = Math.hypot(x, z) || 1; return { x: a.x + a.vx * 0.3 + x / n * d, y: a.y - 0.4, z: a.z + a.vz * 0.3 + z / n * d }; }; // o tronco nasce atrás, as raízes pegam os pés
      const r = [], a = ctx.alvo, mente = lento(w, l, a), D = ctx.dist ?? 99, p = ameaca(ctx, 0.7), R = requiem(l), zero = R && !(l.stand.rec.zero > 0), n = w.corpos.reduce((s, c) => s + (c.tipo === 'bicho' && c.dono === l.id ? 1 : 0), 0);
      if (l.vida < 72 && (!a || !ctx.vis || D > 14) && !p) r.push({ botao: 'curar', valor: 0.4 + (100 - l.vida) / 130, motivo: 'recompor' }); else if (l.vida < 40 && zero && D > 5) r.push({ botao: 'curar', valor: 0.7 });
      // tiro chegando: vira mosca e volta para quem atirou; golpe forte de longe: árvore no meio do caminho
      if (p && w.tiros.some(t => t.dono !== l.id && !t.deStand && dist(t, l) < 3.4)) r.push({ botao: 'bicho', valor: 0.93, motivo: 'devolver o tiro' });
      if (n < 4 && w.corpos.some(c => c.tipo === 'sheer' && c.dono !== l.id && dist(c, l) < 14)) r.push({ botao: 'bicho', valor: 0.9, motivo: 'isca viva' });
      if (a && pronto(l, 'arvore') && l.vida < 45 && D < 9 && D > 2 && !zero) r.push({ botao: 'arvore', valor: 0.8, mira: { x: (a.x + l.x) / 2, y: l.y - 0.4, z: (a.z + l.z) / 2 }, motivo: 'fechar o caminho', mover: 'longe' });
      if (!a) return r; if (n < 3 && D < 22) r.push({ botao: 'bicho', valor: 0.62 - n * 0.1, mira: a, motivo: 'escudo de reflexo' }); if (!ctx.vis) return r;
      if (D < 2.9) { r.push({ botao: 'soco', valor: mente ? 0.3 : 0.88, mira: a }); r.push({ botao: 'rajada', valor: mente ? 0.93 : 0.68, mira: a, segura: mente ? 1.4 : 0.7 }); } if (D > 2.5 && D < 13 && pronto(l, 'arvore')) r.push({ botao: 'arvore', valor: mente || preparando(a) ? 0.85 : 0.74, mira: atrasDele(a, 2), motivo: 'prender os pés', mover: 'perto' });
      if (a.raizes && D < 6) r.push({ botao: D < 2.9 ? 'soco' : 'rajada', valor: 0.9, mira: a, mover: 'perto', segura: 0.8 });
      if (R && D > 2.5 && D < 50) r.push({ botao: 'pedra', valor: 0.7, mira: antecipar(l, a, 280), segura: 0.1 }); return r;
    },
    combos: [
      { nome: 'mente sem corpo', quando: (w, l, c) => c.vis && c.dist < 3 && pronto(l, 'soco') ? 0.85 : 0, passos: [{ botao: 'soco', mira: (w, l, c) => c.alvo, mover: 'perto' }, { botao: 'rajada', espera: 0.45, segura: 1.1, mira: (w, l, c) => c.alvo, mover: 'perto', se: (w, l, c) => lento(w, l, c.alvo) }, { botao: 'arvore', espera: 0.05, mira: (w, l, c) => ({ x: c.alvo.x, y: c.alvo.y - 0.5, z: c.alvo.z }) }, { botao: 'rajada', espera: 0.5, segura: 0.6, mira: (w, l, c) => c.alvo, se: (w, l, c) => c.dist < 4 }] },
      { nome: 'arrancar da toca', quando: (w, l, c) => c.vis && c.dist > 4 && c.dist < 12 && pronto(l, 'arvore') && pronto(l, 'bicho') ? 0.78 : 0, passos: [{ botao: 'bicho', mira: (w, l, c) => c.alvo }, { botao: 'arvore', espera: 0.4, mira: (w, l, c) => { const x = c.alvo.x - l.x, z = c.alvo.z - l.z, n = Math.hypot(x, z) || 1; return { x: c.alvo.x + c.alvo.vx * 0.3 + x / n * 2, y: c.alvo.y - 0.5, z: c.alvo.z + c.alvo.vz * 0.3 + z / n * 2 }; }, mover: 'perto' }, { botao: 'soco', espera: 0.5, mover: 'perto', mira: (w, l, c) => c.alvo, se: (w, l, c) => c.dist < 3 }] },
    ],
  },
});
