// O que todo Stand tem em comum: cadastro, botões, corpo preso por mola, soco em rajada e golpe carregado.
import { DT, limitar, sorteio } from '../sim/base.js';
import { sistemas, fato } from '../sim/mundo.js';
import { alturaEm, noLugar } from '../sim/voxel.js';
import { lei } from '../sim/leis.js';
import * as F from '../sim/fisica.js';

export const STANDS = {};
export function registrar(S) { S.alcance ??= 2; S.forca ??= 2500; S.botoes.forEach(b => { b.nivel ??= 0; b.recarga ??= 0; b.modo ??= 'toque'; b.folego ??= 0; });
  // botão que não faria nada agora aparece apagado, em vez de parecer quebrado
  const sit = S.situacao; S.situacao = (w, l) => { const r = sit?.(w, l) || []; if (S.impedido) for (const b of botoesDe(l)) if (S.impedido(w, l, b.id)) { const s = r.find(q => q.botao === b.id); if (!s) r.push({ botao: b.id, bloqueado: true }); else if (!s.ligado) s.bloqueado = true; } return r; };
  STANDS[S.id] = S; return S;
}
export const moduloDe = l => l.stand && STANDS[l.stand.id];
export const botoesDe = l => moduloDe(l)?.botoes.filter(b => b.nivel <= l.stand.nivel && (b.ateNivel === undefined || l.stand.nivel <= b.ateNivel)) || [];

export function darStand(w, l, id, nivel = 0) {
  if (l.stand) tirarStand(w, l);
  l.stand = { id, nivel, rec: {}, d: {}, preparo: null }; const S = STANDS[id];
  l.s = S.semCorpo ? null : { x: l.x, y: l.y, z: l.z, vx: 0, vy: 0, vz: 0, r: 0.5, m: 40, giro: l.olhar, fora: 0, chamado: 1.5, pose: 'surgir', poseT: 0, alvo: null, lado: 1 };
  S.iniciar?.(w, l); fato(w, 'stand', { x: l.x, y: l.y, z: l.z, quem: l.id, stand: id, nivel });
}
export function tirarStand(w, l) { moduloDe(l)?.acabar?.(w, l); l.stand = null; l.s = null; }
export function melhorar(w, l) { const S = moduloDe(l); if (!S || l.stand.nivel >= (S.nivelMax ?? 1)) return false; l.stand.nivel++; S.melhorar?.(w, l); fato(w, 'stand', { x: l.x, y: l.y, z: l.z, quem: l.id, stand: l.stand.id, nivel: l.stand.nivel }); return true; }

// ---------- botões ----------
export function podeUsar(w, l, b) {
  const s = l.stand; if (!s || l.morto || l.tonto > 0 && !b.tonto || l.ritmo === 0 || s.preparo && !b.livre) return false;
  return !(s.rec[b.id] > 0) && l.folego >= b.folego && !(moduloDe(l).impedido?.(w, l, b.id));
}
export function gastar(l, b) { l.stand.rec[b.id] = b.recarga; l.folego = Math.max(0, l.folego - b.folego); }
function disparar(w, l, b, mira) {
  const S = moduloDe(l); if (S.usar(w, l, b.id, mira) !== false) { gastar(l, b); fato(w, 'usou', { x: l.x, y: l.y, z: l.z, quem: l.id, stand: S.id, botao: b.id, deStand: true }); }
}
// Toque dado um instante antes da hora: vale assim que der, uma vez só, pelo último botão apertado. Recarga curtinha existe para não contar dois toques: essa continua ignorando.
const ADIANTA = 0.2;
const adiantavel = (w, l, b) => b.modo === 'toque' && l.stand?.preparo?.botao !== b.id && !(l.stand?.rec[b.id] > 0 && b.recarga <= 0.5) && !moduloDe(l)?.impedido?.(w, l, b.id);
const miraDe = l => l.cmd.mira || { x: l.x + Math.sin(l.olhar) * 10, y: l.y, z: l.z + Math.cos(l.olhar) * 10 };
export { miraDe };
sistemas.agir = (w, dt) => { for (const l of w.lutadores.slice()) if (l.morto) { if (l.stand) tirarStand(w, l); } else noLugar(w, l, () => agir(w, l, dt)); };
function agir(w, l, dt) {
  {
    let espera = null; const h = dt * l.ritmo, S = moduloDe(l), ap = l.cmd.b, antes = l.antes, ausente = l.vazio > 0 || l.semVontade > 0; if (!h) return; // sem tempo, sem ação: o botão é lido quando ele voltar
    l.tonto = Math.max(0, l.tonto - h); l.folego = Math.min(1, l.folego + h * 0.22);
    if (S) {
      const s = l.stand; for (const k in s.rec) if ((s.rec[k] -= h) <= 0) delete s.rec[k];
      if (s.preparo) { const p = s.preparo; if (l.tonto > 0 || ausente) { s.preparo = null; fato(w, 'interrompido', { x: l.x, y: l.y, z: l.z, quem: l.id }); } else if ((p.resta -= h) <= 0) { s.preparo = null; const b = S.botoes.find(q => q.id === p.botao); disparar(w, l, b, miraDe(l)); } }
      const g = antes.espera; if (g && !l.bot && !ausente && g.stand === S.id && (g.resta -= h) > 0) espera = g; // aperto adiantado, à espera de poder valer
      for (const b of botoesDe(l)) {
        const a = !!ap[b.id], x = !!antes[b.id], vai = b.modo === 'mira' ? x && !a : a && !x, quer = vai && !ausente && !ap['nao_' + b.id]; // 'mira' age ao soltar
        if ((quer || espera?.botao === b.id) && podeUsar(w, l, b)) { espera = null; if (b.preparo) { s.preparo = { botao: b.id, resta: b.preparo, total: b.preparo }; fato(w, 'preparou', { x: l.x, y: l.y, z: l.z, quem: l.id, stand: S.id, botao: b.id, deStand: true }); } else disparar(w, l, b, miraDe(l)); }
        else if (quer && !l.bot && adiantavel(w, l, b)) espera = { botao: b.id, stand: S.id, resta: ADIANTA };
        else if (x && !a && b.modo === 'segurar') S.soltar?.(w, l, b.id, miraDe(l));
      }
      S.passo?.(w, l, h); if (l.s) levarStand(w, l, h);
    } else if (ap.rajada && !(l.socoT > 0)) { l.socoT = 0.42; const m = rumo(l), a = mirado(w, l, 2.6, 0.9); if (a && l.chao && Math.hypot(a.x - l.x, a.z - l.z) > 1.1) F.empurrar?.(w, l, m.x * l.m * 4, 0, m.z * l.m * 4); /* dá um passo junto */ F.socar?.(w, l, { x: l.x, y: l.y, z: l.z }, m, 1.4, 0.5, 1200, { tipo: 'soco', impulso: 0.5 }); fato(w, 'soco', { x: l.x + m.x * 0.8, y: l.y, z: l.z + m.z * 0.8, quem: l.id }); }
    if (l.socoT > 0) l.socoT -= h;
    l.antes = {}; for (const k in ap) if (ap[k]) l.antes[k] = true; if (espera) l.antes.espera = espera; // mora com os apertos: quem volta no tempo traz os de agora
  }
}
export function rumo(l, de = l, mira = miraDe(l)) { const x = mira.x - de.x, y = mira.y - de.y, z = mira.z - de.z, d = Math.hypot(x, y, z) || 1; return { x: x / d, y: y / d, z: z / d, d }; }

// ---------- o corpo do Stand ----------
// Nunca é posição copiada: uma mola o leva ao lugar desejado, e ele atrasa, passa um pouco e volta.
// Chamar com l.s.pose e l.s.alvo já decididos. `chamado` > 0 mantém ele para fora.
export function chamar(l, pose, alvo = null, tempo = 2.5) { const s = l.s; if (!s) return; if (s.pose !== pose) { s.pose = pose; s.poseT = 0; } s.alvo = alvo ? { x: alvo.x, y: alvo.y, z: alvo.z } : null; s.chamado = Math.max(s.chamado, tempo); } // só o ponto: guardar o lutador criaria um laço nas fotos
function levarStand(w, l, h) {
  const s = l.s, S = moduloDe(l); s.poseT += h; s.chamado = Math.max(0, s.chamado - h);
  if (s.chamado <= 0 && s.pose !== 'guarda') { s.pose = 'guarda'; s.poseT = 0; s.alvo = null; }
  s.fora = limitar(s.fora + (s.chamado > 0 ? h / 0.2 : -h / 0.35), 0, 1);
  const sn = Math.sin(l.olhar), cs = Math.cos(l.olhar); let x, y, z, w0 = 11, zeta = 0.75;
  if (s.alvo && s.chamado > 0) { const dx = s.alvo.x - l.x, dy = s.alvo.y - l.y, dz = s.alvo.z - l.z, d = Math.hypot(dx, dy, dz) || 1, k = Math.min(1, Math.max(0.2, (d - 0.9)) / d, S.alcance / d); x = l.x + dx * k; y = l.y + dy * k; z = l.z + dz * k; w0 = 26; zeta = 0.85; }
  else { x = l.x - sn * 0.7 + cs * 0.45 * s.lado; z = l.z - cs * 0.7 - sn * 0.45 * s.lado; y = l.y + 0.55 + Math.sin(w.t * 1.6) * 0.06; }
  y = Math.max(y, alturaEm(w, x, z) + s.r);
  if (s.fora <= 0) { s.x = l.x; s.y = l.y; s.z = l.z; s.vx = l.vx; s.vy = l.vy; s.vz = l.vz; return; }
  const n = Math.max(1, Math.ceil(h * 60)), q = h / n; for (let i = 0; i < n; i++) for (const [p, v, a, u] of [['x', 'vx', x, l.vx], ['y', 'vy', y, l.vy], ['z', 'vz', z, l.vz]]) { s[v] += (w0 * w0 * (a - s[p]) - 2 * zeta * w0 * (s[v] - u)) * q; s[p] += s[v] * q; }
  if (Math.hypot(s.x - l.x, s.y - l.y, s.z - l.z) > S.alcance + 6) { s.x = l.x; s.y = l.y; s.z = l.z; s.vx = s.vy = s.vz = 0; }
}
// Um soco do Stand: sai da posição real dele. Devolve o que `socar` devolver.
export function socoDoStand(w, l, E, { alcance = 1.1, raio = 0.45, tipo = 'stand', ...info } = {}) {
  const s = l.s || l, m = rumo(l, s); const r = F.socar?.(w, l, { x: s.x, y: s.y, z: s.z }, m, alcance, raio, E, { tipo, stand: l.stand.id, ...info });
  fato(w, 'soco', { x: s.x + m.x * alcance, y: s.y + m.y * alcance, z: s.z + m.z * alcance, quem: l.id, E, stand: l.stand.id, deStand: true, dx: m.x, dy: m.y, dz: m.z }); return r;
}
// Rajada: chamar todo passo enquanto o botão está apertado. `cadencia` em socos por segundo.
export function rajada(w, l, dt, { E = 1100, cadencia = 12, custo = 0.3, ...info } = {}) {
  const d = l.stand.d; if (!l.cmd.b.rajada || l.tonto > 0 || l.folego < 0.03 || l.stand.preparo) { d.rajT = 0; return false; }
  const m = miraDe(l), q = rumo(l), alc = Math.min(moduloDe(l).alcance, Math.max(1, q.d - 0.9)); chamar(l, 'rajada', { x: l.x + q.x * (alc + 0.9), y: l.y + q.y * (alc + 0.9), z: l.z + q.z * (alc + 0.9) }, 0.5);
  if (!d.rajT) { d.rajT = 1e-3; fato(w, 'grito', { x: l.x, y: l.y, z: l.z, quem: l.id, txt: moduloDe(l).grito, deStand: true }); }
  l.folego = Math.max(0, l.folego - custo * dt); d.rajT += dt; if (d.rajT < 0.12) return true; // antecipação
  d.rajA = (d.rajA || 0) + dt * cadencia; while (d.rajA >= 1) { d.rajA--; socoDoStand(w, l, E * (0.8 + sorteio(w) * 0.4), info); } return true;
}
// ---------- feridas que andam e partes que se soltam ----------
/* Leis do corpo, valem para qualquer um:
   l.feridas: [{ id, s: m até um ponto vital, v: m/s, E: J ao chegar, autor, tipo }]
   l.giroInf: { ex,ey,ez (eixo), w (rad/s), sentido: ±1, x,y,z (onde foi atingido), camada, autor, desde } rotação que não se perde (quem a cria é tusk.js)
   Botão geral `arrancar` (cmd.b.arrancar), só quando podeArrancar(l): gasta 25 de vida e atira longe a parte ferida ou girando. */
export function ferirAndando(w, l, f) { (l.feridas ||= []).push({ id: 'f' + w.proximo++, s: l.r, v: 0.3, E: 2000, desde: w.t, ...f }); fato(w, 'feridaAnda', { x: l.x, y: l.y, z: l.z, alvo: l.id, tipo: f.tipo }); }
export const ARRANCAR = 25;
export const podeArrancar = l => !l.morto && l.vida > ARRANCAR && !!(l.giroInf || l.feridas?.length);
export function arrancar(w, l, mira = miraDe(l)) {
  if (!podeArrancar(l)) return null; const g = l.giroInf, m = rumo(l, l, mira), autor = l.id;
  const c = F.criarCorpo?.(w, { tipo: 'parte', de: l.id, x: l.x + m.x * 0.7, y: l.y + m.y * 0.7 + 0.1, z: l.z + m.z * 0.7, vx: l.vx + m.x * 15, vy: l.vy + m.y * 15 + 2, vz: l.vz + m.z * 15, r: 0.16, m: 4, vida: 12, autor, ...(g ? { giroInfinito: true, sentido: g.sentido, eixo: [g.ex, g.ey, g.ez], wx: g.ex * g.w, wy: g.ey * g.w, wz: g.ez * g.w } : {}) });
  const culpa = g?.autor ?? l.feridas?.[0]?.autor; delete l.giroInf; l.feridas = []; if (l.giro3) l.giro3.x = l.giro3.y = l.giro3.z = 0;
  F.ferir(w, l, { dano: ARRANCAR, autor: culpa, tipo: 'arrancar', proprio: true }); fato(w, 'arrancou', { x: l.x, y: l.y, z: l.z, quem: l.id, corpo: c?.id }); return c;
}
// Bots: vale perder 25 quando o que está no corpo vai custar mais. Quem é novato demora a perceber.
lei('ideia', (w, l, x, r) => {
  if (!podeArrancar(l) || x.leitura < 0.3) return; const g = l.giroInf, fim = (l.feridas || []).reduce((n, f) => n + Math.max(0, (f.E - 200) / 100), 0), junto = g ? 40 : fim; if (junto < ARRANCAR + 3 && !(fim >= l.vida && l.vida > ARRANCAR + 3)) return;
  r.push({ botao: 'arrancar', valor: 0.97, segura: 0.1, firme: false, mira: x.alvo?.visto ? x.alvo : undefined, motivo: 'perder a parte, salvar o resto' });
});
lei('comando', (w, l, cmd) => { if (cmd.b.arrancar && !l.antes.arrancar && l.ritmo > 0) arrancar(w, l); });
lei('passo', (w, dt) => {
  for (const l of w.lutadores) {
    if (!l.feridas?.length || l.morto || !l.ritmo) continue; const h = dt * l.ritmo;
    for (const f of l.feridas.slice()) if ((f.s -= f.v * h) <= 0) { l.feridas = l.feridas.filter(q => q !== f); F.ferir(w, l, { E: f.E, autor: f.autor, tipo: f.tipo, proprio: true }); if (l.morto || !l.feridas) break; }
  }
});
// Quando um Stand é atingido, o dano vai para o dono: `alvo.dono` resolve isso no lado da física.
export { lei, DT };

// ---------- ferramentas dos poderes ----------
// Um lugar particular (outro mundo, buraco) deixou de existir: tudo que estava nele volta para o de todos. Quem gira sem parar também: o giro prende o corpo ao lugar onde ele está.
export function largarCamada(w, nome) { for (const lista of [w.lutadores, w.corpos, w.tiros, w.campos]) for (const o of lista) { if (o.camada === nome) delete o.camada; if (o.giroInf?.camada === nome) o.giroInf.camada = 0; } }
export const outros = (w, l) => w.lutadores.filter(o => o.id !== l.id && !o.morto && (o.camada || 0) === (l.camada || 0));
export const mirado = (w, l, max = 40, folga = 1.2) => { // lutador mais perto da linha da mira
  const m = rumo(l); let r = null, melhor = folga; for (const o of outros(w, l)) { const x = o.x - l.x, y = o.y - l.y, z = o.z - l.z, t = x * m.x + y * m.y + z * m.z; if (t < 0 || t > max) continue; const f = Math.hypot(x - m.x * t, y - m.y * t, z - m.z * t) - t * 0.04; if (f < melhor) { melhor = f; r = o; } } return r;
};
export const lutador = (w, id) => w.lutadores.find(o => o.id === id);
/* Para a IA. `ameaca(ctx, s)`: a pior que chega em até `s` segundos, ou null.
   Combos: [{ nome, quando(w, l, ctx) => valor 0..1, passos: [{ botao, segura, espera, mira(w, l, ctx) => ponto, se(w, l, ctx) => bool, ate(w, l, ctx) => bool, max, mover: 'perto'|'longe'|'costas'|'lado' }] }].
   Cada passo espera `espera` s depois do anterior, aperta por `segura` s (0 = toque) e só acontece se `se` for verdade; senão o combo acaba. */
export const ameaca = (ctx, s = 1) => { let r = null; for (const a of ctx.ameacas || []) if ((a.chegaEm ?? a.t) <= s && (!r || a.E > r.E)) r = a; return r && { ...r, chegaEm: r.chegaEm ?? r.t, origem: r.origem ?? (r.x === undefined ? null : { x: r.x, y: r.y, z: r.z }) }; };
export const preparando = a => a.preparo || a.stand?.preparo || null; // gesto que dá para ver de fora
export const atras = (a, d = 1.5) => ({ x: a.x - Math.sin(a.olhar ?? 0) * d, y: a.y, z: a.z - Math.cos(a.olhar ?? 0) * d }); // ponto cego de alguém
export const pronto = (l, id) => !!l.stand && !(l.stand.rec[id] > 0);
// Onde o alvo estará quando algo a `v` m/s chegar nele.
export const antecipar = (l, a, v = 200) => { const t = Math.min(1.2, Math.hypot(a.x - l.x, a.y - l.y, a.z - l.z) / v); return { x: a.x + a.vx * t, y: a.y + (a.chao ? 0 : a.vy * t), z: a.z + a.vz * t }; };
// Golpe único: o Stand se lança da pessoa até o alvo (no máximo `alcance` m) e bate no caminho. Vale mesmo se ele ainda estava recolhido.
export function estocada(w, l, E, { alcance = 3, raio = 0.5, tipo = 'golpe', pose = 'golpe', ...info } = {}) {
  const S = moduloDe(l), m = rumo(l), s = l.s, alc = limitar(m.d + 0.3, 1.2, Math.min(alcance, S.alcance)); chamar(l, pose, miraDe(l), 0.8);
  if (s) { s.poseT = 0; s.fora = Math.max(s.fora, 0.6); const k = Math.min(1, alc / 3) * 16; s.vx += m.x * k; s.vy += m.y * k; s.vz += m.z * k; }
  const r = F.socar(w, l, { x: l.x, y: l.y + 0.1, z: l.z }, m, alc, raio, E, { tipo, stand: l.stand.id, ...info });
  fato(w, 'soco', { x: l.x + m.x * alc, y: l.y + 0.1 + m.y * alc, z: l.z + m.z * alc, quem: l.id, E, stand: l.stand.id, deStand: true, dx: m.x, dy: m.y, dz: m.z }); return r;
}
