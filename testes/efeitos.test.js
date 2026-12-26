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
