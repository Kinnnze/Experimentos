// Tusk ACT 1 a 4 (Johnny Joestar). As unhas são tiros de verdade: pouca massa e muito giro (½·I·ω²).
/* Leis:
   Áurea: carregar enrola a espiral; a cada quarto de volta o passo encolhe φ vezes e a energia do giro cresce (E₀·φ² no fim).
   Buraco: uma ausência. Não tem massa, anda pela superfície e só passa por contato.
   ACT 3: o corpo entra no próprio buraco (outra camada) e sai por outro, com a mesma velocidade.
   ACT 4: rotação infinita. Nunca perde energia, então ignora a métrica do espaço e o ritmo do tempo, e abre a parede entre camadas. Nasce de qualquer velocidade acumulada.
   TIROS: 'unha' (ACT 1), 'unhaAurea' (ACT 2, d.k = espiral completa 0..1), 'unhaInfinita' (ACT 4: giroInfinito, sentido ±1)
   CAMPOS: buraco { dono, x,y,z, nx,ny,nz, r, vida, presa, em: id do corpo que ele atravessa | null } (todos veem)
           portal { dono, papel: 'entrada'|'saida', x,y,z, nx,ny,nz, r, vida } (todos veem)
   LUTADOR: l.giroInf e l.feridas (comum.js). CORPO: 'parte' com giroInfinito.
   l.stand.d: { unhas: [10 × s que faltam para crescer], mao, ato (1 a 4, o que aparece agora), espiral (0..1), referencia (bool), segura, patins (s), carga (0..1 do ACT 4), vel, ato4 (s em campo), dentro: { t, v, sx,sy,sz, nx,ny,nz } | null, maoFora: { x,y,z, ate } }
   EVENTOS: unha {quem, ato, dx,dy,dz} · buraco {x,y,z, quem} · buracoEntrou {alvo, quem} · patins {quem} · entrouBuraco / saiuBuraco {quem, dx,dy,dz} · cortou {alvo} · cargaCheia {quem} (soDe)
            giroInfinito {alvo, autor, sentido} · giroAnulado {alvo} */
import { DT, limitar, sorteio } from '../sim/base.js';
import { fato, novoId, vivos } from '../sim/mundo.js';
import { lei, mesmaCamada, distReal } from '../sim/leis.js';
import { raio, solidoEm, alturaEm, superficieEm, SUP, noLugar } from '../sim/voxel.js';
import * as F from '../sim/fisica.js';
import { registrar, rumo, miraDe, chamar, socoDoStand, ferirAndando, largarCamada } from './comum.js';

const PHI = (1 + Math.sqrt(5)) / 2, E0 = 700, M_UNHA = 0.004, R_UNHA = 0.03, I_UNHA = 0.4 * M_UNHA * R_UNHA * R_UNHA;
const CHEIA = 0.95, CUSTO4 = 3200, GIRO4 = 4000, ESPIRAL = 0.45; // J tirados do movimento, J no giro, s para fechar a espiral
const achar = (w, id) => w.lutadores.find(l => l.id === id);
const prontas = d => d.unhas.reduce((n, t) => n + (t <= 0), 0);
function gastarUnha(d, tempo) { const i = d.unhas.findIndex(t => t <= 0); if (i < 0) return false; let fila = 0; if (tempo < 2) for (const t of d.unhas) if (t > 0 && t < 5.6) fila = Math.max(fila, t); d.unhas[i] = tempo < 2 ? Math.min(5.5, fila + tempo) : tempo; return true; }
// De onde o tiro sai: da mão, ou da boca do buraco de saída se o corpo está dentro dele.
function boca(l) { const d = l.stand.d, o = d.dentro; return o ? { x: o.sx + o.nx * 0.25, y: o.sy + o.ny * 0.25, z: o.sz + o.nz * 0.25 } : { x: l.x + Math.cos(l.olhar) * 0.3 * d.mao, y: l.y + 0.1, z: l.z - Math.sin(l.olhar) * 0.3 * d.mao }; }
function disparar(w, l, mira, ato, k = 0, desvio = 0) {
  const d = l.stand.d; d.mao = -(d.mao || 1); const b = boca(l), q = rumo(l, b, mira), cd = Math.cos(desvio), sd = Math.sin(desvio), dx = q.x * cd + q.z * sd, dz = q.z * cd - q.x * sd, dy = q.y;
  const E = ato === 1 ? E0 : ato === 2 ? E0 * PHI ** (2 * k) : GIRO4, om = Math.sqrt(2 * E / I_UNHA), v = ato === 4 ? 120 : 150, eixo = ato === 1 ? [0, 1, 0] : [dx, dy, dz], s = ato === 4 ? d.mao : 1;
  F.atirar(w, l, { tipo: ato === 1 ? 'unha' : ato === 2 ? 'unhaAurea' : 'unhaInfinita', x: b.x + dx * 0.45, y: b.y + dy * 0.45, z: b.z + dz * 0.45, vx: dx * v + (d.dentro ? 0 : l.vx * 0.3), vy: dy * v, vz: dz * v + (d.dentro ? 0 : l.vz * 0.3), r: R_UNHA, m: M_UNHA, leve: 0.2, vida: ato === 1 ? 0.13 : ato === 2 ? 0.2 : 1, camada: d.dentro ? 0 : l.camada || 0, wx: eixo[0] * om * s, wy: eixo[1] * om * s, wz: eixo[2] * om * s, d: { ato, k }, ...(ato === 4 ? { giroInfinito: true, sentido: d.mao, fura: 4500 } : {}) });
  if (d.dentro) d.maoFora = { ...b, ate: w.t + 0.3 }; d.ato = ato; chamar(l, 'apontar', mira, 0.8); fato(w, 'unha', { ...b, quem: l.id, ato, dx, dy, dz });
}

// ---------- rotação infinita: não perde energia, em lugar nenhum ----------
lei('espaco', (w, e, d) => { if (e.giroInfinito) e.passoCheio = [d.x, d.y, d.z]; }, -100);
lei('espaco', (w, e, d) => { if (e.giroInfinito) { d.x = e.passoCheio[0]; d.y = e.passoCheio[1]; d.z = e.passoCheio[2]; } }, 100);
lei('metrica', (w, a, b, d) => a.giroInfinito ? Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) : d, 100);
lei('ritmo', (w, e, r) => e.giroInfinito ? Math.max(r, 0.15) : r, 100);
export function girarSemFim(w, alvo, { autor, sentido, ex, ey, ez, x = alvo.x, y = alvo.y, z = alvo.z }) {
  if (alvo.morto) return; if (alvo.giroInf) { if (alvo.giroInf.sentido !== sentido && w.t - alvo.giroInf.desde > 0.2) { delete alvo.giroInf; if (alvo.giro3) delete alvo.giro3; fato(w, 'giroAnulado', { x, y, z, alvo: alvo.id }); } return; } // giro igual e contrário anula
  const n = Math.hypot(ex, ey, ez) || 1; alvo.giroInf = { ex: ex / n, ey: ey / n, ez: ez / n, w: 38, sentido, x, y, z, camada: alvo.camada || 0, autor, desde: w.t, dor: 0, toque: {} }; fato(w, 'giroInfinito', { x, y, z, alvo: alvo.id, autor, sentido });
}
lei('comando', (w, l, cmd) => { // quem gira sem parar não segura a mira nem o rumo
  const g = l.giroInf; if (!g) return; const a = Math.sin(w.t * 7.3) * 0.4 * g.sentido + Math.sin(w.t * 3.1) * 0.25, c = Math.cos(a), s = Math.sin(a);
  if (cmd.mira) { const x = cmd.mira.x - l.x, z = cmd.mira.z - l.z; cmd.mira = { x: l.x + x * c + z * s, y: cmd.mira.y, z: l.z + z * c - x * s }; }
}, 40);
function girarVitima(w, l, dt) {
  const g = l.giroInf, h = dt * Math.max(l.ritmo, 0.15), a = l.giro3 ||= { x: 0, y: 0, z: 0 }, k = Math.min(1, 6 * h); a.x += (g.ex * g.w * g.sentido - a.x) * k; a.y += (g.ey * g.w * g.sentido - a.y) * k; a.z += (g.ez * g.w * g.sentido - a.z) * k;
  if ((l.camada || 0) !== g.camada) { if (g.camada) l.camada = g.camada; else delete l.camada; } // fugir para outro mundo não adianta: o giro abre a parede de volta
  const x = g.x - l.x, y = g.y - l.y, z = g.z - l.z, d = Math.hypot(x, y, z), f = Math.min(25, d * 1) / (d || 1); if (d > 2.5) { l.vx += x * f * h; l.vy += Math.max(0, y) * f * h * 0.5; l.vz += z * f * h; }
  if ((g.dor += h) >= 0.25) { g.dor -= 0.25; F.ferir(w, l, { dano: 1, autor: g.autor, tipo: 'giroInfinito', giroInfinito: true, x: l.x, y: l.y, z: l.z }); if (l.morto) { delete l.giroInf; return; } }
  for (const o of w.lutadores) { if (o === l || o.morto || o.giroInf || !mesmaCamada(o, l)) continue; const perto = Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z) < o.r + l.r + 0.12; if (!perto) { delete g.toque[o.id]; continue; } if ((g.toque[o.id] = (g.toque[o.id] || 0) + h) > 0.5) girarSemFim(w, o, { autor: g.autor, sentido: g.sentido, ex: g.ex, ey: g.ey, ez: g.ez }); }
}

// ---------- o buraco que persegue ----------
function abrirBuraco(w, x, y, z, n, dono, em = null, camada = 0) {
  let presa = null, m = 25; for (const o of w.lutadores) { if (o.morto || o.id === dono || o.semRasto || (o.camada || 0) !== camada) continue; const d = Math.hypot(o.x - x, o.y - y, o.z - z); if (d < m) { m = d; presa = o.id; } }
  w.campos.push({ id: novoId(w, 'k'), tipo: 'buraco', dono, quem: dono, x, y, z, nx: n.x, ny: n.y, nz: n.z, r: 0.12, vida: 7.5, presa, em, desceu: 0, ...(camada ? { camada } : {}) }); fato(w, 'buraco', { x, y, z, quem: dono });
}
function entrarBuraco(w, l, dono) { ferirAndando(w, l, { s: l.r, v: 0.3, E: 2900, autor: dono, tipo: 'buraco' }); fato(w, 'buracoEntrou', { x: l.x, y: l.y, z: l.z, alvo: l.id, quem: dono }); }
function andarBuraco(w, c, dt) {
  if ((c.vida -= dt) <= 0) return false;
  for (const l of w.lutadores) if (!l.morto && l.id !== c.dono && mesmaCamada(l, c) && Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) < l.r + c.r + 0.06) { entrarBuraco(w, l, c.dono); return false; } // encostou, passou
  const p = achar(w, c.presa); if (!p || p.morto || !mesmaCamada(p, c)) { let m = 25, id = null; for (const o of w.lutadores) if (!o.morto && o.id !== c.dono && mesmaCamada(o, c)) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < m) { m = d; id = o.id; } } if (!id) return true; c.presa = id; return true; }
  if (c.em) { // atravessando uma coisa solta: quem encosta nela serve de ponte
    const o = w.corpos.find(q => q.id === c.em); if (!o) { c.em = null; return true; } const R = o.rb || o.r; const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, n = Math.hypot(x, y, z) || 1; c.x = o.x + x / n * Math.min(R, n); c.y = o.y + y / n * Math.min(R, n); c.z = o.z + z / n * Math.min(R, n); c.nx = x / n; c.ny = y / n; c.nz = z / n;
    c.desceu += dt; if (n < p.r + R + 0.15 && (!o.I || c.desceu > R / 5)) { entrarBuraco(w, p, c.dono); return false; } if (c.desceu > R / 5 + 0.1 && c.y - R * 0.5 < alturaEm(w, c.x, c.z) + 0.6) { c.y = alturaEm(w, c.x, c.z) + 0.01; c.em = null; c.livre = 0.4; } return true;
  }
  c.livre = Math.max(0, (c.livre || 0) - dt); if (!c.livre) for (const o of w.corpos) { if (o.semChoque || !mesmaCamada(o, c)) continue; const d = Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z); if (d < (o.rb || o.r) * 0.9 + 0.15) { c.em = o.id; c.desceu = 0; return true; } }
  const dx = p.x - c.x, dz = p.z - c.z, n = Math.hypot(dx, dz) || 1, u = 6 * dt, hx = n > 0.05 ? dx / n : 0, hz = n > 0.05 ? dz / n : 0, x = c.x + hx * Math.min(u, n), z = c.z + hz * Math.min(u, n), g = alturaEm(w, x, z);
  if (n < 0.3 && p.y - c.y > 0.8 && !solidoEm(w, x + 0.1, c.y + 0.1, z)) { c.nx = 0; c.ny = 1; c.nz = 0; return true; } // a presa está no ar: o buraco espera embaixo
  if (solidoEm(w, x + hx * 0.05, c.y + 0.06, z + hz * 0.05)) { c.y += u; c.nx = -hx; c.ny = 0; c.nz = -hz; return true; } // sobe a parede
  const b = raio(w, x, c.y + 0.06, z, 0, -1, 0, 30), piso = b ? b.y : g; if (c.y - piso > u + 0.1) { c.x = x; c.z = z; c.y -= u; c.nx = hx; c.ny = 0; c.nz = hz; } else { c.x = x; c.z = z; c.y = Math.max(piso, g) + 0.005; c.nx = 0; c.ny = 1; c.nz = 0; }
  return true;
}

// ---------- ACT 3 ----------
function entrar(w, l, mira) {
  const d = l.stand.d; if (!gastarUnha(d, 9)) return false; const q = rumo(l, l, mira), max = Math.min(20, q.d + 0.5), b = raio(w, l.x, l.y, l.z, q.x, q.y, q.z, max); let s;
  if (b) s = { x: b.x, y: b.y, z: b.z, nx: b.nx, ny: b.ny, nz: b.nz }; else { const x = limitar(l.x + q.x * max, 1, w.lado - 1), z = limitar(l.z + q.z * max, 1, w.lado - 1), y = l.y + q.y * max, c = raio(w, x, y + 0.2, z, 0, -1, 0, 60); s = c ? { x, y: c.y, z, nx: 0, ny: 1, nz: 0 } : { x, y: alturaEm(w, x, z), z, nx: 0, ny: 1, nz: 0 }; }
  const chao = { x: l.x, y: l.y - l.r, z: l.z, nx: 0, ny: 1, nz: 0 }; for (const [papel, p] of [['entrada', chao], ['saida', s]]) w.campos.push({ id: novoId(w, 'k'), tipo: 'portal', papel, dono: l.id, quem: l.id, ...p, r: 0.5, vida: 10.2, corte: {} });
  l.feridas = (l.feridas || []).filter(f => f.s < 0.07); // o buraco engole o que ainda não chegou ao centro
  d.dentro = { t: 10, v: Math.hypot(l.vx, l.vy, l.vz), sx: s.x, sy: s.y, sz: s.z, nx: s.nx, ny: s.ny, nz: s.nz }; l.camada = 'buraco:' + l.id; d.ato = 3; fato(w, 'entrouBuraco', { x: l.x, y: l.y, z: l.z, quem: l.id }); return true;
}
function sair(w, l) {
  const d = l.stand.d, o = d.dentro; if (!o) return; d.dentro = null; largarCamada(w, 'buraco:' + l.id); w.campos = w.campos.filter(c => !(c.tipo === 'portal' && c.dono === l.id));
  let x = o.sx + o.nx * (l.r + 0.05), y = o.sy + o.ny * (l.r + 0.05), z = o.sz + o.nz * (l.r + 0.05); for (let i = 0; i < 12 && solidoEm(w, x, y, z); i++) { x += o.nx * 0.25; y += o.ny * 0.25; z += o.nz * 0.25; } y = Math.max(y, alturaEm(w, x, z) + l.r);
  l.x = x; l.y = y; l.z = z; const v = Math.max(2.5, o.v); l.vx = o.nx * v; l.vy = o.ny * v; l.vz = o.nz * v; l.chao = false; l.stand.rec.buraco = 12; fato(w, 'saiuBuraco', { x, y, z, quem: l.id, dx: o.nx, dy: o.ny, dz: o.nz }); // a velocidade é a mesma; só a direção é a da saída
}

// O toque guarda como a coisa girava; se o golpe se confirmar ('acertou'), o corpo passa a girar igual.
lei('contato', (w, a, b) => { if (a.giroInfinito && b.tipo === 'lutador') b.vaiGirar = { autor: a.dono ?? a.de, sentido: a.sentido, ex: a.wx * a.sentido, ey: a.wy * a.sentido, ez: a.wz * a.sentido }; }, 100);
lei('passo', (w, dt) => {
  for (const l of w.lutadores) if (l.giroInf && !l.morto) girarVitima(w, l, dt);
  for (const e of w.eventos) {
    if (e.t === 'acertou' && !e.stand && (e.tipo === 'unhaAurea' || e.tipo === 'unhaInfinita')) { const l = achar(w, e.alvo); if (!l || l.morto) continue; if (e.tipo === 'unhaInfinita') { if (l.vaiGirar) girarSemFim(w, l, l.vaiGirar); } else entrarBuraco(w, l, e.dono); }
    else if (e.t === 'cravou' && e.tipo === 'unhaAurea' && !achar(w, e.alvo)) { const n = Math.hypot(e.vx, e.vy, e.vz) || 1, b = raio(w, e.x - e.vx / n * 0.2, e.y - e.vy / n * 0.2, e.z - e.vz / n * 0.2, e.vx / n, e.vy / n, e.vz / n, 0.6); abrirBuraco(w, b ? b.x : e.x, b ? b.y : e.y, b ? b.z : e.z, b ? { x: b.nx, y: b.ny, z: b.nz } : { x: -e.vx / n, y: -e.vy / n, z: -e.vz / n }, e.dono, w.corpos.some(c => c.id === e.alvo) ? e.alvo : null, e.camada || 0); }
  }
  for (const t of w.tiros) if (t.giroInfinito) { // força a parede entre dimensões: passa para a camada de quem estiver no caminho
    const v = Math.hypot(t.vx, t.vy, t.vz) || 1; let m = 6, c; for (const l of w.lutadores) { if (l.morto || l.id === t.dono) continue; const x = l.x - t.x, y = l.y - t.y, z = l.z - t.z, k = (x * t.vx + y * t.vy + z * t.vz) / v; if (k < 0 || k > m) continue; if (Math.hypot(x - t.vx / v * k, y - t.vy / v * k, z - t.vz / v * k) < l.r + 0.1) { m = k; c = l.camada || 0; } } if (c !== undefined) t.camada = c;
  }
  for (const o of w.corpos) if (o.giroInfinito) for (const l of w.lutadores) if (!l.morto && !(l.id === o.de && w.t - o.nasceu < 0.6) && Math.hypot(l.x - o.x, l.y - o.y, l.z - o.z) < l.r + o.r + 0.12) girarSemFim(w, l, { autor: o.de, sentido: o.sentido, ex: o.eixo[0], ey: o.eixo[1], ez: o.eixo[2] }); // a parte arrancada passa o giro adiante
  for (const l of w.lutadores) if (l.vaiGirar) delete l.vaiGirar;
  if (!w.campos.length) return; let some = false;
  for (const c of w.campos.slice()) {
    if (c.tipo === 'buraco') { if (!noLugar(w, c, () => andarBuraco(w, c, dt))) { c.fim = true; some = true; } }
    else if (c.tipo === 'portal') { if ((c.vida -= dt) <= 0) { c.fim = true; some = true; continue; } for (const l of vivos(w)) if (l.id !== c.dono && mesmaCamada(l, c) && Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) < l.r + 0.2) { if ((c.corte[l.id] = (c.corte[l.id] || 0) + dt) > 0.15) { c.corte[l.id] = 0; F.ferir(w, l, { E: 650, autor: c.dono, tipo: 'corte', x: c.x, y: c.y, z: c.z }); fato(w, 'cortou', { x: c.x, y: c.y, z: c.z, alvo: l.id }); } } }
  }
  if (some) w.campos = w.campos.filter(c => !c.fim);
});

const naLinha = (w, l, alcance) => { const q = rumo(l); for (const o of [...vivos(w), ...w.corpos]) { if (o.id === l.id || o.tipo === 'caco' || !mesmaCamada(o, l)) continue; const x = o.x - l.x, y = o.y - l.y, z = o.z - l.z, n = Math.hypot(x, y, z) || 1; if (n - (o.rb || o.r) < alcance && (x * q.x + y * q.y + z * q.z) / n > 0.6 && distReal(w, l, o) < alcance + 1) return true; } const b = raio(w, l.x, l.y, l.z, q.x, q.y, q.z, 1.3); return !!b && !b.chao; };
// A proporção áurea precisa ser vista em algo vivo ou natural.
function verReferencia(w, l) {
  const s = superficieEm(w, l.x, l.z); if (s === SUP.grama) return true; let r = false; F.propsPerto(w, l.x, l.z, 15, p => { if (/arvore|palmeira|arbusto|planta|vaso|flor/.test(p.tipo)) r = true; }); if (r) return true;
  for (const o of w.lutadores) if (o !== l && !o.morto && Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z) < 15) return true; return false;
}
function rajadaTusk(w, l, h) {
  const d = l.stand.d; if (!l.cmd.b.rajada || l.tonto > 0 || d.segura || l.folego < 0.02) { d.raj = 0; return; }
  const quatro = d.ato4 > 0, serra = !d.dentro && !quatro && naLinha(w, l, 1.6); d.raj = (d.raj || 0) + h * (quatro ? 8 : serra ? 7 : 6); l.folego = Math.max(0, l.folego - h * (quatro ? 0.32 : 0.18)); if (quatro && !d.dentro) { const q = rumo(l), a = Math.min(2.5, Math.max(1, q.d - 0.9)); if (d.raj < 0.2 && !d.ora) { d.ora = true; fato(w, 'grito', { x: l.x, y: l.y, z: l.z, quem: l.id, txt: 'オラ', deStand: true }); } chamar(l, 'rajada', { x: l.x + q.x * (a + 0.9), y: l.y + q.y * (a + 0.9), z: l.z + q.z * (a + 0.9) }, 0.5); }
  if (d.raj < 1) return; d.raj -= 1;
  if (quatro && !d.dentro) socoDoStand(w, l, 900 * (0.8 + sorteio(w) * 0.4), { alcance: 1.2, raio: 0.6 });
  else if (serra) { const q = rumo(l); F.socar(w, l, { x: l.x, y: l.y, z: l.z }, q, 1.3, 0.4, 900, { tipo: 'serra', deStand: true, impulso: 0.4 }); d.mao = -(d.mao || 1); fato(w, 'soco', { x: l.x + q.x, y: l.y + q.y, z: l.z + q.z, quem: l.id, E: 900, stand: 'tusk', dx: q.x, dy: q.y, dz: q.z, serra: true }); }
  else if (gastarUnha(d, 0.4)) disparar(w, l, miraDe(l), 1);
}

registrar({
  id: 'tusk', nome: 'Tusk', grito: 'チュミミ〜ン', cor: '#ff95c4', alcance: 2.5, forca: 1300, nivelMax: 1,
  botoes: [
    { id: 'rajada', nome: 'Unhas', icone: 'unha', modo: 'segurar' },
    { id: 'leque', nome: 'Cinco unhas', icone: 'leque', modo: 'mira', recarga: 0.75, folego: 0.05 },
    { id: 'dourada', nome: 'Rotação dourada', icone: 'espiral', modo: 'segurar', recarga: 0.5, folego: 0.08 },
    { id: 'patins', nome: 'Deslizar', icone: 'passo', modo: 'toque', recarga: 2.2, folego: 0.06 },
    { id: 'buraco', nome: 'ACT 3', icone: 'buraco', modo: 'mira', recarga: 18, folego: 0.2, nivel: 1 },
    { id: 'infinita', nome: 'ACT 4', icone: 'infinito', modo: 'mira', recarga: 20, folego: 0.2, nivel: 1 },
  ],
  iniciar(w, l) { l.stand.d = { unhas: new Array(10).fill(0), mao: 1, ato: 1, espiral: 0, segura: false, referencia: true, patins: 0, raj: 0, carga: 0, vel: { x: 0, y: 0, z: 0 }, ato4: 0, dentro: null, maoFora: null }; },
  impedido(w, l, b) { const d = l.stand.d; if (b === 'dourada' || b === 'leque') return !prontas(d); if (b === 'infinita') return d.carga < CHEIA || !prontas(d); if (b === 'patins') return !l.chao || !!d.dentro; if (b === 'buraco') return !d.dentro && (!prontas(d) || !!l.camada); return false; },
  usar(w, l, b, mira) {
    const d = l.stand.d; if (b === 'leque') { for (let i = -2; i <= 2 && gastarUnha(d, 0.55); i++) disparar(w, l, mira, 1, 0, i * 0.045); return; }
    if (b === 'dourada') { d.segura = true; d.espiral = 0; d.referencia = verReferencia(w, l); d.ato = 2; chamar(l, 'apontar', mira, 2); return; }
    if (b === 'patins') { d.patins = 1.3; fato(w, 'patins', { x: l.x, y: l.y, z: l.z, quem: l.id }); return; }
    if (b === 'buraco') { if (d.dentro) { sair(w, l); return; } if (!entrar(w, l, mira)) return false; return false; } // a recarga só conta depois de sair
    if (b === 'infinita') {
      gastarUnha(d, 9); d.carga = 0; d.cheia = false; disparar(w, l, mira, 4); d.ato4 = 8; chamar(l, 'flutuar', null, 8); fato(w, 'grito', { x: l.x, y: l.y, z: l.z, quem: l.id, txt: 'ACT 4', deStand: true });
      const v = Math.hypot(l.vx, l.vy, l.vz), k = v > 0.1 ? Math.sqrt(Math.max(0, v * v - 2 * CUSTO4 / l.m)) / v : 1; l.vx *= k; l.vy *= k; l.vz *= k; // a energia tem de sair de algum lugar
    }
  },
  soltar(w, l, b, mira) { const d = l.stand.d; if (b !== 'dourada' || !d.segura) return; d.segura = false; const k = limitar(d.espiral, 0, 1); d.espiral = 0; if (l.tonto > 0) return; if (k < 0.35) { if (gastarUnha(d, 0.55)) disparar(w, l, mira, 1); } else if (gastarUnha(d, 5.6 * k)) disparar(w, l, mira, 2, k); },
  passo(w, l, h) {
    const d = l.stand.d; for (let i = 0; i < 10; i++) if (d.unhas[i] > 0) d.unhas[i] = Math.max(0, d.unhas[i] - h); if (!l.cmd.b.rajada) d.ora = false;
    if (d.segura) { if (!l.cmd.b.dourada || l.tonto > 0) { if (l.tonto > 0) { d.segura = false; d.espiral = 0; } } else { if (w.tick % 8 === 0) d.referencia = verReferencia(w, l); d.espiral = Math.min(1, d.espiral + h / ESPIRAL * (d.referencia ? 1 : 0.5)); } }
    if (d.ato4 > 0) { d.ato4 = Math.max(0, d.ato4 - h); d.ato = 4; if (l.s) l.s.chamado = Math.max(l.s.chamado, 0.2); } else if (d.ato === 4) d.ato = 1;
    if (d.patins > 0) { // as unhas giram contra o chão e empurram o corpo
      d.patins -= h; if (l.chao && !d.dentro && !(l.tonto > 0)) { const m = Math.hypot(l.cmd.mx, l.cmd.mz), x = m > 0.2 ? l.cmd.mx / m : Math.sin(l.olhar), z = m > 0.2 ? l.cmd.mz / m : Math.cos(l.olhar), k = Math.min(1, 9 * h); l.vx += (x * 12.5 - l.vx) * k; l.vz += (z * 12.5 - l.vz) * k; }
    }
    if (l.stand.nivel >= 1) { // qualquer velocidade serve: correr, cair, carona, explosão, sair de um buraco. Rumo firme fecha o retângulo mais depressa
      const v = Math.hypot(l.vx, l.vy, l.vz), dv = Math.hypot(l.vx - d.vel.x, l.vy - d.vel.y, l.vz - d.vel.z), k = Math.min(1, 5 * h); d.vel.x += (l.vx - d.vel.x) * k; d.vel.y += (l.vy - d.vel.y) * k; d.vel.z += (l.vz - d.vel.z) * k;
      if (d.dentro) d.carga = Math.min(1, d.carga + h * 0.5 * l.m * d.dentro.v ** 2 / CUSTO4 / 3.5); else if (v > 5.6) d.carga = Math.min(1, d.carga + h * 0.5 * l.m * v * v / CUSTO4 / 2.6 * (dv < v * 0.35 ? 1 : 0.5)); else d.carga = Math.max(0, d.carga - 0.02 * h); if (d.carga >= CHEIA && !d.cheia) { d.cheia = true; fato(w, 'cargaCheia', { x: l.x, y: l.y, z: l.z, quem: l.id, soDe: l.id }); } if (d.carga < CHEIA) d.cheia = false;
    }
    if (d.maoFora && w.t > d.maoFora.ate) d.maoFora = null;
    const o = d.dentro; if (o) { if ((o.t -= h) <= 0 || l.camada !== 'buraco:' + l.id) sair(w, l); else { l.x = o.sx + o.nx * 0.5; l.y = Math.max(o.sy + o.ny * 0.5, alturaEm(w, l.x, l.z) + l.r); l.z = o.sz + o.nz * 0.5; l.vx = l.vy = l.vz = 0; } }
    rajadaTusk(w, l, h);
  },
  acabar(w, l) { if (l.stand.d.dentro) { l.stand.d.dentro = null; largarCamada(w, 'buraco:' + l.id); } w.campos = w.campos.filter(c => !(c.tipo === 'portal' && c.dono === l.id)); },
  situacao(w, l) {
    const d = l.stand.d, n = prontas(d); return [{ botao: 'rajada', texto: String(n), progresso: n / 10, bloqueado: !n && !(d.ato4 > 0) }, { botao: 'leque', texto: String(Math.min(5, n)), bloqueado: !n }, { botao: 'dourada', ligado: d.segura, progresso: d.espiral, texto: d.segura && !d.referencia ? 'sem referência' : undefined, bloqueado: !n }, { botao: 'patins', ligado: d.patins > 0, bloqueado: !l.chao }, { botao: 'buraco', ligado: !!d.dentro, progresso: d.dentro ? d.dentro.t / 10 : 0, texto: d.dentro ? 'sair' : undefined }, { botao: 'infinita', ligado: d.carga >= CHEIA, progresso: Math.min(1, d.carga / CHEIA), texto: d.carga >= CHEIA ? 'pronta' : Math.floor(d.carga * 100) + '%', bloqueado: d.carga < CHEIA }];
  },
  ia: {
    distancia: (w, l, ctx) => { const d = l.stand.d, n = prontas(d); if (d.ato4 > 0 && ctx.alvo && ctx.dist < 9) return [1.3, 3]; if (n < 3) return [16, 28]; if (l.stand.nivel >= 1 && d.carga < 1 && ctx.dist > 12) return [18, 30]; return [8, 18]; },
    avaliar(w, l, ctx) {
      const r = [], d = l.stand.d, a = ctx.alvo, n = prontas(d), pr = ctx.pronto, grave = (ctx.ameacas || []).filter(q => q.t < 0.55 && q.E > 1500), ini = ctx.inimigos || [];
      if (d.dentro) { // de dentro do buraco: atirar enquanto não o acham, sair antes de o tempo acabar
        if (a?.visto && pr('dourada') && n > 2) r.push({ botao: 'dourada', valor: 0.85, segura: 0.5, mira: ctx.mirar(a, 150, 0.2), motivo: 'ângulo impossível' });
        if (a?.visto && pr('infinita')) r.push({ botao: 'infinita', valor: 0.95, mira: ctx.mirar(a, 120, 0.2), motivo: 'ninguém vê de onde vem' }); if (d.dentro.t < 7 && (n < 2 || d.dentro.t < 1.5 || !a) && !grave.length) r.push({ botao: 'buraco', valor: 0.9, motivo: 'sair' }); return r;
      }
      if (grave.length || ctx.fuga && ini[0]?.dist < 7) { const o = grave[0] || ini[0], x = l.x - o.x, z = l.z - o.z, m = Math.hypot(x, z) || 1;
        if (pr('buraco') && (grave.some(q => q.E > 2000) || ctx.vida < 0.5)) r.push({ botao: 'buraco', valor: 0.93, mira: a && a.dist < 16 && ctx.vida > 0.4 ? { x: a.x + (a.x - l.x) / a.dist * 3, y: a.y - 0.4, z: a.z + (a.z - l.z) / a.dist * 3 } : { x: l.x + x / m * 18, y: l.y, z: l.z + z / m * 18 }, motivo: 'engolir o golpe' });
        if (pr('patins')) r.push({ botao: 'patins', valor: 0.72, mover: grave.length ? 'lado' : 'longe', motivo: 'desviar' }); }
      if (!a) return r;
      if (pr('infinita') && a.visto && a.dist < 45) r.push({ botao: 'infinita', valor: 0.72 + (a.stand && distReal(w, l, a) > a.dist + 5 ? 0.2 : 0) + (a.vida > 45 ? 0.1 : -0.1) + (a.tonto > 0 ? 0.1 : 0) - (ini.some(i => i.id !== a.id && i.dist < a.dist && Math.abs(Math.atan2(i.x - l.x, i.z - l.z) - Math.atan2(a.x - l.x, a.z - l.z)) < 0.06) ? 0.25 : 0), mira: ctx.mirar(a, 120, 0.2), motivo: 'giro sem fim' });
      if (pr('buraco') && a.visto && a.chao && a.dist > 4 && a.dist < 16 && n > 4) r.push({ botao: 'buraco', valor: 0.6 + (ini.some(i => i.id !== a.id && i.dist < 10) ? 0.1 : 0) + (ctx.vida < 0.7 ? 0.1 : 0), mira: { x: a.x + (a.x - l.x) / a.dist * 3.5, y: a.y - 0.4, z: a.z + (a.z - l.z) / a.dist * 3.5 }, motivo: 'atirar de onde ele não olha' });
      if (a.dist < 2.2 && a.visto) r.push({ botao: 'rajada', valor: d.ato4 > 0 ? 0.88 : 0.55, segura: 0.8, motivo: 'serra' }); else if (d.ato4 > 0 && a.dist < 3.4) r.push({ botao: 'rajada', valor: 0.85, segura: 1, motivo: 'ACT 4 bate' });
      if (a.visto && a.dist < 25 && pr('dourada') && n > 2) { const travado = !a.chao || a.tonto > 0 || a.preparo || a.parede < 2; r.push({ botao: 'dourada', valor: (travado ? 0.76 : 0.5) + (a.costas ? 0.08 : 0), segura: d.referencia ? 0.5 : 0.95, mira: ctx.mirar(a, 150, 0.2), motivo: 'broca' });
        if (a.chao && a.dist > 5 && !travado) r.push({ botao: 'dourada', valor: 0.56, segura: 0.5, mira: { x: a.x + (l.x - a.x) / a.dist * 1.2 + a.vx * 0.25, y: a.y - 0.6, z: a.z + (l.z - a.z) / a.dist * 1.2 + a.vz * 0.25 }, motivo: 'buraco no chão' }); }
      if (a.visto && a.dist < 17 && n > 4) r.push({ botao: 'leque', valor: a.tonto > 0 ? 0.78 : a.dist < 9 ? 0.66 : 0.56, mira: ctx.mirar(a, 150, 0.2), motivo: 'cinco de uma vez' }); if (a.visto && a.dist < 16 && n > 4 && a.dist > 2.2) r.push({ botao: 'rajada', valor: a.tonto > 0 ? 0.7 : 0.58, segura: 0.8, mira: ctx.mirar(a, 150, 0.2), motivo: 'medir' });
      if (pr('patins') && (a.dist < 6 && !(a.tonto > 0) || l.stand.nivel >= 1 && d.carga < 1 && a.dist > 9)) r.push({ botao: 'patins', valor: a.dist < 6 ? 0.58 : 0.5, mover: a.dist < 8 ? 'longe' : 'lado', motivo: d.carga < 1 && l.stand.nivel ? 'juntar velocidade' : 'manter distância' });
      return r;
    },
    combos: [
      { nome: 'Chão e céu', valor: 0.78, quando: (w, l, x) => !!x.alvo && x.ve && x.alvo.chao && x.alvo.dist > 4 && x.alvo.dist < 18 && prontas(l.stand.d) >= 7 && x.pronto('dourada'), aborta: (w, l, x) => !x.alvo || x.alvo.dist < 2,
        passos: [{ botao: 'dourada', segura: 0.5, mira: (w, l, x) => ({ x: x.alvo.x + (l.x - x.alvo.x) / x.alvo.dist * 1.2, y: x.alvo.y - 0.6, z: x.alvo.z + (l.z - x.alvo.z) / x.alvo.dist * 1.2 }), andar: 'lado', ate: (w, l, x) => !x.alvo.chao || x.alvo.tonto > 0, max: 1.1, espera: 0.02 }, { botao: 'leque', mira: (w, l, x) => x.mirar(x.alvo, 150, 0.2) }, { botao: 'dourada', segura: 0.5, mira: (w, l, x) => { const p = x.prever(x.alvo, 0.5); return { x: p.x, y: x.alvo.chao ? p.y : Math.min(p.y, x.alvo.y), z: p.z }; }, andar: 'lado' }] },
      { nome: 'Embalo e ACT 4', valor: 0.85, nivel: 1, quando: (w, l, x) => !!x.alvo && l.stand.nivel >= 1 && l.stand.d.carga > 0.35 && l.stand.d.carga < CHEIA && x.pronto('patins') && x.alvo.dist > 5 && prontas(l.stand.d) > 1, aborta: (w, l, x) => !x.alvo || x.alvo.dist < 2.5,
        passos: [{ botao: 'patins', andar: 'lado', ate: (w, l) => l.stand.d.carga >= CHEIA, max: 2.6 }, { botao: 'infinita', mira: (w, l, x) => x.mirar(x.alvo, 120, 0.2) }, { andar: 'perto', ate: (w, l, x) => x.alvo.dist < 3, max: 2 }, { botao: 'rajada', segura: 1.6, mira: (w, l, x) => x.alvo, andar: 'perto' }] },
      { nome: 'Pelas costas', valor: 0.74, nivel: 1, quando: (w, l, x) => !!x.alvo && x.ve && x.pronto('buraco') && x.alvo.chao && x.alvo.dist > 5 && x.alvo.dist < 15 && prontas(l.stand.d) >= 5 && !x.alvo.costas,
        passos: [{ botao: 'buraco', mira: (w, l, x) => ({ x: x.alvo.x + (x.alvo.x - l.x) / x.alvo.dist * 3.5, y: x.alvo.y - 0.4, z: x.alvo.z + (x.alvo.z - l.z) / x.alvo.dist * 3.5 }) }, { botao: 'dourada', segura: 0.5, mira: (w, l, x) => x.alvo }, { botao: 'leque', mira: (w, l, x) => x.alvo }, { botao: 'dourada', segura: 0.5, mira: (w, l, x) => x.alvo }, { botao: 'buraco', mira: (w, l, x) => x.alvo }] },
    ],
  },
});
