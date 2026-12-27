// Os seis Stands do tempo. Nenhum resultado aqui é um caso especial no código: tudo sai da soma das leis.
import test from 'node:test'; import assert from 'node:assert';
import { criarVila } from '../src/sim/vila.js'; import { passo, imaginar, porId, fotografar, voltarPara, restaurar, fotoDe, fato } from '../src/sim/mundo.js'; import { consciente, enxerga, podeTocar, distReal, sabe } from '../src/sim/leis.js'; import { sorteio, dist, limitar } from '../src/sim/base.js';
import { alturaEm, solidoEm } from '../src/sim/voxel.js'; import * as F from '../src/sim/fisica.js';
import { darStand, melhorar, botoesDe, STANDS, moduloDe } from '../src/stands/comum.js';
import '../src/stands/kingcrimson.js'; import '../src/stands/theworld.js'; import '../src/stands/mandom.js'; import { lua } from '../src/stands/madeinheaven.js'; import '../src/stands/goldexperience.js'; import '../src/stands/killerqueen.js';

const SEIS = ['kingcrimson', 'theworld', 'mandom', 'madeinheaven', 'goldexperience', 'killerqueen'];
// Rua aberta: lutadores em linha, olhando um para o outro
function arena(stands, sep = 2.2, semente = 3) { const w = criarVila(semente, 0); const L = stands.map((s, i) => novo(w, s, 20 + i * sep, 20)); return { w, L }; }
function novo(w, s, x, z) { const id = 'l' + (900 + w.lutadores.length), [nome, n = 0] = s ? s.split(':') : [null]; w.lutadores.push({ id, tipo: 'lutador', nome: id, bot: true, visual: {}, x, y: 0.45, z, vx: 0, vy: 0, vz: 0, r: 0.45, m: 60, chao: true, ritmo: 1, vida: 100, vidaMax: 100, morto: false, mortoEm: 0, abates: 0, tonto: 0, folego: 1, olhar: 0, mira: 0, cmd: { mx: 0, mz: 0, pulo: false, corre: false, b: {}, mira: null }, antes: {}, stand: null, s: null, ia: { memoria: [] } }); const l = w.lutadores.at(-1); if (nome) darStand(w, l, nome, +n); return id; }
const L = (w, id) => w.lutadores.find(l => l.id === id);
const andar = (w, s, f) => { for (let i = 0, n = Math.round(s * 60); i < n; i++) { f?.(w, i); passo(w); } };
const mirar = (w, a, b) => { const l = L(w, a), o = typeof b === 'string' ? L(w, b) : b; l.cmd.mira = { x: o.x, y: o.y, z: o.z }; l.olhar = Math.atan2(o.x - l.x, o.z - l.z); };
const apertar = (w, id, b, v = true) => { L(w, id).cmd.b[b] = v; };
const tocar = (w, id, b, alvo) => { if (alvo) mirar(w, id, alvo); apertar(w, id, b, true); passo(w); apertar(w, id, b, false); passo(w); };
const ver = (w, s, f) => { const r = []; andar(w, s, (q, i) => { f?.(q, i); r.push(...q.eventos); }); r.push(...w.eventos); return r; };

test('The World: para tudo, guarda o golpe e solta de uma vez', () => {
  const { w, L: [d, a, longe] } = arena(['theworld', null, null], 2); L(w, longe).x = 100; L(w, longe).vx = 3; tocar(w, d, 'parar'); andar(w, 0.9); assert.ok(L(w, d).livreNoTempo > 4.5); assert.ok(!consciente(w, L(w, a))); assert.equal(L(w, longe).ritmo, 0);
  const x = L(w, longe).x; tocar(w, d, 'golpe', a); andar(w, 0.6); assert.equal(L(w, a).vida, 100); assert.ok(L(w, a).guardado?.length); assert.ok(L(w, a).vx > 3); const xa = L(w, a).x; andar(w, 1); assert.equal(L(w, a).x, xa); assert.equal(L(w, longe).x, x);
  andar(w, 4.5); assert.ok(consciente(w, L(w, a))); assert.ok(L(w, a).vida < 80); assert.ok(L(w, a).x > xa + 1);
});
test('The World: facas param no ar perto de 6 m e completam o voo quando o tempo volta', () => {
  const { w, L: [d, a] } = arena(['theworld', null], 9); tocar(w, d, 'parar'); andar(w, 0.9); tocar(w, d, 'facas', a); andar(w, 1.5); const f = w.tiros.filter(t => t.tipo === 'faca'); assert.equal(f.length, 6); for (const t of f) assert.ok(t.x > 23.5 && t.x < 28.4, 'faca em ' + t.x); const x = f[0].x; andar(w, 0.5); assert.equal(f[0].x, x); assert.equal(L(w, a).vida, 100); andar(w, 4); assert.ok(L(w, a).vida < 95);
});
test('The World: preparo é interrompido por pancada; o segundo entra com a própria cota e passa do fim do primeiro', () => {
  let { w, L: [d] } = arena(['theworld'], 9); tocar(w, d, 'parar'); andar(w, 0.2); L(w, d).tonto = 0.5; andar(w, 1); assert.ok(!w.tempo.parado || !Object.keys(w.tempo.parado).length);
  let e; ({ w, L: [d, e] } = arena(['theworld', 'theworld'], 9)); tocar(w, d, 'parar'); andar(w, 3); assert.equal(L(w, e).ritmo, 0); assert.ok(consciente(w, L(w, e))); tocar(w, e, 'parar', d); assert.ok(L(w, e).livreNoTempo > 4.5); L(w, e).cmd.mx = 1; const x = L(w, e).x; andar(w, 0.5); assert.ok(L(w, e).x > x + 0.5); L(w, e).cmd.mx = 0; andar(w, 2.8); assert.equal(L(w, d).ritmo, 0, 'o primeiro agora está parado'); assert.equal(L(w, e).ritmo, 1); andar(w, 3); assert.equal(L(w, d).ritmo, 1);
});
test('The World nível 1: rolo compressor esmaga pelo peso; carregar e lançar', () => {
  const { w, L: [d, a] } = arena(['theworld:1', null], 9); tocar(w, d, 'rolo', a); const c = w.corpos.find(q => q.tipo === 'rolo'); assert.equal(c.m, 8000); andar(w, 3); assert.ok(L(w, a).vida < 60, 'vida ' + L(w, a).vida);
  const b = F.criarCaixa(w, { tipo: 'prop', x: L(w, d).x, y: 0.5, z: L(w, d).z + 1.6, m: 200, h: [0.4, 0.4, 0.4] }); tocar(w, d, 'carregar', b); andar(w, 0.7); assert.ok(b.y > 1.2 && b.seguradoPor === d); tocar(w, d, 'carregar', { x: 40, y: 1, z: 40 }); assert.ok(!b.seguradoPor && b.vz > 5);
});
test('King Crimson: tempo apagado atravessa tudo, ninguém vive, e o corte vem na volta', () => {
  const { w, L: [k, a, t] } = arena(['kingcrimson', null, null], 2.4); const A = L(w, a); A.cmd.mx = -1; A.cmd.b.rajada = true; mirar(w, a, k); passo(w); tocar(w, k, 'apagar'); assert.ok(L(w, k).foraDoTempo); assert.ok(!consciente(w, A)); assert.ok(consciente(w, L(w, k)));
  A.cmd.mx = 0; A.cmd.b = {}; // o que a pessoa decide agora não vale: ela segue a intenção já comprometida
  F.atirar(w, L(w, t), { tipo: 'bala', x: 23.8, y: 0.5, z: 22, vx: 0, vy: 0, vz: 0, m: 0.0165 }); w.tiros.pop();
  L(w, k).z = 21.5; L(w, k).x = 20; F.atirar(w, null, { tipo: 'bala', x: 14, y: 0.5, z: 21.5, vx: 280, vz: 0, m: 0.0165 }); const x0 = A.x; andar(w, 0.4); assert.equal(L(w, k).vida, 100); assert.ok(L(w, a).x < x0 - 0.3); tocar(w, k, 'golpe', a); andar(w, 0.4); assert.ok(L(w, k).stand.d.armado); assert.equal(L(w, a).vida, 100);
  L(w, k).x = L(w, a).x - 1.4; L(w, k).z = L(w, a).z; mirar(w, k, a); andar(w, 0.3, q => mirar(q, k, a)); tocar(w, k, 'apagar'); andar(w, 0.4, q => mirar(q, k, a)); assert.ok(!L(w, k).foraDoTempo); assert.ok(L(w, a).vida < 75, 'vida ' + L(w, a).vida); assert.ok(L(w, k).stand.rec.apagar > 3);
});
test('King Crimson: a bala que passa por ele acerta quem está atrás; o sangue é a exceção e cega depois', () => {
  const { w, L: [t, k, a] } = arena([null, 'kingcrimson', null], 3); tocar(w, k, 'apagar'); F.atirar(w, L(w, t), { tipo: 'bala', x: 20.6, y: 0.5, z: 20, vx: 280, m: 0.0165, dano: 40 }); andar(w, 0.2); assert.equal(L(w, k).vida, 100); assert.ok(L(w, a).vida < 100);
  tocar(w, k, 'sangue', a); andar(w, 0.5); assert.ok(L(w, a).cego > 1, 'cego ' + L(w, a).cego); tocar(w, k, 'apagar'); andar(w, 0.4); assert.ok(L(w, a).cego > 0); assert.equal(enxerga(w, L(w, a), L(w, k)), false);
});
test('Epitaph: só a dona vê, a imagem se cumpre, e apagar aquele instante escapa', () => {
  const cena = () => { const { w, L: [k, a] } = arena(['kingcrimson', null], 14); L(w, k).bot = false; F.criarCaixa(w, { tipo: 'prop', x: 20, y: 18, z: 20, m: 400, h: [0.6, 0.6, 0.6], quica: 0 }); tocar(w, k, 'epitaph'); return { w, k, a }; };
  let { w, k, a } = cena(); andar(w, 0.7); const c = w.campos.find(q => q.tipo === 'epitaph'); assert.ok(c.imagens.length, 'viu algo'); assert.ok(c.imagens[0].t > w.t); assert.equal(enxerga(w, L(w, a), c), false); assert.equal(enxerga(w, L(w, k), c), true); assert.ok(w.tempo.destino.some(f => f.quem === k)); const f = c.imagens[0];
  andar(w, f.t - w.t - 0.5); L(w, k).x += 3; const x0 = L(w, k).x; andar(w, 0.45); assert.ok(Math.abs(L(w, k).x - x0) < 0.02, 'nada puxa quem previu'); andar(w, 1); assert.ok(L(w, k).vida < 100 && L(w, k).vida > 75, 'saiu do lugar: a previsão se cumpre mais fraca, vida ' + L(w, k).vida);
  ({ w, k, a } = cena()); andar(w, 0.7); const g = w.campos.find(q => q.tipo === 'epitaph').imagens[0]; andar(w, g.t - w.t - 0.35); tocar(w, k, 'apagar'); andar(w, 1.1); assert.equal(L(w, k).vida, 100);
});
test('Mandom: seis segundos exatos, todos lembram, os mortos voltam', () => {
  const { w, L: [m, a, b] } = arena(['mandom', null, null], 5); andar(w, 7); const t0 = w.t; L(w, a).x += 3; andar(w, 1); F.morrer(w, L(w, b)); L(w, a).ia.memoria.push('vi'); solidoEm(w, 72.2, 0.7, 60.2); F.explodir(w, 72, 1, 59, 6e5); assert.ok(!solidoEm(w, 72.2, 0.7, 60.2)); andar(w, 3.9); const tv = w.t; tocar(w, m, 'voltar'); let volta = null; andar(w, 1.2, q => { volta ??= q.eventos.find(e => e.t === 'voltouTempo'); }); assert.ok(volta); assert.ok(Math.abs(volta.de - volta.ate - 6) < 0.11); assert.ok(w.t > tv, 'o relógio não volta'); void t0;
  assert.ok(!L(w, b).morto); assert.deepEqual(L(w, a).ia.memoria, ['vi']); assert.ok(solidoEm(w, 72.2, 0.7, 60.2)); assert.ok(L(w, m).stand.rec.voltar > 7.5); assert.ok(consciente(w, L(w, a)));
});
test('Mandom: revólver fere, esvazia e recarrega; pancada no pulso gira o ponteiro; a poeira esconde', () => {
  const { w, L: [m, a] } = arena(['mandom', null], 8); mirar(w, m, a); L(w, m).cmd.b.atirar = true; andar(w, 0.5); L(w, m).cmd.b.atirar = false; andar(w, 0.1); assert.ok(L(w, a).vida < 75); assert.equal(L(w, m).stand.d.balas, 5); andar(w, 0.7); assert.equal(L(w, m).stand.d.balas, 6);
  tocar(w, m, 'capa'); andar(w, 0.5); assert.equal(enxerga(w, L(w, a), L(w, m)), false); assert.equal(sabe(w, L(w, a), 'mira', L(w, m)), false); andar(w, 5); const l = L(w, m), t = w.t; F.ferir(w, l, { E: 900, x: l.x - Math.cos(l.olhar) * 0.42, y: l.y, z: l.z + Math.sin(l.olhar) * 0.42 }); passo(w); assert.ok(w.t > t && w.eventos.some(e => e.t === 'voltouTempo'));
});
test('Whitesnake tira o disco, e quem não tem Stand pega; memória apagada deixa o corpo sem vontade', () => {
  const { w, L: [p, a, b] } = arena(['madeinheaven', 'theworld:1', null], 1.6); L(w, b).x = 40; L(w, a).vida = 20; L(w, a).tonto = 0.4; tocar(w, p, 'disco', a); assert.ok(!L(w, a).stand, 'perdeu o Stand'); const i = w.itens.find(q => q.tipo === 'disco'); assert.equal(i.dados.stand, 'theworld'); L(w, a).x = 60; andar(w, 0.8); L(w, b).x = i.x; L(w, b).z = i.z; passo(w); assert.equal(L(w, b).stand.id, 'theworld'); assert.equal(L(w, b).stand.nivel, 1);
  L(w, b).x = 80; L(w, a).x = L(w, p).x + 1.4; L(w, a).z = L(w, p).z; L(w, a).tonto = 0.5; L(w, a).vida = 25; tocar(w, p, 'memoria', a); assert.ok(L(w, a).vazio > 2); assert.ok(!L(w, a).ia.memoria);
});
test('Whitesnake: ilusão esconde só de quem está dentro; ácido corrói', () => {
  const { w, L: [p, a, fora] } = arena(['madeinheaven', null, null], 3); L(w, fora).x = 45; tocar(w, p, 'ilusao'); andar(w, 0.7); assert.equal(enxerga(w, L(w, a), L(w, p)), false); assert.equal(enxerga(w, L(w, fora), L(w, p)), true); F.ferir(w, L(w, a), { dano: 3 }); assert.equal(enxerga(w, L(w, a), L(w, p)), true);
  mirar(w, p, { x: L(w, a).x, y: 0, z: 20 }); tocar(w, p, 'acido'); const v = L(w, a).vida; andar(w, 2.5); assert.ok(L(w, a).vida < v - 5, 'ácido ' + L(w, a).vida);
});
test('C-MOON: tudo cai para longe, o baixo de um muda, a parede vira do avesso e o lugar ideal leva ao céu', () => {
  const { w, L: [p, a] } = arena(['madeinheaven', null], 6); assert.ok(melhorar(w, L(w, p))); assert.equal(moduloDe(L(w, p)).nomeDe(L(w, p)), 'C-MOON'); assert.equal(moduloDe(L(w, p)).nivelFlecha, 1); tocar(w, p, 'gravidade'); andar(w, 2.5); assert.ok(dist(L(w, a), L(w, p)) > 11, 'afastou ' + dist(L(w, a), L(w, p))); assert.ok(dist(L(w, p), { x: 20, y: 0.45, z: 20 }) < 0.5);
  w.campos = w.campos.filter(c => c.tipo !== 'gravidade'); L(w, a).x = 28; L(w, a).z = 20; L(w, a).vx = 0; tocar(w, p, 'baixo', a); andar(w, 1.2); assert.ok(L(w, a).y > 3, 'subiu ' + L(w, a).y);
  const l = L(w, p); l.x = 72.2; l.z = 58.6; andar(w, 0.4); assert.ok(solidoEm(w, 72.2, 0.7, 60.2)); tocar(w, p, 'avesso', { x: 72.2, y: 0.6, z: 61 }); andar(w, 0.4); assert.ok(!solidoEm(w, 72.2, 0.7, 60.2));
  const g = w.campos.find(c => c.tipo === 'lugar'); assert.equal(g.soDe, p); let n = 0; while (L(w, p).stand.nivel < 2 && n++ < 6000) { const q = L(w, p); q.x = g.x; q.z = g.z; passo(w); } assert.equal(L(w, p).stand.nivel, 2); assert.ok(lua(w)); assert.ok(botoesDe(L(w, p)).some(b => b.id === 'acelerar'));
});
test('Made in Heaven: coisas aceleram e batem com k², vivos não; parar o tempo vence', () => {
  const { w, L: [p, a, d] } = arena(['madeinheaven:2', null, 'theworld'], 12); tocar(w, p, 'acelerar'); andar(w, 6); const k = w.tempo.acelerado[p].k; assert.ok(k > 4.5 && k < 6.5); assert.equal(L(w, a).ritmo, 1); assert.ok(L(w, p).ritmo > 1.5); const c = F.criarCaixa(w, { x: 40, y: 6, z: 40, m: 100, h: [0.4, 0.4, 0.4] }); passo(w); assert.ok(Math.abs(c.ritmo - w.tempo.acelerado[p].k) < 0.2);
  F.atirar(w, null, { tipo: 'faca', x: L(w, a).x - 3, y: 0.5, z: 20, vx: 15, m: 0.22, r: 0.06 }); const e = ver(w, 0.3).find(q => q.t === 'acertou' && q.alvo === a); assert.ok(e && e.E > 0.5 * 0.22 * 15 * 15 * 9, 'E ' + e?.E); L(w, p).folego = 1; tocar(w, d, 'parar'); andar(w, 0.9); assert.equal(L(w, p).ritmo, 0); assert.equal(c.ritmo, 0);
});
test('Gold Experience: bicho devolve o golpe, tiro vira vida, árvore ergue e quebra, a mente corre sem o corpo', () => {
  const { w, L: [g, a] } = arena(['goldexperience', null], 5); tocar(w, g, 'bicho'); const c = w.corpos.find(q => q.tipo === 'bicho'); assert.ok(c && c.dono === g); F.socar(w, L(w, a), { x: c.x + 1, y: c.y, z: c.z }, { x: -1, y: 0, z: 0 }, 1, 0.3, 3000, {}); assert.ok(L(w, a).vida < 85, 'refletiu'); assert.ok(w.corpos.includes(c));
  L(w, g).stand.rec = {}; F.atirar(w, L(w, a), { tipo: 'bala', x: 22.5, y: 0.5, z: 20, vx: -0.1, m: 0.0165 }); tocar(w, g, 'bicho'); assert.ok(!w.tiros.length); assert.equal(w.corpos.filter(q => q.tipo === 'bicho').at(-1).alvo, a);
  w.corpos.length = 0; const v = L(w, a); v.x = 25; v.z = 20; v.vx = v.vz = 0; v.y = 0.45; tocar(w, g, 'arvore', { x: 25, y: 0, z: 20 }); let alto = 0; andar(w, 0.9, q => { alto = Math.max(alto, L(q, a).y); }); assert.ok(alto > 2.5, 'ergueu ' + alto); assert.ok(solidoEm(w, 25.01, 2.2, 20.01)); andar(w, 1); assert.ok(solidoEm(w, 25.01, 2.2, 20.01), 'a árvore fica de pé');
  const q = L(w, a); q.x = 21.3; q.y = 0.45; q.z = 20; q.tonto = 0; q.vy = q.vx = q.vz = 0; tocar(w, g, 'soco', a); andar(w, 0.4); assert.ok(L(w, a).mente); assert.ok(L(w, a).ritmo < 0.4); andar(w, 2.4); assert.equal(L(w, a).ritmo, 1);
});
test('Requiem: quem ataca volta ao zero, um por vez; o segundo agressor ainda fere', () => {
  const { w, L: [g, a, b] } = arena(['goldexperience:1', 'theworld', null], 1.8); andar(w, 1.5); const x0 = L(w, a).x; L(w, a).cmd.b.rajada = true; mirar(w, a, g); L(w, a).z += 0.4; let z = null; andar(w, 0.6, q => { z ||= q.eventos.find(e => e.t === 'zero'); }); assert.ok(z && z.alvo === a, 'zerou'); assert.equal(L(w, g).vida, 100); L(w, a).cmd.b = {}; andar(w, 1.4); assert.ok(!L(w, a).zero); assert.ok(Math.abs(L(w, a).x - x0) < 0.6); F.ferir(w, L(w, g), { E: 1200, autor: b }); assert.ok(L(w, g).vida < 100); });
test('emergente: Requiem desfaz o tempo apagado do King Crimson', () => {
  const { w, L: [g, k] } = arena(['goldexperience:1', 'kingcrimson'], 6); andar(w, 1.5); const x0 = L(w, k).x; mirar(w, k, g); tocar(w, k, 'apagar'); assert.ok(consciente(w, L(w, g)), 'os dois conscientes'); L(w, k).cmd.mx = -1; andar(w, 0.6); L(w, k).cmd.mx = 0; tocar(w, k, 'golpe', g); andar(w, 0.4); tocar(w, k, 'apagar'); andar(w, 0.2, q => mirar(q, k, g)); assert.equal(L(w, g).vida, 100); assert.ok(L(w, k).zero || Math.abs(L(w, k).x - x0) < 0.7); andar(w, 1.2); assert.ok(Math.abs(L(w, k).x - x0) < 0.8, 'voltou para ' + L(w, k).x); assert.ok(!(L(w, k).stand.rec.apagar > 0), 'o apagamento também nunca aconteceu');
});
test('emergente: The World não se move contra Requiem; o tempo parado é desfeito', () => {
  const { w, L: [g, d] } = arena(['goldexperience:1', 'theworld'], 2); andar(w, 1.2); tocar(w, d, 'parar'); andar(w, 1.2); assert.equal(L(w, g).ritmo, 0); tocar(w, d, 'golpe', g); andar(w, 0.6); assert.ok(!w.tempo.parado?.[d]); andar(w, 1.5); assert.equal(L(w, g).ritmo, 1); assert.equal(L(w, g).vida, 100);
});
test('emergente: apagar antes vence parar o tempo; parar antes vence apagar', () => {
  let { w, L: [k, d] } = arena(['kingcrimson', 'theworld'], 5); tocar(w, d, 'parar'); andar(w, 0.3); tocar(w, k, 'apagar'); andar(w, 1.2); assert.ok(w.tempo.parado?.[d], 'DIO parou o tempo dentro do trecho apagado'); assert.equal(L(w, k).ritmo, 1); assert.ok(!consciente(w, L(w, d)));
  ({ w, L: [k, d] } = arena(['kingcrimson', 'theworld'], 5)); tocar(w, d, 'parar'); andar(w, 1.2); tocar(w, k, 'apagar'); andar(w, 0.5); assert.ok(!w.tempo.apagado?.[k]); assert.equal(L(w, k).ritmo, 0);
});
test('Killer Queen: moeda, parede, pessoa; sem polegar não há detonação', () => {
  const { w, L: [k, a] } = arena(['killerqueen', null], 6); tocar(w, k, 'bomba', { x: 26, y: 0.2, z: 20 }); const d = L(w, k).stand.d; assert.equal(d.marca.tipo, 'corpo'); assert.equal(sabe(w, L(w, a), 'marca', { id: d.marca.id }), false); andar(w, 0.8); const m = w.corpos.find(c => c.tipo === 'moeda'); L(w, a).x = m.x + 0.5; L(w, a).z = m.z; tocar(w, k, 'bomba'); L(w, k).tonto = 0.3; andar(w, 0.5); assert.equal(L(w, a).vida, 100, 'gesto interrompido'); andar(w, 1); L(w, a).x = m.x + 0.5; L(w, a).z = m.z; L(w, a).vx = 0; tocar(w, k, 'bomba'); andar(w, 0.4); assert.ok(L(w, a).vida < 60, 'moeda ' + L(w, a).vida);
  const q = L(w, a); q.vida = 100; q.x = 21.6; q.y = 0.45; q.z = 20; q.vx = q.vy = q.vz = 0; q.tonto = 1; andar(w, 0.2); tocar(w, k, 'bomba', a); assert.equal(L(w, k).stand.d.marca?.tipo, 'lutador'); L(w, k).x = 12; andar(w, 0.3); tocar(w, k, 'bomba'); const ev = ver(w, 0.4); assert.ok(L(w, a).morto); assert.ok(ev.some(e => e.t === 'vaporizou'));
});
test('Sheer Heart Attack: persegue o mais quente, explode e sobrevive; a pancada chega na mão', () => {
  const { w, L: [k, a, b] } = arena(['killerqueen', null, null], 9); L(w, b).x = 60; tocar(w, k, 'sheer', a); andar(w, 0.3); const c = w.corpos.find(q => q.tipo === 'sheer'); assert.equal(c.alvo, a); let e = false; andar(w, 3, q => { e ||= q.eventos.some(v => v.t === 'explosao' && v.tipo === 'sheer'); }); assert.ok(e); assert.ok(L(w, a).vida < 80, 'vida ' + L(w, a).vida); if (!L(w, a).morto) { assert.ok(w.corpos.includes(c)); const v = L(w, k).vida; F.socar(w, L(w, b), { x: c.x + 0.8, y: c.y, z: c.z }, { x: -1, y: 0, z: 0 }, 1, 0.4, 9000, {}); assert.ok(L(w, k).vida < v); }
  const f = F.criarCarro(w, { x: c.x + 5, z: 24 }); f.motor = { v: 0, dir: 0 }; L(w, a).x = 90; andar(w, 0.4); assert.ok(L(w, a).morto || c.alvo === f.id, 'motor ligado é isca');
});
test('Bolha de ar: guiada, usa a marca única e explode no contato', () => { const { w, L: [k, a] } = arena(['killerqueen', null], 9); mirar(w, k, a); apertar(w, k, 'bolha'); andar(w, 0.1); assert.ok(L(w, k).stand.d.marca); andar(w, 1.4, q => mirar(q, k, a)); assert.ok(L(w, a).vida < 85, 'vida ' + L(w, a).vida); assert.ok(!L(w, k).stand.d.marca); });
test('Bites the Dust: quem descobre explode, tudo volta, e ele explode de novo na mesma hora; recolher salva', () => {
  const cena = () => { const { w, L: [k, h, r] } = arena(['killerqueen:1', null, null], 1.6); L(w, r).x = 40; andar(w, 0.5); L(w, h).ia.memoria = []; tocar(w, k, 'poeira', h); L(w, h).ia.memoria.push('lembro'); L(w, r).ia.memoria.push('esqueci'); andar(w, 10); const x = L(w, h).x; L(w, r).x = x + 1; L(w, r).z = 21; let ev = null, t = 0; andar(w, 4, q => { if (ev) return; ev = q.eventos.find(e => e.t === 'poeira'); if (!ev) t = q.t; }); assert.ok(ev, 'voltou'); assert.ok(ev.s > 9); return { w, k, h, r, t }; };
  let { w, k, h, r, t } = cena(); assert.ok(!L(w, r).morto); assert.deepEqual(L(w, h).ia.memoria, ['lembro']); assert.deepEqual(L(w, r).ia.memoria, []); assert.ok(L(w, k).stand.d.poeira); let morreu = 0; const marcada = L(w, k).stand.d.poeira.fatos[0].t; assert.ok(marcada > t + 9, 'o relógio não volta'); andar(w, marcada - w.t + 1, q => { L(q, h).x = 60; if (q.eventos.some(e => e.t === 'morreu' && e.alvo === r)) morreu ||= q.t; }); assert.ok(Math.abs(morreu - marcada) < 0.6 || L(w, r).morto === false && w.ancoras[k].voltas > 1, 'na hora marcada: ' + morreu + ' ' + marcada);
  ({ w, k, h, r, t } = cena()); L(w, k).stand.rec = {}; tocar(w, k, 'poeira'); assert.ok(!L(w, k).stand.d.poeira); andar(w, 15); assert.ok(!L(w, r).morto, 'sobreviveu');
});
test('emergente: Mandom desfaz o tempo apagado e a explosão, mas não o fato marcado antes', () => {
  const { w, L: [m, k] } = arena(['mandom', 'kingcrimson'], 6); andar(w, 7); tocar(w, k, 'apagar'); andar(w, 1); tocar(w, k, 'apagar'); andar(w, 1.5); assert.ok(L(w, k).stand.rec.apagar > 0); tocar(w, m, 'voltar'); andar(w, 1.1); assert.ok(!(L(w, k).stand.rec.apagar > 0)); assert.ok(!w.tempo.apagado || !Object.keys(w.tempo.apagado).length);
});
test('imaginar e voltar no meio de cada poder não deixam marca', () => {
  const resumo = w => JSON.stringify([w.t, w.rng, w.lutadores, w.corpos, w.tiros, w.campos, w.itens, w.tempo, [...w.est.values()].map(e => e.mat.reduce((a, v, i) => (a * 31 + v * (i % 97 + 1)) % 1e9, 0))]);
  for (const s of SEIS) for (let n = 0; n <= (STANDS[s].nivelMax ?? 1); n++) for (const b of STANDS[s].botoes.filter(b => b.nivel <= n && (b.ateNivel ?? 9) >= n)) {
    const { w, L: [a, c] } = arena([s + ':' + n, 'theworld'], 1.9); L(w, a).x = 71; L(w, a).z = 58; L(w, c).x = 72.8; L(w, c).z = 58; L(w, a).vida = 60; andar(w, 0.3); mirar(w, a, c); apertar(w, a, b.id); andar(w, 0.2); if (b.modo !== 'segurar') apertar(w, a, b.id, false); andar(w, (b.preparo || 0) + 0.1); const r = resumo(w), f = fotografar(w); imaginar(w, 0.7); assert.equal(resumo(w), r, s + n + ' ' + b.id + ' imaginar'); andar(w, 0.5); voltarPara(w, f, () => false); for (const l of f.lutadores) assert.equal(L(w, l.id).x, l.x); w.campos.forEach((q, i) => assert.equal(q.id, f.campos[i].id)); andar(w, 0.2);
  }
});
test('a IA de cada Stand responde em qualquer situação só com botões que existem', () => {
  for (const s of SEIS) for (let n = 0; n <= (STANDS[s].nivelMax ?? 1); n++) {
    const { w, L: [a, b, c] } = arena([s + ':' + n, 'theworld', null], 3); andar(w, 6.5); const S = STANDS[s], ids = new Set(botoesDe(L(w, a)).map(q => q.id));
    for (const D of [1.5, 4, 9, 20, 60, null]) for (const vida of [100, 30]) for (const am of [[], [{ tipo: 'tiro', origem: { x: 30, y: 1, z: 20 }, chegaEm: 0.3, E: 2500 }]]) { const l = L(w, a), o = L(w, b); l.vida = vida; o.x = l.x + (D || 5); const ctx = { alvo: D ? o : null, dist: D ?? undefined, vis: !!D && D < 50, ameacas: am, perto: [o, L(w, c)], vidaAlvo: o.vida, memoria: {}, zona: w.zona }; const r = S.ia.avaliar(w, l, ctx); for (const q of r) { assert.ok(q.botao === null || ids.has(q.botao), s + ' ' + q.botao); assert.ok(q.valor >= 0 && q.valor <= 1.001, s + ' ' + q.botao + ' ' + q.valor); } if (D) for (const k of S.ia.combos) { const v = +k.quando(w, l, ctx); assert.ok(v >= 0 && v <= 1); for (const p of k.passos) { const m = p.mira?.(w, l, ctx); if (m) assert.ok(Number.isFinite(m.x + m.y + m.z)); p.se?.(w, l, ctx); } } }
  }
});
test('caos: 60 s, 12 lutadores, os seis Stands, botões ao acaso', () => {
  const w = criarVila(11, 0), ids = []; for (let i = 0; i < 12; i++) ids.push(novo(w, SEIS[i % 6] + ':' + (i >= 6 ? (SEIS[i % 6] === 'madeinheaven' ? 2 : 1) : 0), 52 + (i % 4) * 5, 46 + (i / 4 | 0) * 5)); let s = 77; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; const usados = new Set(); let t0 = performance.now(), n = 0, pior = 0, voltas = 0;
  for (let q = 0; q < 3600; q++) {
    for (const l of w.lutadores) {
      if (l.morto && q % 60 === 0) { l.morto = false; l.vida = 100; l.x = 50 + rnd() * 20; l.z = 44 + rnd() * 10; l.y = alturaEm(w, l.x, l.z) + 0.5; const i = ids.indexOf(l.id); darStand(w, l, SEIS[i % 6], i >= 6 ? (SEIS[i % 6] === 'madeinheaven' ? 2 : 1) : 0); }
      if (l.morto || rnd() > 0.05) continue; l.vida = Math.max(l.vida, 40); const a = w.lutadores[Math.floor(rnd() * 12)]; l.cmd.mx = rnd() * 2 - 1; l.cmd.mz = rnd() * 2 - 1; l.cmd.pulo = rnd() < 0.2; l.cmd.mira = rnd() < 0.8 ? { x: a.x, y: a.y, z: a.z } : { x: rnd() * 128, y: rnd() * 6, z: rnd() * 128 }; l.cmd.b = {}; const B = botoesDe(l); if (B.length) l.cmd.b[B[Math.floor(rnd() * B.length)].id] = true; if (rnd() < 0.05 && l.stand) { l.stand.rec = {}; l.folego = 1; }
    }
    const t1 = performance.now(), l0 = w.linha; passo(w); const dt = performance.now() - t1; pior = Math.max(pior, dt); n++; if (w.linha !== l0) voltas++; for (const e of w.eventos) { if (e.t === 'usou') usados.add(e.stand + e.botao); for (const k of ['x', 'y', 'z']) assert.ok(e[k] === undefined || Number.isFinite(e[k]), e.t); }
    if (q % 20 === 0) { for (const L of [w.lutadores, w.corpos, w.tiros]) for (const o of L) { for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ritmo']) assert.ok(Number.isFinite(o[k]), `${o.tipo} ${k} ${o[k]}`); if (o.tipo === 'lutador' && !o.morto) { assert.ok(o.y > alturaEm(w, o.x, o.z) - 0.1, o.id + ' no chão ' + o.y); assert.ok(Number.isFinite(o.vida + o.folego)); } } JSON.stringify(w.lutadores); }
  }
  const media = (performance.now() - t0) / n; console.log(`caos: média ${media.toFixed(2)} ms, pior ${pior.toFixed(0)} ms, voltas ${voltas}, botões ${usados.size}, corpos ${w.corpos.length}, diário ${w.diario.length}`); assert.ok(media < 3, 'média ' + media); assert.ok(usados.size > 30);
});
void fotoDe; void fato; void podeTocar; void distReal; void sorteio; void limitar; void porId;
test('Gold Experience: raiz segura quem está em volta, e solta quem sai do chão', () => {
  const { w, L: [g, a, b] } = arena(['goldexperience', null, null], 7); L(w, b).x = 26; L(w, b).z = L(w, a).z; const p = L(w, a); L(w, g).cmd.mira = { x: p.x + 1.8, y: p.y - 0.4, z: p.z }; tocar(w, g, 'arvore'); andar(w, 0.4); assert.ok(L(w, a).raizes, 'prendeu'); const x = L(w, a).x; L(w, a).cmd.mx = -1; andar(w, 0.6); assert.ok(Math.abs(L(w, a).x - x) < 0.6); L(w, a).vy = 9; L(w, a).chao = false; andar(w, 0.2); assert.ok(!L(w, a).raizes, 'no ar, solto');
});
test('Quem se move no próprio tempo parado para de cair para o lado na hora certa', () => {
  const { w, L: [a] } = arena(['theworld', null], 4); L(w, a).baixo = { x: 0.35, y: 0.94, z: 0, resta: 1.5 }; tocar(w, a, 'parar'); andar(w, 2.2); assert.ok(w.tempo.parado?.[a]); assert.ok(!L(w, a).baixo);
});
test('Quem cai com o corte armado no tempo apagado não corta depois de morto', () => {
  const { w, L: [a, b] } = arena(['kingcrimson', null], 2); tocar(w, a, 'apagar', b); tocar(w, a, 'golpe', b); andar(w, 0.6); assert.ok(L(w, a).stand.d.armado); F.ferir(w, L(w, a), { dano: 999, tipo: 'zona' }); andar(w, 0.3); assert.equal(L(w, b).vida, 100); assert.ok(!w.tempo.apagado?.[a]);
});
test('Sem vontade ninguém termina gesto nem solta o tiro que mirava', () => {
  const { w, L: [a, t] } = arena(['mandom', 'theworld'], 6); mirar(w, a, t); apertar(w, a, 'atirar'); andar(w, 0.3); tocar(w, t, 'parar'); L(w, a).vazio = L(w, t).vazio = 1; andar(w, 1.2); assert.equal(L(w, a).stand.d.balas, 6); assert.ok(!w.tempo.parado?.[t]); assert.equal(L(w, t).stand.preparo, null);
});
test('Relógio quebrado não volta o tempo em nenhum nível', () => {
  for (const [s, b] of [['mandom', 'voltar'], ['mandom:1', 'voltarJa']]) { const { w, L: [a] } = arena([s, null], 6); andar(w, 7); L(w, a).stand.d.relogio = 12; const t = w.linha; tocar(w, a, b); andar(w, 1.2); assert.equal(w.linha, t, s); assert.ok(moduloDe(L(w, a)).situacao(w, L(w, a)).some(q => q.botao === b && q.bloqueado)); }
});
test('Quem volta ao zero larga o que ainda não tinha erguido', () => {
  const { w, L: [g, a] } = arena(['goldexperience:1', 'theworld'], 2.2), c = F.criarCaixa(w, { x: L(w, a).x + 1, y: 0.6, z: 21.5, m: 300, h: [0.4, 0.4, 0.4] }); andar(w, 2); mirar(w, a, c); apertar(w, a, 'carregar'); passo(w); apertar(w, a, 'carregar', false); passo(w); assert.equal(c.seguradoPor, a); mirar(w, a, g); apertar(w, a, 'golpe'); assert.ok(ver(w, 0.5).some(e => e.t === 'zero')); apertar(w, a, 'golpe', false); andar(w, 2); assert.ok(!c.seguradoPor);
});
test('Botão que não faria nada aparece bloqueado', () => {
  const { w, L: [k, a] } = arena(['killerqueen:1', null], 2.2), S = b => { const l = L(w, k); return !!moduloDe(l).situacao(w, l).find(q => q.botao === b)?.bloqueado; }; mirar(w, k, a); passo(w); assert.ok(!S('poeira')); assert.ok(!S('sheer')); tocar(w, k, 'poeira', a); assert.ok(L(w, k).stand.d.poeira); assert.ok(S('sheer') && S('rajada')); assert.ok(!S('poeira'));
  const q = arena(['goldexperience', 'theworld'], 40), v = (id, b) => { const l = L(q.w, id); return !!moduloDe(l).situacao(q.w, l).find(z => z.botao === b)?.bloqueado; }; andar(q.w, 0.2); assert.ok(v(q.L[0], 'curar')); L(q.w, q.L[0]).vida = 50; assert.ok(!v(q.L[0], 'curar')); F.criarCaixa(q.w, { x: 61, y: 0.6, z: 20, m: 200, h: [0.4, 0.4, 0.4] }); L(q.w, q.L[1]).cmd.mira = { x: 61, y: 0.6, z: 20 }; assert.ok(!v(q.L[1], 'carregar'));
});
test('Requiem: depois de voltar no tempo, o retorno ao zero se repete igual', () => {
  const { w, L: [g, a] } = arena(['goldexperience:1', 'theworld'], 1.8); while (w.tick < 90) { L(w, a).cmd.mx = Math.sin(w.tick / 9) * 0.3; passo(w); } assert.equal(w.tick % 6, 0); mirar(w, a, g); L(w, a).cmd.b.rajada = true; const f = fotografar(w);
  const rodar = () => { const r = []; andar(w, 1.5, () => { const l = L(w, a); r.push([l.x, l.y, l.z, l.zero ? [l.zero.dur, ...l.zero.poses] : 0]); }); return r; };
  const um = rodar(); assert.ok(um.some(q => q[3]), 'zerou'); restaurar(w, f); assert.deepEqual(rodar(), um);
});
