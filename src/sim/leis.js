// As leis do mundo. Um poder nunca diz "o que acontece com fulano": ele acrescenta uma lei, e o resultado
// sai da soma de todas. Cada lista guarda funções, chamadas na ordem de `peso`.
export const leis = {
  ritmo: [],      // (w, e, r) => r        quão rápido o tempo passa para `e` (1 normal, 0 parado, >1 acelerado)
  espaco: [],     // (w, e, d) => void     altera d = {x,y,z}, o passo que `e` daria neste instante (métrica do espaço)
  metrica: [],    // (w, a, b, d) => d     distância que o espaço cobra de a até b
  sabe: [],       // (w, l, assunto, alvo) => bool   se `l` tem como saber disso (a IA pergunta, para não trapacear)
  forca: [],      // (w, e, a) => void     soma aceleração (m/s²) em a = {x,y,z}
  contato: [],    // (w, a, b, c) => bool  antes de dois corpos trocarem energia; c = {E, nx, ny, nz, x, y, z, vrel}; false: não se tocam
  dano: [],       // (w, alvo, d) => void  altera d = {E, dano, autor, tipo, x, y, z}; zerar d.dano anula
  morte: [],      // (w, l, d) => bool     false: esta queda não acontece (a lei já deixou `l` vivo de outro jeito)
  consciencia: [],// (w, l) => bool        false: `l` não vive este instante (tempo parado, apagado...). Para ele, foi um salto
  comando: [],    // (w, l, cmd) => void   altera o que `l` consegue fazer agora
  visivel: [],    // (w, observador, coisa) => bool|undefined   quem enxerga o quê (coisa = entidade, campo ou evento)
  ideia: [],      // (w, l, ctx, r) => void  sugestões de botão para os bots que valem para qualquer Stand: r.push({ botao, valor, segura, mira, mover })
  passo: [],      // (w, dt) => void       uma vez por instante, depois dos corpos
};
export function lei(tipo, f, peso = 0) { f.peso = peso; leis[tipo].push(f); leis[tipo].sort((a, b) => a.peso - b.peso); return f; }
export function ritmoDe(w, e) { let r = 1; for (const f of leis.ritmo) r = f(w, e, r); return r; }
export function consciente(w, l) { for (const f of leis.consciencia) if (f(w, l) === false) return false; return true; }
// `camada`: dimensão onde a coisa está (ausente = a de todos). Camadas diferentes não se tocam nem se veem.
export const mesmaCamada = (a, b) => (a.camada || 0) === (b.camada || 0);
// Quem só pergunta "encostou?" pode mandar apenas { E }: o rumo (de a para b) e o ponto saem daqui. Uma lei que desvia o golpe usa os dois, e sem eles o empurrão viraria NaN.
export function podeTocar(w, a, b, c) {
  if (!mesmaCamada(a, b)) return false; if (c.nx === undefined) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z) || 1; c.nx = x / d; c.ny = y / d; c.nz = z / d; c.x ??= a.x; c.y ??= a.y; c.z ??= a.z; }
  for (const f of leis.contato) if (f(w, a, b, c) === false) return false; return true;
}
// Distância que o mundo realmente cobra entre dois pontos. Explosão, atração e alcance usam esta, não a reta:
// um espaço esticado (Infinito) enfraquece tudo que o atravessa, sem regra especial.
export function distReal(w, a, b) { let d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); for (const f of leis.metrica) d = f(w, a, b, d); return d; }
// Devolve true, false ou 'vulto'. Quem não tem Stand vê os Stands dos outros só como uma sombra transparente
// (corpos e campos com `deStand`), sem detalhe nenhum. Coisas com `soDe` só aparecem para esse lutador.
export function enxerga(w, obs, coisa) {
  if (!obs) return true; if (!mesmaCamada(obs, coisa) && (coisa.camada !== undefined || w.camadas?.[obs.camada]?.semCenario) && !coisa.casca) return false; // de um lugar fechado não se vê a cidade; a casca se vê dos dois lados
  if (coisa.soDe !== undefined && coisa.soDe !== obs.id) return false;
  for (const f of leis.visivel) { const r = f(w, obs, coisa); if (r !== undefined) return r; }
  return coisa.deStand && !obs.stand && coisa.quem !== obs.id ? 'vulto' : true;
}
export function sabe(w, l, assunto, alvo) { for (const f of leis.sabe) { const r = f(w, l, assunto, alvo); if (r !== undefined) return r; } return true; }
