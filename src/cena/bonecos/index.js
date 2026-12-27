// Bonecos: lutadores e Stands. Só lê o mundo. Uma malha por boneco, montada uma vez por visual e detalhe.
import * as T from 'three';
import { moldeLutador, tom } from './lutador.js';
import { STANDS_MOLDE, formaDe } from './moldes.js';
import { criarMaterial } from './material.js';
import { criarFace, animarFace, rostoBase } from './rosto.js';
import { Rig, limitar } from './ossos.js';
import { criarAnimaLutador } from './anima-lutador.js';
import { criarAnimaStand } from './anima-stand.js';
import { criarFantasmas } from './fantasmas.js';
import { superficieEm, alturaEm, SUP } from '../../sim/voxel.js';
import { visualAleatorio } from './visual.js';
export { OPCOES, visualAleatorio, VISUAL_PADRAO } from './visual.js';
export { formaDe };
const DET = [1, .55, .3], VENDA = { _venda: 1, cabelo: 'gojo', corCabelo: '#f4f4fa', chapeu: 'nenhum', acess: 'nada', corOlhos: '#38b6ff' };
const cache = new Map();
function molde(chave, fazer) { let m = cache.get(chave); if (!m) cache.set(chave, m = { det: [null, null, null], fazer, usos: 0 }); return m; }
// Visual de lutador que ninguém mais usa sai da memória da placa; ficam só os últimos `manter`. Os de Stand são poucos e ficam.
function limparMoldes(manter = 0) { const soltos = [...cache].filter(([k, m]) => k[0] === 'l' && m.usos <= 0); for (const [k, m] of soltos.slice(0, Math.max(0, soltos.length - manter))) { for (const f of m.det) f?.geo.dispose(); cache.delete(k); } }
export const moldesGuardados = () => cache.size;
const doLutador = v => molde('l' + JSON.stringify(v), d => moldeLutador(v, d)), doStand = f => molde('s' + f, d => STANDS_MOLDE[f](d));
const pegar = (m, d) => m.det[d] ||= m.fazer(DET[d]);
// Bot vem sem visual escolhido: cada um ganha o seu, sorteado da semente da partida e de quem ele é (cópia de outra dimensão sai igual ao original).
const sorteados = new Map();
function visualSorteado(w, l) { const ch = (w?.semente ?? 1) + '|' + (l.identidade || l.id); let v = sorteados.get(ch); if (!v) { let h = 2166136261; for (let i = 0; i < ch.length; i++) h = Math.imul(h ^ ch.charCodeAt(i), 16777619); h = (h >>> 0) % 2147483646 + 1; const r = () => (h = h * 48271 % 2147483647) / 2147483647; r(); r(); if (sorteados.size > 200) sorteados.clear(); sorteados.set(ch, v = visualAleatorio(r)); } return v; }
const visualDe = (w, l) => { const v = l.visual && Object.keys(l.visual).length ? l.visual : w && l.id !== undefined ? visualSorteado(w, l) : {}; if (l.stand?.id !== 'gojo') return v; const nu = l.stand.nivel >= 1 || w?.campos?.some(c => c.tipo === 'vazio' && c.dono === l.id) || l.stand.preparo?.botao === 'vazio'; return { ...v, ...VENDA, _venda: nu ? 0 : 1, olhos: 'afiado', cilios: 1 }; };

// Um boneco solto (ficha, retrato, menu). tipo: 'lutador' ou 'stand'.
class Boneco {
  constructor(m, tipo, forma, op = {}) {
    this.m = m; m.usos++; this.tipo = tipo; this.forma = forma; this.det = op.det ?? 0; const f = pegar(m, this.det); this.kit = criarMaterial(tipo === 'lutador' ? 16 : 40, { tratar: op.tratar, livre: { value: op.livre || 0 } }); this.kit.un.uO.value = new Float32Array((tipo === 'lutador' ? 16 : 40) * 12);
    this.malha = new T.Mesh(f.geo, this.kit.mat); this.malha.customDepthMaterial = this.kit.sombra; this.malha.castShadow = op.sombra ?? true; this.malha.receiveShadow = false; this.rig = new Rig(f, this.kit.un.uO.value); this.face = criarFace(); this.rosto = f.face;
    this.anima = tipo === 'lutador' ? criarAnimaLutador(this.rig) : criarAnimaStand(this.rig, f, forma); this.cores = tipo === 'stand' ? { punho: f.punho, manga: f.manga, aura: f.aura } : {}; this.raio = tipo === 'stand' ? f.raio : .45; if (f.aura) { const c = new T.Color(f.aura); this.kit.un.uAura.value.set(c.r, c.g, c.b, .4); } this.flash = 0; this.pos = null;
  }
  detalhe(d) { if (d === this.det) return; const f = pegar(this.m, d); this.det = d; this.malha.geometry = f.geo; }
  get tri() { return this.m.det[this.det].tri; }
  pintar(dt, some, vulto) { const u = this.kit.un; animarFace(this.face, this.rosto, u, dt, { ...this.anima.face, t: this.t = (this.t || 0) + dt }); u.uHora.value += dt; u.uSome.value = some; u.uVulto.value = vulto ? 1 : 0; this.flash = Math.max(0, this.flash - dt * 9); u.uFlash.value.w = this.flash ** 2 * .5; if (this.tipo === 'stand') u.uAura.value.w = .25 + .75 * (this.anima.brilho || 0); }
  descartar() { if (this.m.usos > 0 && !this.fora) this.m.usos--; this.fora = true; this.malha.removeFromParent(); this.kit.mat.dispose(); this.kit.sombra.dispose(); }
}
export const criarBoneco = (visual = {}, op) => new Boneco(doLutador(visual), 'lutador', null, op);
export const criarStand = (id, nivel = 0, op) => { const f = formaDe({ id, nivel, d: op?.d || {} }); return f ? new Boneco(doStand(f), 'stand', f, op) : null; };

export function criarBonecos(_T, cena, opcoes = {}) {
  const lut = new Map(), sta = new Map(), fantasmas = criarFantasmas(cena, opcoes.tratar), frusto = new T.Frustum(), mat = new T.Matrix4(), esf = new T.Sphere(new T.Vector3(), 1), lista = []; let linha = null, obras = 0;
  const larga = (mapa, id) => { const b = mapa.get(id); if (b) { b.descartar(); mapa.delete(id); } };
  // soltos: Set ou lista de ids, ou função que recebe (id, lutador)
  const solta = (soltos, id, l) => !soltos ? 0 : typeof soltos === 'function' ? +!!soltos(id, l) : soltos.has ? +soltos.has(id) : +(soltos.includes?.(id) || false);
  function mover(b, x, y, z, vx, vy, vz, dt, rit, reset) { const p = b.pos; let dx = 0, dy = 0, dz = 0, salto = true; if (p && !reset) { dx = x - p[0]; dy = y - p[1]; dz = z - p[2]; const espera = Math.hypot(vx, vy, vz) * Math.max(dt, .034) * 3 + 1.4; salto = Math.hypot(dx, dy, dz) > espera; } b.pos = [x, y, z]; b.malha.position.set(x, y, z); return { dx, dy, dz, salto }; }
  const api = {
    fantasmas, lutadores: lut, stands: sta, estat: { chamadas: 0, tri: 0 },
    // eu: lutador que assiste. enxerga(w, eu, coisa): true, false ou 'vulto'. soltos: ids fora do tempo parado.
    atualizar(w, { eu = null, camera, dt = 1 / 60, enxerga = null, soltos = null, oculto = null, mira = 0 } = {}) { // mira: 0 a 1, quem assiste está mirando: o Stand dele deixa ver através
      const linha0 = linha === null, reset = !linha0 && linha !== w.linha; /* linha0: primeiro quadro, ainda na carga; o molde de meia distância já nasce aqui, para não pesar no meio da luta */ linha = w.linha; dt = Math.min(dt, .1); camera.updateMatrixWorld(); mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frusto.setFromProjectionMatrix(mat); const cp = camera.position; lista.length = 0; const vivos = new Set(), cs = w.corpos || [], fatos = w.eventos || [], ritmos = {};
      const sens = (coisa, id) => enxerga ? enxerga(w, eu, coisa) : true, vence = w.partida?.vencedor, focoDe = (l, base) => { const m = l.cmd?.mira; return m && l.cmd.b && Object.values(l.cmd.b).some(Boolean) ? [m.x - base[0], m.y - base[1], m.z - base[2]] : null; };
      for (const l of w.lutadores || []) {
        vivos.add(l.id); const dtl = dt * (l.ritmo ?? 1); ritmos[l.id] = l.ritmo ?? 1; const vis = l === oculto || l.id === oculto ? false : sens(l, l.id), v = visualDe(w, l), ch = 'l' + JSON.stringify(v); let b = lut.get(l.id);
        if (b && b.chave !== ch) { larga(lut, l.id); b = null; } if (!b) { b = criarBoneco(v, { det: 2, tratar: opcoes.tratar, sombra: false }); b.chave = ch; if (linha0) pegar(b.m, 1); lut.set(l.id, b); cena.add(b.malha); }
        if (!l.morto) { b.fim = false; b.anima.morteT = 0; } // voltou à vida fora da vista: a próxima queda aparece de novo
        const M = mover(b, l.x, l.y, l.z, l.vx || 0, l.vy || 0, l.vz || 0, dt, l.ritmo, reset), d = Math.hypot(l.x - cp.x, l.y - cp.y, l.z - cp.z); esf.center.set(l.x, l.y, l.z); esf.radius = 1.3; const dentro = !!vis && frusto.intersectsSphere(esf) && !(l.morto && b.fim); b.malha.visible = dentro;
        if (l.vida < (b.vida ?? l.vida) - .5) { const u = l.ultimo, q = Math.min(1.4, (b.vida - l.vida) / 14 + .35), e = fatos.find(f => f.t === 'dano' && f.alvo === l.id), a = e && (w.lutadores.find(o => o.id === e.autor)); const X = a ? l.x - a.x : 0, Y = a ? l.y - a.y : 1, Z = a ? l.z - a.z : 0, n = Math.hypot(X, Y, Z) || 1; b.anima.bater(X / n, Y / n, Z / n, q); b.flash = 1; sta.get(l.id)?.anima.bater(X / n, Y / n, Z / n, q * .7); } b.vida = l.vida;
        for (const f of fatos) if (f.t === 'soco' && f.quem === l.id && (!f.stand || !l.s) && f.tick !== b.tk) { b.tk = f.tick; b.anima.socar(); } else if (f.t === 'explosao' && Math.hypot(f.x - l.x, f.z - l.z) < 14) b.anima.susto();
        const s = l.s, pos = b.pos, foco = focoDe(l, pos), agua = w.terreno && superficieEm(w, l.x, l.z) === SUP.agua && l.y < alturaEm(w, l.x, l.z) + .8;
        if (dentro) { const some = b.anima.passo(l, dtl, .45, { ...M, agua, venceu: vence === l.id || vence === l, foco, gritando: s?.pose === 'rajada' && s.fora > .3, pend: b.det < 2 || d < 26 }); b.fim = some >= 1; b.pintar(dtl, Math.max(some, l.id === eu?.id ? limitar(1.1 - d, 0, .75) : 0)); b.kit.livre.value = solta(soltos, l.id, l); lista.push([d, b]); } else if (M.salto) b.pos = null;
        // Stand
        const forma = s && l.stand && !l.morto ? formaDe(l.stand, s) : null; let q = sta.get(l.id); if (q && q.forma !== forma) { larga(sta, l.id); q = null; } if (!forma) continue; const fora = s.fora === undefined ? 1 : +s.fora; if (fora <= 0) { if (q) { q.malha.visible = false; q.pos = null; } continue; }
        const vs = sens(Object.assign(l.s && b.coisa || (b.coisa = { tipo: 'stand', deStand: true }), { deStand: !s.paraTodos, quem: l.id, dono: l.id, x: s.x, y: s.y, z: s.z, soDe: s.soDe, camada: l.camada }), l.id); if (!vs) { if (q) q.malha.visible = false; continue; }
        if (!q) { q = new Boneco(doStand(forma), 'stand', forma, { det: 2, tratar: opcoes.tratar, sombra: false }); sta.set(l.id, q); cena.add(q.malha); }
        const S = mover(q, s.x, s.y, s.z, s.vx || 0, s.vy || 0, s.vz || 0, dt, l.ritmo, reset), ds = Math.hypot(s.x - cp.x, s.y - cp.y, s.z - cp.z); esf.center.set(s.x, s.y, s.z); esf.radius = q.raio * 3.4; const ve = frusto.intersectsSphere(esf); q.malha.visible = ve; if (!ve) { if (S.salto) q.pos = null; continue; } const chao = w.terreno ? s.y - alturaEm(w, s.x, s.z) : 9;
        const o = q.pos, fs = s.alvo && typeof s.alvo === 'object' ? [s.alvo.x - o[0], s.alvo.y - o[1], s.alvo.z - o[2]] : focoDe(l, o), some = q.anima.passo(s, dtl * (s.ritmo ?? 1), q.raio, { ...S, olhar: l.olhar || 0, mira: l.mira || 0, dono: [l.x - o[0], l.y - o[1], l.z - o[2]], foco: fs, venceu: vence === l.id || vence === l, tonto: l.tonto > 0, fantasmas: vs === 'vulto' ? null : fantasmas, cores: q.cores, origem: o, quem: l.id, chao, meu: l.id === eu?.id, pend: q.det < 2 || ds < 26 });
        const perto = l.id === eu?.id ? Math.max(limitar((3.4 - ds) / 1.7, 0, .82), .62 * mira) : 0; q.pintar(dtl, Math.max(some, perto), vs === 'vulto'); q.kit.livre.value = solta(soltos, l.id, l); lista.push([ds, q]);
      }
      // Sheer Heart Attack: anda sozinho, longe da dona
      for (const o of cs) if (o.tipo === 'sheer') {
        const id = 'c' + o.id, dono = o.dono; vivos.add(id); const vs = sens({ tipo: 'sheer', deStand: true, quem: dono, dono, x: o.x, y: o.y, z: o.z, camada: o.camada }, dono); let q = sta.get(id); if (!vs) { if (q) q.malha.visible = false; continue; } if (!q) { q = new Boneco(doStand('sheerheart'), 'stand', 'sheerheart', { det: 2, tratar: opcoes.tratar, sombra: false }); sta.set(id, q); cena.add(q.malha); }
        const S = mover(q, o.x, o.y, o.z, o.vx, o.vy, o.vz, dt, 1, reset), ds = Math.hypot(o.x - cp.x, o.y - cp.y, o.z - cp.z), a = Math.hypot(o.vx, o.vz) > .3 ? Math.atan2(o.vx, o.vz) : q.rumo || 0; q.rumo = a; esf.center.set(o.x, o.y, o.z); esf.radius = 1; if (!(q.malha.visible = frusto.intersectsSphere(esf))) continue;
        q.anima.passo({ vx: o.vx, vy: o.vy, vz: o.vz, pose: 'guarda' }, dt * (o.ritmo ?? 1), q.raio, { ...S, olhar: a }); q.pintar(dt, 0, vs === 'vulto'); q.kit.livre.value = solta(soltos, dono, w.lutadores.find(l => l.id === dono)); lista.push([ds, q]);
      }
      for (const m of [lut, sta]) for (const id of m.keys()) if (!vivos.has(id)) larga(m, id);
      // detalhe: do mais perto ao mais longe, enquanto couber
      lista.sort((a, b) => a[0] - b[0]); let sobra = opcoes.triangulos || 105000, total = 0; obras = 0; lista.forEach(([d, b], i) => { let q = d < 11 && i < 7 ? 0 : d < 30 && i < 24 ? 1 : 2; const resto = (lista.length - i - 1) * 1700; while (q < 2 && (b.m.det[q]?.tri ?? [15000, 6000][q]) > sobra - resto) q++; if (q !== b.det && !b.m.det[q]) { if (obras++ > 0) q = b.det; } b.detalhe(q); b.malha.castShadow = d < 18; sobra -= b.tri; total += b.tri; });
      fantasmas.atualizar(dt, id => ritmos[id] ?? 1); api.estat.chamadas = lista.length + 2; api.estat.tri = total;
    },
    // Desenha um retrato num <canvas> 2D. o: { visual } ou { stand, nivel }, tam, giro, expr.
    retrato(o = {}, tam = 160) { return retrato(o, tam); },
    descartar() { for (const m of [lut, sta]) for (const id of [...m.keys()]) larga(m, id); fantasmas.descartar(); limparMoldes(); },
  }; return api;
}
// Altura que o boneco ocupa (em raios), para orelha comprida e cartola não saírem do quadro.
const topoDe = b => { const g = b.malha.geometry; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox.max.y; };
const enquadrar = (cam, b, D, olha) => { const R = b.raio, sobra = Math.max(0, topoDe(b) + .28 - olha - D * .231), d = D + sobra * 2.2; cam.position.set(0, R * (olha + .2 + sobra * .5), R * d); cam.lookAt(0, R * (olha + sobra * .5), 0); };
let estudio = null;
export function retrato({ visual, stand, nivel = 0, d, giro = .35, expr = null, zoom = 1 } = {}, tam = 160) {
  if (!estudio) { const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), c = new T.Scene(); c.add(new T.HemisphereLight('#ffffff', '#b7a3c9', 1.7)); const l = new T.DirectionalLight('#fff4e0', 2.4); l.position.set(-2, 4, 4); c.add(l); estudio = { r, c, cam: new T.PerspectiveCamera(26, 1, .1, 50) }; }
  const { r, c, cam } = estudio, b = stand && stand !== 'gojo' ? criarStand(stand, nivel, { d }) : criarBoneco(stand ? visualDe(null, { visual, stand: { id: 'gojo', nivel } }) : visual), R = b.raio, ehS = b.tipo === 'stand', corpo = { x: 0, y: 0, z: 0, olhar: giro, chao: true, vida: 100, pose: 'guarda', fora: 1 }; for (let i = 0; i < 50; i++) { if (ehS) b.anima.passo(corpo, 1 / 40, R, { olhar: giro }); else b.anima.passo(corpo, 1 / 40, R, {}); if (expr) b.anima.face.expr = expr; b.anima.face.gx = b.anima.face.gy = 0; b.face.pisca = 9; b.pintar(1 / 40, 0); }
  c.add(b.malha); const D = R * (ehS ? ({ tusk2: 11.5, tusk3: 11, d4c: 12, lovetrain: 12, madeinheaven: 12 }[b.forma] || 9.5) : 6.6) / zoom; cam.position.set(0, R * .35, D); cam.lookAt(0, ehS ? (/d4c|love|tusk3/.test(b.forma) ? R * .45 : 0) : R * .12, 0); if (!ehS) enquadrar(cam, b, 6.6 / zoom, .12); r.setPixelRatio(1); r.setSize(tam, tam, false); r.setClearColor(0, 0); r.render(c, cam); b.descartar(); const s = document.createElement('canvas'); s.width = s.height = tam; s.getContext('2d').drawImage(r.domElement, 0, 0); return s;
}
// Retrato que se mexe, desenhado por cima de um <canvas> 2D. Troca de boneco só quando o visual muda.
export function estudioAoVivo() {
  const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }), c = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 50); c.add(new T.HemisphereLight('#ffffff', '#b7a3c9', 1.7)); const l = new T.DirectionalLight('#fff4e0', 2.4); l.position.set(-2, 4, 4); c.add(l); r.setClearColor(0, 0); r.setPixelRatio(1); r.debug.checkShaderErrors = false;
  let b = null, ch = '', tam = 0, corpo = null;
  return (cv, visual, t, dt, { x = .5, y = .5, lado = 1, giro = .35 } = {}) => {
    if (!(cv.width > 0 && cv.height > 0)) return true; // tela ainda sem tamanho: espera o próximo quadro
    const k = JSON.stringify(visual); if (k !== ch) { if (b) { c.remove(b.malha); b.descartar(); } b = criarBoneco(visual); c.add(b.malha); limparMoldes(8); ch = k; corpo = { x: 0, y: 0, z: 0, olhar: giro, chao: true, vida: 100, pose: 'guarda', fora: 1 }; for (let i = 0; i < 12; i++) { b.anima.passo(corpo, 1 / 40, b.raio, {}); b.pintar(1 / 40, 0); } }
    const T2 = Math.min(720, Math.round(Math.min(cv.width, cv.height) * lado)); if (T2 !== tam) { tam = T2; r.setSize(tam, tam, false); } corpo.olhar = giro; b.anima.passo(corpo, Math.min(.05, dt || .016), b.raio, {}); b.pintar(Math.min(.05, dt || .016), 0);
    enquadrar(cam, b, 7.4, .22); r.render(c, cam); const s = Math.min(cv.width, cv.height) * lado; cv.getContext('2d').drawImage(r.domElement, cv.width * x - s / 2, cv.height * y - s / 2, s, s); return true;
  };
}
export { rostoBase, tom, visualDe };
export const criarStandForma = (forma, op) => new Boneco(doStand(STANDS_MOLDE[forma] ? forma : 'reserva'), 'stand', forma, op);
