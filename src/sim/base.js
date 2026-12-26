// Medidas do jogo: metro, segundo, quilo, joule. O alto é +y.
export const DT = 1 / 60, G = 9.8, VOX = 0.5; // VOX: lado do bloquinho de que tudo é feito
export const RAIO = 0.45, MASSA = 60, VIDA = 100;
export const TAU = Math.PI * 2;
export const limitar = (v, a, b) => v < a ? a : v > b ? b : v;
export const mistura = (a, b, k) => a + (b - a) * k;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const girarPara = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
// Todo acaso da simulação passa por aqui e mora no mundo: assim a previsão e a volta no tempo são exatas.
export function sorteio(w) {
  let t = w.rng = (w.rng + 0x6d2b79f5) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
export const entre = (w, a, b) => a + sorteio(w) * (b - a);
export const escolher = (w, l) => l[Math.floor(sorteio(w) * l.length)];
// Cópia de dado puro. Vetores tipados e funções não entram no estado que é copiado.
// O que está congelado (Object.freeze) nunca muda, então é compartilhado em vez de copiado.
export function clonar(o) {
  if (o === null || typeof o !== 'object' || Object.isFrozen(o)) return o;
  if (Array.isArray(o)) { const r = new Array(o.length); for (let i = 0; i < o.length; i++) r[i] = clonar(o[i]); return r; }
  const r = { ...o }; for (const k in r) { const v = r[k]; if (v !== null && typeof v === 'object') r[k] = clonar(v); } return r;
}
// Cópia que reaproveita uma cópia anterior: todo galho que não mudou desde `v` volta sendo o próprio `v`, sem gastar memória.
// `v` nunca é alterado. Só vale para guardar: quem recebe também não pode mexer no resultado (clone antes de usar).
const mesmo = (a, b) => a === b ? a !== 0 || 1 / a === 1 / b : a !== a && b !== b;
export function clonarSobre(o, v) {
  if (o === null || typeof o !== 'object' || o === v) return o; if (v === null || typeof v !== 'object') return clonar(o);
  if (Array.isArray(o)) {
    if (!Array.isArray(v)) return clonar(o); const n = o.length, nv = v.length; let r = n === nv ? null : new Array(n), j = 0;
    for (let i = 0; i < n; i++) {
      const a = o[i]; let c = a;
      if (a !== null && typeof a === 'object') { let b = i < nv ? v[i] : null; if (a.id !== undefined) { let k = j; while (k < nv && v[k]?.id !== a.id) k++; if (k < nv) { b = v[k]; j = k + 1; } else b = null; if (a.parado === false) b = null; } c = clonarSobre(a, b); } // listas de coisas com id: acha a mesma coisa, mesmo que outras tenham saído do meio. Corpo acordado mudou com certeza
      if (r === null) { if (mesmo(c, v[i])) continue; r = new Array(n); for (let q = 0; q < i; q++) r[q] = v[q]; } r[i] = c;
    }
    return r === null ? Object.isFrozen(o) ? o : v : r;
  }
  if (Array.isArray(v)) return clonar(o);
  let n = 0, r = null; for (const k in o) { const a = o[k]; if (a !== null && typeof a === 'object' ? clonarSobre(a, v[k]) !== v[k] : !mesmo(a, v[k])) { n = -1; break; } n++; }
  if (n >= 0) { const K = Object.keys(o), V = Object.keys(v); if (n === V.length) { let i = 0; while (i < n && K[i] === V[i]) i++; if (i === n) return v; } } // a ordem das chaves também conta
  if (Object.isFrozen(o)) return o; r = { ...o }; for (const k in r) { const a = r[k]; if (a !== null && typeof a === 'object') r[k] = clonarSobre(a, v[k]); } return r;
}
