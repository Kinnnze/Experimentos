import test from 'node:test'; import assert from 'node:assert';
import { criarCidade, rota, noPerto, passarTransito } from '../src/sim/cidade/index.js'; import { alturaEm, solidoEm, superficieEm, SUP } from '../src/sim/voxel.js'; import { criarLutador, passo } from '../src/sim/mundo.js';
let ms = performance.now(); const w = criarCidade({ semente: 1 }); ms = performance.now() - ms; const N = w.cidade.nav, C = w.cidade;
const soma = q => { let h = 7; const f = v => { h = Math.imul(h ^ v, 16777619) >>> 0; }; for (const e of q.est.values()) { f(e.x * 2); f(e.z * 2); for (let i = 0; i < e.mat.length; i += 3) f(e.mat[i]); } for (let i = 0; i < q.terreno.alt.length; i += 5) f(q.terreno.alt[i] * 1000 | 0); for (const p of q.props) f((p.x + p.z * 31) * 100 | 0); return [h, q.rng, q.props.length, q.corpos.length, q.cidade.nav.n].join(); };
test('mesma semente, mesma cidade; outra semente, outra cidade', () => { const a = soma(w); assert.equal(soma(criarCidade({ semente: 1 })), a); assert.notEqual(soma(criarCidade({ semente: 2 })), a); });
test('geração e memória no orçamento', () => { let b = w.terreno.alt.byteLength + w.terreno.sup.byteLength; for (const e of w.est.values()) b += e.mat.length; for (const k in N) b += N[k]?.byteLength || 0; assert.ok(b < 50e6, b); assert.ok(ms < 3000, ms); assert.ok(w.est.size > 700); });
test('toda construção está no chão e nada flutua', () => {
  const ruim = []; for (const e of w.est.values()) {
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
