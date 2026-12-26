// Desenho da cidade. Só lê o mundo. Uso: const c = criarCenaCidade(THREE, cena, w); a cada quadro c.atualizar(w, camera, dt, opcoes).
/* opcoes: { tratar(material, {fura}), noite 0..1, tempo (s do universo, move água e telões), hora 0..1 (relógios), brilho 0..1 (halos dos postes: baixar com o tempo parado ou apagado), qualidade 0..2, orcamento ms por quadro, alcance m } */
import * as T from 'three';
import { VOX } from '../../sim/base.js';
import { Saida, malhar, iluminar, abrirLuz } from './malha.js';
import { Lote } from './lote.js';
import { criarTexturas } from './texturas.js';
import { criarMateriais } from './materiais.js';
import { criarChao, criarCapim, criarTexturasChao } from './chao.js';
import { criarLonge } from './longe.js';
import { criarProps, materiaisProps } from './props.js';
const CX = 24, CY = 21, K = 1 / 32, M = new T.Matrix4(), A = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), um = new T.Vector3(1, 1, 1);
export function criarCenaCidade(THREE, cena, w0) {
  let w = w0, pronto = false, tx, mats, mp, lote, lv, chao, capim, props, tc, longe; const S = new Map(), so = new Saida(16384), sv = new Saida(1024), un = { cNoite: { value: 0 }, cTempo: { value: 0 }, cHora: { value: .4 }, cBrilho: { value: 1 }, cLado: { value: w.lado }, cSup: { value: null }, cAlt: { value: null }, cLuz: { value: null } }, dados = { fila: 0, tMalha: 0, refeitos: 0, tRefazer: 0 }, contato = new Map();
  function montar(tratar) {
    pronto = true; tx = criarTexturas(); mats = criarMateriais(tx, un, tratar); tc = criarTexturasChao(w); un.cSup.value = tc.sup; un.cAlt.value = tc.alt; un.cLuz.value = tc.luz; lote = new Lote(mats.predio, 3000, 150000); lv = new Lote(mats.vidro, 1500, 6000); lote.castShadow = lote.receiveShadow = true; lv.renderOrder = 2; lv.receiveShadow = true; cena.add(lote, lv);
    chao = criarChao(cena, w, mats.chao, mats.agua); mp = materiaisProps(tx, un, mats, tratar); const mc = new T.MeshToonMaterial({ gradientMap: tx.tons, vertexColors: true, side: T.DoubleSide }); mats.capim = mats.vestir(mc, un, 'capim', { pre: 'uniform float cTempo;', pos: 'vec3 transformed = position; transformed.xz += vec2(sin(cTempo * 2.1 + instanceMatrix[3].x), cos(cTempo * 1.7 + instanceMatrix[3].z)) * .06 * step(.1, position.y);' }, { pre: '', cor: '' }, null, tratar, {}); capim = criarCapim(cena, w, mats.capim, tc.cob); props = criarProps(cena, w, mp, un, tratar); longe = criarLonge(cena, un, tratar);
  }
  // ---------- uma estrutura ----------
  const caixas = e => { const r = []; for (let y = 0; y < e.ny; y += CY) for (let z = 0; z < e.nz; z += CX) for (let x = 0; x < e.nx; x += CX) r.push([x, y, z, Math.min(e.nx, x + CX), Math.min(e.ny, y + CY), Math.min(e.nz, z + CX)]); return r; };
  const centro = b => new T.Vector3((b[0] + b[3]) * 8, (b[1] + b[4]) * 8, (b[2] + b[5]) * 8), raio = b => Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * VOX / 2 + .6;
  const matriz = (e, corpo) => { if (corpo) { M.compose(v.set(corpo.x, corpo.y, corpo.z), q.set(...corpo.q), um); A.makeScale(K, K, K); A.setPosition(-corpo.c[0], -corpo.c[1], -corpo.c[2]); M.multiply(A); } else { M.makeScale(K, K, K); M.setPosition(e.x, e.y, e.z); } return M; };
  const soltar = L => { if (L) for (const c of L) { if (c.p) lote.tirar(c.p); if (c.g) lv.tirar(c.g); } };
  const malhaDe = (s, c, corpo) => { so.zerar(); sv.zerar(); malhar(s.e, s.L, c.b, s.nivelJ, so, sv); if (c.p) lote.tirar(c.p); if (c.g) lv.tirar(c.g); const m = matriz(s.e, corpo), r = raio(c.b); c.p = lote.por(so, m, centro(c.b), r); c.g = sv.n ? lv.por(sv, m, centro(c.b), r) : null; };
  function passoDe(s, corpo) { // um pedaço do trabalho de `s`; devolve true se acabou
    const e = s.e; if (!s.job) { s.nivelJ = s.quer; s.verJ = e.ver; s.L = iluminar(e, s.quer ? 3 : 15); s.job = s.quer ? [{ b: [0, 0, 0, e.nx, e.ny, e.nz] }] : caixas(e).map(b => ({ b })); s.iJ = 0; if (!s.quer) { s.cop = e.mat.slice(); s.copD = e.dano ? e.dano.slice() : null; } else s.cop = s.copD = null; return false; }
    const c = s.job[s.iJ++]; malhaDe(s, c, corpo); if (s.iJ < s.job.length) { if (!corpo || s.itens) { // até ficar inteiro, continua à vista o que já estava (o desenho antigo ou a caixa de longe)
      if (c.p) c.p.visivel = false; if (c.g) c.g.visivel = false; } return false; }
    soltar(s.itens); s.itens = s.job; for (const k of s.itens) { if (k.p) k.p.visivel = true; if (k.g) k.g.visivel = true; } s.nivel = s.nivelJ; s.ver = s.verJ; s.job = null; if (s.nivel) s.L = null; return true;
  }
  // O que mudou desde a última malha: só os pedaços de 12 m atingidos são refeitos.
  function diferenca(s) {
    const e = s.e, S2 = e.nx * e.nz, m = e.mat, o = s.cop, saiu = [], nX = Math.ceil(e.nx / CX), nZ = Math.ceil(e.nz / CX); let voltou = false; const suja = s.suja ||= new Set(), marca = (i, r = 1) => { const x = i % e.nx, z = (i / e.nx | 0) % e.nz, y = i / S2 | 0; for (let a = (Math.max(0, y - r) / CY) | 0; a <= (Math.min(e.ny - 1, y + r) / CY | 0); a++) for (let b = (Math.max(0, z - r) / CX) | 0; b <= (Math.min(e.nz - 1, z + r) / CX | 0); b++) for (let c = (Math.max(0, x - r) / CX) | 0; c <= (Math.min(e.nx - 1, x + r) / CX | 0); c++) suja.add((a * nZ + b) * nX + c); };
    for (let i = 0; i < m.length; i++) if (m[i] !== o[i]) { if (!m[i]) saiu.push(i); else voltou = true; o[i] = m[i]; marca(i); }
    if (e.dano) { if (!s.copD) s.copD = new Uint8Array(m.length); const d = e.dano, p = s.copD; for (let i = 0; i < d.length; i++) if (d[i] !== p[i]) { p[i] = d[i]; if (m[i]) marca(i, 0); } }
    if (voltou) { s.L = iluminar(e, 15); for (let k = 0; k < s.itens.length; k++) suja.add(k); } else if (saiu.length) { const antes = s.L; abrirLuz(e, antes, saiu, i => marca(i, 1)); } s.ver = e.ver; if (saiu.length + (voltou ? 99 : 0) > 40 && !e.solta) contato.set(e.id, 1.2);
  }
  const distAte = (e, c) => { const dx = Math.max(e.x - c.x, 0, c.x - e.x - e.nx * VOX), dy = Math.max(e.y - c.y, 0, c.y - e.y - e.ny * VOX), dz = Math.max(e.z - c.z, 0, c.z - e.z - e.nz * VOX); return Math.hypot(dx, dy * .6, dz); };
  function atualizar(w2, camera, dt = 1 / 60, op = {}) {
    if (!pronto) montar(op.tratar); w = w2; camera.updateMatrixWorld(); const t0 = performance.now(), qual = op.qualidade ?? 1, alc = op.alcance ?? [130, 200, 300][qual], perto = [22, 32, 52][qual], orc = op.orcamento ?? 5; un.cNoite.value = op.noite ?? 0; un.cTempo.value = (op.tempo ?? w.t) % 7200; un.cBrilho.value = op.brilho ?? 1; un.cHora.value = op.hora ?? .43; lote.sombraAte = qual ? 32 : 22;
    if (w.terreno.sujo.size) { let a = 1e9, b = 1e9, c = -1, d = -1; for (const s of w.terreno.sujo) { a = Math.min(a, s % 4096); c = Math.max(c, s % 4096); b = Math.min(b, s / 4096 | 0); d = Math.max(d, s / 4096 | 0); } tc.refazer(a * 32 - 1, b * 32 - 1, c * 32 + 33, d * 32 + 33); }
    if (dados.quadro % 20 === 0) tc.postes(); chao.atualizar(camera, orc * .4, alc, qual); w.terreno.sujo.clear(); capim.atualizar(camera, qual);
    const corpos = new Map(); for (const c of w.corpos) if (c.est) corpos.set(c.est, c); const F = []; const cam = camera.position;
    for (const e of w.est.values()) {
      let s = S.get(e.id); const corpo = e.solta ? corpos.get(e.id) : null; if (e.solta && !corpo) { if (s) { soltar(s.itens); soltar(s.job); S.delete(e.id); } continue; } if (s && s.e !== e) { soltar(s.itens); soltar(s.job); S.delete(e.id); s = null; }
      const d = corpo ? Math.max(0, Math.hypot(corpo.x - cam.x, corpo.y - cam.y, corpo.z - cam.z) - (corpo.rb || 2)) : distAte(e, cam); if (d > alc + (s ? 30 : 0)) { if (s) { soltar(s.itens); soltar(s.job); S.delete(e.id); } continue; }
      if (!s) S.set(e.id, s = { e, nivel: -1, ver: -1, itens: null, job: null, quer: 1 }); s.visto = dados.quadro; s.corpo = corpo; if (!s.job) s.quer = d < perto + (s.nivel === 0 ? 10 : 0) ? 0 : 1;
      if (corpo && s.itens) { const m = matriz(e, corpo); for (const c of s.itens) { if (c.p) lote.mover(c.p, m); if (c.g) lv.mover(c.g, m); } }
      if (s.job || s.nivel !== s.quer) F.push([(s.itens ? 40 : 0) + d - (e.solta ? 300 : 0), s]); else if (s.ver !== e.ver) { if (s.nivel === 0) { const a = performance.now(); diferenca(s); dados.tDif = performance.now() - a; F.push([d - 200, s]); } else { s.espera = (s.espera || 0) + dt; if (s.espera > .3) { s.espera = 0; F.push([d - 50, s]); } } } else if (s.suja?.size) F.push([d - 200, s]);
    }
    dados.quadro = (dados.quadro || 0) + 1; for (const [id, s] of S) if (!w.est.has(id)) { soltar(s.itens); soltar(s.job); S.delete(id); }
    F.sort((a, b) => a[0] - b[0]); let feitos = 0; for (const [, s] of F) { const resta = () => performance.now() - t0 < orc || !feitos; if (!resta()) break;
      if (s.suja?.size && s.nivel === 0 && !s.job && s.quer === 0) { const a = performance.now(); s.nivelJ = 0; for (const k of [...s.suja]) { if (!resta()) break; s.suja.delete(k); malhaDe(s, s.itens[k], s.corpo); feitos++; dados.refeitos++; } dados.tRefazer = performance.now() - a; } else { s.suja?.clear(); while (resta()) { feitos++; if (passoDe(s, s.corpo)) break; } } }
    const inteira = longe.atualizar(w, e => S.get(e.id)?.itens, op.orcamento > 20 ? 60 : 1); dados.fila = (inteira ? 0 : 1) + F.length - (feitos ? 1 : 0); for (const [id, t] of contato) { if (t - dt > 0) contato.set(id, t - dt); else { contato.delete(id); const e = w.est.get(id); if (e) tc.contato(e.x, e.z, e.x + e.nx * VOX, e.z + e.nz * VOX); break; } }
    props.atualizar(camera, dt, un.cNoite.value, alc, qual); dados.tMalha = performance.now() - t0;
  }
  return { atualizar, dados, get lotes() { return { lote, lv, chao }; }, get props() { return props; },
    // Tela de carga: monta tudo em volta da câmera de uma vez, em fatias de `ms`. Devolve quanto ainda falta.
    preparar(w2, camera, op = {}, ms = 40) { atualizar(w2, camera, 1 / 60, { ...op, orcamento: ms }); return dados.fila; },
    descartar() { if (!pronto) return; cena.remove(lote, lv); lote.dispose(); lv.dispose(); chao.descartar(); capim.descartar(); longe.descartar(); props.descartar(); tc.descartar(); tx.descartar(); for (const k of ['predio', 'vidro', 'chao', 'agua', 'capim']) mats[k].dispose(); for (const k in mp) mp[k].dispose(); S.clear(); } };
}
