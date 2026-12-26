// D4C e Love Train (Funny Valentine). Tudo sai de quatro leis: sanduíche, origem, atração de duplicatas e vão.
/* SANDUÍCHE: só se atravessa espremido entre duas superfícies quase opostas. A bandeira é um pano de verdade: cai sobre ele e o prensa contra o chão ou a parede.
   ORIGEM: o que veio de outro mundo tem `origem` ('mundo:n') e `identidade` (id do par daqui). Prensado, volta para casa, com ou sem o D4C.
   DUPLICATAS: par no mesmo mundo se atrai; a menos de 1 m as duas se desfazem; ao encostar os centros somem com 40 kJ. Valentine é a exceção (`entreMundos`).
   VÃO (Love Train): a energia nociva que entra reaparece inteira junto de outra pessoa do mapa. Só o braço que sai para atacar pode ser ferido.
   TROCA DE CORPO: quem cai com um Outro eu vivo no mapa continua nele (mesmo id de lutador, corpo e vida do outro).
   CORPOS: 'bandeira' { dono, nx,ny,nz } (w.corpos, semChoque), duplicatas com `origem`.
   LUTADORES extras: { copia: { de, dono, papel: 'outroEu'|'vizinho', nasceu }, origem, identidade }, sem `participa`.
   CAMPO: lovetrain { dono, x,y,z (âncora), R: 25, r: 1.4, vida, total, dentro (bool), px,py,pz (onde o vão está), exposto: { x,y,z, ate } | null, ecos: [{ t, x,y,z, px,py,pz, alvo, E }], deStand }
   l.stand.d: { fora: { t, x,y,z } | null, dobra: { id, t } | null, balas, carregando, achatar: { t, nx,ny,nz } }
   EVENTOS: bandeira {quem} · atravessou {quem, entra, nx,ny,nz} · semSuperficie {quem, soDe} · trouxe {quem, copia, de, papel} · voltou {id} (duplicata devolvida)
            desfazendo {a, b, x,y,z, px,py,pz} (cubos voando de uma para a outra) · aniquilou {x,y,z, E} · desviou {quem, alvo, E, x,y,z → px,py,pz} · trocouCorpo {quem, x,y,z → px,py,pz} · loveTrain {quem, ligado, x,y,z} */
import { DT, limitar, sorteio, clonar } from '../sim/base.js';
import { fato, novoId, vivos, criarLutador } from '../sim/mundo.js';
import { lei, mesmaCamada } from '../sim/leis.js';
import { raio, solidoEm, alturaEm, criarEstrutura, ve } from '../sim/voxel.js';
import { esferaRigido, matriz, Q } from '../sim/fisicaBase.js';
import * as F from '../sim/fisica.js';
import { registrar, rumo, rajada, ferirAndando } from './comum.js';

export const TROCA_DE_CORPO = true;
const E_PAR = 40000, FOLGA = 0.15, FORA_MAX = 4, FORA_ALCANCE = 12, VAO_R = 25;
const achar = (w, id) => w.lutadores.find(l => l.id === id);
const tremDe = (w, l) => w.campos.find(c => c.tipo === 'lovetrain' && c.dono === l.id);

// ---------- sanduíche ----------
const RR = new Float64Array(9);
// Toques de `e` com chão, blocos, corpos e pessoas, como normais que saem da superfície. Dois quase opostos = espremido.
export function toques(w, e, folga = FOLGA) {
  const L = [], R = e.r + folga; if (e.y - R < alturaEm(w, e.x, e.z)) L.push([0, 1, 0]);
  for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0.7, 0, -0.7], [-0.7, 0, -0.7]]) if (solidoEm(w, e.x + x * R, e.y + y * R, e.z + z * R)) L.push([-x, -y, -z]);
  for (const o of w.corpos) {
    if (o === e || o.tipo === 'caco' || !mesmaCamada(o, e) || (o.x - e.x) ** 2 + (o.z - e.z) ** 2 > ((o.rb || o.r) + R) ** 2) continue;
    if (o.I) { matriz(o.q, RR); if (esferaRigido(w, o, RR, e.x, e.y, e.z, R)) L.push([Q.nx, Q.ny, Q.nz]); continue; } const x = e.x - o.x, y = e.y - o.y, z = e.z - o.z, n = Math.hypot(x, y, z) || 1e-6; if (n < (o.tipo === 'bandeira' ? 0.1 : o.r) + R) L.push([x / n, y / n, z / n]);
  }
  for (const o of w.lutadores) { if (o === e || o.morto || !mesmaCamada(o, e)) continue; const x = e.x - o.x, y = e.y - o.y, z = e.z - o.z, n = Math.hypot(x, y, z) || 1e-6; if (n < o.r + R) L.push([x / n, y / n, z / n]); }
  return L;
}
export function espremido(w, e) { const L = toques(w, e); for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) if (L[i][0] * L[k][0] + L[i][1] * L[k][1] + L[i][2] * L[k][2] < -0.7) return { x: L[i][0], y: L[i][1], z: L[i][2] }; return null; }
function estender(w, l) { // a superfície mais à mão: chão sob os pés, depois a parede mais próxima
  let n = null; if (l.chao || l.y - l.r - alturaEm(w, l.x, l.z) < 0.5) n = { x: 0, y: 1, z: 0 }; else { const b = raio(w, l.x, l.y, l.z, 0, -1, 0, l.r + 0.5); if (b) n = { x: 0, y: 1, z: 0 }; }
  if (!n) for (let i = 0; i < 8 && !n; i++) { const a = i * Math.PI / 4, b = raio(w, l.x, l.y, l.z, Math.sin(a), 0, Math.cos(a), l.r + 0.35); if (b && !b.chao) n = { x: b.nx, y: b.ny, z: b.nz }; }
  if (!n) { fato(w, 'semSuperficie', { x: l.x, y: l.y, z: l.z, quem: l.id, soDe: l.id }); return false; }
  const f = F.criarCorpo(w, { tipo: 'bandeira', dono: l.id, autor: l.id, x: l.x + n.x * 1.25, y: l.y + n.y * 1.25, z: l.z + n.z * 1.25, vx: l.vx - n.x * 5, vy: l.vy - n.y * 5, vz: l.vz - n.z * 5, r: 0.3, m: 1.2, leve: 0.4, vida: 1.2, semChoque: true, quica: 0, nx: n.x, ny: n.y, nz: n.z, camada: l.camada || 0 });
  l.stand.d.dobra = { id: f.id, t: 0 }; fato(w, 'bandeira', { x: f.x, y: f.y, z: f.z, quem: l.id, nx: n.x, ny: n.y, nz: n.z }); return true;
}
function atravessar(w, l, n) {
  const d = l.stand.d; if (d.dobra) { const f = w.corpos.find(c => c.id === d.dobra.id); if (f) F.tirarCorpo(w, f); d.dobra = null; } d.achatar = { t: w.t, nx: n.x, ny: n.y, nz: n.z };
  l.camada = 'mundo:' + l.id; d.fora = { t: FORA_MAX, x: l.x, y: l.y, z: l.z }; fato(w, 'atravessou', { x: l.x, y: l.y, z: l.z, quem: l.id, entra: true, nx: n.x, ny: n.y, nz: n.z });
}
function voltarDoMundo(w, l) {
  const d = l.stand.d; d.fora = null; if (l.camada === 'mundo:' + l.id) delete l.camada; d.achatar = { t: w.t, nx: 0, ny: 1, nz: 0 }; l.stand.rec.bandeira = 5; fato(w, 'atravessou', { x: l.x, y: l.y, z: l.z, quem: l.id, entra: false, nx: 0, ny: 1, nz: 0 }); fato(w, 'grito', { x: l.x, y: l.y, z: l.z, quem: l.id, txt: 'ドジャァ〜ン' });
}
const apoiado = (w, l) => l.chao || toques(w, l, 0.2).length > 0;
lei('metrica', (w, a, b, d) => (a.camada || 0) === (b.camada || 0) ? d : Infinity, -50); // entre mundos não há caminho

// ---------- duplicatas ----------
function trazerPessoa(w, l, de, papel, x, z, vida) {
  x = limitar(x, 1, w.lado - 1); z = limitar(z, 1, w.lado - 1); let y = alturaEm(w, x, z) + 0.5; const b = raio(w, x, de.y + 1.2, z, 0, -1, 0, 40); if (b) y = b.y + 0.5; if (solidoEm(w, x, y, z)) { x = l.x + (de.x - l.x) * 0.5 || l.x + 1; z = l.z + (de.z - l.z) * 0.5; y = Math.max(l.y, alturaEm(w, x, z) + 0.5); }
  const c = criarLutador(w, { x, y, z, nome: de.nome, bot: true, visual: clonar(de.visual) }); Object.assign(c, { vida, vidaMax: vida, origem: 'mundo:' + c.id, identidade: de.identidade || de.id, camada: l.camada || 0, copia: { de: de.id, dono: l.id, papel, nasceu: w.t, tiro: 1.2, balas: 6, rumo: 0 }, entreMundos: papel === 'outroEu' }); if (!c.camada) delete c.camada;
  if (de.arma) c.arma = clonar(de.arma); fato(w, 'trouxe', { x, y, z, quem: l.id, copia: c.id, de: de.id, papel }); return c;
}
function trazerCoisa(w, l, o) {
  const q = rumo(l, l, o), x = o.x + q.x * 2.2, z = o.z + q.z * 2.2, c = { ...clonar(o), id: novoId(w, 'c'), x, y: Math.max(o.y + 0.5, alturaEm(w, x, z) + (o.rb || o.r)), z, vx: 0, vy: 0, vz: 0, parado: false, sono: 0, origem: 'mundo:' + w.proximo, identidade: o.identidade || o.id, trazido: w.t, autor: l.id, motor: null };
  if (o.est) { const e = w.est.get(o.est); if (!e) return null; const n = criarEstrutura(w, { x: e.x, y: e.y, z: e.z, nx: e.nx, ny: e.ny, nz: e.nz, tipo: e.tipo, mat: e.mat.slice(), info: e.info, solta: true }); if (e.dano) n.dano = e.dano.slice(); c.est = n.id; }
  w.corpos.push(c); o.identidade ||= o.id; fato(w, 'trouxe', { x: c.x, y: c.y, z: c.z, quem: l.id, copia: c.id, de: o.id, papel: 'coisa' }); return c;
}
function devolver(w, o) { if (o.tipo === 'lutador') w.lutadores = w.lutadores.filter(q => q !== o); else F.tirarCorpo(w, o); fato(w, 'voltou', { x: o.x, y: o.y, z: o.z, id: o.id, de: o.identidade }); }
const identidade = o => o.identidade || o.id;
lei('contato', (w, a, b) => { if ((a.origem !== undefined || b.origem !== undefined) && a.id && b.id && a.tipo === b.tipo && identidade(a) === identidade(b) && !a.entreMundos && !b.entreMundos) return false; }); // o par não se empurra: um entra no outro
function par(w, c, dt) { // a duplicata c e o original daqui
  if (c.entreMundos) return; const lista = c.tipo === 'lutador' ? w.lutadores : w.corpos, o = lista.find(q => q !== c && !q.morto && identidade(q) === c.identidade && (q.origem || 0) !== c.origem); if (!o || !mesmaCamada(o, c)) return; if (o.stand?.id === 'd4c') return;
  const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, n = Math.hypot(x, y, z) || 1e-6; if (n > 14) return; const R = c.r + o.r;
  for (const [p, s] of [[c, 1], [o, -1]]) {
    const a = Math.min(25, 40 / (n * n)); if (p.tipo !== 'lutador') { const k = a * dt * s; F.empurrar(w, p, x / n * k * p.m, y / n * k * p.m, z / n * k * p.m); continue; }
    const u = Math.min(3.2, a * 0.7) * dt * s * (p.ritmo || 0), qx = p.x + x / n * u, qz = p.z + z / n * u; if (!solidoEm(w, qx + Math.sign(x * s) * p.r, p.y, qz) && !solidoEm(w, qx, p.y, qz + Math.sign(z * s) * p.r)) { p.x = qx; p.z = qz; } if (y * s > 0.5) p.vy += Math.min(9, a) * dt; // o caminho entre as duas encurta, as pernas não seguram
  }
  if (n < Math.max(1.25, R * 1.15)) { if ((c.desfaz = (c.desfaz || 0) + dt) > 0.2) { c.desfaz = 0; fato(w, 'desfazendo', { a: c.id, b: o.id, x: c.x, y: c.y, z: c.z, px: o.x, py: o.y, pz: o.z }); if (c.tipo === 'lutador') for (const p of [c, o]) F.ferir(w, p, { dano: 6, autor: c.copia?.dono, tipo: 'duplicata', x: p.x, y: p.y, z: p.z }); } if (n > 0.2) { const k = Math.min(2.2 * dt, n * 0.4); c.x += x / n * k; c.y += y / n * k; c.z += z / n * k; } }
  if (n < R * 0.55) { // o mundo não comporta as duas
    const px = (c.x + o.x) / 2, py = (c.y + o.y) / 2, pz = (c.z + o.z) / 2, autor = c.copia?.dono ?? c.autor; fato(w, 'aniquilou', { x: px, y: py, z: pz, E: E_PAR, autor }); if (c.tipo === 'lutador') { w.lutadores = w.lutadores.filter(q => q !== c); F.morrer(w, o, { autor, tipo: 'aniquilacao' }); } else { F.tirarCorpo(w, c); F.tirarCorpo(w, o); } F.explodir(w, px, py, pz, E_PAR, { autor, tipo: 'aniquilacao' });
  }
}
// O que a cópia faz por conta própria. Roda depois da IA: cópia não pensa como participante.
lei('comando', (w, l, cmd) => {
  const c = l.copia; if (!c) return; cmd.mx = cmd.mz = 0; cmd.pulo = cmd.corre = false; cmd.b = {}; const dono = achar(w, c.dono); if (!dono) return;
  if (c.papel === 'vizinho') { if (w.t - c.nasceu > 1.2) { const x = l.x - dono.x, z = l.z - dono.z, n = Math.hypot(x, z) || 1; if (n < 14) { cmd.mx = x / n * 0.7; cmd.mz = z / n * 0.7; } } return; } // assustada, foge de quem a trouxe
  if ((w.tick + (+l.id.slice(1) || 0)) % 15 === 0 || c.alvo === undefined) { c.alvo = null; let m = 28; for (const o of w.lutadores) { if (o === l || o.morto || o.copia || o.id === dono.id || !mesmaCamada(o, l)) continue; const n = Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z); if (n < m && ve(w, l, o)) { m = n; c.alvo = o.id; } } }
  const a = c.alvo && achar(w, c.alvo); let tx = dono.x + Math.sin(dono.olhar + 2.5) * 5, tz = dono.z + Math.cos(dono.olhar + 2.5) * 5;
  if (a) { const ax = a.x - dono.x, az = a.z - dono.z, n = Math.hypot(ax, az) || 1; const longe = dono.vida < 35 ? 20 : 11; tx = a.x + az / n * longe; tz = a.z - ax / n * longe; cmd.mira = { x: a.x + a.vx * 0.05, y: a.y, z: a.z + a.vz * 0.05 }; } else cmd.mira = null; // cruza o fogo a 90°; com o dono mal, guarda distância
  const x = tx - l.x, z = tz - l.z, n = Math.hypot(x, z); if (n > 1.5) { cmd.mx = x / n; cmd.mz = z / n; cmd.corre = n > 6; }
  if (l.tonto > 0) return; if ((c.tiro -= DT) <= 0 && a) { if (c.balas <= 0) { c.balas = 6; c.tiro = 3; } else if (ve(w, l, a)) { c.balas--; c.tiro = 0.9 + sorteio(w) * 0.5; const e = () => (sorteio(w) - 0.5) * 0.09; const q = rumo(l, l, cmd.mira); atirarRevolver(w, l, { x: q.x + e(), y: q.y + e() * 0.6, z: q.z + e() }); } }
}, 60);
function atirarRevolver(w, l, q) { const b = { x: l.x + q.x * 0.65, y: l.y + q.y * 0.65 + 0.08, z: l.z + q.z * 0.65 }; F.atirar(w, l, { tipo: 'bala', ...b, vx: q.x * 330, vy: q.y * 330, vz: q.z * 330, r: 0.03, m: 0.016, vida: 2 }); }

// ---------- vão ----------
export const noVao = (w, l) => { const c = tremDe(w, l); return c && c.dentro && !(l.camada) ? c : null; };
function outraPessoa(w, l) { const L = w.lutadores.filter(o => o !== l && !o.morto && !(o.copia?.dono === l.id)), longe = L.filter(o => Math.hypot(o.x - l.x, o.z - l.z) > 25), v = longe.length ? longe : L; return v.length ? v[Math.floor(sorteio(w) * v.length)] : null; }
function eco(w, c, l, a, E) { const e = { t: w.t, x: l.x, y: l.y, z: l.z, px: a.x, py: a.y, pz: a.z, alvo: a.id, E }; c.ecos.push(e); if (c.ecos.length > 6) c.ecos.shift(); fato(w, 'desviou', { quem: l.id, alvo: a.id, E, x: l.x, y: l.y, z: l.z, px: a.x, py: a.y, pz: a.z }); }
const noBraco = (w, c, p) => c.exposto && w.t < c.exposto.ate && p.x !== undefined && Math.hypot(p.x - c.exposto.x, p.y - c.exposto.y, p.z - c.exposto.z) < 0.95;
lei('contato', (w, a, b, c) => {
  if (!w.campos.length) return; const souB = b.tipo === 'lutador' || b.tipo === 'stand', dl = b.tipo === 'stand' ? achar(w, b.dono) : souB ? b : null, alvo = dl && dl.stand?.id === 'd4c' ? dl : a.tipo === 'lutador' && c.tipo === 'choque' && a.stand?.id === 'd4c' ? a : null; if (!alvo) return;
  const v = noVao(w, alvo); if (!v || !(c.E > 60)) return; const o = alvo === a ? b : a, d = alvo.stand.d; if (o === alvo || o.dono === alvo.id && o.tipo === 'stand') return; if (o.giroInfinito || noBraco(w, v, c)) { d.passou = w.tick; return; } // giro que não perde energia não é engolido
  const p = outraPessoa(w, alvo), solto = o.furou !== undefined || o.tipo === 'roxo'; if (!p) return false;
  if (solto) { const n = Math.hypot(o.vx, o.vy, o.vz) || 1, x = p.x - o.vx / n * 3, z = p.z - o.vz / n * 3; o.x = x; o.y = Math.max(p.y - o.vy / n * 3, alturaEm(w, x, z) + o.r + 0.05); o.z = z; const m = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) || 1; o.vx = (p.x - o.x) / m * n; o.vy = (p.y - o.y) / m * n; o.vz = (p.z - o.z) / m * n; if (o.vida < 0.4) o.vida = 0.4; if (o.furou) { o.furou = [alvo.id]; o.dono = alvo.id; } else o.feriu = {}; if (o.camada) delete o.camada; eco(w, v, alvo, p, c.E); return false; } // mesma coisa, mesma velocidade, outro lugar
  if ((d.desvio[o.id || o.dono] || -9) > w.t - 0.4) return false; d.desvio[o.id || o.dono] = w.t; const s = alvo === a ? 1 : c.tipo === 'choque' ? -1 : 1, i = Math.sqrt(2 * c.E * p.m); F.empurrar(w, p, c.nx * s * i, c.ny * s * i + i * 0.1, c.nz * s * i); p.tonto = Math.max(p.tonto, Math.min(1, i / p.m * 0.06)); F.ferir(w, p, { E: c.E, autor: alvo.id, tipo: 'desgraca', x: p.x, y: p.y, z: p.z }); eco(w, v, alvo, p, c.E); return false;
});
lei('dano', (w, l, d) => { // o que chega sem contato: explosão, queda, fogo, veneno
  if (l.stand?.id !== 'd4c' || !(d.dano > 0) || d.proprio || d.giroInfinito || d.tipo === 'zona' || (d.desviado || 0) > 2 || l.stand.d.passou === w.tick) return; const v = noVao(w, l); if (!v || noBraco(w, v, d)) return;
  const p = outraPessoa(w, l), n = d.dano; d.dano = 0; if (!p) return; eco(w, v, l, p, n * 100 + 200); F.ferir(w, p, { dano: n, autor: l.id, tipo: 'desgraca', x: p.x, y: p.y, z: p.z, desviado: (d.desviado || 0) + 1 });
}, 10);
lei('forca', (w, e, a) => { if (e.tipo === 'lutador' || e.m > 400 || e.furou) return; for (const c of w.campos) if (c.tipo === 'lovetrain') { const x = c.x - e.x, z = c.z - e.z, n = Math.hypot(x, z); if (n < 20 && n > 1.5) { a.x += x / n * 0.8; a.z += z / n * 0.8; } } }); // o que é neutro escorre para a âncora

// ---------- cair e continuar ----------
lei('morte', (w, l, d) => {
  if (!TROCA_DE_CORPO || l.stand?.id !== 'd4c') return; let c = null, m = Infinity; for (const o of w.lutadores) if (!o.morto && o.copia?.papel === 'outroEu' && o.copia.dono === l.id) { const n = Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z); if (n < m) { m = n; c = o; } } if (!c) return;
  const v = {}; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'chao', 'olhar', 'camada', 'feridas', 'giro3', 'sobreV']) { v[k] = l[k]; if (c[k] === undefined) delete l[k]; else l[k] = c[k]; if (v[k] === undefined) delete c[k]; else c[k] = v[k]; }
  l.vida = c.vida; l.vidaMax = Math.max(l.vidaMax, 100); l.tonto = 0.35; l.folego = Math.max(l.folego, 0.4); const s = l.stand.d; s.fora = null; s.dobra = null; if (l.camada === 'mundo:' + l.id) delete l.camada; if (l.s) { l.s.x = l.x; l.s.y = l.y; l.s.z = l.z; l.s.vx = l.s.vy = l.s.vz = 0; } const t = tremDe(w, l); if (t) t.vida = Math.min(t.vida, 0.01);
  c.vida = 0; c.morto = true; c.mortoEm = w.t; fato(w, 'morreu', { x: c.x, y: c.y, z: c.z, alvo: c.id, autor: d.autor, tipo: d.tipo, m: c.m, copia: true }); fato(w, 'trocouCorpo', { quem: l.id, x: c.x, y: c.y, z: c.z, px: l.x, py: l.y, pz: l.z }); return false; // o giro sem fim (l.giroInf) mora no Stand: vai junto
});
// a dona e os outros eus dela não se ferem entre si: são a mesma pessoa e sabem disso
lei('dano', (w, alvo, d) => { if (!d.autor || d.autor === alvo.id || d.tipo === 'duplicata' || d.tipo === 'aniquilacao') return; const o = achar(w, d.autor), x = alvo.copia, y = o?.copia; if (x?.papel === 'outroEu' && (x.dono === d.autor || y?.papel === 'outroEu' && y.dono === x.dono) || y?.papel === 'outroEu' && y.dono === alvo.id) d.dano = 0; });
lei('sabe', (w, l, assunto, alvo) => { if (assunto === 'copia') return !!alvo && (alvo.copia?.dono === l.id || identidade(alvo) === l.id); if (assunto === 'desvio') return alvo?.id === l.id; }); // quem recebe a desgraça não sabe de onde veio

lei('passo', (w, dt) => {
  for (const c of w.lutadores.slice()) { if (!c.copia) continue; if (c.morto) { if (w.t - c.mortoEm > 8) w.lutadores = w.lutadores.filter(q => q !== c); continue; } if (c.copia.papel === 'vizinho' && w.t - c.copia.nasceu > 25) { devolver(w, c); continue; } if (w.t - c.copia.nasceu > 0.6 && espremido(w, c)) { devolver(w, c); continue; } par(w, c, dt); }
  for (const c of w.corpos.slice()) if (c.origem !== undefined && c.trazido !== undefined && !c.fim) { if (w.t - c.trazido > 0.8 && !c.parado && espremido(w, c)) { devolver(w, c); continue; } par(w, c, dt); }
  for (const c of w.campos.slice()) if (c.tipo === 'lovetrain') {
    const l = achar(w, c.dono); if (!l || l.morto || l.stand?.id !== 'd4c' || (c.vida -= dt) <= 0) { w.campos = w.campos.filter(q => q !== c); fato(w, 'loveTrain', { x: c.x, y: c.y, z: c.z, quem: c.dono, ligado: false }); continue; }
    c.dentro = Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) < c.R && !l.camada; c.px = l.x; c.py = l.y; c.pz = l.z; if (c.dentro) for (const e of w.eventos) if (e.t === 'dano' && e.autor === l.id && e.tipo === 'cutilada') { const a = achar(w, e.alvo); if (a && !a.morto && (c.feriu[a.id] || -9) < w.t - 0.8) { c.feriu[a.id] = w.t; ferirAndando(w, a, { s: 0.45, v: 0.15, E: 2000, autor: l.id, tipo: 'feridaLuz' }); } } // a ferida anda até um ponto vital
  }
});

registrar({
  id: 'd4c', nome: 'D4C', grito: 'ドジャァ〜ン', cor: '#acdee5', alcance: 2, forca: 2600, nivelMax: 1,
  botoes: [
    { id: 'rajada', nome: 'Cutiladas', icone: 'soco', modo: 'segurar' },
    { id: 'revolver', nome: 'Revólver', icone: 'revolver', modo: 'mira', recarga: 0.5 },
    { id: 'bandeira', nome: 'Bandeira', icone: 'bandeira', modo: 'toque', folego: 0.05, tonto: true },
    { id: 'outroeu', nome: 'Outro eu', icone: 'copia', modo: 'toque', recarga: 40, folego: 0.35, preparo: 0.5 },
    { id: 'vizinho', nome: 'Vizinho', icone: 'espelho', modo: 'mira', recarga: 18, folego: 0.45, preparo: 0.35 },
    { id: 'lovetrain', nome: 'Love Train', icone: 'luz', modo: 'toque', recarga: 75, folego: 0.4, nivel: 1, preparo: 0.6 },
  ],
  iniciar(w, l) { l.stand.d = { fora: null, dobra: null, balas: 6, carregando: 0, achatar: null, desvio: {}, passou: -1 }; l.entreMundos = true; },
  impedido(w, l, b) { const d = l.stand.d; if (d.fora) return b !== 'bandeira'; if (b === 'bandeira') return !!d.dobra || !!l.camada; if (b === 'revolver') return d.balas <= 0; if (b === 'outroeu') return w.lutadores.filter(o => !o.morto && o.copia?.papel === 'outroEu' && o.copia.dono === l.id).length >= 2; return false; },
  usar(w, l, b, mira) {
    const d = l.stand.d, q = rumo(l, l, mira);
    if (b === 'bandeira') { if (d.fora) { if (d.fora.t < FORA_MAX - 0.2 && apoiado(w, l)) voltarDoMundo(w, l); return false; } const n = espremido(w, l); if (n) { atravessar(w, l, n); return; } return estender(w, l) ? undefined : false; }
    if (b === 'revolver') { d.balas--; if (!d.balas) d.carregando = 3; atirarRevolver(w, l, q); const c = noVao(w, l); if (c) c.exposto = { x: l.x + q.x * 0.7, y: l.y + q.y * 0.7, z: l.z + q.z * 0.7, ate: w.t + 0.4 }; return; }
    if (b === 'outroeu') { const x = Math.sin(l.olhar), z = Math.cos(l.olhar); trazerPessoa(w, l, l, 'outroEu', l.x - x * 1.6 + z, l.z - z * 1.6 - x, 18); return; }
    if (b === 'vizinho') {
      let a = null, m = 3; for (const o of vivos(w)) { if (o === l || o.copia || !mesmaCamada(o, l)) continue; const n = Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z), k = Math.hypot(o.x - l.x - q.x * n, o.y - l.y - q.y * n, o.z - l.z - q.z * n); if (n < 15 && k < m) { m = k; a = o; } }
      if (a) { for (const o of w.lutadores.slice()) if (o.copia?.papel === 'vizinho' && o.copia.dono === l.id) devolver(w, o); const p = rumo(l, l, a), h = Math.hypot(p.x, p.z) || 1; let k = 3.4; const r = raio(w, a.x, a.y, a.z, p.x / h, 0, p.z / h, 4); if (r) k = Math.max(1.5, r.d - 0.6); trazerPessoa(w, l, a, 'vizinho', a.x + p.x / h * k, a.z + p.z / h * k, Math.max(20, a.vida)); return; }
      m = 1.6; for (const o of w.corpos) { if (o.tipo === 'bandeira' || o.fim || o.origem !== undefined || o.m < 3) continue; const n = Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z), k = Math.hypot(o.x - l.x - q.x * n, o.y - l.y - q.y * n, o.z - l.z - q.z * n) - (o.rb || o.r) * 0.6; if (n < 15 && k < m) { m = k; a = o; } } return a && trazerCoisa(w, l, a) ? undefined : false;
    }
    if (b === 'lovetrain') { w.campos.push({ id: novoId(w, 'k'), tipo: 'lovetrain', dono: l.id, quem: l.id, x: l.x, y: l.y, z: l.z, px: l.x, py: l.y, pz: l.z, R: VAO_R, r: 1.4, vida: 5, total: 5, dentro: true, exposto: null, ecos: [], feriu: {}, deStand: true }); fato(w, 'loveTrain', { x: l.x, y: l.y, z: l.z, quem: l.id, ligado: true }); }
  },
  passo(w, l, h) {
    const d = l.stand.d; if (d.carregando > 0 && (d.carregando -= h) <= 0) { d.carregando = 0; d.balas = 6; }
    if (d.dobra) { const f = w.corpos.find(c => c.id === d.dobra.id); d.dobra.t += h; if (!f || d.dobra.t > 0.7) { d.dobra = null; if (f) F.tirarCorpo(w, f); } else { const n = espremido(w, l); if (n) atravessar(w, l, n); } } // se levarem o pano embora, não há sanduíche
    if (d.fora) { const o = d.fora; o.t -= h; const x = l.x - o.x, z = l.z - o.z, n = Math.hypot(x, z); if (n > FORA_ALCANCE) { l.x = o.x + x / n * FORA_ALCANCE; l.z = o.z + z / n * FORA_ALCANCE; } if (l.camada !== 'mundo:' + l.id) { d.fora = null; l.stand.rec.bandeira = 5; } else if (o.t <= 0 && apoiado(w, l) || o.t < FORA_MAX - 0.25 && l.cmd.b.rajada && apoiado(w, l)) voltarDoMundo(w, l); else return; }
    const c = noVao(w, l); if (rajada(w, l, h, c ? { E: 520, cadencia: 7, custo: 0.2, tipo: 'cutilada' } : { E: 1050, cadencia: 9, custo: 0.28, tipo: 'cutilada' }) && c && l.s) c.exposto = { x: l.s.x, y: l.s.y, z: l.s.z, ate: w.t + 0.4 };
    for (const k in d.desvio) if (w.t - d.desvio[k] > 1) delete d.desvio[k];
  },
  acabar(w, l) { const d = l.stand.d; delete l.entreMundos; if (d.fora && l.camada === 'mundo:' + l.id) delete l.camada; w.campos = w.campos.filter(c => !(c.tipo === 'lovetrain' && c.dono === l.id)); for (const o of w.lutadores.slice()) if (o.copia?.dono === l.id && !o.morto) { w.lutadores = w.lutadores.filter(q => q !== o); fato(w, 'voltou', { x: o.x, y: o.y, z: o.z, id: o.id, de: o.identidade }); } },
  situacao(w, l) {
    const d = l.stand.d, t = tremDe(w, l), n = w.lutadores.filter(o => !o.morto && o.copia?.papel === 'outroEu' && o.copia.dono === l.id).length;
    return [{ botao: 'rajada' }, { botao: 'revolver', texto: d.balas ? String(d.balas) : 'recarregando', progresso: d.balas ? d.balas / 6 : 1 - d.carregando / 3, bloqueado: !d.balas }, { botao: 'bandeira', ligado: !!d.fora, progresso: d.fora ? Math.max(0, d.fora.t) / FORA_MAX : 0, texto: d.fora ? 'voltar' : undefined }, { botao: 'outroeu', ligado: n > 0, texto: n ? n + (n > 1 ? ' vivos' : ' vivo') : undefined, bloqueado: n >= 2 }, { botao: 'vizinho' }, { botao: 'lovetrain', ligado: !!t, progresso: t ? t.vida / t.total : 0, texto: t && !t.dentro ? 'fora do vão' : undefined }];
  },
  ia: {
    distancia: (w, l, ctx) => { const t = tremDe(w, l); if (l.stand.d.fora) return ctx.fuga ? [12, 24] : [0.6, 1.6]; if (t?.dentro) return [1.2, 2.6]; if (w.lutadores.some(o => o.copia?.papel === 'vizinho' && o.copia.dono === l.id && !o.morto)) return [1.4, 2.8]; return ctx.vida < 0.35 ? [12, 22] : ctx.alvo?.tonto > 0 || ctx.alvo?.costas ? [1.2, 2.4] : [6, 13]; },
    avaliar(w, l, ctx) {
      const r = [], d = l.stand.d, a = ctx.alvo, pr = ctx.pronto, am = ctx.ameacas || [], grave = am.filter(q => q.t < 0.55 && q.E > 1800), t = tremDe(w, l), eus = w.lutadores.filter(o => !o.morto && o.copia?.papel === 'outroEu' && o.copia.dono === l.id).length;
      if (d.fora) { // no outro mundo: andar até as costas dele e só então voltar batendo
        if (!a) { if (d.fora.t < 1) r.push({ botao: 'bandeira', valor: 0.9, motivo: 'voltar' }); return r; } const at = Math.sin(a.olhar ?? 0) * (l.x - a.x) + Math.cos(a.olhar ?? 0) * (l.z - a.z) < 0; if (a.dist < 2.2 && (at || d.fora.t < 1.6)) r.push({ botao: 'rajada', valor: 0.97, segura: 1.3, motivo: 'surgir nas costas' }); if (ctx.fuga && d.fora.t < 1.2) r.push({ botao: 'bandeira', valor: 0.8, motivo: 'voltar longe' }); return r;
      }
      if (pr('bandeira') && !t?.dentro && (grave.length || ctx.fuga && a && a.dist < 5 || l.tonto > 0.4 && a && a.dist < 3)) r.push({ botao: 'bandeira', valor: grave.some(q => q.E > 4000) ? 0.96 : 0.84, mover: ctx.fuga ? 'longe' : 'perto', motivo: 'sumir no instante do golpe' });
      if (pr('outroeu') && !grave.length && (!a || a.dist > 7 || eus === 0 && a.dist > 4)) r.push({ botao: 'outroeu', valor: eus === 0 ? 0.82 : a ? 0.45 : 0.36, motivo: 'corpo reserva' });
      if (!a) return r;
      if (pr('lovetrain') && a.dist < 13 && (ctx.vida < 0.7 || (ctx.inimigos || []).filter(i => i.dist < 14).length > 1 || am.length > 1 || a.nivel > 0)) r.push({ botao: 'lovetrain', valor: 0.86, motivo: 'a desgraça vai para outro' });
      if (a.visto && a.dist < 3) r.push({ botao: 'rajada', valor: (t?.dentro ? 0.6 : 0.64) + (a.tonto > 0 || a.costas ? 0.2 : 0), segura: t?.dentro ? 0.3 : a.tonto > 0 ? 1.3 : 0.6, motivo: 'cutiladas' }); // no vão, toque curto: a ferida resolve
      if (pr('vizinho') && a.visto && a.dist < 13 && a.dist > 1.5) r.push({ botao: 'vizinho', valor: (a.parede < 4.5 ? 0.78 : 0.5) + (a.tonto > 0 ? 0.12 : 0) + (a.dist < 3 ? -0.25 : 0), mira: a, motivo: 'pôr a cópia atrás dele' });
      if (pr('revolver') && a.visto && a.dist > 2.8 && a.dist < 40) r.push({ botao: 'revolver', valor: (a.dist < 18 ? 0.5 : 0.38) + (!a.chao || a.tonto > 0 ? 0.1 : 0) - (t?.dentro ? 0.12 : 0), mira: ctx.mirar(a, 330, 1), motivo: 'tiro' });
      if (pr('bandeira') && !t && a.dist > 3 && a.dist < 9 && l.folego > 0.5 && a.visto && !a.costas && (a.preparo || ctx.sorte?.() < 0.12)) r.push({ botao: 'bandeira', valor: 0.55, mover: 'perto', motivo: 'chegar por trás' });
      const v = w.lutadores.find(o => o.copia?.papel === 'vizinho' && o.copia.dono === l.id && !o.morto); if (v && a.dist < 3 && a.id === v.copia.de) r.push({ botao: 'rajada', valor: 0.85, segura: 0.9, mira: { x: v.x, y: v.y, z: v.z }, motivo: 'empurrar contra a própria cópia' });
      return r;
    },
    combos: [
      { nome: 'Contra a própria cópia', valor: 0.84, quando: (w, l, x) => !!x.alvo && x.ve && x.pronto('vizinho') && x.alvo.dist > 1.5 && x.alvo.dist < 9 && l.folego > 0.55, aborta: (w, l, x) => !x.alvo || l.tonto > 0,
        passos: [{ botao: 'vizinho', mira: (w, l, x) => x.alvo, andar: 'perto' }, { andar: 'perto', ate: (w, l, x) => x.alvo.dist < 2.4, max: 1.8 }, { botao: 'rajada', segura: 1.5, mira: (w, l, x) => w.lutadores.find(o => o.copia?.dono === l.id && o.copia.de === x.alvo.id) || x.alvo, andar: 'perto' }, { botao: 'revolver', mira: (w, l, x) => x.mirar(x.alvo, 330, 1), andar: 'tras' }] },
      { nome: 'Pelas costas', valor: 0.72, quando: (w, l, x) => !!x.alvo && x.ve && x.pronto('bandeira') && l.chao && !l.stand.d.fora && !tremDe(w, l) && l.folego > 0.55 && x.alvo.dist > 3.5 && x.alvo.dist < 10, aborta: (w, l, x) => !x.alvo,
        passos: [{ botao: 'bandeira', andar: 'perto', ate: (w, l) => !!l.stand.d.fora, max: 0.8 }, { andar: 'perto', ate: (w, l, x) => x.alvo.dist < 1.9 && l.stand.d.fora?.t < FORA_MAX - 0.4 || !l.stand.d.fora, max: 2.6 }, { botao: 'rajada', segura: 1.1, mira: (w, l, x) => x.alvo, andar: 'perto' }, { botao: 'revolver', mira: (w, l, x) => x.mirar(x.alvo, 330, 1) }] },
      { nome: 'Toque e recuo', valor: 0.8, nivel: 1, quando: (w, l, x) => !!x.alvo && !!tremDe(w, l)?.dentro && x.alvo.dist < 6 && l.folego > 0.2, aborta: (w, l, x) => !x.alvo || !tremDe(w, l), passos: [{ andar: 'perto', ate: (w, l, x) => x.alvo.dist < 2.5, max: 1.4 }, { botao: 'rajada', segura: 0.32, mira: (w, l, x) => x.alvo, andar: 'perto' }, { botao: 'revolver', mira: (w, l, x) => x.mirar(x.alvo, 330, 1), andar: 'tras', ate: () => true }, { andar: 'tras', espera: 0.3 }] },
    ],
  },
});

