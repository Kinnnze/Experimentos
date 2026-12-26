const test = require('node:test'), assert = require('node:assert');
const S = require('./sim.js');
const parada = { x: 0, y: 0 }, direita = { x: 1, y: 0 };
const novo = () => S.criarExperimento(3440, 1920);
const correr = (e, dir, s, f) => { for (let i = 0; i < Math.round(s / S.DT); i++) { S.avancar(e, dir); f?.(i); } };
// Só os escolhidos na praça: o resto sai de perto para não atrapalhar a medida.
function vazio(...ficam) {
  const e = novo(), w = e.mundo;
  w.bolas = []; w.pessoas = []; w.carros = []; w.paz = true; w.fixos = [];
  S.IDS.forEach((id, i) => { if (!ficam.includes(id)) Object.assign(w[id], { longe: true, solido: false }); });
  w.jogador.longe = false; if (!ficam.includes('jogador')) Object.assign(w.jogador, { x: 1000, y: 1700 });
  Object.assign(w.carrinho, { fora: true, solto: true, x: -9999, y: -9999, vx: 0, vy: 0 });
  return e;
}
const por = (o, x, y) => Object.assign(o, { x, y, z: 0, vx: 0, vy: 0, vz: 0, ar: false, tonto: 0 });

test('cidade: ninguém fica dentro de prédio, e a visão acerta com tudo funcionando', () => {
  const e = novo();
  correr(e, parada, 2);
  const p = S.prever(e.mundo, { jogador: parada }, 3);
  correr(e, parada, 3);
  for (const o of S.moveis(e.mundo)) {
    const q = p.rastros[o.id]?.pontos.at(-1);
    if (q) assert.ok(Math.hypot(o.x - q[0], o.y - q[1]) < 1e-6, o.id);
  }
  correr(e, direita, 20, () => { for (const o of S.moveis(e.mundo)) assert.ok(!temPredio(e.mundo, o.x, o.y, (o.z || 0) + o.r), o.id); });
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
  S.pararTempo(e, 4); correr(e, { ...direita, soco: true, tiro: true }, 3.8);
  assert.ok(w.dio.x < 1720 - 44 && w.gojo.golpes === 0 && w.gojo.hp === 100);
  S.soltarTempo(e);
  e.mundo.dio.longe = true; e.mundo.dio.solido = false;
  por(w.tusk, 1720, 760); por(w.gojo, 1720, 960);
  assert.ok(S.atirarAct4(e));
  correr(e, parada, 1.5);
  assert.ok(!w.gojo.infinito && w.gojo.golpes >= 1 && w.gojo.roda > 4);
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

test('Calamidade: perseguir junta azar e a batida vem sozinha; ficar parado, não', () => {
  for (const [dir, esperado] of [[parada, false], [direita, true]]) {
    const e = vazio('jogador', 'wou'), w = e.mundo;
    por(w.jogador, 1450, 700); por(w.wou, 2300, 700); w.wou.dx = 2300; w.wou.dy = 700; w.wou.prazo = 99;
    w.bolas = [{ id: 'bola0', cor: '#fff', r: 21, base: 100, x: 1500, y: 1100, vx: 0, vy: 100 }];
    S.alternarCalamidade(e);
    correr(e, dir, 3.2);
    assert.strictEqual(w.jogador.hp < 100, esperado, String(w.jogador.hp));
  }
});

test('Calamidade: atirar também é perseguir', () => {
  const e = vazio('mandom', 'wou'), w = e.mundo;
  por(w.mandom, 1500, 700); por(w.wou, 1900, 700);
  e.escolhido = 'mandom'; S.alternarCalamidade(e);
  for (let i = 0; i < 100; i++) { por(w.wou, 1900, 700); S.avancar(e, { x: 0, y: 0, tiro: true }); }
  assert.ok(w.mandom.azar > 0.2, String(w.mandom.azar));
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

test('Azul puxa, Vermelho empurra com o dobro, e os dois juntos viram Roxo', () => {
  const { fluxo } = require('./fisica.js');
  assert.strictEqual(fluxo({ tipo: 'vermelho', x: 0, y: 0 }, 1, 0)[0].toFixed(0), (-2 * fluxo({ tipo: 'azul', x: 0, y: 0 }, 1, 0)[0]).toFixed(0));
  const bola = x => ({ id: 'bola' + x, cor: '#fff', r: 13, base: 60, x, y: 480, vx: 0.1, vy: 0 });
  const e = vazio('gojo'), w = e.mundo; e.escolhido = 'gojo';
  const zera = b => { w.campos = []; w.tiros = []; w.bolas = b; por(w.gojo, 1300, 480); w.gojo.vx = 235; };
  zera([bola(1750)]); S.lancarAzul(e); correr(e, parada, 0.3);
  assert.ok(w.bolas[0].vx < -50);
  zera([bola(1500)]); S.lancarVermelho(e); correr(e, parada, 0.4);
  assert.ok(w.bolas[0].vx > 300, String(w.bolas[0].vx));
  // Azul aberto e Vermelho lançado nele: ninguém apertou Roxo.
  zera([]); e.espera = {}; S.lancarAzul(e); S.lancarVermelho(e); correr(e, parada, 0.5);
  assert.ok(w.tiros.some(t => t.tipo === 'roxo'), 'nasce da fusão');
  zera([bola(1700)]); S.lancarRoxo(e); correr(e, parada, 1.5);
  assert.strictEqual(w.bolas.length, 0);
});

test('Vazio Ilimitado: quem está dentro não age, quem abriu age', () => {
  const e = vazio('gojo', 'kq'), w = e.mundo;
  por(w.gojo, 1700, 960); por(w.kq, 1900, 960); w.kq.dx = 2500; w.kq.dy = 960;
  S.abrirVazio(e); correr(e, parada, 1);
  const x = w.kq.x; correr(e, parada, 1);
  assert.ok(Math.abs(w.kq.x - x) < 2);
});

test('Love Train: soco, bala, carro e explosão vão para outra pessoa; o ACT 4 passa', () => {
  const e = vazio('d4c', 'dio', 'tusk', 'kq'), w = e.mundo; let id = 0, doeu = false;
  w.jogador.longe = true; w.jogador.solido = false;
  const arruma = () => { por(w.d4c, 1720, 960); por(w.dio, 1450, 960); por(w.tusk, 1720, 300); por(w.kq, 2300, 300); for (const i of ['dio', 'tusk', 'kq']) { doeu ||= w[i].hp < 100 || w[i].mortes > 0; Object.assign(w[i], { hp: 100, morto: 0, roda: 0 }); } };
  arruma(); S.alternarTrem(e);
  const jogar = (tipo, m, v, r) => w.tiros.push({ id: 'x' + id++, tipo, dono: 'dio', x: 1560, y: 960, z: 16, vx: v, vy: 0, vz: 70, r, m, vida: 2 });
  for (let k = 0; k < 24; k++) { arruma(); jogar(k % 2 ? 'bala' : 'faca', 0.3, 1200, 6); correr(e, parada, 0.5); }
  w.carros = [{ id: 'carro0', via: 1, solto: true, a: 0, v: 0, base: 0, x: 1520, y: 960, ang: 0, vx: 900, vy: 0, r: 26, m: 14, cor: 1, hp: 130 }];
  arruma(); correr(e, parada, 0.4);
  arruma(); S.explodirEm(w, 1720, 860, 260, 700, 0);
  assert.strictEqual(w.d4c.hp, 100);
  assert.ok(w.desviados >= 24 && doeu);
  w.carros = []; w.tiros = []; arruma();
  e.escolhido = 'tusk'; w.tusk.vx = 0; w.tusk.vy = 200; S.atirarAct4(e); w.tiros[0].alvo = 'd4c'; correr(e, parada, 1.6);
  assert.ok(!w.d4c.trem && w.d4c.hp < 100);
});

test('as leis se misturam: Infinito contra tudo ao mesmo tempo', () => {
  const e = vazio('gojo', 'dio', 'kq', 'wou'), w = e.mundo; e.escolhido = 'gojo';
  por(w.gojo, 1720, 960); w.gojo.infinito = true; w.wou.ativo = true;
  for (let i = 0; i < 240; i++) {
    if (i % 12 === 0) for (const tipo of ['faca', 'bomba', 'bala', 'unha']) { const a = i * 0.7 + tipo.length; w.tiros.push({ id: `x${i}${tipo}`, tipo, dono: 'kq', x: 1720 + Math.cos(a) * 260, y: 960 + Math.sin(a) * 260, z: 16, vz: 140, vx: -Math.cos(a) * 900, vy: -Math.sin(a) * 900, r: 7, m: 0.4, vida: 2, lado: 1, resta: 260 }); }
    if (i === 60) S.pararTempo(e, 1);
    w.gojo.azar = 1; S.avancar(e, direita);
  }
  assert.strictEqual(w.gojo.hp, 100); assert.strictEqual(w.gojo.golpes, 0);
});

test('tempo parado: as facas congelam no ar e acertam juntas depois', () => {
  const e = vazio('dio', 'kq'), w = e.mundo;
  por(w.dio, 1400, 720); por(w.kq, 1760, 720); w.kq.dx = 1760; w.kq.dy = 720;
  S.pararTempo(e, 4);
  for (let i = 0; i < 180; i++) { w.dio.vx = 50; w.dio.vy = 0; S.avancar(e, { x: 0, y: 0, tiro: true }); }
  const n = w.tiros.length;
  assert.ok(n >= 6 && w.kq.hp === 100 && w.tiros.every(t => t.ritmo !== 1 || t.embalo > 0), String(n));
  S.soltarTempo(e); correr(e, parada, 1);
  assert.ok(w.kq.hp < 90, String(w.kq.hp));
});

test('um soco dado no tempo parado só aparece quando ele volta', () => {
  const e = vazio('dio', 'kq'), w = e.mundo;
  por(w.dio, 1700, 720); por(w.kq, 1770, 720);
  S.pararTempo(e, 3);
  for (let i = 0; i < 90; i++) S.avancar(e, { x: 0, y: 0, soco: true });
  assert.ok(w.kq.hp < 80 && w.guardado > 0);
  const x = w.kq.x; S.soltarTempo(e); correr(e, parada, 0.3);
  assert.ok(w.kq.x > x + 30);
});

test('contato: momento se conserva e a energia nunca aumenta, para qualquer par', () => {
  const ctx = { tocados: new Set() }, w = { fatos: [], tiros: [], brilhos: [], t: 0, wou: {}, d4c: {} };
  for (const [m1, m2, tipo] of [[1, 5, null], [2.4, 14, null], [0.17, 2.4, 'bala'], [1.7, 14, 'punho']]) {
    const a = { id: 'a', x: 0, y: 0, vx: 900, vy: 50, r: 10, m: m1 }, b = { id: 'b', x: 15, y: 4, vx: -80, vy: 10, r: 10, m: m2 }; if (tipo) a.tipo = tipo;
    const conta = () => [m1 * a.vx + m2 * b.vx, m1 * a.vy + m2 * b.vy, m1 * (a.vx ** 2 + a.vy ** 2) + m2 * (b.vx ** 2 + b.vy ** 2)], x = conta();
    S.contato(w, a, b, ctx); const y = conta();
    assert.ok(Math.abs(x[0] - y[0]) < 1e-6 && Math.abs(x[1] - y[1]) < 1e-6 && y[2] < x[2] && b.vx > -80);
  }
});

test('vida: morre, some por 5 segundos e renasce em outro lugar', () => {
  const e = vazio('dio', 'kq'), w = e.mundo;
  por(w.kq, 1700, 960); w.kq.hp = 5; S.ferir(w, w.kq, 100, 'dio'); S.avancar(e, parada);
  assert.ok(w.kq.morto > 4.9 && w.dio.abates === 1 && !S.moveis(w).includes(w.kq));
  S.alternarBomba(e); assert.strictEqual(e.carga.kq, 0, 'morto não usa poder');
  correr(e, parada, 4.8); assert.ok(w.kq.morto > 0);
  correr(e, parada, 0.3); assert.ok(!(w.kq.morto > 0) && w.kq.hp === 100 && Math.hypot(w.kq.x - 1700, w.kq.y - 960) > 50);
});

test('controlar um NPC: ele anda, bate, fica preso no tempo parado, e os Stands agem sozinhos', () => {
  const e = novo(); e.npc = 'pessoa2'; e.vontade = 999;
  const p = e.mundo.pessoas[2]; p.x = 1300; p.y = 480; p.hp = 1e4;
  const y = p.y; correr(e, { x: 0, y: 1 }, 0.5); assert.ok(p.y > y + 40);
  S.pararTempo(e, 3); const y1 = p.y; correr(e, { x: 0, y: 1 }, 1); assert.ok(Math.abs(p.y - y1) < 1);
  S.soltarTempo(e); e.vontade = 0; let usou = 0;
  for (let i = 0; i < 1800; i++) { S.avancar(e, parada); S.saltar(e, parada); if (e.cortes.length + e.pausas.length + e.zeros + e.dims + e.mundo.campos.length > 1) usou++; }
  assert.ok(usou > 0);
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

// ---------- três dimensões ----------
test('peso: a queda dura √(2h/g), e o pulo sobe v²/2g', () => {
  const e = vazio('jogador'), w = e.mundo, j = w.jogador;
  por(j, 1720, 960); j.z = 490; j.ar = true;
  let n = 0; while (j.z > 0 && n++ < 200) S.avancar(e, parada);
  assert.ok(Math.abs(n * S.DT - Math.sqrt(2 * 490 / GRAV)) < 0.04, String(n * S.DT));
  j.tonto = 0; let alto = 0; S.avancar(e, { ...parada, pulo: true }); correr(e, parada, 1, () => { alto = Math.max(alto, j.z); });
  assert.ok(Math.abs(alto - PULO ** 2 / 2 / GRAV) < 6 && j.z === 0, String(alto));
});

test('queda: as pernas aguentam 2 metros, 6 metros machucam', () => {
  for (const [h, doi] of [[200, false], [600, true]]) {
    const e = vazio('jogador'), j = e.mundo.jogador; por(j, 1720, 960); j.z = h; j.ar = true;
    correr(e, parada, 2); assert.strictEqual(j.hp < 100, doi, `${h}: ${j.hp}`);
  }
});

test('prédio: dá para ficar em cima; sem apoio, o de cima desaba com peso', () => {
  const e = vazio('jogador'), w = e.mundo, P = plantaDe(w.W, w.H), i = P.celulas.findIndex(c => c.n === 4), c = P.celulas[i], j = w.jogador;
  por(j, c.x + 40, c.y + 40); j.z = 330; j.ar = true; correr(e, parada, 0.6);
  assert.strictEqual(j.z, 320);
  const l = P.predios[c.predio], total = l.length;
  for (const q of l) if (P.celulas[q].k === 0) S.quebrarCelula(w, q, 1e3);
  S.pararTempo(e, 1); S.soltarTempo(e);
  correr(e, parada, 3);
  assert.strictEqual(l.filter(q => w.celulas[q] > 0).length, 0, 'tudo caiu de ' + total);
  assert.ok(j.z < 100 && w.cacos.length > 10);
});

test('prédio: perder um bloco não derruba o resto', () => {
  const e = vazio('jogador'), w = e.mundo, P = plantaDe(w.W, w.H), l = P.predios.find(l => l.length === 27 || l.length >= 12);
  const antes = l.filter(q => w.celulas[q] > 0).length;
  S.quebrarCelula(w, l[0], 1e3); correr(e, parada, 1);
  assert.strictEqual(l.filter(q => w.celulas[q] > 0).length, antes - 1);
});

test('tempo parado: o que estava no ar fica no ar, e cai quando ele volta', () => {
  const e = vazio('dio', 'kq'), w = e.mundo; por(w.dio, 1500, 960); por(w.kq, 1900, 960); w.kq.z = 300; w.kq.ar = true;
  S.pararTempo(e, 2); correr(e, parada, 1); assert.strictEqual(w.kq.z, 300);
  S.soltarTempo(e); correr(e, parada, 1); assert.strictEqual(w.kq.z, 0);
});

test('Infinito vale por cima: o que cai no Gojo nunca chega', () => {
  const e = vazio('gojo'), w = e.mundo; por(w.gojo, 1720, 960); w.gojo.infinito = true;
  w.gojo.dx = 1720; w.gojo.dy = 960; w.gojo.prazo = 99;
  w.cacos = [{ id: 'bloco0', bloco: true, x: 1721, y: 960, z: 500, vx: 0, vy: 0, vz: 0, ar: true, r: 34, m: 10, vida: 14, cor: 0 }];
  let perto = 1e9; correr(e, parada, 3, () => { const b = w.cacos[0]; if (b) perto = Math.min(perto, Math.hypot(...vetor(b, w.gojo)) - 56); });
  assert.ok(perto > 0 && w.gojo.hp === 100, String(perto));
});

test('Azul levanta do chão; Mandom devolve a altura de antes', () => {
  const e = vazio('gojo', 'kq', 'mandom'), w = e.mundo; por(w.gojo, 1400, 960); por(w.mandom, 1000, 1700); por(w.kq, 1900, 960); w.kq.dx = 1900; w.kq.dy = 960;
  w.campos.push({ tipo: 'azul', dono: 'gojo', x: 1900, y: 960, z: 200, r: 10, vida: 3 });
  let alto = 0; correr(e, parada, 2, () => { alto = Math.max(alto, w.kq.z); }); assert.ok(alto > 60, String(alto));
  const g = vazio('mandom', 'kq'), k = () => g.mundo.kq; por(k(), 1720, 960); por(g.mundo.mandom, 1400, 960); correr(g, parada, 1);
  k().z = 2000; k().ar = true; S.avancar(g, parada); const z = k().z; correr(g, parada, 6); S.voltarNoTempo(g);
  assert.ok(Math.abs(k().z - z) < 20, `${k().z} ${z}`);
});

test('tiro em arco: acerta quem está em cima do prédio', () => {
  const e = vazio('jogador', 'kq'), w = e.mundo, P = plantaDe(w.W, w.H), c = P.celulas.find(c => c.n === 1 && [120, 200, 280, 330, 360].every(y => !temPredio(w, c.x + 40, c.y + y)));
  por(w.kq, c.x + 40, c.y + 40); w.kq.z = 80; w.kq.dx = w.kq.x; w.kq.dy = w.kq.y; w.kq.prazo = 99; por(w.jogador, c.x + 40, c.y + 330); w.pessoas = [];
  for (let i = 0; i < 90; i++) { por(w.jogador, c.x + 40, c.y + 330); S.avancar(e, { ...parada, tiro: i < 5 }); }
  assert.ok(w.kq.hp < 100, String(w.kq.hp));
});
