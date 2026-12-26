import test from 'node:test'; import assert from 'node:assert'; import * as T from 'three';
import { criarBonecos, criarBoneco, criarStand, formaDe, visualAleatorio, OPCOES, moldesGuardados, tom, visualDe } from '../src/cena/bonecos/index.js'; import { luzDe } from '../src/cena/bonecos/lutador.js';
import { STANDS_MOLDE } from '../src/cena/bonecos/moldes.js'; import { tratar } from '../src/cena/efeitos/leis.js';
import { criarVila } from '../src/sim/vila.js'; import { passo, fotografar, restaurar, criarLutador } from '../src/sim/mundo.js'; import { STANDS, darStand } from '../src/stands/index.js'; import { enxerga } from '../src/sim/leis.js';
const olho = (x = 60, y = 6, z = 30) => { const c = new T.PerspectiveCamera(60, 1.7, .1, 300); c.position.set(x, y, z); c.lookAt(60, .5, 55); return c; };
const finito = b => b.kit.un.uO.value.subarray(0, b.rig.n * 12).every(Number.isFinite), ossos = b => [...b.kit.un.uO.value];
const rng = (s = 5) => () => (s = s * 16807 % 2147483647) / 2147483647;
const vila = (n = 2) => { const w = criarVila(1, n); w.lutadores.forEach(l => { l.bot = false; l.visual = visualAleatorio(rng(w.lutadores.indexOf(l) + 3)); }); return w; };
const dt = 1 / 60;

test('todo molde fecha em três detalhes, com cada vez menos triângulos', () => {
  for (const f in STANDS_MOLDE) { const t = [1, .55, .3].map(d => { const m = STANDS_MOLDE[f](d); assert.ok(m.geo.attributes.position.array.every(Number.isFinite), f); assert.ok(m.ossos.length <= 40, f); return m.tri; }); assert.ok(t[0] > t[1] && t[1] > t[2] && t[2] < 3200, f + ' ' + t); }
});
test('todo Stand do jogo, em todo nível, tem molde próprio; um desconhecido usa a reserva', () => {
  for (const id in STANDS) for (let n = 0; n <= (STANDS[id].nivelMax ?? 1); n++) { const f = formaDe({ id, nivel: n }); if (STANDS[id].semCorpo) assert.equal(f, null); else assert.ok(STANDS_MOLDE[f] && f !== 'reserva', id + n); }
  assert.equal(formaDe({ id: 'naoExiste' }), 'reserva'); assert.equal(formaDe({ id: 'tusk', nivel: 1, d: { ato: 3 } }), 'tusk3');
});
test('o doutor só mostra a forma verdadeira quando luta', () => { const S = { id: 'wonderofu', nivel: 0 }; assert.equal(formaDe(S, { disfarce: 'medico', pose: 'caminhar', chamado: 1 }), 'medico'); assert.equal(formaDe(S, { disfarce: 'medico', pose: 'bengala', chamado: 1 }), 'wonderofu'); });
test('toda pose de todo Stand anima sem quebrar', () => {
  const poses = ['surgir', 'guarda', 'rajada', 'golpe', 'apontar', 'proteger', 'flutuar', 'armar', 'abrir', 'erguer', 'polegar', 'curar', 'plantar', 'capa', 'relogio', 'bengala', 'caminhar', 'parado', 'inventada', undefined];
  for (const id of [...Object.keys(STANDS), 'x']) for (let n = 0; n < 3; n++) { const b = criarStand(id, n, { det: 2 }); if (!b) continue; for (const pose of poses) for (let i = 0; i < 6; i++) b.anima.passo({ vx: 3, vy: 0, vz: i, pose, fora: i / 5 }, dt, b.raio, { foco: i % 2 ? [0, 0, 1] : null, chao: .5 }); assert.ok(finito(b), id + n); }
});
test('mundo real: só lê, e aguenta todos os Stands com o tratar dos Efeitos', () => {
  const ids = Object.keys(STANDS), w = vila(ids.length); w.lutadores.forEach((l, i) => { darStand(w, l, ids[i], 0); if (l.s) l.s.chamado = 9; }); const cena = new T.Scene(), bs = criarBonecos(T, cena, { tratar }), camera = olho();
  for (let i = 0; i < 40; i++) { if (i === 20) w.lutadores[0].cmd.b = { rajada: true }; passo(w); const f = JSON.stringify([w.rng, w.lutadores, w.corpos]); bs.atualizar(w, { eu: w.lutadores[0], camera, dt, enxerga }); assert.equal(JSON.stringify([w.rng, w.lutadores, w.corpos]), f); }
  assert.equal(bs.stands.size, ids.filter(i => !STANDS[i].semCorpo).length); for (const b of [...bs.lutadores.values(), ...bs.stands.values()]) assert.ok(finito(b)); bs.descartar(); assert.equal(cena.children.length, 0);
});
test('quem não tem Stand vê um vulto, e o doutor é visto por todos', () => {
  const w = vila(3), [a, b, c] = w.lutadores; darStand(w, a, 'theworld'); darStand(w, c, 'wonderofu'); const bs = criarBonecos(T, new T.Scene()), camera = olho(); for (let i = 0; i < 20; i++) { a.s.chamado = c.s.chamado = 5; passo(w); bs.atualizar(w, { eu: b, camera, dt, enxerga }); }
  assert.equal(bs.stands.get(a.id).kit.un.uVulto.value, 1); assert.equal(bs.stands.get(c.id).kit.un.uVulto.value, 0); bs.atualizar(w, { eu: a, camera, dt, enxerga }); assert.equal(bs.stands.get(a.id).kit.un.uVulto.value, 0); bs.descartar();
});
test('tempo parado congela a pose; quem está solto continua', () => {
  const w = vila(2), [a, b] = w.lutadores; darStand(w, a, 'theworld'); darStand(w, b, 'd4c'); a.s.fora = b.s.fora = 1; const bs = criarBonecos(T, new T.Scene()), camera = olho(), v = (o = {}) => bs.atualizar(w, { eu: a, camera, dt, ...o }); for (let i = 0; i < 20; i++) v();
  b.ritmo = 0; v({ soltos: new Set([a.id]) }); const [pa, pb, sb] = [ossos(bs.lutadores.get(a.id)), ossos(bs.lutadores.get(b.id)), ossos(bs.stands.get(b.id))]; for (let i = 0; i < 15; i++) v({ soltos: id => id === a.id });
  assert.deepEqual(ossos(bs.lutadores.get(b.id)), pb); assert.deepEqual(ossos(bs.stands.get(b.id)), sb); assert.notDeepEqual(ossos(bs.lutadores.get(a.id)), pa); assert.equal(bs.lutadores.get(a.id).kit.livre.value, 1); assert.equal(bs.lutadores.get(b.id).kit.livre.value, 0); bs.descartar();
});
test('volta no tempo e teleporte não esticam ninguém', () => {
  const w = vila(2), a = w.lutadores[0]; darStand(w, a, 'mandom'); const bs = criarBonecos(T, new T.Scene()), camera = olho(), v = () => bs.atualizar(w, { eu: null, camera, dt }), longe = b => Math.max(...Array.from({ length: b.rig.n }, (_, i) => Math.hypot(b.rig.M[i * 12 + 3], b.rig.M[i * 12 + 7], b.rig.M[i * 12 + 11])));
  for (let i = 0; i < 10; i++) { a.s.chamado = 5; passo(w); v(); } const foto = fotografar(w); a.x += 12; a.s.x += 12; v(); assert.ok(longe(bs.lutadores.get(a.id)) < 1.5); assert.ok(longe(bs.stands.get(a.id)) < 2.5); for (let i = 0; i < 5; i++) { passo(w); v(); }
  restaurar(w, foto); v(); assert.ok(longe(bs.lutadores.get(a.id)) < 1.5 && longe(bs.stands.get(a.id)) < 2.5); bs.descartar();
});
test('parede de punhos: dezenas ao mesmo tempo, mais leve em quem joga', () => {
  const w = vila(2), [a, b] = w.lutadores; darStand(w, a, 'theworld'); Object.assign(a.s, { fora: 1, chamado: 9, pose: 'rajada', x: a.x, y: 1, z: a.z + 1, alvo: { x: a.x, y: .5, z: a.z + 2 } }); b.x += 20; const bs = criarBonecos(T, new T.Scene()), camera = olho(); let m = 0; for (let i = 0; i < 60; i++) { a.s.poseT += dt; bs.atualizar(w, { eu: b, camera, dt }); m = Math.max(m, bs.fantasmas.n); } assert.ok(m > 30, 'punhos: ' + m); bs.descartar();
});
test('30 lutadores e 10 Stands cabem no orçamento', () => {
  const w = vila(0), ids = Object.keys(STANDS).filter(i => !STANDS[i].semCorpo), r = rng(9); for (let i = 0; i < 30; i++) { const l = criarLutador(w, { x: 48 + r() * 24, y: .45, z: 40 + r() * 24, visual: visualAleatorio(r) }); l.bot = false; if (i < 10) { darStand(w, l, ids[i % ids.length], i % 2); l.s.fora = 1; l.s.x += .8; l.s.y += .6; } }
  const bs = criarBonecos(T, new T.Scene()), camera = olho(60, 14, 22); for (let i = 0; i < 90; i++) bs.atualizar(w, { eu: null, camera, dt }); assert.ok(bs.estat.chamadas <= 60 && bs.estat.chamadas > 30, 'chamadas ' + bs.estat.chamadas); assert.ok(bs.estat.tri <= 120000, 'triângulos ' + bs.estat.tri); bs.descartar();
});
test('toda opção de visual monta', () => { for (const k of ['cabelo', 'chapeu', 'roupa', 'costas', 'acess']) for (const [id] of OPCOES[k]) assert.ok(criarBoneco({ [k]: id }, { det: 2 }).tri > 300, k + id); });
test('correndo e caindo, mãos e pés não se soltam do corpo', () => {
  const b = criarBoneco({}), l = { vx: 0, vy: 0, vz: 9, olhar: 0, chao: true, vida: 100, cmd: { b: {} } }, d = o => { const i = b.rig.i(o) * 12; return Math.hypot(b.rig.M[i + 3], b.rig.M[i + 7], b.rig.M[i + 11]) / b.raio; };
  let mao = 0, pe = 0; for (let i = 0; i < 240; i++) { if (i === 150) Object.assign(l, { tonto: 3, chao: false, vz: 18, vy: 6 }); b.anima.passo(l, dt, b.raio, { dx: 0, dy: l.vy * dt, dz: l.vz * dt }); mao = Math.max(mao, d('maoE'), d('maoD')); pe = Math.max(pe, d('peE'), d('peD')); } assert.ok(mao < 2.1 && pe < 1.75, mao + ' ' + pe); b.descartar();
});
test('visuais de uma partida que acabou saem da memória', () => {
  const ciclo = s => { const w = criarVila(1, 6); w.lutadores.forEach((l, i) => l.visual = visualAleatorio(rng(s * 50 + i + 1))); const bs = criarBonecos(T, new T.Scene()); bs.atualizar(w, { camera: olho(), dt }); const n = moldesGuardados(); bs.descartar(); return [n, moldesGuardados()]; };
  const [cheio, a] = ciclo(1), [, c] = ciclo(2); assert.ok(a < cheio); assert.equal(c, a);
});
test('quem caiu, voltou e caiu de novo aparece caindo outra vez', () => {
  const w = vila(2), a = w.lutadores[0], bs = criarBonecos(T, new T.Scene()), camera = olho(), v = n => { for (let i = 0; i < n; i++) bs.atualizar(w, { camera, dt }); }; v(3); a.morto = true; v(300); assert.equal(bs.lutadores.get(a.id).malha.visible, false);
  a.morto = false; const [x] = [a.x]; a.x = 900; v(3); a.morto = true; a.x = x; v(2); assert.equal(bs.lutadores.get(a.id).malha.visible, true); bs.descartar();
});
test('cabelo escuro ganha luz que se enxerga; o claro fica como era', () => { const L = c => new T.Color(c).getHSL({}, T.SRGBColorSpace).l; assert.ok(L(luzDe('#2a1c22')) - L('#2a1c22') > .15); assert.equal(luzDe('#e6b457'), tom('#e6b457', 1.32)); });
test('bot sem visual ganha um só dele, sempre o mesmo, e a cópia sai igual ao original', () => {
  const w = criarVila(1, 30); w.lutadores.forEach(l => l.visual = {}); const vs = w.lutadores.map(l => JSON.stringify(visualDe(w, l))); assert.equal(new Set(vs).size, 30); const c = { id: 'copia', identidade: w.lutadores[4].id, visual: {} }; assert.equal(JSON.stringify(visualDe(w, c)), vs[4]);
});
