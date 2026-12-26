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
