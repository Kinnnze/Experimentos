import { Saida, malhar, iluminar, abrirLuz } from '../src/cena/cidade/malha.js';
import test from 'node:test'; import assert from 'node:assert';
import { criarCidade, rota, noPerto, passarTransito, passagemFechada } from '../src/sim/cidade/index.js'; import { alturaEm, solidoEm, superficieEm, SUP } from '../src/sim/voxel.js'; import { criarLutador, passo } from '../src/sim/mundo.js';
import { conferir } from './cidades.mjs'; import { vistoria } from '../src/sim/cidade/vistoria.js';
let ms = performance.now(); const w = criarCidade({ semente: 1 }); ms = performance.now() - ms; const N = w.cidade.nav, C = w.cidade;
const soma = q => { let h = 7; const f = v => { h = Math.imul(h ^ v, 16777619) >>> 0; }; for (const e of q.est.values()) { f(e.x * 2); f(e.z * 2); for (let i = 0; i < e.mat.length; i += 3) f(e.mat[i]); } for (let i = 0; i < q.terreno.alt.length; i += 5) f(q.terreno.alt[i] * 1000 | 0); for (const p of q.props) f((p.x + p.z * 31) * 100 | 0); return [h, q.rng, q.props.length, q.corpos.length, q.cidade.nav.n].join(); };
test('mesma semente, mesma cidade; outra semente, outra cidade', () => { const a = soma(w); assert.equal(soma(criarCidade({ semente: 1 })), a); assert.notEqual(soma(criarCidade({ semente: 2 })), a); });
test('geração e memória no orçamento', () => { let b = w.terreno.alt.byteLength + w.terreno.sup.byteLength; for (const e of w.est.values()) b += e.mat.length; for (const k in N) b += N[k]?.byteLength || 0; assert.ok(b < 50e6, b); assert.ok(ms < 3000, ms); assert.ok(w.est.size > 700); });
test('toda construção está no chão e nada flutua', () => {
  const ruim = []; for (const e of w.est.values()) { if (e.solta) continue;
    const { nx, ny, nz, mat } = e, S = nx * nz, v = new Uint8Array(mat.length), f = new Int32Array(mat.length); let q1 = 0, chao = 0;
    for (let i = 0; i < S; i++) if (mat[i]) { v[i] = 1; f[q1++] = i; if (alturaEm(w, e.x + (i % nx + .5) / 2, e.z + ((i / nx | 0) + .5) / 2) >= e.y - .15) chao++; } if (!q1 || !chao && !e.info?.empilhado && e.tipo !== 'barco') ruim.push([e.tipo, e.info?.marco, 'sem chão', e.x, e.z]);
    for (let a = 0; a < q1; a++) { const i = f[a], x = i % nx, z = (i / nx | 0) % nz, y = i / S | 0; for (const [ok, j] of [[x, i - 1], [x < nx - 1, i + 1], [z, i - nx], [z < nz - 1, i + nx], [y, i - S], [y < ny - 1, i + S]]) if (ok && mat[j] && !v[j]) { v[j] = 1; f[q1++] = j; } }
    let solto = 0; for (let i = 0; i < mat.length; i++) if (mat[i] && !v[i]) solto++; if (solto) ruim.push([e.tipo, e.info?.marco, e.info?.bairro, 'soltos', solto, e.x, e.z]);
  } assert.deepEqual(ruim.slice(0, 12), []);
});
test('quase todo prédio tem porta ligada à rua', () => { const v = new Set(N.est); let t = 0, f = 0; for (const e of w.est.values()) if (e.info?.fechado) { t++; if (!v.has(e.id)) f++; } assert.ok(f / t < .02, `${f} de ${t}`); });
const vago = p => !solidoEm(w, p.x, p.y, p.z) && !solidoEm(w, p.x + .3, p.y, p.z) && !solidoEm(w, p.x - .3, p.y, p.z) && !solidoEm(w, p.x, p.y, p.z + .3) && !solidoEm(w, p.x, p.y, p.z - .3) && p.y >= alturaEm(w, p.x, p.z) + .3;
test('pontos de item e de nascimento são livres e alcançáveis', () => {
  const I = C.pontosDeItem, B = C.pontosDeNascimento; assert.ok(I.length > 600 && B.length >= 60); assert.equal(I.filter(p => !vago(p)).length, 0); assert.equal(B.filter(p => !vago(p)).length, 0); for (const o of ['telhado', 'dentro', 'rua', 'aberto']) assert.ok(I.some(p => p.onde === o), o);
  assert.ok(B.every(p => superficieEm(w, p.x, p.z) !== SUP.agua)); for (let i = 0; i < 40; i++) { const r = rota(N, B[i].no, I[i * 13 % I.length].no, { max: 1e6 }); assert.ok(r && r.length); }
});
test('dá para subir da rua ao telhado de um arranha-céu', () => { let m = 0; for (let i = 0; i < N.n; i++) if (N.tipo[i] === 6 && N.y[i] > N.y[m]) m = i; assert.ok(N.y[m] > 40); assert.ok(rota(N, C.pontosDeNascimento[0].no, m, { max: 1e6 })); });
test('achar o nó perto é certo', () => { const p = C.pontosDeNascimento[5]; assert.equal(noPerto(N, p.x, p.y, p.z), p.no); });
test('trânsito: carros nascem perto de alguém e andam', () => { const b = C.pontosDeNascimento.find(p => Math.hypot(p.x - C.cruzes[7].x, p.z - C.cruzes[7].z) < 60) || C.pontosDeNascimento[0]; criarLutador(w, { x: b.x, y: b.y, z: b.z, bot: true }); let maxV = 0; for (let i = 0; i < 900; i++) { passo(w); passarTransito(w, 1 / 60); for (const c of w.corpos) if (c.dirige) maxV = Math.max(maxV, Math.hypot(c.vx, c.vz)); } const n = w.corpos.filter(c => c.dirige).length; assert.ok(n > 0 && maxV > 4, `${n} carros, ${maxV} m/s`); });

test('malha: luz refeita aos pedaços é igual à do zero, e nada falta nem sobra na superfície', () => {
  const w = criarCidade({ semente: 1 }), so = new Saida(), sv = new Saida(); let vistos = 0;
  for (const e0 of w.est.values()) {
    if (!['italia', 'japao', 'centro'].includes(e0.info?.bairro) || e0.tipo === 'muro' || vistos++ > 24) continue; const e = { ...e0, mat: e0.mat.slice(), dano: null, orig: e0.mat.slice() };
    const L = iluminar(e, 15), saiu = [], cx = e.nx >> 1, cy = 4; for (let y = 0; y < Math.min(e.ny, 9); y++) for (let z = 0; z < Math.min(e.nz, 8); z++) for (let x = cx - 5; x < cx + 5; x++) { const i = (y * e.nz + z) * e.nx + x; if (x >= 0 && x < e.nx && e.mat[i] && Math.hypot(x - cx, y - cy, z) < 5) { e.mat[i] = 0; saiu.push(i); } }
    abrirLuz(e, L, saiu); assert.deepEqual(L, iluminar(e, 15));
    // sem telha nem vidro, a área da malha tem de ser a das faces à mostra
    for (let i = 0; i < e.mat.length; i++) if ([1, 3].includes(e.mat[i] & 15)) e.mat[i] = 0; let faces = 0; const v = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= e.nx || y >= e.ny || z >= e.nz ? 0 : e.mat[(y * e.nz + z) * e.nx + x];
    for (let y = 0; y < e.ny; y++) for (let z = 0; z < e.nz; z++) for (let x = 0; x < e.nx; x++) if (v(x, y, z)) faces += !v(x - 1, y, z) + !v(x + 1, y, z) + (y > 0 && !v(x, y - 1, z)) + !v(x, y + 1, z) + !v(x, y, z - 1) + !v(x, y, z + 1);
    so.zerar(); sv.zerar(); for (let y = 0; y < e.ny; y += 21) for (let z = 0; z < e.nz; z += 24) for (let x = 0; x < e.nx; x += 24) malhar(e, L, [x, y, z, Math.min(e.nx, x + 24), Math.min(e.ny, y + 21), Math.min(e.nz, z + 24)], 0, so, sv);
    let area = 0; for (let k = 0; k < so.n; k++) area += so.a2[k * 16 + 2] * so.a2[k * 16 + 3]; assert.equal(area, faces); assert.equal(sv.n, 0);
  }
});

test('nada fica no ar: prédio que cai leva as placas, cratera derruba o poste', () => {
  const w = criarCidade({ semente: 4 }); for (const p of w.props) if (!['placa', 'relogio'].includes(p.tipo)) assert.ok(!solidoEm(w, p.x, p.y + .5, p.z), p.tipo + ' dentro de parede');
  const p = w.props.find(p => p.est !== undefined), e = w.est.get(p.est), poste = w.props.find(p => p.tipo === 'poste'), k = Math.round(poste.z) * w.terreno.n + Math.round(poste.x);
  e.mat[p.bloco] = 0; for (const d of [0, 1, -1, w.terreno.n, -w.terreno.n, w.terreno.n + 1, -w.terreno.n - 1, w.terreno.n - 1, 1 - w.terreno.n]) w.terreno.alt[k + d] -= 1.5; w.abalados = {};
  for (let i = 0; i < 31; i++) { passo(w); passarTransito(w, 1 / 60); } assert.equal(p.vivo, false); assert.equal(poste.vivo, false); assert.ok(w.corpos.some(c => c.idProp === poste.id));
});

test('5 cidades obedecem às regras: trilho, ponte, poste, porta, vaga, lote, e nenhum quintal sem saída', () => { for (const semente of [1, 2, 3, 101, 606]) assert.deepEqual(conferir(semente), []); }); // muitas de uma vez: node testes/cidades.mjs
test('o vistoriador enxerga: objeto no trilho, na ponte e na rua é acusado', () => {
  const w = criarCidade({ semente: 1 }), T = w.cidade.trilhos[0], R = w.cidade.ruas.find(r => r.tipo === 'avenida' && r.eixo === 'x'), B = [...w.est.values()].find(e => e.tipo === 'ponte' && !e.info?.prancha), m = w.props.find(p => p.tipo === 'poste');
  const conta = (x, z) => { w.props.push({ ...m, id: 1e6, x, z, y: alturaEm(w, x, z) }); const o = vistoria(w); w.props.pop(); return Object.keys(o).filter(k => o[k].length); };
  assert.ok(conta((T[0] + T[1]) / 2 + 1, T[2]).includes('trilhoProp')); assert.ok(conta(B.x + B.nx / 4, B.z + B.nz / 4).includes('ponteProp')); assert.ok(conta(R.x0 + 60, (R.z0 + R.z1) / 2).includes('propVia'));
});
test('ponte em curva: anda-se de ponta a ponta sem pulo, com os pés na linha desenhada', () => {
  const w = criarCidade({ semente: 1 }), L = [...w.est.values()].filter(e => e.liso); assert.ok(L.length > 4);
  for (const e of [L[0], L.at(-1)]) { const K = e.liso, ex = !K.eixo, m = (ex ? e.nz : e.nx) / 4, l = criarLutador(w, { x: ex ? e.x - 1.5 : e.x + m, y: 3, z: ex ? e.z + m : e.z - 1.5 }); let n = 0; for (let i = 0; i < 20; i++) passo(w); l.cmd.mx = ex ? 1 : 0; l.cmd.mz = ex ? 0 : 1;
    for (let i = 0; i < 700 && (ex ? l.x - e.x : l.z - e.z) < K.topo.length / 2 + .6; i++) { passo(w); const a = (ex ? l.x - e.x : l.z - e.z) * 2, k = a | 0; if (a <= 1 || a >= K.topo.length - 1) continue; n++; assert.ok(l.chao); assert.ok(Math.abs(l.y - l.r - e.y - (K.y[k] + (K.y[k + 1] - K.y[k]) * (a - k)) / 2) < .2); } assert.ok(n > 60, n); l.morto = true; }
});
test('trem: anda no trilho, leva quem está em cima, desvia quem está na frente e fecha a passagem', () => {
  const w = criarCidade({ semente: 1 }), b = w.corpos.find(c => c.trem), t = b.trem, P = w.cidade.passagens[0]; t.x = P.x0 - 80; t.espera = 0; t.v = b.vx = 11; for (let i = 0; i < 6; i++) passo(w); assert.ok(b.trem);
  const cima = criarLutador(w, { x: b.x - 8, y: b.y + 2.8, z: b.z }), frente = criarLutador(w, { x: t.x + 60, y: b.y, z: b.z }), d = cima.x - b.x; cima.vx = 11; let fechou = false, dentro = true; for (let i = 0; i < 840; i++) { passo(w); const f = passagemFechada(w, P); fechou ||= f; if (t.x + 40 > P.x0 && t.x < P.x1 && !f) dentro = false; }
  assert.ok(b.trem && t.x > P.x0 - 10, t.x); assert.ok(Math.abs(cima.x - b.x - d) < 2 && cima.y > b.y + 1.5); assert.ok(fechou && dentro); assert.ok(!frente.morto && frente.vida < 100 && Math.abs(frente.z - b.z) > 1.4, frente.vida);
});
