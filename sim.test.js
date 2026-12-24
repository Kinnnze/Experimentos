const test = require('node:test'), assert = require('node:assert');
const S = require('./sim.js');
const parada = { x: 0, y: 0 }, direita = { x: 1, y: 0 };
const correr = (e, dir, s) => { for (let i = 0; i < Math.round(s / S.DT); i++) S.avancar(e, dir); };

test('a previsão bate exatamente com o que acontece', () => {
  for (const [W, H] of [[1000, 600], [560, 800]]) {
    const e = S.criarExperimento(W, H);
    correr(e, direita, 1.3);
    const p = S.prever(e.mundo, { jogador: parada, dio: null }, 6);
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
  assert.ok(Math.abs(e.mundo.t - 2) < 0.02 && Math.abs(e.vivido.jogador - 2) < 0.02 && e.vivido.outros === 0 && e.vivido.dio === 0);
  assert.strictEqual(S.apagarTempo(e, parada, 2), false);
  assert.ok(e.mundo.pessoas.every(p => p.confusa > 0));
});

test('parada, leva golpe; apagando antes, escapa', () => {
  const a = S.criarExperimento(1200, 700);
  let im = null;
  while (!(im = S.prever(a.mundo, { jogador: parada, dio: null }, 1).impacto) && a.mundo.t < 30) S.avancar(a, parada);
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
    if (i % 700 === 0) { e.regra = ['primeiro', 'jogador', 'dio'][i / 700 % 3]; S.apagarTempo(e, direita, 6); }
    if (i % 431 === 0) S.pararTempo(e, 5);
    if (i % 997 === 0) e.escolhido = e.escolhido === 'dio' ? 'jogador' : 'dio';
    S.avancar(e, { x: Math.cos(a), y: Math.sin(a * 1.3) });
    for (const o of [e.mundo.jogador, e.mundo.dio, ...e.mundo.bolas, ...e.mundo.pessoas])
      assert.ok(o.x >= 0 && o.x <= 560 && o.y >= 0 && o.y <= 800, o.id);
  }
  assert.ok(e.mundo.tiros.length < 10);
});

const sem = (m, ...k) => { const c = S.clonar(m); for (const x of k) delete c[x]; return c; };

test('tempo parado: nada muda além do The World, nem o relógio', () => {
  const e = S.criarExperimento(1000, 600);
  correr(e, parada, 1);
  const antes = S.clonar(e.mundo), v = { ...e.vivido };
  assert.ok(S.pararTempo(e, 3));
  assert.strictEqual(S.controlado(e), 'dio');
  correr(e, { x: 0, y: 1 }, 2.9); // encostado na parede de baixo, sem tocar em nada
  assert.deepStrictEqual(sem(e.mundo, 'dio'), sem(antes, 'dio'));
  assert.strictEqual(e.vivido.jogador, v.jogador);
  assert.ok(Math.abs(e.vivido.dio - v.dio - 2.9) < 0.02);
  correr(e, parada, 0.2);
  assert.strictEqual(e.parado, 0);
  assert.ok(e.mundo.t > antes.t);
  assert.strictEqual(S.pararTempo(e, 3), false);
});

test('empurrão no tempo parado só tem efeito quando o tempo volta', () => {
  const e = S.criarExperimento(1000, 600), { jogador: j, dio: d } = e.mundo;
  d.x = j.x - 100; d.y = j.y;
  S.pararTempo(e, 1);
  correr(e, direita, 0.4);
  const x = j.x;
  assert.strictEqual(j.golpes, 1);
  assert.ok(j.vx > 500);
  correr(e, { x: -1, y: 0 }, 0.6);
  assert.ok(Math.abs(j.x - x) < 25);
  const y = j.x;
  correr(e, parada, 0.3);
  assert.ok(j.x > y + 40);
});

test('cruzar os poderes: parado primeiro', () => {
  for (const [regra, consegue] of [['primeiro', false], ['dio', false], ['jogador', true]]) {
    const e = S.criarExperimento(1000, 600);
    e.regra = regra;
    S.pararTempo(e, 5); correr(e, parada, 1);
    assert.strictEqual(S.apagarTempo(e, parada, 3), consegue, regra);
    assert.strictEqual(e.parado > 0, !consegue, regra);
  }
});

test('cruzar os poderes: apagado primeiro', () => {
  for (const regra of ['primeiro', 'jogador', 'dio']) {
    const e = S.criarExperimento(1000, 600);
    e.regra = regra;
    S.apagarTempo(e, parada, 2); correr(e, parada, 0.5);
    assert.ok(S.pararTempo(e, 3));
    const t = e.mundo.t, x = e.real.x;
    correr(e, direita, 1);
    assert.strictEqual(e.mundo.t, t);
    assert.strictEqual(S.controlado(e), regra === 'dio' ? 'dio' : 'jogador');
    assert.strictEqual(e.real.x > x + 100, regra !== 'dio');
    assert.strictEqual(e.vivido.dio > 0, regra === 'dio');
    correr(e, parada, 0.7); // o tempo apagado acaba antes do parado
    if (regra === 'primeiro') { assert.strictEqual(e.real, null); assert.ok(e.parado > 0); assert.strictEqual(S.controlado(e), 'dio'); assert.ok(e.memoria); }
    if (regra === 'jogador') { assert.strictEqual(e.real, null); assert.strictEqual(e.parado, 0); assert.strictEqual(e.memoria, null); }
    if (regra === 'dio') assert.ok(e.real && e.parado > 0);
  }
});

test('a previsão acerta mesmo com um tempo parado dentro do apagado', () => {
  const e = S.criarExperimento(1000, 600);
  S.apagarTempo(e, parada, 5); correr(e, parada, 0.5); S.pararTempo(e, 2);
  const p = S.prever(e.mundo, e.destino, 1, e.parado);
  correr(e, direita, 3);
  assert.deepStrictEqual(S.clonar(e.mundo), S.clonar(p.fim));
});
