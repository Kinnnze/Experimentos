import test from 'node:test'; import assert from 'node:assert';
import { criarAjustes, PADRAO } from '../src/tela/ajustes.js'; import { criarControles } from '../src/tela/controles.js'; import { criarCamera } from '../src/tela/camera.js';
import { criarVila } from '../src/sim/vila.js'; import { solidoEm, alturaEm } from '../src/sim/voxel.js'; import { passo, fotografar, restaurar } from '../src/sim/mundo.js'; import { horaDe, formatar } from '../src/tela/relogio.js'; import { somDoFato } from '../src/som/index.js';
function monte(op = {}) {
  let t = 0; const ajustes = criarAjustes(null); ajustes.mudar(op); const c = criarControles({ ajustes, agora: () => t }); c.tamanho(640, 360);
  c.definirBotoes(['rajada', 'faca']); c.definirZonas([{ id: 'rajada', x: 570, y: 290, r: 40, modo: 'segurar' }, { id: 'faca', x: 500, y: 240, r: 30, modo: 'mira' }, { id: 'pular', x: 490, y: 320, r: 30, modo: 'toque' }, { id: 'cancelar', x: 580, y: 130, r: 28 }]);
  return { c, ajustes, ler: (ms = 16) => { t += ms; return c.ler(ms / 1000); } };
}
test('quatro dedos ao mesmo tempo, cada um com seu papel', () => {
  const { c, ler } = monte(); c.desce(1, 120, 260); c.move(1, 120, 225); c.desce(2, 570, 290); c.desce(3, 420, 100); c.move(3, 470, 110); c.desce(4, 490, 320);
  let r = ler(); assert.ok(r.y > .3 && r.b.rajada && r.giroX > .1 && r.pulo); c.sobe(4); ler(60); r = ler(60); assert.ok(r.y > .3 && r.b.rajada && !r.pulo); c.sobe(1); r = ler(); assert.ok(!r.y && r.b.rajada); c.sobe(2); ler(60); assert.ok(!ler(60).b.rajada);
});
test('arrastar em cima do ataque gira a câmera sem soltar', () => { const { c, ler } = monte(); c.desce(1, 570, 290); for (let i = 1; i < 10; i++) c.move(1, 570 - i * 6, 290); const r = ler(); assert.ok(r.b.rajada && r.giroX < -.1); });
test('toque mais rápido que um quadro não se perde, e dois viram dois', () => { const { c, ler } = monte(); c.desce(1, 490, 320); c.sobe(1); c.desce(1, 490, 320); c.sobe(1); let n = 0, a = false; for (let i = 0; i < 40; i++) { const p = ler().pulo; if (p && !a) n++; a = p; } assert.equal(n, 2); });
test('mira: soltar usa, cancelar avisa a simulação', () => {
  const { c, ler } = monte(); c.desce(1, 500, 240); assert.ok(ler().b.faca); c.sobe(1); ler(60); let r = ler(60); assert.ok(!r.b.faca && !r.b.nao_faca);
  c.desce(1, 500, 240); ler(); c.move(1, 580, 130); assert.ok(ler().cancelando); c.sobe(1); ler(60); r = ler(60); assert.ok(!r.b.faca && r.b.nao_faca);
});
test('corrida, trava e soltar tudo', () => { const { c, ler } = monte(); c.desce(1, 120, 260); c.move(1, 120, 208); assert.ok(ler().corre); c.move(1, 120, 140); c.sobe(1); let r = ler(); assert.ok(r.corre && r.y === 1); c.soltaTudo(); r = ler(); assert.ok(!r.corre && !r.y); });
test('canhoto troca os lados', () => { const { c, ler } = monte({ canhoto: true }); c.desce(1, 420, 200); c.move(1, 420, 150); assert.ok(ler().y > .5); c.desce(2, 100, 100); c.move(2, 150, 100); assert.ok(ler().giroX > .1); });
test('pinça muda a distância sem mexer no movimento', () => { const { c, ler } = monte(); c.desce(1, 120, 260); c.move(1, 120, 225); c.desce(2, 380, 100); c.desce(3, 420, 120); for (let i = 0; i < 12; i++) c.move(3, 420 + i * 8, 120); const r = ler(); assert.ok(r.zoom < .8 && r.y > .3); });
test('ajustes estragados viram o padrão', () => { const a = criarAjustes({ getItem: () => '{"sens":"x","volume":999,"pos":{"deitado":{"b1":{"x":"a"}}}}', setItem() { throw new Error('cheio'); } }); assert.equal(a.v.sens, PADRAO.sens); assert.equal(a.v.volume, 100); assert.deepEqual(a.v.pos.deitado, {}); a.mudar({ sens: 150 }); assert.equal(a.v.sens, 150); });

const livre = (w, c) => c.y > alturaEm(w, c.x, c.z) && !solidoEm(w, c.x, c.y, c.z);
test('a câmera nunca entra na parede nem treme, dentro ou fora', () => {
  const w = criarVila(), e = w.lutadores[0], ajustes = criarAjustes(null); for (const [x, y, z] of [[75, .45, 65], [71.2, .45, 61.2], [75, 3.5, 65], [71, .45, 59.3], [44, .45, 43], [60, .45, 50]]) {
    Object.assign(e, { x, y, z }); const c = criarCamera({ ajustes }); c.tamanho(640, 360); let ant = null, maior = 0, vol = 0; for (let i = 0; i < 900; i++) { c.girar(.021, Math.sin(i / 60) * .02); c.atualizar(w, e, 1 / 60); assert.ok(livre(w, c), `dentro da parede em ${x},${y},${z} passo ${i}`); const v = ant === null ? 0 : c.dist - ant; if (v > maior) maior = v; if (ant !== null && v * vol < -.0004) vol = v; ant = c.dist; } assert.ok(maior < .5, 'afastou de uma vez: ' + maior);
    for (let i = 0; i < 90; i++) c.atualizar(w, e, 1 / 60); let a = c.dist, soma = 0; for (let i = 0; i < 60; i++) { c.atualizar(w, e, 1 / 60); soma += Math.abs(c.dist - a); a = c.dist; } assert.ok(soma < .02, 'parada, tremeu ' + soma);
  }
});
test('de cima, do chão e em primeira pessoa', () => { const w = criarVila(), e = w.lutadores[0], c = criarCamera({ ajustes: criarAjustes(null) }); Object.assign(e, { x: 30, z: 80 }); c.girar(0, 9); for (let i = 0; i < 90; i++) c.atualizar(w, e, 1 / 60); assert.ok(c.y > 5); c.girar(0, -9); for (let i = 0; i < 90; i++) c.atualizar(w, e, 1 / 60); assert.ok(c.y < 1 && c.y > .02); c.aproximar(.01); for (let i = 0; i < 60; i++) c.atualizar(w, e, 1 / 60); assert.ok(c.primeira && Math.hypot(c.x - e.x, c.z - e.z) < .3); });
test('a mira é o ponto no centro da tela e o movimento segue a câmera', () => { const w = criarVila(), e = w.lutadores[0], o = w.lutadores[1], c = criarCamera({ ajustes: criarAjustes(null) }); c.tamanho(640, 360); Object.assign(e, { x: 30, z: 80 }); Object.assign(o, { x: 38, y: .45, z: 88 }); for (let i = 0; i < 60; i++) { c.atualizar(w, e, 1 / 60); c.giro = Math.atan2(o.x - c.x, o.z - c.z); c.inclina = Math.atan2(o.y - c.y, Math.hypot(o.x - c.x, o.z - c.z)); } c.atualizar(w, e, 1 / 60); assert.equal(c.alvo, o.id); const p = c.projetar(c.mira.x, c.mira.y, c.mira.z); assert.ok(Math.hypot(p.x - 320, p.y - 180) < 3); c.giro = 0; const f = c.rumo(0, 1), d = c.rumo(1, 0); assert.ok(f.mz > .99 && d.mx < -.99); });
test('relógio do universo volta com o mundo', () => { const w = criarVila(); for (let i = 0; i < 30; i++) passo(w); const f = fotografar(w), h = horaDe(w); for (let i = 0; i < 60; i++) passo(w); assert.ok(horaDe(w) > h + .9); restaurar(w, f); assert.equal(horaDe(w), h); assert.deepEqual(formatar(75.34), ['01', '15', '3']); });
test('fatos conhecidos e desconhecidos têm som', () => { for (const t of ['dano', 'morreu', 'explosao', 'stand', 'soco', 'desabou', 'tempoParou', 'bombaNova']) assert.ok(somDoFato({ t, n: 5 }), t); assert.notEqual(somDoFato({ t: 'aparou' }).s, 'parar'); assert.equal(somDoFato({ t: 'xyz' }), null); });

test('cada ajuste de câmera e controle muda alguma coisa', () => {
  const w = criarVila(), e = w.lutadores[0]; Object.assign(e, { x: 30, z: 80 });
  const cam = (op, l = 915, a = 412, f) => { const c = criarCamera({ ajustes: (() => { const j = criarAjustes(null); j.mudar(op); return j; })() }); c.tamanho(l, a); f?.(c); for (let i = 0; i < 40; i++) c.atualizar(w, e, 1 / 60); return c; };
  for (const [l, a] of [[915, 412], [412, 915]]) { const f = [50, 62, 74, 85].map(campo => cam({ campo }, l, a).fov); for (let i = 1; i < 4; i++) assert.ok(f[i] > f[i - 1] + 3, `campo de visão ${l}x${a}: ${f}`); }
  assert.ok(Math.hypot(cam({ ombro: true }).x - cam({ ombro: false }).x) > .3); const treme = tremor => { const c = cam({ tremor }); c.tremer(1); c.atualizar(w, e, 1 / 60); return Math.abs(c.tx) + Math.abs(c.ty); }; assert.equal(treme(0), 0); assert.ok(treme(100) > treme(50) && treme(50) > 0);
  const giro = (op, mira) => { const { c, ler } = monte(op); if (mira) c.desce(1, 500, 240); c.desce(2, 420, 100); c.move(2, 460, 110); return ler(); };
  assert.ok(giro({ sens: 200 }).giroX > giro({}).giroX * 1.9); assert.ok(Math.abs(giro({ sensMira: 40 }, true).giroX / giro({}, false).giroX - .4) < .01); assert.ok(giro({ inverterY: true }).giroY * giro({}).giroY < 0);
});
test('analógico parado: só pega perto dele e o centro não anda', () => { const { c, ler } = monte(); c.definirDirecional({ x: 100, y: 260, r: 44, fixo: true }); c.desce(1, 250, 90); c.move(1, 250, 40); assert.ok(!ler().y); c.desce(2, 110, 240); c.move(2, 100, 100); assert.ok(ler().y > .9); c.move(2, 100, 262); assert.ok(!ler().y); });
test('peças arrumadas: só entra o que é válido, e a medida antiga é esquecida', () => {
  const G = o => criarAjustes({ getItem: () => JSON.stringify(o), setItem() {} }).v; assert.deepEqual(G({ versao: 2, pos: { deitado: { mapa: { x: 3, y: 4, ax: 'd', ay: 'z', k: 9, off: true }, vida: { o: 50 }, b1: { x: 5 } } } }).pos.deitado, { mapa: { x: 3, y: 4, k: 2, ax: 'd', off: true }, vida: { o: 50 } });
  const v = G({ tamanho: 75, sens: 140, pos: { deitado: { b0: { x: 66, y: 68 } } } }); assert.equal(v.tamanho, 100); assert.equal(v.sens, 140); assert.deepEqual(v.pos.deitado, {});
});
test('a bolinha salva volta igual, e valor desconhecido vira o padrão', async () => {
  const { arrumarVisual } = await import('../src/tela/menus.js'), a = arrumarVisual(null);
  assert.deepEqual(arrumarVisual(a), a); const r = arrumarVisual({ ...a, chapeu: 'inexistente' }); assert.notEqual(r.chapeu, 'inexistente'); assert.equal(r.pele, a.pele);
});

test('dados salvos estragados voltam ao padrão, sem travar nada', () => {
  const com = o => criarAjustes({ getItem: () => JSON.stringify(o), setItem() {} }).v;
  const v = com({ versao: 2, dificuldade: 'xx', qualidade: 'ultra', autoQ: ['x', 9], nome: 'N'.repeat(400), hud: 9999, sens: 'NaN', pos: { deitado: { mapa: null, vida: { x: 1, y: 2, ax: 'em', ay: 5 } }, empe: 3 } });
  assert.equal(v.dificuldade, 'dificil'); assert.equal(v.qualidade, 'auto'); assert.deepEqual(v.autoQ, []); assert.equal(v.nome.length, 14); assert.equal(v.hud, 160); assert.equal(v.sens, 100);
  assert.deepEqual(v.pos.deitado, { vida: { x: 1, y: 2 } }); assert.deepEqual(com({ versao: 2, autoQ: [0, .7] }).autoQ, [0, .7]);
  for (const g of [7, 'oi', [1, 2], null]) assert.equal(com(g).dificuldade, 'dificil');
});
