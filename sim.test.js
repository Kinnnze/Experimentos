const test = require('node:test'), assert = require('node:assert');
const S = require('./sim.js');
const parada = { x: 0, y: 0 }, direita = { x: 1, y: 0 }, baixo = { x: 0, y: 1 };
const novo = (W = 1200, H = 720) => S.criarExperimento(W, H);
const correr = (e, dir, s) => { for (let i = 0; i < Math.round(s / S.DT); i++) S.avancar(e, dir); };
const perto = (a, b, d = 0.03) => assert.ok(Math.abs(a - b) <= d, `${a} longe de ${b}`);
const dist = (o, q) => Math.hypot(o.x - q[0], o.y - q[1]);
const fim = (p, id) => p.rastros[id].pontos[p.rastros[id].pontos.length - 1];

test('visão: sem interferência, tudo acontece exatamente como previsto', () => {
  for (const [W, H] of [[1200, 720], [660, 940]]) {
    const e = novo(W, H);
    correr(e, parada, 1.3);
    const p = S.prever(e.mundo, { jogador: parada }, 6);
    correr(e, parada, 6);
    for (const o of S.moveis(e.mundo)) if (p.rastros[o.id]) assert.ok(dist(o, fim(p, o.id)) < 1e-6, o.id);
  }
});

test('visão: fugir não adianta, o destino puxa de volta', () => {
  const e = novo();
  e.prevendo = true;
  S.avancar(e, parada);
  const p = S.visaoAtiva(e);
  correr(e, direita, 1.5);
  assert.ok(e.mundo.jogador.x > 750, 'no começo dá para se afastar');
  while (!p.cumprida) S.avancar(e, direita);
  assert.ok(dist(e.mundo.jogador, fim(p, 'jogador')) < 1);
});

test('visão: só apagar o tempo escapa dela', () => {
  const e = novo();
  e.prevendo = true;
  S.avancar(e, parada);
  const p = S.visaoAtiva(e), q = fim(p, 'jogador');
  S.apagarTempo(e, parada, 2);
  correr(e, direita, 2); // volta antes da hora da visão
  assert.strictEqual(e.real, null);
  while (!p.cumprida) S.avancar(e, direita);
  assert.ok(dist(e.mundo.jogador, q) > 200);
});

test('ativação: King Crimson na hora, The World e Mandom em 1 s, Made in Heaven aos poucos', () => {
  const e = novo();
  correr(e, parada, 7);
  assert.ok(S.apagarTempo(e, parada, 1) && e.real);
  correr(e, parada, 1);
  S.prepararParar(e, 2);
  correr(e, parada, 0.95); assert.strictEqual(e.parado, 0);
  correr(e, parada, 0.1); assert.ok(e.parado > 0);
  correr(e, parada, 5);
  S.prepararVoltar(e);
  const t = e.mundo.t;
  correr(e, parada, 0.95); assert.strictEqual(e.voltas, 0);
  correr(e, parada, 0.05 + S.DT); assert.strictEqual(e.voltas, 1);
  perto(e.mundo.t, t + 1 - 6);
  S.alternarCeu(e);
  let r = 1;
  for (let i = 0; i < 100; i++) { S.avancar(e, parada); assert.ok(e.ceu.ritmo > r && e.ceu.ritmo < r * 1.02); r = e.ceu.ritmo; }
});

test('tempo parado: nada muda além do The World, e o empurrão fica guardado', () => {
  const e = novo(), { jogador: j, dio: d } = e.mundo;
  d.x = j.x - 100; d.y = j.y;
  S.pararTempo(e, 1);
  assert.strictEqual(S.controlado(e), 'dio');
  correr(e, direita, 0.4);
  assert.strictEqual(e.mundo.t, 0);
  assert.strictEqual(j.golpes, 1);
  const x = j.x;
  correr(e, { x: -1, y: 0 }, 0.6);
  perto(j.x, x, 8); // só o resto do contato enquanto ele freia
  correr(e, parada, 0.3);
  assert.ok(j.x > x + 40);
});

test('o segundo do Mandom não passa com o tempo parado', () => {
  const e = novo();
  correr(e, parada, 7);
  S.prepararVoltar(e); correr(e, parada, 0.5);
  S.pararTempo(e, 3); correr(e, parada, 2.9);
  perto(e.carga.mandom, 0.5);
  correr(e, parada, 0.7);
  assert.strictEqual(e.voltas, 1);
});

test('Mandom: volta exatamente 6 s, objetos repetem, vivido continua', () => {
  const e = novo();
  correr(e, parada, 4);
  const antes = S.clonar(e.mundo);
  correr(e, parada, 6);
  assert.ok(S.voltarNoTempo(e));
  perto(e.mundo.t, 4, 1e-6);
  e.mundo.bolas.forEach((b, i) => assert.strictEqual(b.x, antes.bolas[i].x));
  assert.notStrictEqual(e.mundo.pessoas[0].dx, antes.pessoas[0].dx);
  perto(e.vivido.outros, 10);
  const cedo = novo(); correr(cedo, parada, 3);
  assert.strictEqual(S.voltarNoTempo(cedo), false);
});

test('Mandom x previsão: a visão desfeita se cumpre mesmo assim, com cópias', () => {
  const e = novo();
  correr(e, parada, 5);
  e.prevendo = true;
  S.avancar(e, parada);
  const p = S.visaoAtiva(e);
  correr(e, parada, 3.1);
  assert.ok(p.cumprida);
  S.voltarNoTempo(e);
  assert.ok(p.refeita && !p.cumprida);
  while (!p.cumprida) S.avancar(e, direita);
  const todos = S.moveis(e.mundo);
  assert.ok(todos.some(o => o.copia === 'jogador'));
  for (const id of ['jogador', 'dio', 'pessoa0', 'pessoa1']) {
    const q = fim(p, id);
    assert.ok(todos.some(o => (o.id === id || o.copia === id) && dist(o, q) <= 61), id);
  }
});

test('parar o tempo apagado: impasse, cada coisa no seu tempo, colapso', () => {
  const e = novo();
  correr(e, parada, 3);
  S.apagarTempo(e, parada, 2); S.pararTempo(e, 2);
  correr(e, direita, 3);
  assert.ok(e.real && e.parado === 2, 'nenhum dos dois consegue terminar');
  assert.deepStrictEqual(e.conflitos, ['impasse']);
  const ritmos = new Set(S.moveis(e.mundo).map(o => o.ritmo));
  assert.ok(ritmos.has(0) && ritmos.has(1));
  assert.deepStrictEqual(S.livres(e), ['jogador', 'dio']);
  correr(e, direita, 2);
  assert.ok(!e.real && !e.parado && e.eventos.some(v => v.tipo === 'colapso'));
  assert.ok(S.moveis(e.mundo).some(o => o.copia));
  correr(e, parada, 13);
  assert.ok(e.fratura === 0 && !S.moveis(e.mundo).some(o => o.copia), 'depois tudo se acalma');
});

test('voltar para dentro de um tempo já apagado racha a realidade', () => {
  const e = novo();
  correr(e, parada, 5);
  S.apagarTempo(e, parada, 3); correr(e, parada, 3.5);
  S.voltarNoTempo(e);
  correr(e, parada, 1); assert.deepStrictEqual(e.conflitos, []);
  correr(e, parada, 2); assert.deepStrictEqual(e.conflitos, ['buraco']);
});

test('regras antigas de King Crimson x The World', () => {
  for (const regra of ['primeiro', 'jogador', 'dio']) {
    const a = novo(); a.regra = regra;
    S.pararTempo(a, 5); correr(a, parada, 1);
    assert.strictEqual(S.apagarTempo(a, parada, 3), regra === 'jogador');
    const b = novo(); b.regra = regra;
    S.apagarTempo(b, parada, 2); correr(b, parada, 0.5); S.pararTempo(b, 3);
    const t = b.mundo.t;
    correr(b, direita, 1);
    assert.strictEqual(b.mundo.t, t);
    assert.strictEqual(S.controlado(b), regra === 'dio' ? 'dio' : 'jogador');
    assert.strictEqual(b.fratura, 0);
  }
});

test('Made in Heaven: vivos no ritmo normal, objetos disparam', () => {
  const e = novo();
  S.alternarCeu(e);
  correr(e, baixo, 6);
  assert.ok(e.mundo.t > 25);
  perto(e.vivido.outros, 6);
  let maior = 0;
  const j = e.mundo.jogador; j.x = 300; j.y = 200; j.vx = j.vy = j.tonto = 0;
  for (let i = 0; i < 30; i++) { const y = j.y; S.avancar(e, baixo); if (!j.tonto) maior = Math.max(maior, j.y - y); }
  assert.ok(maior < 12, String(maior));
});

test('Requiem x previsão: a visão acontece em outra realidade, e o King Crimson volta ao zero', () => {
  const e = novo();
  e.prevendo = true;
  S.avancar(e, direita);
  const p = S.visaoAtiva(e), x0 = p.rastros.jogador.pontos[0][0];
  S.alternarZero(e);
  while (!p.cumprida) S.avancar(e, direita);
  perto(e.mundo.jogador.x, x0, 1);
  assert.ok(e.outra.mundo.jogador.x > x0 + 300, 'lá ele chegou');
  assert.strictEqual(e.zeros, 1);
});

test('Requiem: apagar, parar e acelerar voltam ao zero', () => {
  const e = novo();
  correr(e, parada, 2); S.alternarZero(e);
  const t = e.mundo.t;
  S.apagarTempo(e, parada, 5); correr(e, direita, 0.9);
  assert.strictEqual(e.real, null); assert.strictEqual(e.cortes.length, 0);
  perto(e.mundo.t, t, 0.15); perto(e.mundo.jogador.x, 600, 60);
  S.pararTempo(e, 5); assert.ok(S.livres(e).includes('ger'));
  correr(e, parada, 0.9); assert.strictEqual(e.parado, 0);
  S.alternarCeu(e); correr(e, parada, 5);
  assert.strictEqual(e.ceu.ritmo, 1);
});

test('Bites the Dust: volta ao início e repete igual, em laço, até desarmar', () => {
  const e = novo();
  correr(e, parada, 3); S.alternarBomba(e); correr(e, parada, 1);
  assert.strictEqual(e.loops, 1);
  assert.ok(e.mundo.t < 0.02);
  assert.ok(e.vivido.outros < 0.02);
  correr(e, parada, 2); const a = e.mundo.bolas.map(b => b.x);
  correr(e, parada, 2.1); assert.strictEqual(e.loops, 2);
  while (e.mundo.t < 2) S.avancar(e, parada);
  e.mundo.bolas.forEach((b, i) => perto(b.x, a[i], 5));
  S.alternarBomba(e); correr(e, parada, 5);
  assert.strictEqual(e.loops, 2);
});

test('Bites the Dust: apagar a hora da explosão escapa do laço; com o Requiem, vira eterno', () => {
  const e = novo();
  correr(e, parada, 3); S.alternarBomba(e); correr(e, parada, 3);
  S.apagarTempo(e, parada, 4); correr(e, parada, 4.1);
  assert.ok(!e.bomba && e.loops === 1);
  const g = novo();
  correr(g, parada, 3); S.alternarZero(g); S.alternarBomba(g); correr(g, parada, 1.1);
  assert.ok(g.eterno); assert.ok(g.conflitos.includes('eterno'));
  correr(g, parada, 6);
  assert.ok(!g.eterno && !g.ger.ativo && !g.bomba);
});

test('laço acelerado fica curto demais e quebra', () => {
  const e = novo();
  correr(e, parada, 1); S.alternarBomba(e); S.alternarCeu(e);
  let laco = false;
  for (let i = 0; i < 1200 && !e.eventos.some(v => v.tipo === 'colapso'); i++) { S.avancar(e, parada); laco ||= e.laco; }
  assert.ok(laco && !e.bomba);
});

test('todos juntos: colapsa e se recupera', () => {
  const e = novo();
  correr(e, parada, 7);
  S.ligarTodos(e, parada, 6, 5);
  correr(e, direita, 1.1);
  assert.strictEqual(e.voltas, 1);
  assert.strictEqual(e.loops, 1);
  assert.ok(e.parado > 0 && e.eterno && e.conflitos.length >= 2, e.conflitos.join());
  correr(e, direita, 4);
  assert.ok(e.eventos.some(v => v.tipo === 'colapso'));
  e.prevendo = false;
  correr(e, parada, 25);
  assert.strictEqual(e.fratura, 0);
});

test('choque elástico conserva momento e energia', () => {
  const a = { r: 13, vx: 200, vy: 30 }, b = { r: 21, vx: -120, vy: 80 }, n = { x: -0.8, y: -0.6 };
  const conta = () => [a, b].reduce((s, o) => { const m = S.massa(o); return [s[0] + m * o.vx, s[1] + m * o.vy, s[2] + m * (o.vx ** 2 + o.vy ** 2)]; }, [0, 0, 0]);
  const antes = conta(); S.chocar(a, b, n);
  conta().forEach((v, i) => perto(v, antes[i], 1e-6));
  assert.ok(a.vx < 200);
});

test('medidas: repouso, tempo parado, aceleração', () => {
  const e = novo();
  correr(e, parada, 1);
  let m = S.medir(e);
  assert.ok(m.K > 0 && m.sigma < 1e-9 && m.beta === 0);
  S.pararTempo(e, 2); S.avancar(e, parada);
  assert.strictEqual(S.medir(e).K, 0);
  correr(e, parada, 2);
  S.alternarCeu(e); correr(e, parada, 3.2);
  m = S.medir(e);
  perto(m.gama, 4, 0.05); perto(m.beta, Math.sqrt(15) / 4, 0.002);
  assert.ok(m.sigma > 0.5, 'objetos envelhecem mais que os vivos');
});
