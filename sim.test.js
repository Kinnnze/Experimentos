const test = require('node:test'), assert = require('node:assert');
const S = require('./sim.js');
const parada = { x: 0, y: 0 }, direita = { x: 1, y: 0 };
const correr = (e, dir, s) => { for (let i = 0; i < Math.round(s / S.DT); i++) S.avancar(e, dir); };

test('a previsão bate exatamente com o que acontece', () => {
  for (const [W, H] of [[1000, 600], [560, 800]]) {
    const e = S.criarExperimento(W, H);
    correr(e, direita, 1.3);
    const p = S.prever(e.mundo, parada, 6);
    correr(e, parada, 6);
    assert.deepStrictEqual(S.clonar(e.mundo), S.clonar(p.fim));
  }
});

test('o que se faz no tempo apagado não afeta o mundo', () => {
  const a = S.criarExperimento(1200, 700), b = S.criarExperimento(1200, 700);
  for (const e of [a, b]) { correr(e, parada, 1); S.apagarTempo(e, parada, 5); }
  correr(a, direita, 4.9); correr(b, { x: -1, y: 1 }, 4.9);
  assert.deepStrictEqual(a.mundo, b.mundo);
  assert.ok(a.real.x - b.real.x > 500);
});

test('na volta: posição nova, relógio adiantado, recarga', () => {
  const e = S.criarExperimento(1200, 700);
  S.apagarTempo(e, parada, 2);
  assert.strictEqual(S.apagarTempo(e, parada, 2), false);
  correr(e, { x: 0, y: 1 }, 2);
  assert.strictEqual(e.real, null);
  assert.ok(e.mundo.jogador.y > 600);
  assert.ok(Math.abs(e.mundo.t - 2) < 0.02 && Math.abs(e.apagado - 2) < 0.02);
  assert.strictEqual(S.apagarTempo(e, parada, 2), false);
  assert.ok(e.mundo.pessoas.every(p => p.confusa > 0));
});

test('parada, leva golpe; apagando antes, escapa', () => {
  const a = S.criarExperimento(1200, 700);
  let im = null;
  while (!(im = S.prever(a.mundo, parada, 1).impacto) && a.mundo.t < 30) S.avancar(a, parada);
  assert.ok(im, 'algum impacto é previsto');
  const b = S.clonar(a);
  correr(a, parada, 1.1);
  assert.strictEqual(a.mundo.jogador.golpes, 1);
  S.apagarTempo(b, parada, 2);
  correr(b, parada, 2);
  assert.strictEqual(b.mundo.jogador.golpes, 0);
});

test('10 minutos sem nada sair do mapa nem virar NaN', () => {
  const e = S.criarExperimento(560, 800);
  for (let i = 0; i < 36000; i++) {
    const a = i / 90;
    if (i % 700 === 0) S.apagarTempo(e, direita, 6);
    S.avancar(e, { x: Math.cos(a), y: Math.sin(a * 1.3) });
    for (const o of [e.mundo.jogador, ...e.mundo.bolas, ...e.mundo.pessoas])
      assert.ok(o.x >= 0 && o.x <= 560 && o.y >= 0 && o.y <= 800, o.id);
  }
  assert.ok(e.mundo.tiros.length < 10);
});
