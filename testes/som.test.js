// O som não pode apontar para gravação que não existe, nem pesar demais.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, statSync, readFileSync, readdirSync } from 'node:fs';
import { TOMADAS, RECEITAS } from '../src/som/receitas.js'; import { arquivos } from '../src/som/gravacoes.js'; import { somDoFato, criarSom } from '../src/som/index.js';
const P = new URL('../sons/', import.meta.url), todos = [...arquivos(), 'musicaCalma', 'musicaTensa'];
test('toda gravação existe, tem crédito e o conjunto é leve', () => {
  const cred = readFileSync(new URL('CREDITOS.md', P), 'utf8'); let peso = 0; for (const n of todos) { assert.ok(existsSync(new URL(n + '.mp3', P)), n); assert.ok(cred.includes('`' + n + '`'), 'crédito ' + n); peso += statSync(new URL(n + '.mp3', P)).size; }
  assert.ok(peso < 2.6e6, peso + ' bytes'); assert.deepEqual(readdirSync(P).filter(a => a.endsWith('.mp3') && !todos.includes(a.slice(0, -4))), []);
});
test('toda camada usa gravação conhecida e toda gravação serve para algo', () => { const usa = new Set(['cidade']); for (const n in RECEITAS) for (const c of RECEITAS[n]) { assert.ok(TOMADAS[c.s], `${n}: ${c.s}`); usa.add(c.s); } for (const n in TOMADAS) assert.ok(usa.has(n), n + ' sobrando'); });
test('todo fato leva a uma receita', () => {
  const casos = [{ t: 'dano', tipo: 'bala' }, { t: 'dano', tipo: 'queda' }, { t: 'dano', tipo: 'zona' }, { t: 'dano', tipo: 'golpe', n: 9 }, { t: 'soco', E: 400 }, { t: 'soco', E: 1200 }, { t: 'soco', E: 5000 }, { t: 'soco', serra: true }, { t: 'soco', arma: 'revolver' }, { t: 'explosao', E: 1e5, tipo: 'bomba' }, { t: 'baque', E: 1e5 }, { t: 'pousou', E: 9000 }, { t: 'tiro', tipo: 'bala' }, { t: 'tiro', tipo: 'faca' }, { t: 'stand', nivel: 2 }, { t: 'vida', especie: 'arvore' }, { t: 'loveTrain', ligado: true }, { t: 'dominio', fase: 'abre' }, { t: 'tempoApagado', fase: 'fim' }, { t: 'acelerou', liga: true }, { t: 'gravidade', liga: true }];
  const fonte = readFileSync(new URL('../src/som/index.js', import.meta.url), 'utf8'), trecho = fonte.slice(fonte.indexOf('const FATOS'), fonte.indexOf('// Nome desconhecido')); for (const m of trecho.matchAll(/(\w+): (?:\[|f =>)/g)) casos.push({ t: m[1] });
  for (const f of casos) { const s = somDoFato(f); if (s) assert.ok(RECEITAS[s.s], `${f.t} → ${s.s}`); } for (const m of fonte.matchAll(/\/i, '(\w+)'/g)) assert.ok(RECEITAS[m[1]], m[1]);
});
test('sem áudio no aparelho, nada quebra', () => { const som = criarSom({ ajustes: { v: { volume: 80, musica: 50 }, aoMudar() {} } }); som.ligar(); som.zerar(); som.pausar(true); assert.ok(!som.tocar('murro')); som.fatos({}, null, [{ t: 'soco' }]); som.atualizar(null, null, null, .016, { modo: 'menu' }); assert.equal(som.prontos, 0); });

// ---------- áudio de mentira: guarda o que tocou e recusa número inválido, como o navegador ----------
const A = { t: 0, tocou: [], ouve: {}, hidden: false, falha: new Set() }, fin = (...a) => { for (const x of a) if (!Number.isFinite(x)) throw new TypeError('número inválido'); };
const par = () => ({ value: 1, setTargetAtTime: fin, setValueAtTime: fin, linearRampToValueAtTime: fin, cancelScheduledValues: fin });
class No { constructor() { for (const k of ['gain', 'frequency', 'pan', 'playbackRate', 'threshold', 'ratio', 'attack', 'release', 'knee']) this[k] = par(); } connect(n) { return n; } start(t = A.t) { fin(t); this.fim = 1e9; A.tocou.push(this); } stop(t) { fin(t); this.fim = t; } }
class Ctx { constructor() { this.state = 'suspended'; A.ctx = this; } get currentTime() { return A.t; } async resume() { if (A.toque) this.state = 'running'; } suspend() { this.state = 'suspended'; } } for (const k of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'StereoPanner', 'BufferSource']) Ctx.prototype['create' + k] = () => new No();
async function comAudio(f) {
  const g = globalThis, antes = ['AudioContext', 'OfflineAudioContext', 'AudioBuffer', 'document', 'fetch'].map(k => [k, Object.getOwnPropertyDescriptor(g, k)]), por = (k, v) => Object.defineProperty(g, k, { value: v, configurable: true, writable: true }); Object.assign(A, { t: 10, tocou: [], ouve: {}, toque: false, falha: new Set() });
  por('AudioContext', Ctx); por('OfflineAudioContext', class { async decodeAudioData(b) { return b; } }); por('AudioBuffer', class { duration = 1; nome = 'avesso'; copyToChannel() {} }); por('fetch', async u => { const n = u.split('/').pop().slice(0, -4); if (A.falha.has(n)) throw new Error('sem rede'); return { ok: true, arrayBuffer: async () => ({ nome: n, duration: 1, length: 32000, sampleRate: 32000, numberOfChannels: 1, getChannelData: () => new Float32Array(1) }) }; });
  por('document', { get hidden() { return A.hidden; }, addEventListener: (t, h) => { (A.ouve[t] ||= []).push(h); } }); const manda = t => A.ouve[t].forEach(h => h({}));
  try { const som = criarSom({ ajustes: { v: { volume: 80, musica: 0 }, aoMudar() {} } }); await f(som, manda, ms => new Promise(r => setTimeout(r, ms))); } finally { for (const [k, d] of antes) if (d) Object.defineProperty(g, k, d); else delete g[k]; }
}
const pronto = async (som, manda, espera) => { A.toque = true; som.ligar(); for (let i = 0; i < 500 && som.prontos < arquivos().length; i++) await espera(20); };
const nomes = () => A.tocou.map(s => s.buffer.nome.replace(/\d+$/, '')), limpa = () => { A.tocou = []; A.t += 5; };
const mundoVazio = o => ({ lutadores: [], campos: [], corpos: [], tiros: [], camadas: {}, tempo: {}, lado: 300, ...o }), eu = { id: 'l1', tipo: 'lutador', x: 0, y: 0, z: 0, vida: 100, vidaMax: 100, stand: {} };

test('áudio: um toque solta, segundo plano cala, e outro toque religa se o aparelho tirar', () => comAudio(async (som, manda, espera) => {
  som.ligar(); assert.notEqual(som.contexto.state, 'running'); A.toque = true; manda('pointerup'); await espera(1); assert.equal(som.contexto.state, 'running');
  A.hidden = true; manda('visibilitychange'); assert.equal(som.contexto.state, 'suspended'); A.hidden = false; manda('visibilitychange'); await espera(1); assert.equal(som.contexto.state, 'running'); som.contexto.suspend(); manda('touchend'); await espera(1); assert.equal(som.contexto.state, 'running');
}));
test('o golpe de quem joga soa mesmo com outro igual no mesmo instante, e o mais forte vence o fraco', () => comAudio(async (som, manda, espera) => {
  await pronto(som, manda, espera); const w = mundoVazio({ lutadores: [eu] }), d = (autor, alvo, n) => ({ t: 'dano', x: 3, y: 0, z: 0, autor, alvo, n }); som.fatos(w, eu, [d('l2', 'l3', 9)]); const a = A.tocou.length; som.fatos(w, eu, [d('l1', 'l3', 2)]); assert.ok(A.tocou.length > a, 'meu golpe calado'); const b = A.tocou.length; som.fatos(w, eu, [d('l1', 'l4', 40)]); assert.ok(A.tocou.length > b, 'golpe forte calado pelo fraco');
  limpa(); som.fatos(w, eu, [{ ...d('l1', 'l3', 9), x: 90 }]); assert.ok(A.tocou.length, 'acertar de longe'); limpa(); som.fatos(w, eu, [{ ...d('l2', 'l3', 9), x: 90 }]); assert.equal(A.tocou.length, 0);
}));
test('morrer, derrubar, vencer e perder soam diferente, e a partida velha não soa na nova', () => comAudio(async (som, manda, espera) => {
  await pronto(som, manda, espera); const w = mundoVazio({ lutadores: [eu] }), ouvir = f => { limpa(); som.fatos(w, eu, [f]); return nomes(); }, p = { x: 0, y: 0, z: 0 };
  assert.ok(ouvir({ t: 'morreu', ...p, alvo: 'l1', autor: 'l2' }).includes('piano')); assert.ok(ouvir({ t: 'morreu', ...p, alvo: 'l2', autor: 'l1' }).includes('tamborGrande')); assert.ok(!ouvir({ t: 'morreu', ...p, alvo: 'l2', autor: 'l3' }).includes('tamborGrande'));
  assert.ok(ouvir({ t: 'fim', ...p, vencedor: 'l1' }).includes('carrilhao')); assert.ok(!ouvir({ t: 'fim', ...p, vencedor: 'l2' }).includes('carrilhao')); assert.ok(A.tocou.length); som.zerar(); assert.ok(A.tocou.every(s => s.fim < A.t + 1), 'som da partida anterior continua');
}));
test('ouvir não é ver: sangue nos olhos não ensurdece, outro lugar não vaza, e o Vazio se ouve abrir', () => comAudio(async (som, manda, espera) => {
  await pronto(som, manda, espera); const soco = { t: 'soco', x: 6, y: 0, z: 0, quem: 'l2', E: 1000 }, ouvir = (e, f, w = mundoVazio({ lutadores: [e] })) => { limpa(); som.fatos(w, e, [f]); return A.tocou.length > 0; };
  assert.ok(ouvir({ ...eu, cego: 3 }, soco)); assert.ok(!ouvir(eu, { ...soco, camada: 'vazio:k1' })); assert.ok(!ouvir({ ...eu, camada: 'vazio:k1' }, soco)); const abre = { t: 'dominio', fase: 'abre', x: 5, y: 0, z: 0, r: 12, quem: 'l1', camada: 0 }, w = mundoVazio({ lutadores: [eu], campos: [{ id: 'k1', tipo: 'vazio', x: 5, y: 0, z: 0, r: 12 }], camadas: { 'vazio:k1': { semCenario: true, chao: 0 } } });
  assert.ok(ouvir({ ...eu, camada: 'vazio:k1' }, abre, w), 'dentro'); assert.ok(ouvir({ ...eu, x: -20 }, abre, w), 'fora'); assert.ok(ouvir({ ...eu, camada: 'vazio:k1' }, { t: 'zonaFecha', x: 0, y: 0, z: 0 }, w));
}));
test('poder com círculo: dentro é junto do ouvido, fora vem da borda, e o que nasce no tempo parado não sai dele', () => comAudio(async (som, manda, espera) => {
  await pronto(som, manda, espera); const parou = { t: 'tempoParou', x: 0, y: 0, z: 0, r: 90, quem: 'l2' }, soco = { t: 'soco', x: 85, y: 0, z: 0, quem: 'l2', E: 1000 }, ouvir = (x, f, tempo = {}) => { limpa(); const e = { ...eu, x }, w = mundoVazio({ lutadores: [e], tempo }); som.atualizar(null, null, null, .016, { modo: 'menu' }); som.atualizar(w, e, { x, y: 2, z: 0, dir: { x: 1, z: 0 } }, .016); A.tocou = []; som.fatos(w, e, [f]); return A.tocou.length; };
  assert.ok(ouvir(10, parou)); assert.ok(ouvir(120, parou), 'fora, perto da borda'); assert.equal(ouvir(380, parou), 0, 'fora e longe'); const P = { parado: { l2: { x: 0, z: 0, r: 90 } } }; assert.ok(ouvir(95, soco), 'sem tempo parado'); assert.equal(ouvir(95, soco, P), 0, 'vazou do tempo parado'); assert.ok(ouvir(80, soco, P)); assert.ok(ouvir(95, { ...soco, x: 96 }, P));
}));
test('tempo parado abafa só quem está nele, e atravessar a borda soa uma vez', () => comAudio(async (som, manda, espera) => {
  await pronto(som, manda, espera); limpa(); const P = { x: 0, z: 0, r: 90 }, e = { ...eu, livreNoTempo: 5 }, w = mundoVazio({ lutadores: [e], tempo: { parado: { l2: P } } }), anda = x => { e.x = x; A.t += 1; A.tocou = []; som.atualizar(w, e, { x, y: 2, z: 0, dir: { x: 1, z: 0 } }, .016); return nomes().filter(n => n === 'sininho').length; };
  await import('../src/stands/theworld.js'); assert.equal(anda(100), 0); assert.equal(som.estado, 'normal'); assert.equal(anda(89), 1, 'entrou'); assert.equal(som.estado, 'parado'); assert.equal(anda(90.2), 0, 'na linha não fica batendo'); assert.equal(anda(89.8), 0); assert.equal(anda(92), 1, 'saiu'); assert.equal(som.estado, 'normal'); delete w.tempo.parado; assert.equal(anda(80), 0); w.tempo.parado = { l2: P }; assert.equal(anda(80), 0, 'nasceu em volta: não atravessou');
}));
test('trem: anda e soa, para e cala, some no tempo parado de quem está fora, e descarrilar soa uma vez', () => comAudio(async (som, manda, espera) => {
  await pronto(som, manda, espera); limpa(); const t = { linha: 0, z: 10, a: 0, b: 200, x: 20, s: 1, v: 11, espera: 0, preso: 0 }, b = { id: 'c1', est: 'e1', x: 32, y: 1, z: 10, m: 9000, trem: t }, e = { ...eu, x: 40 }, w = mundoVazio({ lutadores: [e], corpos: [b], est: new Map([['e1', { nx: 48 }]]), cidade: { passagens: [{ x0: 66, x1: 76, z0: 0, z1: 14 }] } });
  const roda = (s, v) => { limpa(); for (let i = 0; i < s * 60; i++) { t.v = v; t.x += v / 60; b.x = t.x + 12; A.t += 1 / 60; som.atualizar(w, e, { x: e.x, y: 2, z: 0, dir: { x: 1, z: 0 } }, 1 / 60); } return nomes(); };
  const n = roda(3, 11); for (const q of ['tremRoda', 'trilho', 'cancela', 'tremBuzina']) assert.ok(n.includes(q), q); assert.ok(n.length < 20); assert.ok(A.tocou.every(s => !s.loop || s.buffer.nome === 'cidade')); t.x = 120; roda(1, 0); assert.deepEqual(roda(3, 0).filter(q => /trem|trilho/.test(q)), []);
  w.tempo.parado = { l2: { x: 130, z: 0, r: 30 } }; t.x = 110; assert.deepEqual(roda(1, 5).filter(q => /trem|trilho/.test(q)), []); delete w.tempo.parado; t.x = 40; roda(.1, 5); delete b.trem; assert.ok(roda(.1, 0).includes('engate')); assert.ok(!roda(.1, 0).includes('engate'));
}));
