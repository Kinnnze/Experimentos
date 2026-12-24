// Aperta tudo ao acaso por 3 minutos e confere se o mundo continua inteiro.
const test = require('node:test'), assert = require('node:assert');
const S = require('./sim.js');
const parada = { x: 0, y: 0 };

module.exports = regra => test('caos por 3 minutos: ' + regra, () => {
  const e = S.criarExperimento(660, 940); e.regra = regra;
  let s = regra.length * 31 + 5; const al = () => (s = s * 16807 % 2147483647) / 2147483647;
  let dir = parada;
  for (let i = 0; i < 10800; i++) {
    if (i % 20 === 0) {
      const a = al() * 6.28, q = al(); dir = { x: Math.cos(a), y: Math.sin(a) };
      if (q < 0.03) S.ligarTodos(e, dir, 4, 3);
      else if (q < 0.1) S.apagarTempo(e, dir, 4);
      else if (q < 0.17) S.prepararParar(e, 3);
      else if (q < 0.24) S.prepararVoltar(e);
      else if (q < 0.29) S.alternarCeu(e);
      else if (q < 0.35) e.prevendo = !e.prevendo;
      else if (q < 0.42) S.trocar(e);
      else if (q < 0.47) S.alternarZero(e);
      else if (q < 0.52) S.alternarBomba(e);
      else if (q < 0.54) { S.devolverTempo(e); S.soltarTempo(e); }
    }
    S.avancar(e, dir);
    for (const o of [...S.moveis(e.mundo), e.real || e.mundo.jogador]) {
      assert.ok(Number.isFinite(o.x + o.y), o.id);
      if (!o.id.startsWith('tiro') && !o.id.startsWith('praga') && !(o.id.startsWith('bola') || o.copia?.startsWith('bola') || o.solto)) assert.ok(o.x >= -1 && o.x <= 661 && o.y >= -1 && o.y <= 941, `${o.id} ${o.x} ${o.y}`);
    }
    assert.ok(!!e.mundo.jogador.solido === !e.real);
    assert.ok(e.historia.length < 2000 && e.mundo.bolas.length < 34);
  }
});
