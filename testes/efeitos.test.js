import test from 'node:test'; import assert from 'node:assert'; import * as T from 'three';
const c2d = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => ({}), set: (o, k, v) => (o[k] = v, true) });
globalThis.document ??= { createElement: () => ({ getContext: () => c2d, width: 1, height: 1 }) };
const { criarEfeitos } = await import('../src/cena/efeitos/index.js'), { criarLuz } = await import('../src/cena/luz.js');
import { criarVila } from '../src/sim/vila.js'; import { passo } from '../src/sim/mundo.js'; import { explodir } from '../src/sim/fisica.js';
const falso = () => ({ info: { render: {} }, shadowMap: {}, getDrawingBufferSize: v => v.set(640, 360) });
const montar = () => { const cena = new T.Scene(), camera = new T.PerspectiveCamera(); camera.position.set(60, 4, 45); return { cena, camera, ef: criarEfeitos(T, cena, falso()), luz: criarLuz(T, cena, falso()) }; };
test('efeitos só leem o mundo', () => {
  const w = criarVila(), { ef, camera } = montar(); const eu = w.lutadores[0]; explodir(w, 72, 1, 59, 3e5); const foto = JSON.stringify([w.rng, w.t, w.lutadores, w.corpos, w.campos, w.tempo]);
  ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: w.eventos }); assert.equal(JSON.stringify([w.rng, w.t, w.lutadores, w.corpos, w.campos, w.tempo]), foto);
});
test('a poeira anda com o relógio do mundo', () => { const w = criarVila(), { ef, camera } = montar(); ef.atualizar(w, { eu: null, camera, dt: 1 / 60 }); const a = ef.U.uTp.value; for (let i = 0; i < 6; i++) { passo(w); ef.atualizar(w, { eu: null, camera, dt: 1 / 60 }); } assert.ok(Math.abs(ef.U.uTp.value - a - .1) < 1e-6); });
test('sol rápido demais vira faixa em vez de piscar', () => { const { luz, ef } = montar(); let tu = 0; for (let i = 0; i < 120; i++) { tu += 20; luz.atualizar({ foco: { x: 0, y: 0, z: 0 }, tu, dt: 1 / 60 }); } assert.ok(ef.U.uFaixa.value > .95); });
const C = await import('../src/stands/index.js'), { V } = await import('../src/cena/efeitos/pos.js'), { avancarPara } = await import('../src/sim/mundo.js');
const parar = (w, ef, camera, eu, n, aperta) => { for (let i = 0; i < n; i++) { eu.folego = 1; eu.cmd = { mx: 0, mz: 0, b: aperta && i < 8 ? { parar: true } : {}, mira: { x: eu.x, y: eu.y, z: eu.z + 5 } }; const r = avancarPara(w, eu, 10); ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: r.fatos }); } };
test('o tempo parado acaba por inteiro, e a parada seguinte começa do zero', () => {
  const w = criarVila(), { ef, camera } = montar(), eu = w.lutadores[0]; C.darStand(w, eu, 'theworld', 1); parar(w, ef, camera, eu, 60 * 16, true); assert.equal(ef.U.uRaio.value, 0); assert.equal(V.uBorda.value.w, 0); // sem borda escura nem aura presas
  eu.stand.rec.parar = 0; let n = 0; const ondas = []; while (ondas.length < 5 && n++ < 200) { parar(w, ef, camera, eu, 1, true); if (ef.ritmo === 0) ondas.push(ef.U.uRaio.value); } assert.ok(ondas.length === 5 && ondas[0] < 20 && ondas[4] > ondas[0], 'a onda cresce de novo: ' + ondas);
});
test('partida nova não herda nada da anterior', () => {
  const w = criarVila(), { ef, camera } = montar(), eu = w.lutadores[0]; C.darStand(w, eu, 'theworld', 1); let n = 0; while (ef.ritmo !== 0 && n++ < 300) parar(w, ef, camera, eu, 1, true); w.linha = 3; explodir(w, 72, 1, 59, 3e5); ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: w.eventos }); assert.ok(ef.U.uRaio.value > 0);
  const w2 = criarVila(); ef.atualizar(w2, { eu: w2.lutadores[0], camera, dt: 1 / 60, fatos: [] }); assert.equal(ef.U.uRaio.value, 0); assert.ok(ef.U.uTp.value < .1 && ef.U.uT.value < .1); assert.equal(V.uTunel.value, 0);
});
test('o sol não corre quando a partida recomeça', () => { const { luz, ef } = montar(), foco = { x: 0, y: 0, z: 0 }; for (let i = 0; i < 90; i++) luz.atualizar({ foco, tu: 400 + i / 60, dt: 1 / 60 }); luz.atualizar({ foco, tu: 0, dt: 1 / 60 }); luz.atualizar({ foco, tu: 1 / 60, dt: 1 / 60 }); assert.equal(ef.U.uFaixa.value, 0); });
test('o Requiem só vê o vazio enquanto alguém apaga o tempo', () => {
  const w = criarVila(), { ef, camera } = montar(), eu = w.lutadores[0]; C.darStand(w, eu, 'goldexperience', 1); assert.ok(eu.percebeApagado); const ver = n => { for (let i = 0; i < n; i++) ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [] }); return ef.U.uApaga.value; };
  w.tempo.apagado = { zz: { dono: 'zz' } }; assert.equal(ver(60), 1); w.tempo.apagado = {}; assert.equal(ver(60), 0);
});
test('o tempo parado vale num círculo: quem está fora continua com o próprio ritmo e só vê a parede', () => {
  const w = criarVila(), { ef, camera } = montar(), [eu, o] = w.lutadores; w.tempo.parado = { [o.id]: { dono: o.id, resta: 3, total: 5, desde: w.t - 2, novos: 1e9, x: eu.x + 130, z: eu.z, r: 90 } }; const A = ef.U.uArea.value[0];
  for (let i = 0; i < 40; i++) ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [] }); assert.equal(ef.ritmo, 1); assert.ok(ef.preso < .01 && ef.U.uRaio.value > 90 && A.z === 90 && A.w > .9);
  w.tempo.parado[o.id].x = eu.x; for (let i = 0; i < 40; i++) ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [] }); assert.equal(ef.ritmo, 0); assert.ok(ef.preso > .95 && ef.U.uToque.value.w < 1, 'atravessar a parede deixa um anel');
  w.tempo.parado = {}; for (let i = 0; i < 90; i++) ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [] }); assert.equal(A.w, 0); assert.equal(ef.U.uRaio.value, 0);
});
test('quem está fora de uma volta no tempo não vê o relógio, e a poeira dele não volta', () => {
  const w = criarVila(), { ef, camera } = montar(), eu = w.lutadores[0], volta = r => ({ t: 'voltouTempo', quem: 'zz', s: 6, x: eu.x + 130, y: 1, z: eu.z, r: 90, pessoas: r }); ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [] });
  const a = ef.U.uTp.value; ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [volta([])] }); for (let i = 0; i < 6; i++) ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [] }); assert.ok(ef.U.uTp.value > a); assert.equal(V.uRelogio.value.y, 0); assert.ok(ef.U.uRebobina.value > .9);
  ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [volta([eu.id])] }); for (let i = 0; i < 6; i++) ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [] }); assert.ok(ef.U.uTp.value < a); assert.ok(V.uRelogio.value.y > .9); for (let i = 0; i < 90; i++) ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: [] }); assert.equal(ef.U.uRebobina.value, 0);
});
test('entrar e sair do círculo do Made in Heaven não faz o céu pular', () => {
  const { luz, ef } = montar(), foco = { x: 0, y: 0, z: 0 }; let tu = 100, antes = null, pior = 0; const S = ef.U.uSolDir.value;
  for (let i = 0; i < 600; i++) { tu += 1 / 60; luz.atualizar({ foco, tu, ceu: i > 60 && i < 300 ? 7250 : 0, dt: 1 / 60 }); if (antes) pior = Math.max(pior, S.distanceTo(antes)); antes = S.clone(); assert.ok(ef.U.uFaixa.value < .01); } assert.ok(pior > .001 && pior < .12, 'maior passo do sol: ' + pior);
});
test('o alcance do Bites the Dust e o da calamidade só aparecem para o dono', () => {
  const w = criarVila(), { ef, camera } = montar(), [eu, o] = w.lutadores, A = ef.U.uArea.value[5], ver = l => { for (let i = 0; i < 60; i++) ef.atualizar(w, { eu: l, camera, dt: 1 / 60, fatos: [] }); return A.w; };
  C.darStand(w, eu, 'killerqueen', 1); eu.stand.d.poeira = { host: o.id, desde: w.t, x: o.x, z: o.z, r: 90 }; assert.ok(ver(eu) > .7); assert.equal(ver(o), 0); eu.stand.d.poeira = null;
  C.darStand(w, eu, 'wonderofu', 0); w.campos.push({ id: 'k1', tipo: 'calamidade', dono: eu.id, soDe: eu.id, x: eu.x, y: eu.y, z: eu.z, r: 25, alvos: {} }); assert.ok(ver(eu) > .7 && A.z === 25); assert.equal(ver(o), 0);
});
test('esquiva, escalada e Bites the Dust desenham sem tropeçar', () => {
  const w = criarVila(), { ef, camera } = montar(), eu = w.lutadores[0], p = { x: eu.x, y: eu.y, z: eu.z, quem: eu.id }; for (let i = 0; i < 120; i++) { passo(w); ef.atualizar(w, { eu, camera, dt: 1 / 60, fatos: i === 20 ? [{ t: 'esquivou', ...p, dx: 1, dz: 0 }, { t: 'escalou', ...p }] : i === 40 ? [{ t: 'poeira', ...p, s: 6, r: 90, pessoas: [eu.id] }] : [] }); if (i === 45) assert.ok(V.uTunel.value > .3); }
  assert.ok(Number.isFinite(ef.U.uTp.value) && V.uTunel.value === 0);
});
