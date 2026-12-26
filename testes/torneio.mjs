// Lutas sem tela, bot contra bot. Fora de `npm run teste`. Uso:
//   node testes/torneio.mjs stands [lutas por par] [nivel]     vitória de cada Stand contra todos
//   node testes/torneio.mjs niveis [lutas] [semente]              Difícil contra Normal, Normal contra Fácil...
//   node testes/torneio.mjs evoluir [gerações] [lutas]         procura pesos melhores que os de src/ia/parametros.js
// Usa 2 processos. Mostra uma linha por rodada.
import fs from 'node:fs'; import { fork } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const eu = fileURLToPath(import.meta.url), R = new URL('../src/', import.meta.url), [, , modo = 'stands', a1, a2] = process.argv;

async function preparar() {
  const { criarCidade } = await import(new URL('sim/cidade/index.js', R)), M = await import(new URL('sim/mundo.js', R)), P = await import(new URL('sim/partida.js', R)), C = await import(new URL('stands/comum.js', R)), ruins = [];
  for (const f of fs.readdirSync(new URL('stands/', R)).sort()) if (!['index.js', 'comum.js'].includes(f)) try { await import(new URL('stands/' + f, R)); } catch (e) { ruins.push(f + ': ' + e.message.split('\n')[0]); }
  const IA = await import(new URL('ia/index.js', R)), w = criarCidade({ semente: 11 }), nasc = P.pontosDeNascimento(w); for (let i = 0; i < 40; i++) M.passo(w); const foto = M.fotografar(w);
  return { stands: Object.keys(C.STANDS), ruins, lutar(o) { // o: { semente, a: {stand, nivel, dificuldade, pesos}, b: {...}, max }
    M.restaurar(w, foto); w.fotos = []; w.rng = (o.semente * 2654435761) >>> 0; w.lutadores = []; const c = nasc[(o.semente * 37) % nasc.length], g = o.semente * 2.399, L = [];
    w.zona = { id: 'zona', tipo: 'zona', x: c.x, y: 0, z: c.z, r: 42, alvo: null, dano: 4, fase: 99, fecha: false, falta: 0, total: 0, vx: 0, vy: 0, vz: 0 }; w.partida = { ativa: true, viva: true, vencedor: null, desde: w.t, ordem: [], restam: 2, dificuldade: 'dificil', raio0: 42 }; w.itens = [];
    for (const [k, q] of [[1, o.a], [-1, o.b]]) { let p = null; for (let r = 13; r < 40 && !p; r += 3) for (const e of [0, .5, -.5, 1, -1]) { p ||= P.pontoLivre(w, c.x + Math.sin(g + e) * r * k, c.z + Math.cos(g + e) * r * k, .8); } p ||= { x: c.x + k * 3, y: c.y + 1, z: c.z }; const l = M.criarLutador(w, { ...p, nome: k > 0 ? 'A' : 'B' }); l.participa = true; IA.prepararBot(w, l, { persona: q.persona || 'impetuoso', dificuldade: q.dificuldade || 'dificil', pesos: q.pesos }); if (q.stand && C.STANDS[q.stand]) { C.darStand(w, l, q.stand, 0); for (let n = 0; n < (q.nivel || 0); n++) C.melhorar(w, l); } if (q.dummy) l.bot = false; L.push(l.id); }
    const t0 = w.t, erros = []; let n = 0; const dano = [0, 0]; while (w.partida.viva && n++ < (o.max || 100) * 60) { try { M.passo(w); } catch (e) { erros.push(e.stack.split('\n').slice(0, 3).join(' | ')); break; } for (const e of w.eventos) if (e.t === 'dano') { if (e.autor === L[0] && e.alvo === L[1]) dano[0] += e.n; else if (e.autor === L[1] && e.alvo === L[0]) dano[1] += e.n; } }
    const [x, y] = L.map(id => w.lutadores.find(l => l.id === id)); const v = x.morto !== y.morto ? (x.morto ? 1 : 0) : Math.abs(x.vida - y.vida) < 8 ? -1 : x.vida > y.vida ? 0 : 1; return { v, t: n / 60, dano, fim: !w.partida.viva, erro: erros[0] }; // -1: empate
  } };
}
if (process.argv.includes('--operario')) {
  const J = await preparar(); process.send({ pronto: true, stands: J.stands, ruins: J.ruins }); process.on('message', m => { if (m.fim) process.exit(0); const r = m.lutas.map(o => ({ ...J.lutar(o), k: o.k })); process.send({ r }); });
} else {
  const N = 2, W = []; let info; await Promise.all(Array.from({ length: N }, () => new Promise(ok => { const p = fork(eu, ['--operario']); W.push(p); p.once('message', m => { info = m; ok(); }); })));
  if (info.ruins.length) console.log('sem carregar:', info.ruins.join('; '));
  const rodar = async lutas => { const res = []; let i = 0; await Promise.all(W.map(async p => { while (i < lutas.length) { const l = lutas.slice(i, i + 4); i += 4; res.push(...await new Promise(ok => { p.once('message', m => ok(m.r)); p.send({ lutas: l }); })); } })); return res; };
  const t0 = Date.now(), pct = x => (x * 100).toFixed(0).padStart(3) + '%', erros = r => { const E = {}; for (const q of r) if (q.erro) E[q.erro] = (E[q.erro] || 0) + 1; for (const e in E) console.log('ERRO', E[e], e); };
  if (modo === 'stands') {
    const S = info.stands, n = +(a1 || 6), nivel = +(a2 || 0), L = []; S.forEach((a, i) => S.forEach((b, j) => { if (i < j) for (let k = 0; k < n; k++) L.push({ k: i * 100 + j, semente: 1 + k * 101 + i * 7 + j * 13, a: { stand: k & 1 ? b : a, nivel }, b: { stand: k & 1 ? a : b, nivel } }); })); const r = await rodar(L.map((o, q) => ({ ...o, k: q })));
    const V = S.map(() => S.map(() => [0, 0])), tt = []; for (const q of r) { const o = L[q.k], i = S.indexOf(o.a.stand), j = S.indexOf(o.b.stand), p = q.v < 0 ? .5 : 1 - q.v; V[i][j][0] += p; V[i][j][1]++; V[j][i][0] += 1 - p; V[j][i][1]++; tt.push(q.t); } erros(r);
    console.log('nível', nivel, '·', r.length, 'lutas em', ((Date.now() - t0) / 1000).toFixed(0), 's · duração média', (tt.reduce((a, b) => a + b, 0) / tt.length).toFixed(0), 's · terminadas', pct(r.filter(q => q.fim).length / r.length)); console.log(' '.repeat(14) + S.map(s => s.slice(0, 5).padStart(6)).join('') + '  total');
    S.forEach((s, i) => { const t = V[i].reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0]); console.log(s.padEnd(14) + V[i].map((q, j) => i === j ? '     ·' : ' ' + pct(q[0] / q[1]).padStart(5)).join('') + '  ' + pct(t[0] / t[1])); });
  } else if (modo === 'niveis') {
    const n = +(a1 || 40), S = info.stands.length ? info.stands : [null], pares = [['dificil', 'normal'], ['normal', 'facil'], ['pesadelo', 'dificil']]; for (const [x, y] of pares) { const L = Array.from({ length: n }, (_, k) => { const s = S[(k >> 1) % S.length], A = { stand: s, dificuldade: x }, B = { stand: s, dificuldade: y }; return { k, semente: +(a2 || 500) + (k >> 1) * 17, a: k & 1 ? B : A, b: k & 1 ? A : B }; }), r = await rodar(L); erros(r); let v = 0; for (const q of r) v += q.v < 0 ? .5 : (q.v === 0) === !(q.k & 1) ? 1 : 0; console.log(x, 'vence', y, pct(v / r.length), '(' + r.length + ' lutas, média', (r.reduce((s, q) => s + q.t, 0) / r.length).toFixed(0) + ' s)'); }
  } else if (modo === 'evoluir') {
    const { PESOS } = await import(new URL('ia/parametros.js', R)), S = info.stands, G = +(a1 || 6), n = +(a2 || 36); let base = { ...PESOS }, sigma = .3;
    const muda = p => { const q = { ...p }; for (const k in q) if (Math.random() < .55) q[k] = Math.round(q[k] * Math.exp((Math.random() + Math.random() - 1) * sigma * 1.6) * 1000) / 1000; return q; };
    for (let g = 0; g < G; g++) { const cand = Array.from({ length: 4 }, () => muda(base)), L = []; cand.forEach((c, i) => { for (let k = 0; k < n; k++) { const s1 = S[(k >> 1) % S.length], s2 = S[((k >> 1) * 3 + 1 + g) % S.length], A = { stand: s1, pesos: c }, B = { stand: s2, pesos: base }, troca = k & 1; L.push({ k: i, semente: 900 + g * 71 + (k >> 1) * 19, a: troca ? { ...B, stand: s1 } : A, b: troca ? { ...A, stand: s2 } : B, lado: troca }); } }); const lado = L.map(o => o.lado); const r = await rodar(L.map((o, i) => ({ ...o, k: i }))); erros(r); const pt = cand.map(() => 0); for (const q of r) { const i = L[q.k].k, soma = q.v < 0 ? .5 : (q.v === 0) === !lado[q.k] ? 1 : 0; pt[i] += soma / n; }
      const m = pt.indexOf(Math.max(...pt)); if (pt[m] > .5 + .5 / Math.sqrt(n)) { for (const k in base) base[k] = Math.round((base[k] * .4 + cand[m][k] * .6) * 1000) / 1000; console.log('geração', g, 'melhorou', pct(pt[m]), JSON.stringify(base)); } else { sigma *= .85; console.log('geração', g, 'mantém', pt.map(pct).join(' ')); } }
    console.log('PESOS', JSON.stringify(base));
  }
  for (const p of W) p.send({ fim: true });
}
