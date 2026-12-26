// Um minuto e meio apertando também os poderes de espaço, na cidade inteira.
const test = require('node:test'), assert = require('node:assert');
const S = require('./sim.js');
for (const semente of [3, 11]) test('caos na cidade ' + semente, () => {
  const e = S.criarExperimento(3440, 1920); e.fatias = 30;
  let s = semente * 7919; const al = () => (s = s * 16807 % 2147483647) / 2147483647;
  let dir = { x: 0, y: 0 };
  const golpes = [S.atravessar, S.trazerVizinho, S.atirarUnha, S.atirarAct4, S.alternarCalamidade, S.alternarInfinito, S.lancarAzul, S.lancarVermelho, S.lancarRoxo, S.alternarTrem, S.abrirVazio, x => { x.npc = x.npc ? null : 'pessoa4'; }, S.alternarCeu, S.alternarZero, S.alternarBomba, S.prepararVoltar, S.trocar, x => S.prepararParar(x, 3), x => S.apagarTempo(x, dir, 4), x => { x.prevendo = !x.prevendo; }, x => S.saltar(x, dir)];
  for (let i = 0; i < 2700; i++) {
    if (i % 15 === 0) { const a = al() * 6.28; dir = { x: Math.cos(a), y: Math.sin(a), soco: al() < 0.4, tiro: al() < 0.3, pulo: al() < 0.2 }; golpes[Math.floor(al() * golpes.length)](e); if (al() < 0.02) S.ligarTodos(e, dir, 4, 3); }
    S.avancar(e, dir);
    for (const w of [e.mundo, ...(e.paralelo ? [e.paralelo.mundo] : [])]) {
      for (const o of [...S.moveis(w), ...w.cacos]) assert.ok(Number.isFinite(o.x + o.y), o.id);
      for (const o of S.stands(w)) assert.ok(o.x >= -1 && o.x <= 3441 && o.y >= -1 && o.y <= 1921, `${o.id} ${o.x} ${o.y}`);
    }
    assert.ok(!!e.mundo.d4c.longe === !!e.paralelo && !!e.mundo.jogador.solido === !e.real);
  }
});
