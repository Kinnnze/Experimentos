import test from 'node:test'; import assert from 'node:assert';
import { criarAjustes, PADRAO } from '../src/tela/ajustes.js'; import { criarControles } from '../src/tela/controles.js'; import { criarCamera } from '../src/tela/camera.js';
import { criarVila } from '../src/sim/vila.js'; import { solidoEm, alturaEm, ve } from '../src/sim/voxel.js'; import { passo, fotografar, restaurar } from '../src/sim/mundo.js'; import { horaDe, formatar } from '../src/tela/relogio.js'; import { somDoFato } from '../src/som/index.js';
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

// ---------- pontaria
import { criarMundo, criarLutador } from '../src/sim/mundo.js'; import { darStand } from '../src/stands/index.js'; import { criarPontaria, ATAQUES, resolver, prever, daqui, ataqueDe } from '../src/tela/pontaria.js'; import '../src/sim/partida.js';
function campo(id, D = 20, { nivel = 0, ajuda = 'normal', arma } = {}) {
  const w = criarMundo({ semente: 5 }), a = criarLutador(w, { x: 40, y: .45, z: 40, nome: 'a', bot: false }), b = criarLutador(w, { x: 40, y: .45, z: 40 + D, nome: 'b', bot: false }); a.participa = b.participa = true; if (id) darStand(w, a, id, nivel); if (arma) { w.partida.ativa = true; w.zona = { x: 40, z: 40, r: 9999, dano: 0 }; a.arma = { tipo: arma, n: 6, rec: 0 }; }
  const ajustes = criarAjustes(null); ajustes.mudar({ ajudaMira: ajuda }); const cam = criarCamera({ ajustes }), pt = criarPontaria({ ajustes }); cam.toque = true; cam.tamanho(915, 412); let sair = [];
  const q = { w, a, b, cam, pt, ajustes, usos: 0, olhar(x, y, z, folga = 0) { cam.giro = Math.atan2(x - cam.x, z - cam.z) + folga; cam.inclina = Math.atan2(y - cam.y, Math.hypot(x - cam.x, z - cam.z)); },
    quadro(botoes = {}, mirando = null) { const t = { b: { ...botoes }, mirando }, c = a.cmd = { mx: 0, mz: 0, pulo: false, corre: false, b: t.b, mira: cam.mira && { ...cam.mira } }; pt.comando(w, a, cam, t, c, 1 / 60); passo(w); sair = w.eventos; for (const e of sair) if (e.t === 'usou') q.usos++; cam.atualizar(w, a, 1 / 60, {}); return t; } }; for (let i = 0; i < 60; i++) { q.quadro(); q.olhar(b.x, b.y, b.z); } q.quadro(); return q;
}
test('a pontaria sabe por onde cada tiro passa', () => {
  const CASOS = [['mandom', 'atirar', 20], ['d4c', 'revolver', 20], ['madeinheaven', 'revolver', 20], ['madeinheaven', 'acido', 12], ['tusk', 'leque', 14], ['theworld', 'facas', 14], ['kingcrimson', 'sangue', 9], ['goldexperience', 'pedra', 20, 1], ['gojo', 'vermelho', 18], [null, 'arma', 20, 0, 'faca'], [null, 'arma', 20, 0, 'revolver'], [null, 'arma', 15, 0, 'granada']];
  for (const [id, bt, D, nivel = 0, arma] of CASOS) {
    const q = campo(id, D, { nivel, arma }), { w, a, b } = q, at = ataqueDe(w, a, bt); assert.ok(at, `${id}:${bt}`); const y = b.y; b.y = -50; b.x += 30; // o tiro passa livre pelo lugar onde ele estava
    const alvo = { x: 40, y: y + .3, z: 40 + D }, r = resolver(w, a, at, () => alvo), pre = prever(w, a, at, r.mira); assert.ok(r.erro < .1, `${id}:${bt} converge: ${r.erro}`);
    let perto = 9, viu = 0, desenho = 0; for (let i = 0; i < 150; i++) { a.cmd = { mx: 0, mz: 0, b: i < 3 ? { [bt]: true } : {}, mira: { ...r.mira } }; const antes = new Map(w.tiros.map(t => [t.id, { ...t }])); passo(w); a.olhar = 0; for (const t of w.tiros) { viu++; const o = antes.get(t.id) || t; for (let k = 0; k <= 10; k++) { const x = o.x + (t.x - o.x) * k / 10, yy = o.y + (t.y - o.y) * k / 10, z = o.z + (t.z - o.z) * k / 10; perto = Math.min(perto, Math.hypot(x - alvo.x, yy - alvo.y, z - alvo.z)); } } }
    assert.ok(viu, `${id}:${bt} atirou`); assert.ok(perto < .5, `${id}:${bt} passou a ${perto.toFixed(2)} m do ponto`); for (let i = 1; i < pre.pts.length; i++) for (let k = 0; k <= 20; k++) { const p = pre.pts[i - 1], n = pre.pts[i]; desenho = desenho || Math.hypot(p.x + (n.x - p.x) * k / 20 - alvo.x, p.y + (n.y - p.y) * k / 20 - alvo.y, p.z + (n.z - p.z) * k / 20 - alvo.z) < .5; } assert.ok(desenho, `${id}:${bt}: a linha desenhada passa pelo alvo`);
  }
});
test('alvo marcado: adianta quem anda, não troca à toa e larga atrás de parede', () => {
  const q = campo('d4c', 25), { w, a, b, cam } = q; assert.equal(cam.alvo, b.id); const at = ataqueDe(w, a, 'revolver'); b.vx = 5; const p = daqui(w, b, .5); assert.ok(Math.abs(p.x - b.x - 2.5) < .01); assert.ok(daqui(w, b, 30).x - b.x < 5, 'há um limite para adivinhar'); b.vx = 0;
  const m = resolver(w, a, ATAQUES['theworld:facas'] && { ...at, sai: (l, k) => ({ ...at.sai(l, k) }) }, t => daqui(w, { ...b, vx: 5 }, t)).mira; assert.ok(m.x > b.x + .2);
  const c = criarLutador(w, { x: 41.2, y: .45, z: 65, nome: 'c', bot: false }); q.olhar(40.5, .45, 65); for (let i = 0; i < 30; i++) q.quadro(); assert.equal(cam.alvo, b.id, 'os dois perto do centro: fica no que já era'); q.olhar(41.3, .45, 65); for (let i = 0; i < 30; i++) q.quadro(); assert.equal(cam.alvo, c.id, 'mira em cima do outro: troca');
  c.morto = true; q.olhar(40, .45, 65); for (let i = 0; i < 3; i++) q.quadro(); assert.equal(cam.alvo, b.id); q.olhar(40, .45, 65, .6); q.quadro(); assert.equal(cam.alvo, null);
  const v = criarVila(), e = v.lutadores[0], o = v.lutadores[1]; let achou = false; // atrás de um prédio ninguém é marcado
  for (let k = 0; k < 160 && !achou; k++) { const g = k / 40 * 6.28, D = 12 + (k / 40 | 0) * 10, k2 = criarCamera({ ajustes: criarAjustes(null) }); k2.toque = true; k2.tamanho(915, 412); Object.assign(e, { x: 30, y: .45, z: 80 }); Object.assign(o, { x: 30 + Math.sin(g) * D, y: .45, z: 80 + Math.cos(g) * D }); k2.giro = g; k2.inclina = -.05; for (let i = 0; i < 40; i++) k2.atualizar(v, e, 1 / 60); if (!ve(v, k2, o) && !ve(v, k2, { ...o, y: o.y + .35 })) { achou = true; assert.notEqual(k2.alvo, o.id); } } assert.ok(achou);
});
test('segurar a arma repete o tiro, um toque dá um só, a pesada só sai ao soltar', () => {
  let q = campo('d4c', 20), s = { revolver: true }; q.usos = 0; for (let i = 0; i < 100; i++) q.quadro(s, 'revolver'); const n = q.usos; assert.ok(n >= 3 && n <= 5, `segurando 1,6 s: ${n}`); for (let i = 0; i < 40; i++) q.quadro(); assert.equal(q.usos, n, 'levantar o dedo não gasta outra');
  q = campo('d4c', 20); q.usos = 0; for (let i = 0; i < 4; i++) q.quadro(s, 'revolver'); for (let i = 0; i < 60; i++) q.quadro(); assert.equal(q.usos, 1);
  q = campo('theworld', 14); q.usos = 0; for (let i = 0; i < 60; i++) q.quadro({ facas: true }, 'facas'); assert.equal(q.usos, 0); assert.ok(q.pt.apontando && q.cam.ap > .9 && q.pt.previa.pts.length > 3); q.quadro(); q.quadro(); assert.equal(q.usos, 1); for (let i = 0; i < 40; i++) q.quadro(); assert.equal(q.pt.apontando, false);
  q = campo(null, 14, { arma: 'granada' }); for (let i = 0; i < 40; i++) q.quadro({ rajada: true }, 'rajada'); assert.equal(q.a.arma.n, 6); q.quadro({ nao_rajada: true }); q.quadro(); assert.equal(q.a.arma.n, 6, 'cancelada'); for (let i = 0; i < 20; i++) q.quadro({ rajada: true }, 'rajada'); q.quadro(); q.quadro(); assert.equal(q.a.arma.n, 5);
});
test('ir até o X desfaz o giro do caminho, e o ajuste antigo da ajuda continua valendo', () => {
  const { c, ler } = monte(); c.desce(1, 500, 240); ler(); let g = 0; for (let i = 1; i <= 10; i++) { c.move(1, 500 + 8 * i, 240 - 11 * i); g += ler().giroX; } const t = ler(); g += t.giroX; assert.ok(t.cancelando); assert.ok(Math.abs(g) < .02, `sobrou ${g}`); c.sobe(1); let r = ler(); r = ler(60); assert.ok(r.b.nao_faca);
  const guarda = v => ({ getItem: () => JSON.stringify(v), setItem() {} }); for (const [v, e] of [[false, 'nao'], [true, 'normal'], ['forte', 'forte'], ['xis', 'normal']]) assert.equal(criarAjustes(guarda({ ajudaMira: v })).v.ajudaMira, e);
});
test('mão trêmula: a ajuda faz diferença sem virar tiro certo', () => {
  const taxa = ajuda => { let s = 777, ok = 0; const rn = () => (s = s * 48271 % 2147483647) / 2147483647 * 2 - 1, N = 16; for (let k = 0; k < N; k++) { const q = campo('d4c', 25, { ajuda }); let e = rn() * .09, i0 = 0, bateu = false; q.b.cmd = { mx: k % 2 ? 1 : -1, mz: 0, b: {} }; for (let i = 0; i < 70; i++) { if (i % 24 === 0) { e = rn() * .09; i0 = rn() * .05; } q.cam.girar(-(Math.atan2(q.b.x - q.cam.x, q.b.z - q.cam.z) + e - q.cam.giro) * .12, -(Math.atan2(q.b.y - q.cam.y, 28) + i0 - q.cam.inclina) * .12); q.quadro(i > 40 && i < 46 ? { revolver: true } : {}, i > 40 && i < 46 ? 'revolver' : null); if (q.w.eventos.some(f => f.t === 'dano' && f.alvo === q.b.id)) bateu = true; } ok += bateu; } return ok / N; };
  const nao = taxa('nao'), normal = taxa('normal'); assert.ok(normal > nao + .25, `${nao} → ${normal}`); assert.ok(normal < 1, `${normal}`);
});
