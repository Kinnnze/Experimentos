const test = require('node:test'), assert = require('node:assert');
const S = require('./sim.js');
const parada = { x: 0, y: 0 }, direita = { x: 1, y: 0 }, baixo = { x: 0, y: 1 };
const novo = (W = 1200, H = 720) => S.criarExperimento(W, H);
const correr = (e, dir, s) => { for (let i = 0; i < Math.round(s / S.DT); i++) S.avancar(e, dir); };
const perto = (a, b, d = 0.03) => assert.ok(Math.abs(a - b) <= d, `${a} longe de ${b}`);
const dist = (o, q) => Math.hypot(o.x - q[0], o.y - q[1]);
const fim = (p, id) => p.rastros[id].pontos[p.rastros[id].pontos.length - 1];

test('Made in Heaven sem limite: descarrila, quebra paredes, vira ruína e nunca dá NaN', () => {
  const e = novo(2400, 1600), marco = {};
  S.alternarCeu(e);
  for (let i = 0; i < 60 * 100; i++) {
    S.avancar(e, parada);
    const w = e.mundo, s = i / 60;
    if (w.carrinho.solto) marco.trem ??= s;
    if (w.paredes.some(p => p >= 1)) marco.parede ??= s;
    if (!w.fixos.length) marco.ruina ??= s;
    if (!w.bolas.length) marco.bolas ??= s;
  }
  assert.ok(marco.trem < marco.parede && marco.parede < marco.bolas && marco.parede < marco.ruina, JSON.stringify(marco));
  assert.ok(e.ceu.ritmo > 1e18);
  e.ceu.ritmo = 1e289; correr(e, direita, 10);
  for (const o of S.moveis(e.mundo)) assert.ok(Number.isFinite(o.x + o.y), o.id);
  assert.ok(Number.isFinite(e.mundo.t));
  assert.strictEqual(S.voltarNoTempo(e), false, '6 segundos já não fazem diferença');
  S.alternarCeu(e); correr(e, parada, 6);
  assert.strictEqual(e.ceu.ritmo, 1);
});

