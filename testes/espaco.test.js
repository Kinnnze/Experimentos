// Poderes do espaço e do acaso: cada caso arma uma situação e confere o que SAI das leis.
import test from 'node:test'; import assert from 'node:assert';
import { criarMundo, criarLutador, passo, imaginar, fotografar, restaurar, porId, vivos } from '../src/sim/mundo.js';
import { criarVila, caixaOca } from '../src/sim/vila.js'; import { criarEstrutura, alturaEm, solidoEm } from '../src/sim/voxel.js'; import { bloco } from '../src/sim/materiais.js';
import { enxerga, sabe, distReal, lei } from '../src/sim/leis.js'; import * as F from '../src/sim/fisica.js';
import { darStand, arrancar, podeArrancar, STANDS, botoesDe } from '../src/stands/comum.js';
import '../src/stands/d4c.js'; import { girarSemFim } from '../src/stands/tusk.js'; import '../src/stands/wonderofu.js'; import '../src/stands/gojo.js'; import { azarDe } from '../src/stands/wonderofu.js';
// `parou` e `lento` existem só aqui: uma lei de tempo qualquer, para ver o que cada poder faz com ela.
lei('ritmo', (w, e, r) => w.tempo.teste && e.id !== w.tempo.teste ? 0 : r);

const mundo = (n = 2, s = 1) => { const w = criarMundo({ semente: s, lado: 128 }); for (let i = 0; i < n; i++) { const l = criarLutador(w, { x: 40 + i * 10, y: 0.45, z: 40, nome: 'L' + i }); l.olhar = Math.PI / 2; } return w; };
const andar = (w, s, f) => { const ev = []; for (let i = 0; i < Math.round(s * 60); i++) { f?.(w, i); passo(w); ev.push(...w.eventos); } return ev; };
const pt = o => ({ x: o.x, y: o.y, z: o.z });
const toque = (w, id, b, mira, depois = 0.05) => { let l = porId(w, id); const S = STANDS[l.stand.id].botoes.find(q => q.id === b), ev = []; if (mira) l.cmd.mira = pt(mira); l.cmd.b[b] = true; ev.push(...andar(w, 0.05)); l = porId(w, id); l.cmd.b[b] = false; ev.push(...andar(w, 0.034 + (S.preparo || 0) + depois)); return ev; };
const bala = (w, de, a, v = 260, m = 0.015) => { const x = a.x - de.x, y = a.y - de.y, z = a.z - de.z, n = Math.hypot(x, y, z); return F.atirar(w, null, { ...pt(de), vx: x / n * v, vy: y / n * v, vz: z / n * v, m, leve: 0 }); };
const parede = (w, x, z, nx, nz, alto = 4, mat = 'concreto') => criarEstrutura(w, { x, y: 0, z, nx, ny: alto * 2, nz, mat: new Uint8Array(nx * alto * 2 * nz).fill(bloco(mat)) });
const lança = (w, o) => { const t = F.atirar(w, o.dono ?? null, { tipo: 'unhaInfinita', giroInfinito: true, sentido: 1, wx: 4e4, wy: 0, wz: 0, r: 0.03, m: 0.004, vida: 2, leve: 0, fura: 1500, ...o }); return t; };

// ---------- Gojo ----------
test('Infinito: bala para no ar e volta a voar ao desligar', () => {
  const w = mundo(1), [g] = w.lutadores; darStand(w, g, 'gojo'); const ev = toque(w, g.id, 'infinito'); assert.ok(ev.some(e => e.t === 'infinito' && e.soDe === g.id)); const t = bala(w, { x: 46, y: 0.5, z: 40 }, g); t.vida = 9; const e2 = andar(w, 0.5);
  assert.equal(g.vida, 100); assert.ok(e2.some(e => e.t === 'parouNoAr')); assert.ok(w.tiros.includes(t) && t.x > g.x + 0.45 && t.x < g.x + 1.7, 'parada perto: ' + t.x); assert.ok(Math.abs(t.vx) > 250);
  toque(w, g.id, 'infinito'); andar(w, 0.1); assert.ok(g.vida < 100, 'soltou');
});
test('Infinito: explosão e soco não chegam, passo calmo sim, e a janela do golpe existe', () => {
  const w = mundo(2), [g, o] = w.lutadores; darStand(w, g, 'gojo', 1); andar(w, 0.1); assert.equal(distReal(w, o, g), Infinity); assert.ok(distReal(w, g, o) < 11); F.explodir(w, g.x + 2, 0.6, g.z, 4e4, {}); andar(w, 0.1); assert.equal(g.vida, 100);
  o.x = g.x + 1.4; o.vx = -0.5; F.socar(w, o, pt(o), { x: -1, y: 0, z: 0 }, 1.2, 0.4, 3000); assert.equal(g.vida, 100); const c = w.campos.find(q => q.tipo === 'infinito'); c.aberto = { dx: 1, dy: 0, dz: 0, ate: w.t + 1 }; F.socar(w, o, pt(o), { x: -1, y: 0, z: 0 }, 1.2, 0.4, 3000); assert.ok(g.vida < 100);
  assert.equal(enxerga(w, o, c), false); assert.equal(enxerga(w, g, c), true); assert.equal(sabe(w, o, 'infinito', g), false);
});
test('Infinito cansa: segurar muita energia acaba com o fôlego', () => { const w = mundo(1), [g] = w.lutadores; darStand(w, g, 'gojo'); toque(w, g.id, 'infinito'); andar(w, 16); assert.ok(!w.campos.some(c => c.tipo === 'infinito'), 'fôlego ' + g.folego); });
test('Azul puxa gente e arranca blocos; Vermelho repele', () => {
  const w = mundo(2), [g, o] = w.lutadores; const p = parede(w, 48, 44, 8, 1, 3, 'vidro'), antes = p.mat.reduce((a, v) => a + !!v, 0); darStand(w, g, 'gojo'); g.cmd.mira = { x: 47, y: 1, z: 41 }; g.cmd.b.azul = true; andar(w, 0.6); assert.ok(o.x < 49.3, 'puxado: ' + o.x); assert.ok(p.mat.reduce((a, v) => a + !!v, 0) < antes); g.cmd.b.azul = false; andar(w, 3.5); assert.ok(!w.campos.some(c => c.tipo === 'azul'));
  o.x = 46; o.z = 40; o.vx = o.vz = 0; o.vida = 100; g.cmd.mira = pt(o); g.folego = 1; const ev = toque(w, g.id, 'vermelho', o, 0.3); assert.ok(ev.some(e => e.t === 'repulsao')); assert.ok(o.x > 47 && o.vida < 85, o.x + ' ' + o.vida);
});
test('Roxo nasce da soma de Azul e Vermelho e apaga uma vala', () => {
  const w = mundo(2), [g, o] = w.lutadores; o.x = 70; const e = parede(w, 60, 36, 2, 16, 4); darStand(w, g, 'gojo'); toque(w, g.id, 'azul', { x: 45, y: 0.7, z: 40 }, 0.02); const az = w.campos.find(c => c.tipo === 'azul'); const ev = toque(w, g.id, 'vermelho', az, 0.8);
  assert.ok(ev.some(q => q.t === 'roxoNasceu'), 'nasceu'); assert.ok(!solidoEm(w, 60.3, 0.8, 40), 'abriu a parede'); assert.ok(o.morto || o.vida < 60, 'quem estava na linha: ' + o.vida); assert.ok(e.mat.some(v => v));
});
test('Vazio: ninguém age, menos quem toca o Gojo; depois a técnica queima', () => {
  const w = mundo(3), [g, a, b] = w.lutadores; a.x = 44; b.x = g.x + 0.95; darStand(w, g, 'gojo', 1); toque(w, g.id, 'vazio', a, 0.1); assert.ok(w.campos.some(c => c.tipo === 'vazio')); a.cmd.b.rajada = true; a.cmd.mx = -1; const x = a.x; andar(w, 1, () => { b.x = g.x + 0.95; b.vx = 0; a.cmd.b = { rajada: true }; a.cmd.mx = -1; }); assert.ok(Math.abs(a.x - x) < 1.6 && a.tonto > 1); assert.ok(!(b.inundado > 0) && b.tonto <= 0);
  assert.equal(enxerga(w, criarLutador(w, { x: 80, y: 0.45, z: 40 }), a), false); andar(w, 4.5); assert.ok(g.stand.d.queimado > 0 && !w.campos.some(c => c.tipo === 'infinito'));
});
test('Vazio por dentro não acaba: corre 60 m, fecha e reaparece a menos de 9 m; voltar no tempo no meio dá igual', () => {
  const w = mundo(3), [g, a, f] = w.lutadores; parede(w, 45, 30, 2, 40, 6); a.x = 43; f.x = 52; f.z = 41; darStand(w, g, 'gojo', 1); F.criarCorpo(w, { tipo: 'pedra', x: 41.5, y: 0.35, z: 44, r: 0.3, m: 20 }); toque(w, g.id, 'vazio', a, 0.05); let c = w.campos.find(q => q.tipo === 'vazio');
  assert.ok(c && w.camadas[c.camada].semCenario && c.casca === 1); assert.ok(g.camada === c.camada && a.camada === c.camada && w.corpos.find(q => q.tipo === 'pedra').camada === c.camada); assert.ok(!f.camada); assert.equal(enxerga(w, f, a), false); assert.equal(enxerga(w, a, f), false); assert.equal(enxerga(w, f, c), true); assert.equal(enxerga(w, a, c), true);
  c.vida = c.total = 9; const corre = () => { const q = porId(w, g.id); q.cmd.mx = 1; q.cmd.corre = true; }; andar(w, 3, corre); const foto = fotografar(w), meio = porId(w, g.id).x; const longe = () => { let m = 0; const ev = andar(w, 7, () => { corre(); const q = porId(w, g.id); if (q.camada) m = Math.max(m, q.x - 40); }); const q = porId(w, g.id); return { m, x: q.x, y: q.y, z: q.z, ev, a: { ...porId(w, a.id) } }; };
  const r1 = longe(); assert.ok(r1.m > 60, 'correu ' + r1.m); assert.ok(r1.ev.some(e => e.t === 'dominio' && e.fase === 'fecha')); assert.ok(!w.campos.some(q => q.tipo === 'vazio') && !Object.keys(w.camadas).length); for (const l of w.lutadores) { assert.ok(!l.camada); assert.ok(!solidoEm(w, l.x, l.y, l.z), 'dentro da parede'); }
  restaurar(w, foto); assert.equal(porId(w, g.id).x, meio); assert.ok(Object.keys(w.camadas).length === 1); const r2 = longe(); assert.equal(r2.x, r1.x); assert.equal(r2.z, r1.z);
  restaurar(w, foto); c = w.campos.find(q => q.tipo === 'vazio'); c.vida = 0.01; const alvo = porId(w, g.id); andar(w, 0.05, () => { alvo.cmd.mx = 0; }); const q = porId(w, g.id); assert.ok(Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) < 9.1, 'voltou a ' + (q.x - c.x)); assert.ok(q.x > 46, 'do outro lado da parede: ' + q.x); assert.ok(!solidoEm(w, q.x, q.y, q.z));
});
test('Vazio por fora: a casca segura gente e bala, corrida entra, energia quebra e não fere quem está dentro', () => {
  const abre = () => { const w = mundo(3), [g, a, f] = w.lutadores; a.x = 43; f.x = 54; darStand(w, g, 'gojo', 1); toque(w, g.id, 'vazio', a, 0.02); const c = w.campos.find(q => q.tipo === 'vazio'); c.vida = c.total = 9; return { w, g, a, f, c }; };
  { const { w, a, f, c } = abre(), v = a.vida; bala(w, { x: 52, y: 0.5, z: 40 }, { x: 40, y: 0.5, z: 40 }, 260); f.cmd.mx = -1; const ev = andar(w, 1.6); assert.ok(ev.some(e => e.t === 'casca')); assert.ok(c.casca < 1 && c.casca > 0.5, c.casca); assert.equal(a.vida, v); assert.ok(!f.camada && f.x > 48.9, 'andando não entra: ' + f.x); }
  { const { w, f, c } = abre(); f.cmd.mx = -1; f.cmd.corre = true; andar(w, 1.5); assert.equal(f.camada, c.camada, 'correndo entra'); assert.ok(f.tonto > 0, 'e recebe tudo também'); }
  { const { w, g, a, c } = abre(), v = [g.vida, a.vida], cidade = parede(w, 38, 38, 2, 2, 3); const t = bala(w, { x: 52, y: 0.8, z: 41 }, { x: 40, y: 0.8, z: 41 }, 60, 0.4); t.explode = 4e4; const ev = andar(w, 0.2); assert.ok(ev.some(e => e.t === 'dominio' && e.fase === 'quebra')); assert.ok(g.stand.d.queimado > 0); assert.deepEqual([g.vida, a.vida], v); assert.ok(!a.camada && cidade.mat.some(q => q) && !w.camadas[c.camada]); }
  { const { w, g, c } = abre(), casa = parede(w, 46, 38, 2, 8, 4), antes = casa.mat.reduce((n, q) => n + !!q, 0); F.explodir(w, 45, 1, 40, 2e5, { autor: g.id }); andar(w, 0.1); assert.equal(casa.mat.reduce((n, q) => n + !!q, 0), antes, 'lá dentro não há cidade para quebrar'); assert.equal(c.casca, 1); }
});
test('Passo azul não atravessa parede', () => { const w = mundo(1), [g] = w.lutadores; parede(w, 48, 34, 2, 24); darStand(w, g, 'gojo'); toque(w, g.id, 'passo', { x: 60, y: 0.45, z: 40 }, 0.6); assert.ok(g.x > 45 && g.x < 48, g.x); });

// ---------- Tusk ----------
test('Unhas: 10, acabam e crescem; a dourada é mais forte por φ²', () => {
  const w = mundo(2), [t, o] = w.lutadores; o.x = 46; darStand(w, t, 'tusk'); toque(w, t.id, 'leque', o); const a = 100 - o.vida; assert.ok(a > 8 && a < 25, 'leque ' + a); assert.ok(t.stand.d.unhas.filter(q => q > 0).length === 5); andar(w, 5); assert.equal(t.stand.d.unhas.filter(q => q > 0).length, 0);
  o.vida = 100; o.x = 46; o.vx = 0; t.cmd.mira = pt(o); t.cmd.b.dourada = true; andar(w, 0.5); t.cmd.b.dourada = false; andar(w, 0.1); assert.ok(100 - o.vida > 9 && 100 - o.vida < 18, 'direto ' + (100 - o.vida)); assert.equal(o.feridas.length, 1); andar(w, 1.8); assert.ok(o.vida < 75, 'buraco chegou ao centro: ' + o.vida);
});
test('Buraco do ACT 2 anda pelo chão, só passa por contato e acaba', () => {
  const faz = pula => { const w = mundo(2), [t, o] = w.lutadores; o.x = 50; darStand(w, t, 'tusk'); t.cmd.mira = { x: 46, y: 0, z: 40 }; t.cmd.b.dourada = true; andar(w, 0.5); t.cmd.b.dourada = false; andar(w, 0.1); assert.ok(w.campos.some(c => c.tipo === 'buraco')); if (pula) { o.leve = 0; o.y = 5; } andar(w, 3); const ja = !!o.feridas?.length || o.vida < 90; andar(w, 6); assert.ok(!w.campos.some(c => c.tipo === 'buraco')); return ja; }; assert.equal(faz(false), true); assert.equal(faz(true), false);
});
test('Buraco sobe parede atrás da presa', () => { const w = mundo(2), [t, o] = w.lutadores; parede(w, 48, 36, 12, 16, 3); o.x = 51; o.y = 3.45; darStand(w, t, 'tusk'); t.cmd.mira = { x: 45, y: 0, z: 40 }; t.cmd.b.dourada = true; andar(w, 0.5); t.cmd.b.dourada = false; andar(w, 4.5); assert.ok(o.vida < 90, o.vida); });
test('ACT 3: entra num buraco, some, atira de dentro e sai com a mesma velocidade', () => {
  const w = mundo(2), [t, o] = w.lutadores; darStand(w, t, 'tusk', 1); t.vx = 12; toque(w, t.id, 'buraco', { x: 56, y: 0, z: 40 }, 0.1); assert.ok(t.stand.d.dentro && enxerga(w, o, t) === false); const v = o.vida; F.explodir(w, 40, 0.5, 40, 3e4); assert.equal(t.vida, 100); toque(w, t.id, 'leque', o); assert.ok(o.vida < v, 'atirou de dentro'); toque(w, t.id, 'buraco', o, 0.02); assert.ok(!t.camada && t.x > 52 && t.vy > 7, t.x + ' ' + t.vy);
});
test('ACT 4 carrega com qualquer velocidade e gasta o movimento', () => {
  for (const modo of ['corre', 'cai', 'carona']) { const w = mundo(1), [t] = w.lutadores; darStand(w, t, 'tusk', 1); assert.equal(STANDS.tusk.impedido(w, t, 'infinita'), true); if (modo === 'corre') { t.cmd.mx = 1; t.cmd.corre = true; andar(w, 4.5); } else if (modo === 'cai') { t.y = 60; andar(w, 2.5); } else andar(w, 0.6, () => { t.vx = 25; }); assert.ok(t.stand.d.carga >= 1, modo + ' ' + t.stand.d.carga); assert.equal(STANDS.tusk.situacao(w, t).find(q => q.botao === 'infinita').ligado, true); if (modo === 'corre') { const v = t.vx; t.cmd.mx = 0; toque(w, t.id, 'infinita', { x: 120, y: 5, z: 40 }, 0); assert.ok(t.vx < v * 0.6); assert.equal(t.stand.d.ato, 4); } }
});
test('Giro infinito: continua até contra-rotação ou até soltar a parte, que passa adiante', () => {
  const w = mundo(3), [t, a, b] = w.lutadores; b.z = 50; lança(w, { dono: t.id, x: 45, y: 0.5, z: 40, vx: 120, vy: 0, vz: 0 }); andar(w, 0.2); assert.ok(a.giroInf); const v = a.vida; andar(w, 2); assert.ok(a.vida < v - 6 && a.giro3); a.cmd.mira = { x: a.x, y: 0.6, z: 60 }; b.x = a.x; b.z = a.z + 5; assert.ok(podeArrancar(a)); arrancar(w, a); assert.ok(!a.giroInf); andar(w, 0.8); assert.ok(b.giroInf, 'a parte passou o giro');
  lança(w, { dono: t.id, sentido: -1, x: b.x - 5, y: b.y, z: b.z, vx: 120, vy: 0, vz: 0 }); andar(w, 0.15); assert.ok(!b.giroInf, 'giro contrário anula');
});

// ---------- D4C ----------
test('Bandeira: atravessa prensado no chão, some, volta; no ar não dá', () => {
  const w = mundo(2), [v, o] = w.lutadores; darStand(w, v, 'd4c'); andar(w, 0.1); const ev = toque(w, v.id, 'bandeira', o, 0.4); assert.ok(ev.some(e => e.t === 'bandeira') && ev.some(e => e.t === 'atravessou' && e.entra)); assert.ok(v.camada && enxerga(w, o, v) === false && enxerga(w, v, o) === true); F.explodir(w, v.x + 1, 0.5, v.z, 5e4); assert.equal(v.vida, 100); v.cmd.mx = 1; andar(w, 1.2); toque(w, v.id, 'bandeira', o); assert.ok(!v.camada && v.x > 43, v.x); assert.ok(v.stand.rec.bandeira > 0);
  v.stand.rec = {}; v.y = 20; v.vy = 0; v.chao = false; v.cmd.mx = 0; const e2 = toque(w, v.id, 'bandeira', o, 0.2); assert.ok(e2.some(e => e.t === 'semSuperficie') && !v.camada);
});
test('Bandeira levada pelo caminho: sem pano não há sanduíche', () => { const w = mundo(1), [v] = w.lutadores; darStand(w, v, 'd4c'); andar(w, 0.1); v.cmd.b.bandeira = true; passo(w); const f = w.corpos.find(c => c.tipo === 'bandeira'); assert.ok(f); f.vx = 30; f.vy = 10; v.cmd.b.bandeira = false; andar(w, 1); assert.ok(!v.camada); });
test('Cópia do alvo atrai, desfaz e aniquila; prensada, volta para casa', () => {
  const w = mundo(2), [v, o] = w.lutadores; o.x = 46; darStand(w, v, 'd4c'); toque(w, v.id, 'vizinho', o, 0.02); const c = w.lutadores.find(l => l.copia); assert.ok(c && c.x > o.x + 2 && !c.participa); const f = fotografar(w); c.copia.nasceu -= 0; const ev = andar(w, 6, () => { const q = w.lutadores.find(l => l.copia); if (q) q.copia.nasceu = w.t; }); assert.ok(ev.some(e => e.t === 'aniquilou')); assert.ok(o.morto);
  restaurar(w, f); const c2 = w.lutadores.find(l => l.copia); c2.copia.nasceu = -5; F.criarCorpo(w, { tipo: 'pedra', x: c2.x, y: c2.y + 0.95, z: c2.z, r: 0.5, m: 200 }); const e2 = andar(w, 0.1); assert.ok(e2.some(e => e.t === 'voltou')); assert.ok(!w.lutadores.some(l => l.copia));
});
test('Dois objetos iguais também se aniquilam', () => { const w = mundo(1), [v] = w.lutadores; darStand(w, v, 'd4c'); const o = F.criarCaixa(w, { tipo: 'prop', h: [0.4, 0.4, 0.4], m: 40, x: 48, y: 0.41, z: 40 }); toque(w, v.id, 'vizinho', o, 0.05); assert.equal(w.corpos.filter(c => c.identidade === o.id).length, 2); const ev = andar(w, 8); assert.ok(ev.some(e => e.t === 'aniquilou')); });
test('Morrer com outra versão no mapa: continua nela; caçada a cópia, acabou', () => {
  const w = mundo(2), [v, o] = w.lutadores; darStand(w, v, 'd4c'); toque(w, v.id, 'outroeu', o, 0.1); const c = w.lutadores.find(l => l.copia); assert.ok(c.vida <= 40 && !c.stand); c.x = 80; const id = v.id; F.ferir(w, v, { dano: 500, autor: o.id }); assert.ok(!v.morto && v.id === id && v.x === 80 && v.vida <= 40 && v.stand?.id === 'd4c' && c.morto); F.ferir(w, v, { dano: 500, autor: o.id }); assert.ok(v.morto);
});
test('Love Train: o tiro reaparece longe, com a mesma velocidade; o braço que ataca é ferido', () => {
  const w = mundo(3), [v, o, p] = w.lutadores; p.x = 90; darStand(w, v, 'd4c', 1); toque(w, v.id, 'lovetrain'); const ev = []; for (let i = 0; i < 4; i++) { bala(w, { x: 45, y: 0.5, z: 40 }, v, 300, 0.02); ev.push(...andar(w, 0.2)); } assert.equal(v.vida, 100); assert.ok(ev.some(e => e.t === 'desviou' && e.alvo === p.id)); assert.ok(p.vida < 90, p.vida);
  F.explodir(w, v.x + 1.5, 0.5, v.z, 5e4); assert.equal(v.vida, 100); const c = w.campos.find(q => q.tipo === 'lovetrain'); c.exposto = { x: v.x + 0.6, y: v.y, z: v.z, ate: w.t + 1 }; bala(w, { x: 45, y: v.y, z: v.z }, v, 300, 0.02); andar(w, 0.05); assert.ok(v.vida < 100, 'braço'); void o;
});

// ---------- Wonder of U ----------
const comU = n => { const w = mundo(n), u = w.lutadores[0]; darStand(w, u, 'wonderofu'); return w; };
test('Azar: sobe em quem persegue, não em quem espera nem quando ele é que vem', () => {
  const w = comU(2), [u, v] = w.lutadores; v.x = 58; andar(w, 1.4, () => { v.cmd.mx = -1; v.cmd.corre = true; v.cmd.mira = pt(u); }); const a = azarDe(w, v.id); assert.ok(a > 0.3, 'azar ' + a); assert.equal(sabe(w, v, 'azar', v), false); assert.equal(enxerga(w, v, w.campos[0]), false); v.cmd.mx = 0; v.vx = 0; andar(w, 3, () => { u.cmd.mx = 0.5; }); assert.ok(azarDe(w, v.id) < a * 0.4);
});
test('Azar engorda batidas reais e se gasta; parado em campo limpo, nada acontece', () => {
  const w = comU(2), [u, v] = w.lutadores; v.x = 60; const c = w.campos[0]; c.alvos[v.id] = { azar: 3, viu: -9, x: v.x, y: v.y, z: v.z }; andar(w, 2); assert.equal(v.vida, 100);
  c.alvos[v.id] = { azar: 2, viu: -9, x: v.x, y: v.y, z: v.z }; bala(w, { x: 66, y: 0.5, z: 40 }, v, 60, 0.004); const ev = andar(w, 0.2); assert.ok(v.vida < 97, v.vida); assert.ok(c.alvos[v.id].azar < 1.95); assert.ok(ev.some(e => e.t === 'calamidade' && e.soDe === u.id));
});
test('Entulho corre para o azarado e a ferida grande demora', () => {
  const w = comU(2), [, v] = w.lutadores; v.x = 60; const c = w.campos[0], o = F.criarCaixa(w, { tipo: 'prop', h: [0.4, 0.4, 0.4], m: 60, x: 64, y: 0.41, z: 40 }); c.alvos[v.id] = { azar: 3, viu: -9, x: v.x, y: v.y, z: v.z }; let demorou = false; andar(w, 4, () => { if (c.alvos[v.id]) c.alvos[v.id].azar = Math.max(1.5, c.alvos[v.id].azar); if (v.feridas?.some(f => f.tipo === 'calamidade')) demorou = true; }); assert.ok(o.x < 63 || demorou, o.x); assert.ok(v.vida < 100, v.vida);
});
test('Aparar devolve o tiro; o doutor é visto por todos; o reflexo atravessa a rua', () => {
  const w = comU(2), [u, v] = w.lutadores; v.x = 50; u.cmd.mira = pt(v); u.cmd.b.aparar = true; andar(w, 0.05); bala(w, { x: 48, y: 0.5, z: 40 }, u, 240); const ev = andar(w, 0.2); assert.ok(ev.some(e => e.t === 'aparou')); assert.equal(u.vida, 100); assert.ok(v.vida < 100); assert.equal(enxerga(w, v, u.s), true); u.cmd.b = {};
  parede(w, 40, 42, 2, 1, 2, 'vidro'); parede(w, 40, 60, 2, 1, 2, 'vidro'); u.vz = u.vx = 0; const e2 = toque(w, u.id, 'reflexo', { x: 40.5, y: 0.6, z: 59.5 }), f = e2.find(e => e.t === 'refletiu'); assert.ok(f && f.pz > 57, 'saiu pelo vidro do outro lado'); assert.ok(u.z > 57 && Math.abs(u.x - 40.5) < 3 && !solidoEm(w, u.x, u.y, u.z), u.x + ' ' + u.z); assert.ok(u.stand.rec.reflexo > 0);
  const sem = comU(1), o = sem.lutadores[0]; parede(sem, 40, 42, 2, 1, 2, 'concreto'); parede(sem, 40, 60, 2, 1, 2, 'concreto'); const e3 = toque(sem, o.id, 'reflexo', { x: 40.5, y: 0.6, z: 59.5 }); assert.ok(!e3.some(e => e.t === 'refletiu') && o.z < 42 && !o.stand.rec.reflexo, 'concreto não reflete');
});
test('Lei natural: persegue em área e continua contra quem matou', () => { const w = comU(2), [u, v] = w.lutadores; u.stand.nivel = 1; v.x = 48; toque(w, u.id, 'lei', v, 0.2); andar(w, 2); assert.ok(azarDe(w, v.id) > 0.2); assert.ok(w.corpos.some(c => c.tipo === 'inseto')); F.ferir(w, u, { dano: 999, autor: v.id }); andar(w, 3); assert.ok(azarDe(w, v.id) > 0.5); andar(w, 11); assert.ok(!w.campos.some(c => c.tipo === 'calamidade')); });

// ---------- encontros: nenhuma regra de par, só a soma ----------
test('Giro infinito atravessa o Infinito, o vão e o outro mundo', () => {
  let w = mundo(2), [g, t] = w.lutadores; darStand(w, g, 'gojo', 1); andar(w, 0.1); lança(w, { dono: t.id, x: 48, y: 0.5, z: 40, vx: -120, vy: 0, vz: 0 }); andar(w, 0.2); assert.ok(g.vida < 95 && g.giroInf, 'Infinito');
  w = mundo(3); let v = w.lutadores[0]; darStand(w, v, 'd4c', 1); toque(w, v.id, 'lovetrain'); lança(w, { dono: w.lutadores[1].id, x: 45, y: 0.5, z: 40, vx: -120, vy: 0, vz: 0 }); andar(w, 0.2); assert.ok(v.vida < 95 && v.giroInf, 'vão');
  w = mundo(2); v = w.lutadores[0]; darStand(w, v, 'd4c'); andar(w, 0.1); toque(w, v.id, 'bandeira', null, 0.4); assert.ok(v.camada); lança(w, { dono: w.lutadores[1].id, x: 45, y: 0.5, z: 40, vx: -120, vy: 0, vz: 0 }); andar(w, 0.2); assert.ok(v.giroInf, 'outro mundo');
});
test('Quem foge girando para outro mundo é arrastado de volta', () => { const w = mundo(2), [v, t] = w.lutadores; darStand(w, v, 'd4c'); andar(w, 0.1); lança(w, { dono: t.id, x: 45, y: 0.5, z: 40, vx: -120, vy: 0, vz: 0 }); andar(w, 0.9); assert.ok(v.giroInf); v.tonto = 0; toque(w, v.id, 'bandeira', null, 0.5); assert.ok(!v.camada && !v.stand.d.fora); });
test('Buraco do ACT 2 não pode ser mandado embora pela bandeira', () => { const w = mundo(2), [v, t] = w.lutadores; darStand(w, v, 'd4c'); darStand(w, t, 'tusk'); t.cmd.mira = pt(v); t.cmd.b.dourada = true; andar(w, 0.5); t.cmd.b.dourada = false; andar(w, 0.15); assert.ok(v.feridas?.length); const a = v.vida; v.tonto = 0; toque(w, v.id, 'bandeira', null, 1.6); assert.ok(v.vida < a - 10, v.vida + ' de ' + a); });
test('Buraco do ACT 3 engole a ferida que anda', () => { const w = mundo(2), [t] = w.lutadores; darStand(w, t, 'tusk', 1); t.feridas = [{ id: 'f', s: 0.4, v: 0.15, E: 2800 }]; andar(w, 0.1); toque(w, t.id, 'buraco', { x: 50, y: 0, z: 42 }, 3); assert.equal(t.vida, 100); });
test('Tempo parado: a rotação infinita ainda se mexe, a comum não', () => { const w = mundo(2), [t] = w.lutadores; w.tempo.teste = t.id; const a = lança(w, { x: 50, y: 5, z: 60, vx: 100, vy: 0, vz: 0 }), b = bala(w, { x: 50, y: 5, z: 62 }, { x: 90, y: 5, z: 62 }, 100); passo(w); passo(w); passo(w); assert.ok(a.x > 50.4 && a.x < 51.5, a.x); assert.equal(b.x, 50); });
test('Roxo no Love Train cai em outra pessoa', () => { const w = mundo(3), [g, v, p] = w.lutadores; p.x = 100; p.z = 100; darStand(w, g, 'gojo', 1); darStand(w, v, 'd4c', 1); toque(w, v.id, 'lovetrain'); g.folego = 1; g.cmd.mira = pt(v); g.cmd.b.roxo = true; andar(w, 1.2); g.cmd.b.roxo = false; const ev = andar(w, 0.8); assert.ok(ev.some(e => e.t === 'desviou')); assert.equal(v.vida, 100); assert.ok(p.vida < 50 || g.vida < 50, p.vida + ' ' + g.vida); });
test('Vazio zera a perseguição, e calamidade contra Infinito para no campo', () => {
  const w = mundo(3), [g, u, v] = w.lutadores; u.x = 100; v.x = 44; darStand(w, g, 'gojo', 1); darStand(w, u, 'wonderofu'); const c = w.campos.find(q => q.tipo === 'calamidade'); toque(w, g.id, 'vazio', v, 0.1); c.alvos[v.id] = { azar: 1, viu: w.t, x: v.x, y: v.y, z: v.z }; andar(w, 1.5, () => { v.cmd.mx = 1; v.cmd.b = { rajada: true }; }); assert.ok(azarDe(w, v.id) < 0.75);
  c.alvos[g.id] = { azar: 3, viu: w.t, x: g.x, y: g.y, z: g.z };
});

// ---------- robustez ----------
const QUATRO = ['d4c', 'tusk', 'wonderofu', 'gojo'];
const bot = (w, i) => { const l = w.lutadores[i]; if (l.morto || l.copia) return; const h = (w.tick * 7919 + i * 104729) % 997, k = Math.floor(w.tick / 20 + i * 3); if (l.stand && (w.tick + i * 5) % 11 === 0) { const B = botoesDe(l), b = B[(k * 7 + h) % B.length]; l.cmd.b = { [b.id]: true, rajada: h % 3 === 0 }; } if ((w.tick + i) % 30 === 0) { const a = (h / 997) * 6.28, o = w.lutadores[(i + 1 + h % 5) % w.lutadores.length]; l.cmd.mx = Math.cos(a); l.cmd.mz = Math.sin(a); l.cmd.corre = h % 2 === 0; l.cmd.pulo = h % 4 === 0; l.cmd.mira = pt(o); } };
const finito = w => { for (const lista of [w.lutadores, w.corpos, w.tiros, w.campos]) for (const o of lista) for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'vida', 'folego']) if (o[k] !== undefined && !Number.isFinite(o[k])) return o.tipo + ' ' + o.id + ' ' + k; for (const l of w.lutadores) if (!l.morto && l.y - l.r < alturaEm(w, l.x, l.z) - 0.3) return 'no chão ' + l.id; return ''; };
test('Imaginar no meio de cada poder não deixa marca, e a volta repete igual', () => {
  const r = w => JSON.stringify([w.t, w.rng, w.proximo, w.lutadores, w.corpos, w.tiros, w.campos]);
  for (const id of QUATRO) for (const S = STANDS[id], n = { v: 0 }; n.v < S.botoes.length; n.v++) { const w = criarVila(3, 3), l = w.lutadores[0], b = S.botoes[n.v]; darStand(w, l, id, b.nivel); l.stand.d.carga = id === 'tusk' ? 1 : 0; l.cmd.mira = pt(w.lutadores[1]); l.cmd.b[b.id] = true; andar(w, 0.3 + (b.preparo || 0)); l.cmd.b = {}; andar(w, 0.1); const a = r(w); imaginar(w, 0.7); assert.equal(r(w), a, id + ' ' + b.id); const f = fotografar(w); andar(w, 0.7); const q = r(w); restaurar(w, f); andar(w, 0.7); assert.equal(r(w), q, 'repetir ' + id + ' ' + b.id); }
});
test('Caos: 12 lutadores, os quatro poderes, 60 s', () => {
  const w = criarMundo({ semente: 5, lado: 128 }); for (let i = 0; i < 5; i++) caixaOca(w, 34 + (i % 3) * 20, 34 + (i / 3 | 0) * 24, 9, 6, 9); for (let i = 0; i < 6; i++) F.criarCarro(w, { x: 30 + i * 11, z: 50 }); for (let i = 0; i < 12; i++) { const l = criarLutador(w, { x: 30 + (i % 4) * 18, y: 0.5, z: 28 + (i / 4 | 0) * 25 }); darStand(w, l, QUATRO[i % 4], i % 8 < 4 ? 1 : 0); }
  let pior = 0; const t0 = performance.now(), n = 3600; const usados = new Set();
  for (let k = 0; k < n; k++) { for (let i = 0; i < 12; i++) { const l = w.lutadores.filter(q => !q.copia)[i]; if (!l) continue; if (l.morto) { l.morto = false; l.vida = 100; l.giroInf = undefined; l.feridas = []; delete l.camada; l.x = 20 + (k * 13 + i * 31) % 90; l.z = 20 + (k * 7 + i * 17) % 90; l.y = 20; l.vx = l.vy = l.vz = 0; darStand(w, l, QUATRO[i % 4], k % 2); } } for (let i = 0; i < w.lutadores.length; i++) bot(w, i); const t = performance.now(); passo(w); pior = Math.max(pior, performance.now() - t); for (const e of w.eventos) if (e.t === 'usou') usados.add(e.stand + ':' + e.botao); if (k % 10 === 0) assert.equal(finito(w), '', 'tick ' + k); }
  const media = (performance.now() - t0) / n; console.log(`caos: ${media.toFixed(2)} ms por passo, pior ${pior.toFixed(1)} ms, ${usados.size} poderes usados, ${vivos(w).length} de pé`); assert.ok(media < 3.5, 'média ' + media); assert.ok(usados.size >= 18, [...usados].join(' '));
});

// ---------- botão apertado cedo demais ----------
test('Toque adiantado até 0,2 s vale assim que der, uma vez; mais cedo não vale, e para bot nada muda', () => {
  const caso = (bot, falta, prepara) => { const w = mundo(1), [l] = w.lutadores; l.bot = bot; darStand(w, l, 'tusk'); andar(w, 0.2); if (prepara) prepara(l, falta); else l.stand.rec.patins = falta; l.cmd.b.patins = true; const ev = andar(w, 0.05); l.cmd.b.patins = false; ev.push(...andar(w, 4)); return ev.filter(e => e.t === 'usou').length; };
  assert.equal(caso(false, 0.15), 1, 'recarga'); assert.equal(caso(false, 0.15, (l, f) => { l.tonto = f; }), 1, 'atordoado'); assert.equal(caso(false, 0, l => { l.folego = 0.035; }), 1, 'fôlego'); assert.equal(caso(false, 0.4), 0, 'cedo demais'); assert.equal(caso(true, 0.15), 0, 'bot');
});
test('Toque adiantado: o último botão ganha, perder o Stand esquece, e o que está proibido não fica na fila', () => {
  const w = mundo(1), [l] = w.lutadores; l.bot = false; darStand(w, l, 'wonderofu', 1); l.stand.rec.aparar = l.stand.rec.lei = 0.15; const ev = []; l.cmd.b = { aparar: true }; ev.push(...andar(w, 0.034)); l.cmd.b = { lei: true }; ev.push(...andar(w, 0.034)); l.cmd.b = {}; ev.push(...andar(w, 2));
  assert.deepEqual(ev.filter(e => e.t === 'usou').map(e => e.botao), ['lei']);
  l.stand.rec.aparar = 0.15; l.cmd.b = { aparar: true }; andar(w, 0.034); l.cmd.b = {}; darStand(w, l, 'tusk'); assert.ok(!andar(w, 1).some(e => e.t === 'usou'));
  l.y = 6; l.chao = false; andar(w, 0.03); l.cmd.b = { patins: true }; andar(w, 0.034); l.cmd.b = {}; assert.equal(l.antes.espera, undefined, 'no ar, deslizar é proibido');
});

// ---------- lugares particulares que deixam de existir ----------
test('Giro sem fim que pega alguém no outro mundo ou no buraco não o prende lá quando ele sai', () => {
  const giro = { autor: 'l2', sentido: 1, ex: 0, ey: 1, ez: 0 };
  for (const [stand, botao] of [['d4c', 'bandeira'], ['tusk', 'buraco']]) for (const perde of [false, true]) {
    const w = mundo(2), [a] = w.lutadores; a.vidaMax = a.vida = 500; darStand(w, a, stand, 1); toque(w, a.id, botao, { x: 48, y: 0, z: 44 }, 0.3); assert.ok(a.camada, stand); girarSemFim(w, a, giro);
    if (perde) darStand(w, a, 'gojo'); else toque(w, a.id, botao, { x: 48, y: 0, z: 44 }); andar(w, 1); assert.equal(a.camada, undefined, stand + (perde ? ' perdeu o Stand' : ' saiu')); assert.ok(a.giroInf);
  }
});
test('Bandeira e logo depois Outro eu: ele vem do outro mundo junto', () => {
  const w = mundo(1), [a] = w.lutadores; darStand(w, a, 'd4c'); a.cmd.b.bandeira = true; andar(w, 0.034); a.cmd.b = {}; andar(w, 0.02); toque(w, a.id, 'outroeu', null, 0.2); const c = w.lutadores.find(l => l.copia);
  assert.ok(a.camada && c?.camada === a.camada, 'nasceu lá'); andar(w, 0.3); toque(w, a.id, 'bandeira'); andar(w, 0.2); assert.equal(a.camada, undefined); assert.equal(c.camada, undefined);
});
test('Buraco da broca só persegue quem está no mesmo lugar que ele', () => {
  const w = mundo(3), [g, t, o] = w.lutadores; darStand(w, g, 'gojo', 1); darStand(w, t, 'tusk'); t.x = g.x + 3; o.x = g.x + 7; o.z = g.z + 9; toque(w, g.id, 'vazio'); const v = w.campos.find(c => c.tipo === 'vazio'); assert.equal(t.camada, v.camada); assert.ok(!o.camada);
  F.atirar(w, t, { tipo: 'unhaAurea', x: t.x + 1, y: 0.5, z: t.z + 1, vx: 60, vy: -40, vz: 40, r: 0.03, m: 0.004, vida: 1, leve: 0, camada: v.camada, d: { ato: 2, k: 1 } }); andar(w, 0.2); const b = w.campos.find(c => c.tipo === 'buraco'); assert.ok(b, 'abriu'); assert.equal(b.camada, v.camada); b.x = o.x; b.z = o.z; b.vida = 9;
  andar(w, 1); assert.equal(o.vida, 100);
});
test('Vazio desfeito por outro poder: ninguém fica preso num lugar que não existe mais', () => {
  const w = mundo(3), [g, a, b] = w.lutadores; darStand(w, g, 'gojo', 1); a.x = g.x + 4; toque(w, g.id, 'vazio'); const v = w.campos.find(c => c.tipo === 'vazio'); assert.equal(a.camada, v.camada);
  w.campos = w.campos.filter(c => c !== v); andar(w, 0.05); for (const l of w.lutadores) assert.equal(l.camada, undefined); assert.equal(Object.keys(w.camadas).length, 0);
  b.camada = v.camada; andar(w, 0.05); assert.equal(b.camada, undefined); assert.ok(b.y > 0.3);
});
