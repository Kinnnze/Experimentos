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
test('a poeira anda com o relógio do mundo', () => { const w = criarVila(), { ef, camera } = montar(), a = ef.U.uTp.value; for (let i = 0; i < 6; i++) { passo(w); ef.atualizar(w, { eu: null, camera, dt: 1 / 60 }); } assert.ok(Math.abs(ef.U.uTp.value - a - .1) < 1e-6); });
test('sol rápido demais vira faixa em vez de piscar', () => { const { luz, ef } = montar(); let tu = 0; for (let i = 0; i < 120; i++) { tu += 20; luz.atualizar({ foco: { x: 0, y: 0, z: 0 }, tu, dt: 1 / 60 }); } assert.ok(ef.U.uFaixa.value > .95); });
