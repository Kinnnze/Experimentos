// As leis do mundo. Um poder nunca diz "o que acontece com fulano": ele acrescenta uma lei, e o resultado
// sai da soma de todas. Cada lista guarda funções, chamadas na ordem de `peso`.
export const leis = {
  ritmo: [],      // (w, e, r) => r        quão rápido o tempo passa para `e` (1 normal, 0 parado, >1 acelerado)
  espaco: [],     // (w, e, d) => void     altera d = {x,y,z}, o passo que `e` daria neste instante (métrica do espaço)
  forca: [],      // (w, e, a) => void     soma aceleração (m/s²) em a = {x,y,z}
  contato: [],    // (w, a, b, c) => bool  antes de dois corpos trocarem energia; c = {E, nx, ny, nz, x, y, z, vrel}; false: não se tocam
  dano: [],       // (w, alvo, d) => void  altera d = {E, dano, autor, tipo, x, y, z}; zerar d.dano anula
  consciencia: [],// (w, l) => bool        false: `l` não vive este instante (tempo parado, apagado...). Para ele, foi um salto
  comando: [],    // (w, l, cmd) => void   altera o que `l` consegue fazer agora
  visivel: [],    // (w, observador, coisa) => bool|undefined   quem enxerga o quê (coisa = entidade, campo ou evento)
  passo: [],      // (w, dt) => void       uma vez por instante, depois dos corpos
};
export function lei(tipo, f, peso = 0) { f.peso = peso; leis[tipo].push(f); leis[tipo].sort((a, b) => a.peso - b.peso); return f; }
export function ritmoDe(w, e) { let r = 1; for (const f of leis.ritmo) r = f(w, e, r); return r; }
export function consciente(w, l) { for (const f of leis.consciencia) if (f(w, l) === false) return false; return true; }
export function podeTocar(w, a, b, c) { for (const f of leis.contato) if (f(w, a, b, c) === false) return false; return true; }
// O padrão: só quem tem Stand enxerga Stand. Coisas com `soDe` só aparecem para esse lutador.
export function enxerga(w, obs, coisa) {
  if (coisa.soDe !== undefined && coisa.soDe !== obs?.id) return false;
  if (coisa.deStand && obs && !obs.stand) return false;
  for (const f of leis.visivel) { const r = f(w, obs, coisa); if (r !== undefined) return r; }
  return true;
}
