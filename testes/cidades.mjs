// Confere cidades inteiras: node testes/cidades.mjs [sementes...]. O teste comum usa 5; aqui, sem dizer quais, vão 40.
import { criarCidade } from '../src/sim/cidade/index.js'; import { alturaEm, solidoEm } from '../src/sim/voxel.js'; import { cabe } from '../src/ia/caminho.js'; import { vistoria } from '../src/sim/cidade/vistoria.js'; import { pathToFileURL } from 'node:url';
// Quintal sem saída: de todo chão a céu aberto se anda ou pula até a rua?
export function quintais(w) {
  const n = w.lado * 2, H = new Float32Array(n * n).fill(NaN), v = new Uint8Array(n * n), ruim = []; // H: pés de quem para ali, no chão ou em cima de mureta
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) { const x = i * .5, z = j * .5, h = alturaEm(w, x, z); for (let k = 0; k < 5; k++) if (cabe(w, x, h + (k ? k * .5 + .06 : 0), z)) { H[j * n + i] = h + (k ? k * .5 + .06 : 0); break; } }
  const espalha = (c, f) => { const o = [c]; v[c] = 1; for (let q = 0; q < o.length; q++) for (const d of [1, -1, n, -n]) { const k = o[q] + d; if (!v[k] && H[k] === H[k] && f(H[k], H[o[q]])) { v[k] = 1; o.push(k); } } return o; };
  const P = w.cidade.pontosDeNascimento[0]; espalha(Math.round(P.z * 2) * n + Math.round(P.x * 2), (de, para) => para - de <= 1.28); // de trás para a frente: quem consegue chegar à rua
  for (let c = 0; c < n * n; c++) if (!v[c] && H[c] === H[c]) { const o = espalha(c, (a, b) => Math.abs(a - b) <= 1.28); if (o.length < 24) continue; let ceu = 0; for (const k of o) { let y = 3; for (; y < 30; y += 1.5) if (solidoEm(w, k % n / 2, H[k] + y, (k / n | 0) / 2)) break; if (y >= 30) ceu++; } if (ceu > o.length * .5) ruim.push([c % n / 2, (c / n | 0) / 2, o.length / 4]); }
  return ruim;
}
export function conferir(semente) { // lista de problemas; vazia se está tudo certo
  const w = criarCidade({ semente }), r = [], o = vistoria(w); for (const k in o) for (const v of o[k]) r.push([semente, k, ...v].join(' ')); for (const q of quintais(w)) r.push([semente, 'quintal', ...q].join(' '));
  const becos = [...w.est.values()].filter(e => e.info?.beco), ligados = new Set(w.cidade.nav.est); if (becos.length < 10) r.push([semente, 'poucos becos', becos.length].join(' ')); for (const e of becos) if (!ligados.has(e.id)) r.push([semente, 'beco solto', e.x, e.z].join(' ')); return r;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const L = process.argv.slice(2).map(Number); if (!L.length) for (let i = 1; i <= 40; i++) L.push(i); let n = 0; for (const s of L) { const r = conferir(s); n += r.length; console.log(s, r.length ? r.join('\n  ') : 'certo'); } process.exitCode = n ? 1 : 0;
}
