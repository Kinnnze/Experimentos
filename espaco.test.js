const test = require('node:test'), assert = require('node:assert');
const S = require('./sim.js');
const parada = { x: 0, y: 0 }, direita = { x: 1, y: 0 };
const novo = () => S.criarExperimento(3440, 1920);
const correr = (e, dir, s, f) => { for (let i = 0; i < Math.round(s / S.DT); i++) { S.avancar(e, dir); f?.(i); } };
// Só os escolhidos na praça: o resto sai de perto para não atrapalhar a medida.
function vazio(...ficam) {
  const e = novo(), w = e.mundo;
  w.bolas = []; w.pessoas = []; w.carros = []; w.canhoes = []; w.fixos = [];
  S.IDS.forEach((id, i) => { if (!ficam.includes(id)) Object.assign(w[id], { longe: true, solido: false }); });
  w.jogador.longe = false; if (!ficam.includes('jogador')) Object.assign(w.jogador, { x: 1000, y: 1700 });
  Object.assign(w.carrinho, { fora: true, solto: true, x: -9999, y: -9999, vx: 0, vy: 0 });
  return e;
}
const por = (o, x, y) => Object.assign(o, { x, y, vx: 0, vy: 0, tonto: 0 });

test('cidade: ninguém fica dentro de prédio, e a visão acerta com tudo funcionando', () => {
  const e = novo();
  correr(e, parada, 2);
  const p = S.prever(e.mundo, { jogador: parada }, 3);
  correr(e, parada, 3);
  for (const o of S.moveis(e.mundo)) {
    const q = p.rastros[o.id]?.pontos.at(-1);
    if (q) assert.ok(Math.hypot(o.x - q[0], o.y - q[1]) < 1e-6, o.id);
  }
  correr(e, direita, 20, () => { for (const o of S.moveis(e.mundo)) assert.ok(!temPredio(e.mundo, o.x, o.y), o.id); });
});

test('parede: bola devagar quica, bola rápida abre caminho', () => {
  for (const [v, quebra] of [[200, false], [1500, true]]) {
    const e = vazio(), w = e.mundo, c = plantaDe(w.W, w.H).celulas[0];
    w.bolas = [{ id: 'bola0', cor: '#fff', r: 21, base: v, x: c.x - 40, y: c.y + 40, vx: v, vy: 0 }];
    correr(e, parada, v > 999 ? 0.05 : 0.3);
    assert.strictEqual(w.celulas[0] <= 0, quebra);
    assert.strictEqual(w.bolas[0].vx > 0, quebra);
  }
});

test('Infinito: a distância segue g₀·e^(−s/D) e nunca zera, nem com velocidade absurda', () => {
  const e = vazio('gojo'), w = e.mundo, G = por(w.gojo, 1720, 960);
  G.infinito = true; e.escolhido = 'gojo';
  w.bolas = [{ id: 'bola0', cor: '#fff', r: 13, base: 300, x: 1720 - 335, y: 960, vx: 300, vy: 0 }];
  let antes = Infinity;
  for (let i = 0; i < 300; i++) {
    S.avancar(e, parada);
    const b = w.bolas[0], g = Math.hypot(b.x - G.x, b.y - G.y) - G.r - b.r;
    assert.ok(g > 0 && g < antes, `${g}`); antes = g;
  }
  // 1500 px andados: 130 livres até o campo (300 − 170) e 1370 dentro dele.
  assert.ok(Math.abs(Math.log(antes / 170) + 1370 / 170) < 0.35, String(Math.log(antes / 170)));
  w.bolas[0].x = 1000; w.bolas[0].y = 960; w.bolas[0].vx = w.bolas[0].base = 1e12;
  S.avancar(e, parada);
  assert.ok(w.bolas[0].x < G.x && w.gojo.golpes === 0, 'não pula por cima');
});

test('Infinito: nem o tempo parado encurta o caminho; só o ACT 4 passa', () => {
  const e = vazio('gojo', 'dio', 'tusk'), w = e.mundo;
  por(w.dio, 1520, 960); por(w.gojo, 1720, 960); por(w.tusk, 1720, 700); w.gojo.infinito = true;
  S.pararTempo(e, 4); correr(e, direita, 3.8);
  assert.ok(w.dio.x < 1720 - 44 && w.gojo.golpes === 0);
  S.soltarTempo(e);
  e.mundo.dio.longe = true; e.mundo.dio.solido = false;
  por(w.tusk, 1720, 760); por(w.gojo, 1720, 960);
  assert.ok(S.atirarAct4(e));
  correr(e, parada, 1.5);
  assert.ok(!w.gojo.infinito && w.gojo.golpes === 1 && w.gojo.roda > 4);
});

test('Tusk: a unha descreve uma espiral áurea que termina no alvo', () => {
  const e = vazio('tusk', 'dio'), w = e.mundo;
  por(w.tusk, 1560, 960); por(w.dio, 1880, 960);
  S.atirarUnha(e);
  const s = w.tiros[0], raios = [];
  s.r = 0; w.dio.solido = false;
  let ultimo;
  for (let i = 0; i < 200 && w.tiros.length; i++) { raios.push([Math.hypot(s.x - 1880, s.y - 960), Math.atan2(s.y - 960, s.x - 1880)]); por(w.dio, 1880, 960); S.avancar(e, parada); ultimo = s; }
  assert.ok(Math.hypot(ultimo.x - 1880, ultimo.y - 960) < 60, `${ultimo.x} ${ultimo.y}`);
  // Um quarto de volta divide o raio por φ.
  let giro = 0, i = 1;
  for (; giro < Math.PI / 2; i++) giro += Math.abs(Math.atan2(Math.sin(raios[i][1] - raios[i - 1][1]), Math.cos(raios[i][1] - raios[i - 1][1])));
  const phi = (raios[0][0] / raios[i - 1][0]) ** (Math.PI / 2 / giro);
  assert.ok(Math.abs(phi - 1.618) < 0.05, String(phi));
});

test('Calamidade: perseguir provoca acidente, ficar parado não', () => {
  for (const [dir, esperado] of [[parada, 0], [direita, 1]]) {
    const e = vazio('jogador', 'wou'), w = e.mundo;
    por(w.jogador, 1450, 700); por(w.wou, 2300, 700); w.wou.dx = 2300; w.wou.dy = 700; w.wou.prazo = 99;
    w.bolas = [{ id: 'bola0', cor: '#fff', r: 21, base: 100, x: 1500, y: 1200, vx: 0, vy: 100 }];
    S.alternarCalamidade(e);
    correr(e, dir, 3.2);
    assert.strictEqual(Math.min(1, w.jogador.golpes), esperado);
  }
});

test('D4C: outra dimensão não sente o tempo parado, nem a volta ao início', () => {
  const e = novo();
  correr(e, parada, 1);
  e.escolhido = 'd4c';
  assert.ok(S.atravessar(e) && e.mundo.d4c.longe);
  assert.ok(!S.moveis(e.mundo).some(o => o.id === 'd4c'));
  S.pararTempo(e, 3);
  assert.ok(S.livres(e).includes('d4c'));
  const t = e.paralelo.mundo.t, x = e.paralelo.mundo.d4c.x;
  correr(e, direita, 1);
  assert.ok(e.paralelo.mundo.t > t + 0.9 && e.paralelo.mundo.d4c.x !== x);
  S.soltarTempo(e);
  S.explodir(e);
  assert.ok(e.mundo.d4c.longe && e.paralelo);
  S.atravessar(e);
  assert.ok(!e.mundo.d4c.longe && e.mundo.d4c.solido && !e.paralelo);
});

test('D4C: as duas versões da mesma coisa se destroem', () => {
  const e = vazio('d4c'), w = e.mundo;
  por(w.d4c, 1720, 960);
  w.bolas = [{ id: 'bola0', cor: '#fff', r: 13, base: 60, x: 1650, y: 960, vx: 60, vy: 0 }];
  assert.ok(S.trazerVizinho(e));
  assert.strictEqual(w.bolas.length, 2);
  correr(e, parada, 9);
  assert.strictEqual(w.bolas.length, 0);
  assert.ok(w.massaPerdida > 0);
});

test('Requiem zera Infinito, calamidade e viagem; contra o ACT 4 é paradoxo', () => {
  const e = novo();
  S.alternarInfinito(e); S.alternarCalamidade(e); S.atravessar(e);
  S.alternarZero(e);
  correr(e, parada, 3);
  assert.ok(!e.paralelo && !e.mundo.gojo.infinito && !e.mundo.wou.ativo);
  S.atirarAct4(e); S.avancar(e, parada);
  assert.ok(e.conflitos.includes('giro'));
});

test('Vermelho empurra e quebra, Azul puxa, Roxo apaga', () => {
  const e = vazio('gojo'), w = e.mundo;
  por(w.gojo, 1300, 480); w.gojo.vx = 235;
  const bola = x => ({ id: 'bola' + x, cor: '#fff', r: 13, base: 60, x, y: 480, vx: 0.1, vy: 0 });
  w.bolas = [bola(1500)];
  S.lancarVermelho(e); S.avancar(e, direita);
  assert.ok(w.bolas[0].vx > 400);
  w.gojo.vx = 235; w.bolas = [bola(1900)]; w.gojo.x = 1300;
  S.lancarAzul(e); correr(e, direita, 0.3);
  assert.ok(w.bolas[0].vx < -50);
  w.campos = []; w.bolas = [bola(1700)]; por(w.gojo, 1300, 480); w.gojo.vx = 235;
  S.lancarRoxo(e); correr(e, parada, 1);
  assert.strictEqual(w.bolas.length, 0);
});

test('visão da rua: apagar ou parar o tempo é um teleporte de um instante', () => {
  for (const usar of [e => S.apagarTempo(e, direita, 5), e => S.pararTempo(e, 5)]) {
    const e = novo(); correr(e, parada, 1);
    const x = e.mundo.jogador.x, dx = e.mundo.dio.x, t = e.mundo.t;
    usar(e);
    assert.ok(S.saltar(e, direita) > 200);
    assert.ok(!e.real && !e.parado);
    assert.ok(e.mundo.t > t + 4.5 ? e.mundo.jogador.x > x + 500 : Math.abs(e.mundo.dio.x - dx) > 100);
  }
  // Os dois juntos: o paradoxo inteiro também passa num instante.
  const e = novo(); correr(e, parada, 7);
  S.apagarTempo(e, direita, 5); S.pararTempo(e, 5); S.saltar(e, direita);
  assert.ok(!e.real && !e.parado && e.eventos.some(v => v.tipo === 'colapso'));
});
