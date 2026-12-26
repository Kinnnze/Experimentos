import test from 'node:test'; import assert from 'node:assert';
import { criarVila } from '../src/sim/vila.js'; import { passo, fotografar, restaurar, imaginar } from '../src/sim/mundo.js'; import { explodir } from '../src/sim/fisica.js'; import { solidoEm } from '../src/sim/voxel.js';
const resumo = w => JSON.stringify([w.t, w.rng, w.lutadores, w.corpos, [...w.est.values()].map(e => e.mat.reduce((a, v, i) => a + v * (i % 97), 0))]);
test('voltar uma foto desfaz a quebra e tudo mais', () => { const w = criarVila(), a = resumo(w), f = fotografar(w); explodir(w, 75, 2, 60, 6e5); for (let i = 0; i < 60; i++) passo(w); assert.notEqual(resumo(w), a); restaurar(w, f); assert.equal(resumo(w), a); });
test('imaginar não deixa marca', () => { const w = criarVila(), a = resumo(w); imaginar(w, 1, (q, i) => { if (i === 5) explodir(q, 75, 2, 60, 6e5); }); assert.equal(resumo(w), a); });
test('explosão abre buraco na parede', () => { const w = criarVila(); assert.ok(solidoEm(w, 72.2, 0.7, 60.2)); explodir(w, 72, 1, 59, 6e5); assert.ok(!solidoEm(w, 72.2, 0.7, 60.2)); });
