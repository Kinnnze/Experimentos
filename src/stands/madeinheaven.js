// Enrico Pucci em três fases: Whitesnake (discos) → C-MOON (gravidade) → Made in Heaven (tempo que só acelera).
/* Estado para a tela, o som e a IA:
   Fase = l.stand.nivel (0, 1, 2); nomeDe(l) e corDe(l) do módulo dão o nome e a cor. C-MOON → Made in Heaven só no lugar ideal.
   item { tipo: 'disco', dados: { stand, nivel, de, nome } }: quem não tem Stand e encosta recebe o Stand. l.stand.d.discos: guardados por ele.
   l.disco (0 a 1): quanto o disco já saiu da cabeça. l.vazio (s): sem memória, corpo sem vontade.
   campos: ilusao { dono, r, vida, falso: {x,y,z}, acordados }, acido { dono, r, vida, deStand }, gravidade { dono, r, vida, deStand }, lugar { dono, soDe, r }
   l.baixo / corpo.baixo = { x, y, z, resta }: para onde é o chão desta coisa. l.avesso (s): corpo virando do avesso.
   w.tempo.acelerado[id] = { dono, ligado, s, k, ceu, x, z, r }: k = quantas vezes as coisas correm dentro do círculo, que anda com o dono; ceu = segundos de céu já ganhos ali.
   aceleradoEm(w, coisa) => { k, ceu }: o mais rápido dos círculos em que a coisa está ({ k: 1, ceu: 0 } fora de todos). ceuDe(w, l): segundos de céu que `l` vê a mais (sol, lua, nuvens).
   lua(w, l) => { alta, falta, fase }. l.stand.d: { subida 0..1, tiros, facas, mola }
   Eventos: disco {quem, alvo, stand}, memoria {quem, alvo}, pegouDisco {quem, stand}, ilusao {quem}, acido {quem}, gravidade {quem, liga}, inverteu {quem, alvo}, avesso {x,y,z},
   subindo {quem, soDe}, ceu {quem, fase}, acelerou {quem, liga, x, y, z, r}, arranque {quem} */
import { limitar, dist, sorteio, entre } from '../sim/base.js';
import { fato, novoId, vivos, anotarPego } from '../sim/mundo.js';
import { alturaEm, perto, solidoEm, raio } from '../sim/voxel.js';
import { criarAreaEm, dentroDe, paradoEm } from '../sim/area.js';
import * as F from '../sim/fisica.js';
import * as FQ from '../sim/fisicaQuebra.js';
import { registrar, lei, chamar, estocada, rajada, rumo, miraDe, lutador, mirado, ameaca, atras, pronto,  antecipar, moduloDe, tirarStand, darStand, melhorar } from './comum.js';

const ID = 'madeinheaven', TETO = 8; // acima de 8× os corpos não são mais calculados mais depressa; o céu e o desgaste seguem sem limite
const meu = (l, n) => l?.stand?.id === ID && (n === undefined || l.stand.nivel === n);
const parou = w => { const P = w.tempo.parado; if (P) for (const k in P) return true; return false; };
// O maior k entre os círculos em que a coisa está.
export function aceleradoEm(w, e) { const A = w.tempo.acelerado; let m = null; if (A && e) for (const i in A) if ((!m || A[i].k > m.k) && dentroDe(w, A[i], e)) m = A[i]; return m || CALMO; }
const CALMO = Object.freeze({ k: 1, ceu: 0 });
export const ceuDe = (w, l) => aceleradoEm(w, l).ceu || 0;
export const lua = (w, l) => { const T = 70, t = (w.t + ceuDe(w, l)) % T; return { alta: t < 34, falta: t < 34 ? 34 - t : T - t, fase: t / T }; };

// ---------- Whitesnake ----------
function mao(w, l, mira, tipo) { // a mão entra na cabeça: quanto mais fraco ou pego de costas, mais fácil sai
  const r = estocada(w, l, 330, { alcance: 2.8, tipo, impulso: 0.2, blocos: false }), q = r?.alvos.find(a => lutador(w, a.id)); if (!q) return null; const a = lutador(w, q.id); if (a.morto) return null;
  const dx = a.x - l.x, dz = a.z - l.z, n = Math.hypot(dx, dz) || 1, costas = (Math.sin(a.olhar) * dx + Math.cos(a.olhar) * dz) / n > 0.35, guarda = q.E < 110;
  a.disco = (a.disco || 0) + (guarda ? 0.1 : 0.34) + 0.5 * (1 - a.vida / a.vidaMax) + (a.tonto > 0.1 || a.vazio > 0 ? 0.3 : 0) + (costas ? 0.3 : 0); a.discoT = 6; if (a.disco < 1) return null; delete a.disco; delete a.discoT; return a;
}
export function soltarDisco(w, dados, x, y, z, por) { const g = alturaEm(w, x, z); w.itens.push({ id: novoId(w, 'i'), tipo: 'disco', x: limitar(x, 1, w.lado - 1), y: Math.max(g + 0.3, y), z: limitar(z, 1, w.lado - 1), vy: 0, espera: 0.7, dados, por }); }
function roubar(w, l, mira) {
  const a = mao(w, l, mira, 'disco'); if (!a) return; if (!a.stand) { a.vazio = Math.max(a.vazio || 0, 0.8); return; } const S = moduloDe(a), dados = { stand: a.stand.id, nivel: a.stand.nivel, de: a.id, nome: S.nomeDe?.(a) ?? S.nome };
  tirarStand(w, a); const m = rumo(l, l, a); soltarDisco(w, dados, a.x - m.x * 1.5, a.y, a.z - m.z * 1.5, a.id); fato(w, 'disco', { x: a.x, y: a.y, z: a.z, quem: l.id, alvo: a.id, stand: dados.stand });
}
function esquecer(w, l, mira) { const a = mao(w, l, mira, 'memoria'); if (!a) return; a.vazio = 2.8; const { persona, dificuldade } = a.ia || {}; if (a.bot) a.ia = { ...(persona ? { persona } : {}), ...(dificuldade ? { dificuldade } : {}) }; fato(w, 'memoria', { x: a.x, y: a.y, z: a.z, quem: l.id, alvo: a.id }); }
lei('comando', (w, l, c) => {
  if (l.vazio > 0) { c.mx = c.mz = 0; c.pulo = false; c.b = {}; return; } let k = 1; if (l.derrete > 0) k *= 0.55; if (l.avesso > 0) k *= 0.6; if (w.campos.length && ilusaoDe(w, l)) k *= 0.75; if (k < 1) { c.mx *= k; c.mz *= k; if (k < 0.7) c.corre = false; }
}, 20);
// Pé no chão é peso contra o piso: quando o "para baixo" aponta para outro lado, as pernas não têm em que se firmar.
lei('comando', (w, l) => {
  if (l.baixo) { if (l.baixo.y > -0.6 && Math.hypot(l.baixo.x, l.baixo.z) < 0.9) l.chao = false; return; } for (const c of w.campos) if (c.tipo === 'gravidade' && c.dono !== l.id && (c.camada || 0) === (l.camada || 0) && dist(c, l) < c.r - 2) l.chao = false;
}, 21);
const ilusaoDe = (w, l) => { for (const c of w.campos) if (c.tipo === 'ilusao' && c.dono !== l.id && !c.acordados[l.id] && Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) < c.r) return c; return null; };
lei('visivel', (w, o, c) => { if (!w.campos.length || o === c) return; const id = c.tipo === 'lutador' ? c.id : c.quem ?? c.dono; if (id === undefined || c.tipo === 'ilusao') return; const i = ilusaoDe(w, o); return i && i.dono === id ? false : undefined; });
lei('sabe', (w, l, assunto) => { if ((assunto === 'ilusao' || assunto === 'posicao') && w.campos.length && ilusaoDe(w, l)) return false; });
// pedaços acelerados batendo uns nos outros somavam energia até milhões de m/s e congelavam a partida: nada pesado passa de 340 m/s
lei('passo', w => { for (const c of w.corpos) if (c.I && c.ritmo > 1) { const v = Math.hypot(c.vx, c.vy, c.vz); if (v > 340) { const k = 340 / v; c.vx *= k; c.vy *= k; c.vz *= k; } } });
lei('dano', (w, l, d) => { if (d.tipo === 'queda' && l.stand?.id === ID && l.stand.nivel === 1) d.dano *= 0.25; }, 4); // quem manda na gravidade cai de leve
lei('dano', (w, l, d) => { if (!(d.dano > 1)) return; if (w.campos.length) { const i = ilusaoDe(w, l); if (i && d.tipo !== 'acido') i.acordados[l.id] = true; } if (meu(l, 1) && l.stand.d.subida > 0) l.stand.d.subida = Math.max(0, l.stand.d.subida - d.dano * 0.006); }, 90); // a dor acorda

// ---------- C-MOON: cada coisa tem o próprio "para baixo" ----------
lei('forca', (w, e, a) => {
  if (e.baixo) { a.y += 9.8 * (e.leve ?? 1); a.x += e.baixo.x * 13; a.y += e.baixo.y * 13; a.z += e.baixo.z * 13; return; }
  if (!w.campos.length) return;
  for (const c of w.campos) {
    if (c.tipo !== 'gravidade' || c.dono === e.id || e.dono === c.dono || (c.camada || 0) !== (e.camada || 0)) continue; const x = e.x - c.x, y = e.y - c.y, z = e.z - c.z, D = Math.hypot(x, y, z); if (D > c.r || D < 0.1 || (e.m > 30000)) continue;
    const f = Math.min(1, (c.r - D) / 5) * Math.min(1, c.idade / 0.6), g = 9.8 * (e.leve ?? 1); a.y += g * 0.85 * f; a.x += x / D * 11 * f; a.y += y / D * 11 * f; a.z += z / D * 11 * f;
  }
}, 10);
function virarDoAvesso(w, l, mira) {
  const m = rumo(l, l, mira), r = estocada(w, l, 2300, { alcance: 2.8, tipo: 'avesso', impulso: 0.6 });
  for (const q of r?.alvos || []) { const a = lutador(w, q.id); if (a) { a.avesso = 3.2; a.avessoDe = l.id; fato(w, 'inverteu', { x: a.x, y: a.y, z: a.z, quem: l.id, alvo: a.id }); } else { const c = w.corpos.find(o => o.id === q.id); if (c) c.baixo = { x: -m.x, y: 0.4 - m.y, z: -m.z, resta: 1.2 }; } }
  // a superfície atingida passa a cair para fora: os bloquinhos saltam contra o próprio golpe
  const b = raio(w, l.x, l.y + 0.1, l.z, m.x, m.y, m.z, 3), D = b ? b.d : 2.4, x = l.x + m.x * D, y = l.y + 0.1 + m.y * D, z = l.z + m.z * D; perto(w, x, z, 1.3, e => { const L = FQ.blocosPerto(e, x - e.x, y - e.y, z - e.z, 1.25, v => (v & 15) !== 7).slice(0, 26).map(b => b[1]); if (L.length) { FQ.quebrarLista(w, e, L, { autor: l.id, vx: -m.x * 9, vy: 2 - m.y * 9, vz: -m.z * 9, cacos: 12 }); fato(w, 'avesso', { x, y, z, n: L.length, quem: l.id }); } });
}
function mudarBaixo(w, l, mira) { const a = mirado(w, l, 24, 1.6), g = rumo(l, l, mira), alvo = a || w.corpos.filter(c => c.tipo !== 'caco' && dist(c, l) < 24 && c.m < 20000).sort((p, q) => dist(p, mira) - dist(q, mira))[0]; if (!alvo || !a && dist(alvo, mira) > 5) return false; alvo.baixo = { x: g.x * 0.35, y: 0.94, z: g.z * 0.35, resta: a ? 1.5 : 2.2 }; if (!a) { alvo.autor = l.id; F.acordar?.(alvo); } alvo.ultimo ??= null; if (a) a.ultimo = { autor: l.id, t: w.t, tipo: 'gravidade' }; chamar(l, 'apontar', alvo, 0.7); fato(w, 'inverteu', { x: alvo.x, y: alvo.y, z: alvo.z, quem: l.id, alvo: alvo.id }); }
function escolherLugar(w, l) {
  const Z = w.zona.alvo || w.zona, R = Math.min(Z.r * 0.8, 170); for (let i = 0; i < 40; i++) { const a = entre(w, 0, 6.283), d = Math.sqrt(sorteio(w)) * R, x = limitar(Z.x + Math.sin(a) * d, 6, w.lado - 6), z = limitar(Z.z + Math.cos(a) * d, 6, w.lado - 6), y = alturaEm(w, x, z); if (!raio(w, x, y + 60, z, 0, -1, 0, 59)?.e && !solidoEm(w, x, y + 0.5, z) || i === 39) return { x, y: y + 0.45, z }; }
}
function subir(w, l, h) { // o lugar onde a gravidade é ideal, com a lua alta: ficar ali até passar
  let c = w.campos.find(q => q.tipo === 'lugar' && q.dono === l.id); const Z = w.zona; if (!c) w.campos.push(c = { id: novoId(w, 'k'), tipo: 'lugar', dono: l.id, soDe: l.id, r: 4, ...escolherLugar(w, l) }); else if (w.tick % 120 === 0 && Z.r && Math.hypot(c.x - Z.x, c.z - Z.z) > Z.r) Object.assign(c, escolherLugar(w, l));
  const d = l.stand.d, ali = Math.hypot(l.x - c.x, l.z - c.z) < c.r; d.noLugar = ali; if (ali && lua(w, l).alta && !(l.vazio > 0)) { d.subida = (d.subida || 0) + h / 11; if (w.tick % 60 === 0) fato(w, 'subindo', { x: l.x, y: l.y, z: l.z, quem: l.id, k: d.subida }); if (d.subida >= 1) { w.campos = w.campos.filter(q => q !== c && !(q.tipo === 'gravidade' && q.dono === l.id)); d.subida = 0; melhorar(w, l); fato(w, 'ceu', { x: l.x, y: l.y, z: l.z, quem: l.id, fase: l.stand.nivel }); } } else d.subida = Math.max(0, (d.subida || 0) - h / 60);
}

// ---------- Made in Heaven ----------
const TIPOS = new Set(['ilusao', 'gravidade', 'lugar', 'acido']);
const doPoder = e => e.deStand || e.sheer || e.reflete || e.seguradoPor; // vivos, Stands e o que é feito deles correm no tempo de quem os usa
lei('ritmo', (w, e, r) => { if (!w.tempo.acelerado || e.tipo === 'zona' || e.tipo === 'relogio') return r; if (e.tipo === 'lutador') { const a = w.tempo.acelerado[e.id]; return a ? r * Math.min(4, 1.5 + Math.log2(a.k) * 0.35) : r; } const k = aceleradoEm(w, e).k; return k > 1 && !doPoder(e) ? r * Math.min(TETO, k) : r; }, 10);
// Quem vive mais depressa sente a pancada mais devagar: tem `ritmo` vezes mais tempo próprio para acompanhar o golpe com o corpo.
lei('dano', (w, l, d) => { if (l.ritmo > 1 && d.tipo !== 'zona') d.dano /= l.ritmo; }, 5);
function desgaste(w, l, k, dt) { // material envelhece na velocidade do céu: com k enorme, tudo se desfaz. Custo fixo por instante
  const S = []; perto(w, l.x, l.z, 45, e => { S.push(e); }); if (!S.length) return; for (let q = 0; q < 3; q++) { const e = S[Math.floor(sorteio(w) * S.length)]; for (let t = 0; t < 5; t++) { const i = Math.floor(sorteio(w) * e.mat.length); if (e.mat[i]) { FQ.baterBloco(w, e, i, 60 * Math.log2(k) ** 1.5 * dt * 60, { autor: l.id }); break; } } }
}
function arrancar(w, l, mira) { const m = rumo(l, l, mira), v = 44 / Math.sqrt(l.ritmo || 1); l.vx = m.x * v; l.vz = m.z * v; l.vy = Math.max(m.y * v * 0.6, l.chao ? 1.5 : 0); l.stand.d.passa = 0.28; l.stand.d.para = { x: mira.x, z: mira.z }; fato(w, 'arranque', { x: l.x, y: l.y, z: l.z, quem: l.id, dx: m.x, dz: m.z }); }
function mola(w, l, mira) { // encosta em algo firme, a matéria verga e devolve: até 20 kJ
  let ok = false; for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (raio(w, l.x, l.y + 0.3, l.z, x, 0, z, 1.6)) ok = true; FQ.propsPerto(w, l.x, l.z, 1.4, (p, i) => { ok = true; FQ.baterProp(w, i, 1500, 0, 0, 0, l.y, l.id); }); if (!ok && !l.chao) return false; const E = ok ? 20000 : 7000, v = Math.sqrt(2 * E / l.m), m = rumo(l, l, mira); l.vx = m.x * v * 0.8; l.vz = m.z * v * 0.8; l.vy = Math.max(6, m.y * v + v * 0.5); l.chao = false; l.stand.d.passa = 0.2; fato(w, 'mola', { x: l.x, y: l.y, z: l.z, quem: l.id, E });
}
function semear(w, l, mira) { const m = rumo(l, l, mira), a = mirado(w, l, 30, 3) || mira; for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 0.9, x = l.x + m.z * u + m.x * 0.7, z = l.z - m.x * u + m.z * 0.7, y = l.y + 0.6, dx = a.x - x, dy = a.y - y, dz = a.z - z, D = Math.hypot(dx, dy, dz) || 1, v = 15; F.atirar(w, l, { tipo: 'faca', x, y, z, vx: dx / D * v, vy: dy / D * v + Math.min(3, 4.9 * D / v / v * 2 / Math.min(TETO, aceleradoEm(w, l).k)), vz: dz / D * v, r: 0.06, m: 0.22, vida: 9, corta: true }); } }

lei('passo', (w, dt) => {
  // o relógio de cada corpo anda com ele: quem se move no tempo parado também deixa de cair para o lado na hora certa
  for (const l of w.lutadores) {
    if (l.morto || !l.ritmo) continue; const q = dt * l.ritmo; if (l.vazio > 0 && (l.vazio -= q) <= 0) delete l.vazio; if (l.derrete > 0 && (l.derrete -= q) <= 0) delete l.derrete; if (l.discoT > 0 && (l.discoT -= q) <= 0) { delete l.disco; delete l.discoT; }
    if (l.baixo?.para) { const p = l.baixo.para, x = p.x - l.x, y = p.y - l.y, z = p.z - l.z; if (Math.hypot(x, y, z) < 1.7 + Math.hypot(l.vx, l.vy, l.vz) * q) { l.vx *= 0.25; l.vy *= 0.25; l.vz *= 0.25; delete l.baixo; } } // caiu até onde queria: o chão volta a ser o chão
    if (l.baixo && (l.baixo.resta -= q) <= 0) delete l.baixo; if (l.avesso > 0) { const a = Math.floor(l.avesso * 2); l.avesso -= q; if (Math.floor(l.avesso * 2) < a) F.ferir(w, l, { dano: 3.2, autor: l.avessoDe, tipo: 'avesso', x: l.x, y: l.y, z: l.z }); if (l.avesso <= 0) { delete l.avesso; delete l.avessoDe; } }
  }
  const pz = parou(w), passa = o => pz && paradoEm(w, o) ? 0 : dt; // cada coisa vive o tempo do lugar onde está
  for (const c of w.corpos) if (c.baixo && (c.baixo.resta -= dt * c.ritmo) <= 0) delete c.baixo;
  for (const e of w.eventos) if (e.t === 'cravou' && e.tipo === 'acido') w.campos.push({ id: novoId(w, 'k'), tipo: 'acido', dono: e.dono, deStand: true, x: e.x, y: e.y, z: e.z, r: 1.9, vida: 6, t: 0 });
  let some = false;
  for (const c of w.campos) {
    if (!TIPOS.has(c.tipo)) continue; const h = passa(c.tipo === 'gravidade' || c.tipo === 'lugar' ? lutador(w, c.dono) || c : c); if (!h) continue;
    if (c.tipo === 'ilusao') { const l = lutador(w, c.dono); c.idade += h; c.vida -= h; if (l) { const a = c.idade * 0.9; c.falso = { x: c.x + Math.sin(a) * 3, y: c.y, z: c.z + Math.cos(a) * 3 }; } }
    else if (c.tipo === 'gravidade') { const l = lutador(w, c.dono); c.idade += h; c.vida -= h; if (!meu(l, 1) || l.morto) c.vida = 0; else { c.x = l.x; c.y = l.y; c.z = l.z; } if (c.vida <= 0) fato(w, 'gravidade', { x: c.x, y: c.y, z: c.z, quem: c.dono, liga: false }); }
    else if (c.tipo === 'lugar') { if (!meu(lutador(w, c.dono), 1)) c.vida = 0; }
    else if (c.tipo === 'acido') {
      c.vida -= h; const a = Math.floor(c.t * 4); c.t += h; if (Math.floor(c.t * 4) > a) {
        for (const l of vivos(w)) if (l.id !== c.dono && Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) < c.r + 0.3 && F.podeTocar(w, c, l, { E: 300 })) { l.derrete = 0.6; F.ferir(w, l, { dano: 1.9, autor: c.dono, tipo: 'acido', x: l.x, y: l.y, z: l.z }); }
        perto(w, c.x, c.z, c.r, e => { const L = FQ.blocosPerto(e, c.x - e.x, c.y - e.y, c.z - e.z, c.r * 0.7); for (let k = 0; k < 2 && L.length; k++) FQ.baterBloco(w, e, L[Math.floor(sorteio(w) * Math.min(8, L.length))][1], 420, { autor: c.dono }); });
      }
    } else continue; if (c.vida <= 0) some = true;
  }
  if (some) w.campos = w.campos.filter(c => !(c.vida <= 0 && ['ilusao', 'gravidade', 'acido', 'lugar'].includes(c.tipo)));
  // discos no chão: encostar basta para quem não tem Stand
  for (let n = w.itens.length - 1; n >= 0; n--) { const i = w.itens[n]; if (i.tipo !== 'disco') continue; const h = passa(i); if (!h) continue; if (i.espera > 0) { i.espera -= h; continue; } for (const l of w.lutadores) if (!l.morto && !l.stand && l.ritmo && !(l.vazio > 0) && dist(l, i) < 1.15) { w.itens.splice(n, 1); anotarPego(w, i, l); darStand(w, l, i.dados.stand, i.dados.nivel); fato(w, 'pegouDisco', { x: i.x, y: i.y, z: i.z, quem: l.id, stand: i.dados.stand }); break; } }
  const A = w.tempo.acelerado; if (!A) return; let n = 0;
  for (const i in A) { const a = A[i], l = lutador(w, i), h = passa(l || a); if (l && !l.morto) Object.assign(a, criarAreaEm(w, l, a.r)); if (!h) { n++; continue; } if (!meu(l, 2) || l.morto) { a.ligado = false; if (!l || !meu(l, 2)) a.s -= h * 6; } a.s = a.ligado ? a.s + h : Math.min(a.s, 60) - h * 3; if (a.s <= 0 && !a.ligado) { delete A[i]; continue; } n++; a.k = Math.pow(2, Math.min(a.s, 90) / 3); a.ceu = (a.ceu || 0) + (a.k - 1) * h; if (a.k > 32 && l && !l.morto) desgaste(w, l, a.k, dt); }
  if (!n) delete w.tempo.acelerado;
}, 20);

const NOMES = ['Whitesnake', 'C-MOON', 'Made in Heaven'], CORES = ['#E8E6F0', '#8CB771', '#DFF2F0'];
const danoRitmo = l => Math.min(2.6, l.ritmo || 1); // o punho cobre a mesma distância em menos tempo do mundo
registrar({
  id: ID, nome: 'Whitesnake', nomeDe: l => NOMES[l.stand?.nivel ?? 0], corDe: l => CORES[l.stand?.nivel ?? 0], gritoDe: l => l.stand?.nivel === 1 ? 'ウシャアアア' : '', grito: 'ウシャアアア', cor: '#E8E6F0', alcance: 3, forca: 3600, nivelMax: 2, nivelFlecha: 1,
  botoes: [
    { id: 'rajada', nome: 'Socos', icone: 'soco', modo: 'segurar' },
    { id: 'disco', nome: 'Disco', icone: 'disco', modo: 'toque', recarga: 4.5, ateNivel: 0 },
    { id: 'memoria', nome: 'Memória', icone: 'memoria', modo: 'toque', recarga: 7, ateNivel: 0 },
    { id: 'acido', nome: 'Ácido', icone: 'gota', modo: 'mira', recarga: 7, ateNivel: 0 },
    { id: 'ilusao', nome: 'Ilusão', icone: 'ilusao', modo: 'toque', recarga: 32, ateNivel: 0, preparo: 0.5 },
    { id: 'revolver', nome: 'Revólver', icone: 'pistola', modo: 'mira', recarga: 0.45, ateNivel: 0 },
    { id: 'avesso', nome: 'Avesso', icone: 'avesso', modo: 'toque', recarga: 4, nivel: 1, ateNivel: 1, preparo: 0.25 },
    { id: 'gravidade', nome: 'Gravidade', icone: 'repelir', modo: 'toque', recarga: 26, nivel: 1, ateNivel: 1, preparo: 0.35, folego: 0.15 },
    { id: 'baixo', nome: 'Inverter', icone: 'gravidade', modo: 'mira', recarga: 6, nivel: 1, ateNivel: 1 },
    { id: 'cair', nome: 'Cair para', icone: 'salto', modo: 'mira', recarga: 3.5, nivel: 1, ateNivel: 1 },
    { id: 'acelerar', nome: 'Acelerar', icone: 'acelerar', modo: 'toque', recarga: 1.5, nivel: 2 },
    { id: 'arranque', nome: 'Arranque', icone: 'salto', modo: 'toque', recarga: 1.6, nivel: 2, folego: 0.1 },
    { id: 'mola', nome: 'Mola', icone: 'mola', modo: 'mira', recarga: 4, nivel: 2, folego: 0.06 },
    { id: 'facas', nome: 'Facas', icone: 'faca', modo: 'toque', recarga: 3, nivel: 2 },
  ],
  iniciar(w, l) { l.stand.d.tiros = 6; l.stand.d.discos = []; if (l.stand.nivel >= 1) l.percebeParado = true; },
  melhorar(w, l) { l.percebeParado = true; w.campos = w.campos.filter(c => c.dono !== l.id || c.tipo !== 'ilusao'); if (l.s) { l.s.pose = 'surgir'; l.s.poseT = 0; l.s.chamado = 2.5; } }, // a gravidade e o tempo são o mesmo laço: ele vê o tempo parado
  impedido(w, l, b) { return b === 'revolver' && l.stand.d.tiros < 1 || b === 'gravidade' && w.campos.some(c => c.tipo === 'gravidade' && c.dono === l.id); },
  usar(w, l, b, mira) {
    const d = l.stand.d;
    if (b === 'disco') { const n = w.itens.findIndex(i => i.tipo === 'disco' && dist(i, l) < 2.2); if (n >= 0 && !(mirado(w, l, 3, 1.2))) { d.discos.push(w.itens[n].dados); anotarPego(w, w.itens[n], l); w.itens.splice(n, 1); fato(w, 'pegouDisco', { x: l.x, y: l.y, z: l.z, quem: l.id, stand: null }); return; } roubar(w, l, mira); }
    else if (b === 'memoria') esquecer(w, l, mira);
    else if (b === 'acido') { const o = l.s && l.s.fora > 0.4 ? l.s : l, m = rumo(l, o, mira), v = 17; F.atirar(w, l, { tipo: 'acido', deStand: true, x: o.x + m.x * 0.7, y: o.y + 0.1, z: o.z + m.z * 0.7, vx: m.x * v, vy: m.y * v + Math.min(6, 4.9 * m.d / v), vz: m.z * v, r: 0.16, m: 0.6, vida: 3, dano: 3 }); fato(w, 'acido', { x: o.x, y: o.y, z: o.z, quem: l.id }); chamar(l, 'golpe', mira, 0.7); }
    else if (b === 'ilusao') { w.campos.push({ id: novoId(w, 'k'), tipo: 'ilusao', dono: l.id, x: l.x, y: l.y, z: l.z, r: 9, vida: 9, idade: 0, falso: { x: l.x, y: l.y, z: l.z }, acordados: {} }); fato(w, 'ilusao', { x: l.x, y: l.y, z: l.z, quem: l.id }); }
    else if (b === 'revolver') { d.tiros--; d.carrega = 0; const m = rumo(l, l, mira), s = 0.012; const x = m.x + (sorteio(w) - 0.5) * s * 2, y = m.y + (sorteio(w) - 0.5) * s * 2, z = m.z + (sorteio(w) - 0.5) * s * 2, v = 250; F.atirar(w, l, { tipo: 'bala', x: l.x + m.x * 0.6, y: l.y + 0.08 + m.y * 0.6, z: l.z + m.z * 0.6, vx: x * v, vy: y * v, vz: z * v, r: 0.03, m: 0.012, vida: 1.5, fura: 375, dano: 22, corta: true }); }
    else if (b === 'avesso') virarDoAvesso(w, l, mira);
    else if (b === 'gravidade') { w.campos.push({ id: novoId(w, 'k'), tipo: 'gravidade', dono: l.id, deStand: true, x: l.x, y: l.y, z: l.z, r: 26, vida: 8, idade: 0 }); chamar(l, 'abrir', null, 1.2); fato(w, 'gravidade', { x: l.x, y: l.y, z: l.z, quem: l.id, liga: true }); }
    else if (b === 'baixo') return mudarBaixo(w, l, mira);
    else if (b === 'cair') { const m = rumo(l, l, mira); l.baixo = { x: m.x, y: m.y + 0.12, z: m.z, resta: 1.1, para: { x: mira.x, y: mira.y, z: mira.z } }; l.vx = m.x * 9; l.vz = m.z * 9; l.vy = Math.max(l.vy, m.y * 9 + 1); }
    else if (b === 'acelerar') { const A = w.tempo.acelerado ||= {}, a = A[l.id]; if (a) a.ligado = !a.ligado; else A[l.id] = { dono: l.id, ligado: true, s: 1.5, k: 1.4, ceu: 0, ...criarAreaEm(w, l) }; fato(w, 'acelerou', { x: l.x, y: l.y, z: l.z, r: A[l.id].r, quem: l.id, liga: A[l.id].ligado }); }
    else if (b === 'arranque') arrancar(w, l, Math.hypot(l.cmd.mx, l.cmd.mz) > 0.3 ? { x: l.x + l.cmd.mx * 9, y: l.y, z: l.z + l.cmd.mz * 9 } : mira); else if (b === 'mola') return mola(w, l, mira); else if (b === 'facas') semear(w, l, mira);
  },
  passo(w, l, h) {
    const d = l.stand.d, n = l.stand.nivel; if (d.passa > 0) d.passa -= h;
    if (d.para) { // chega e para: ele controla cada passo, só o mundo é que não acompanha
      const x = d.para.x - l.x, z = d.para.z - l.z; if (Math.hypot(x, z) < 1.4 + Math.hypot(l.vx, l.vz) * h || x * l.vx + z * l.vz <= 0 || d.passa <= 0) { l.vx *= 0.15; l.vz *= 0.15; d.para = null; }
    } if (n === 0 && d.tiros < 6 && !l.cmd.b.revolver) { d.carrega = (d.carrega || 0) + h; if (d.carrega > 1.1) { d.carrega = 0; d.tiros++; } }
    if (n === 1) subir(w, l, h);
    if (n === 2) { const a = w.tempo.acelerado?.[l.id]; if (a?.ligado) { l.folego = Math.max(0, l.folego - h * 0.17 / (l.ritmo || 1)); if (l.folego < 0.02) { a.ligado = false; l.stand.rec.acelerar = 5; fato(w, 'acelerou', { r: a.r, x: l.x, y: l.y, z: l.z, quem: l.id, liga: false }); } } rajada(w, l, h, { E: 1250 * danoRitmo(l), cadencia: 4.5, custo: 0.2, tipo: 'corte', impulso: 0.5 }); }
    else rajada(w, l, h, n ? { E: 1250, cadencia: 9 } : { E: 900, cadencia: 10 });
  },
  acabar(w, l) { const d = l.stand.d; (d.discos || []).forEach((q, i) => soltarDisco(w, q, l.x + Math.sin(i * 2) * 1.6, l.y, l.z + Math.cos(i * 2) * 1.6, l.id)); if (l.stand.nivel) delete l.percebeParado; const a = w.tempo.acelerado?.[l.id]; if (a) a.ligado = false; for (const c of w.campos) if (c.dono === l.id && ['ilusao', 'gravidade', 'lugar'].includes(c.tipo)) c.vida = 0; },
  situacao(w, l) {
    const d = l.stand.d, n = l.stand.nivel; if (!n) return [{ botao: 'revolver', texto: String(d.tiros), bloqueado: d.tiros < 1 }, { botao: 'disco', texto: d.discos?.length ? String(d.discos.length) : '' }]; if (n === 1) { const g = w.campos.find(c => c.tipo === 'gravidade' && c.dono === l.id); return [{ botao: 'gravidade', ligado: !!g, progresso: g ? g.vida / 8 : undefined }, { botao: 'subida', ligado: !!d.noLugar, progresso: d.subida || 0, texto: lua(w, l).alta ? 'lua alta' : 'esperar a lua' }]; }
    const a = w.tempo.acelerado?.[l.id]; return [{ botao: 'acelerar', ligado: !!a?.ligado, texto: a ? '×' + (a.k < 1000 ? Math.round(a.k) : Math.round(a.k / 1000) + ' mil') : '' }];
  },
  ia: {
    distancia: [1.5, 12],
    passiva(w, l) { return meu(l, 1) ? w.campos.find(c => c.tipo === 'lugar' && c.dono === l.id) || null : null; }, // para onde vale a pena ir quando não há briga
    avaliar(w, l, ctx) {
      const r = [], a = ctx.alvo, D = ctx.dist ?? 99, d = l.stand.d, n = l.stand.nivel, p = ameaca(ctx, 0.6), vida = ctx.vidaAlvo ?? a?.vida ?? 100, v = ctx.vis;
      if (n === 0) {
        if (!a) { if (w.itens.some(i => i.tipo === 'disco' && dist(i, l) < 2.2)) r.push({ botao: 'disco', valor: 0.5, motivo: 'guardar o disco' }); return r; }
        if (pronto(l, 'ilusao') && D < 9 && (ctx.perto?.length > 1 || l.vida < 60 || a.stand)) r.push({ botao: 'ilusao', valor: 0.74 + (l.vida < 40 ? 0.15 : 0), motivo: 'sumir da vista', mover: atras(a) }); if (!v) return r;
        const fraco = 0.34 + 0.5 * (1 - vida / 100) + (a.tonto > 0.1 || a.vazio > 0 ? 0.3 : 0) + (a.disco || 0) >= 1; if (D < 3.3) { if (a.stand && pronto(l, 'disco')) r.push({ botao: 'disco', valor: fraco ? 0.98 : 0.7, mira: a, mover: atras(a) }); if (pronto(l, 'memoria') && !(a.vazio > 0)) r.push({ botao: 'memoria', valor: fraco ? 0.9 : 0.64, mira: a, mover: atras(a) }); r.push({ botao: 'rajada', valor: a.vazio > 0 ? 0.88 : 0.62, mira: a, segura: 0.8 }); }
        if (D > 2.5 && D < 18 && pronto(l, 'acido')) r.push({ botao: 'acido', valor: Math.hypot(a.vx, a.vz) < 3 || a.vazio > 0 ? 0.72 : 0.5, mira: antecipar(l, a, 17) }); if (D > 4 && D < 40 && d.tiros > 0) r.push({ botao: 'revolver', valor: 0.55, mira: antecipar(l, a, 250), segura: 0.15 }); return r;
      }
      if (n === 1) {
        const temG = w.campos.some(c => c.tipo === 'gravidade' && c.dono === l.id); if (d.noLugar && lua(w, l).alta && d.subida > 0.05) { if (pronto(l, 'gravidade') && !temG && a && D < 24) r.push({ botao: 'gravidade', valor: 0.96, motivo: 'segurar o lugar' }); if (a && v && D < 22 && pronto(l, 'baixo')) r.push({ botao: 'baixo', valor: 0.9, mira: a }); }
        if (p && pronto(l, 'cair') && !d.noLugar) r.push({ botao: 'cair', valor: limitar(0.5 + p.E / 6000, 0, 0.9), mira: { x: l.x - (p.origem?.z - l.z || 1), y: l.y + 5, z: l.z + (p.origem?.x - l.x || 0) }, motivo: 'sair do golpe' }); if (!a) return r;
        if (pronto(l, 'gravidade') && !temG && (D > 5 && D < 20 && a.cmd.b.arma || ctx.perto?.length > 1 && D < 14 || l.vida < 45 && D < 14)) r.push({ botao: 'gravidade', valor: 0.82, motivo: 'jogar todos para longe' }); if (!v) return r;
        if (D < 22 && pronto(l, 'baixo') && !a.baixo) r.push({ botao: 'baixo', valor: 0.66, mira: a }); if (D < 3.2) { r.push({ botao: 'avesso', valor: a.avesso > 0 ? 0.5 : 0.86, mira: a }); r.push({ botao: 'rajada', valor: 0.6, mira: a, segura: 0.7 }); } if (D > 5 && D < 26 && pronto(l, 'cair') && !temG) r.push({ botao: 'cair', valor: 0.55, mira: { x: a.x, y: a.y + 1.5, z: a.z }, motivo: 'aproximar' }); return r;
      }
      const ac = w.tempo.acelerado?.[l.id], k = ac?.k || 1; if (!ac?.ligado && l.folego > 0.6 && (!a || D > 6)) r.push({ botao: 'acelerar', valor: 0.85, motivo: 'ligar de longe' }); if (ac?.ligado && l.folego < 0.12) r.push({ botao: 'acelerar', valor: 0.9, motivo: 'guardar fôlego' });
      if (p && pronto(l, 'arranque') && l.folego > 0.15) r.push({ botao: 'arranque', valor: 0.88, motivo: 'esquivar', mover: 'lado' }); if (!a || !v) return r;
      if (D > 3 && D < 30 && pronto(l, 'facas') && k > 2.5) r.push({ botao: 'facas', valor: 0.78, mira: a }); if (D < 3) r.push({ botao: 'rajada', valor: k > 2 || vida < 40 ? 0.86 : 0.6, mira: a, segura: 0.35, mover: atras(a) }); if (D > 4 && D < 20 && pronto(l, 'arranque') && l.folego > 0.3 && (k > 3 || vida < 50)) r.push({ botao: 'arranque', valor: 0.7, mira: a, mover: 'perto' });
      if (l.vida < 35 && D < 6 && pronto(l, 'mola')) r.push({ botao: 'mola', valor: 0.9, mira: { x: 2 * l.x - a.x, y: l.y + 8, z: 2 * l.z - a.z }, motivo: 'fugir' }); return r;
    },
    combos: [
      { nome: 'esvaziar', quando: (w, l, c) => meu(l, 0) && c.vis && c.dist < 9 && pronto(l, 'ilusao') && pronto(l, 'memoria') ? 0.84 : 0, passos: [{ botao: 'ilusao', mover: (w, l, c) => atras(c.alvo) }, { botao: 'memoria', espera: 0.9, mover: (w, l, c) => atras(c.alvo), mira: (w, l, c) => c.alvo, se: (w, l, c) => c.dist < 3.5 }, { botao: 'disco', espera: 0.35, mover: (w, l, c) => atras(c.alvo), mira: (w, l, c) => c.alvo, se: (w, l, c) => c.dist < 3.5 }, { botao: 'rajada', espera: 0.2, segura: 1.2, mira: (w, l, c) => c.alvo }] },
      { nome: 'derreter', quando: (w, l, c) => meu(l, 0) && c.vis && (c.alvo.vazio > 0.8 || c.alvo.tonto > 0.6) && c.dist < 8 && pronto(l, 'acido') ? 0.86 : 0, passos: [{ botao: 'acido', mira: (w, l, c) => c.alvo }, { botao: 'revolver', espera: 0.3, segura: 0.05, mira: (w, l, c) => c.alvo }, { botao: 'revolver', espera: 0.5, segura: 0.05, mira: (w, l, c) => c.alvo }] },
      { nome: 'cair e virar', quando: (w, l, c) => meu(l, 1) && c.vis && c.dist < 14 && pronto(l, 'baixo') && pronto(l, 'avesso') ? 0.78 : 0, passos: [{ botao: 'baixo', mira: (w, l, c) => c.alvo }, { botao: 'cair', espera: 0.5, mira: (w, l, c) => c.alvo }, { botao: 'avesso', espera: 0.5, mira: (w, l, c) => c.alvo, se: (w, l, c) => c.dist < 4 }] },
      { nome: 'isca das facas', quando: (w, l, c) => meu(l, 2) && c.vis && c.dist > 4 && c.dist < 22 && (w.tempo.acelerado?.[l.id]?.k || 1) > 3 && pronto(l, 'facas') && pronto(l, 'arranque') ? 0.92 : 0, passos: [{ botao: 'facas', mira: (w, l, c) => c.alvo }, { botao: 'arranque', espera: 0.05, mover: (w, l, c) => atras(c.alvo), mira: (w, l, c) => c.alvo }, { botao: 'rajada', espera: 0.15, segura: 0.4, mover: (w, l, c) => atras(c.alvo), mira: (w, l, c) => c.alvo, se: (w, l, c) => c.dist < 4 }, { botao: 'arranque', espera: 0.1, mover: 'longe' }] },
    ],
  },
});
