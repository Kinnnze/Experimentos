// Material de cada bloquinho de 0,5 m. `aguenta`: energia (J) para quebrar um. `massa`: kg de um (já descontado o oco).
export const MAT = [
  { nome: 'ar', aguenta: 0, massa: 0 },
  { nome: 'vidro', aguenta: 60, massa: 25, som: 'vidro' },
  { nome: 'madeira', aguenta: 500, massa: 40, som: 'madeira' },
  { nome: 'telha', aguenta: 350, massa: 50, som: 'pedra' },
  { nome: 'reboco', aguenta: 700, massa: 80, som: 'pedra' },
  { nome: 'tijolo', aguenta: 1000, massa: 110, som: 'pedra' },
  { nome: 'concreto', aguenta: 2200, massa: 150, som: 'pedra' },
  { nome: 'aco', aguenta: 9000, massa: 200, som: 'metal' },
  { nome: 'terra', aguenta: 450, massa: 120, som: 'terra' },
  { nome: 'tecido', aguenta: 40, massa: 4, som: 'madeira' },
  { nome: 'marmore', aguenta: 1600, massa: 160, som: 'pedra' },
];
export const M = Object.fromEntries(MAT.map((m, i) => [m.nome, i]));
// O valor guardado num bloquinho é material + 16 × pintura (0 a 15): a pintura é só aparência.
export const matDe = v => v & 15, pinturaDe = v => v >> 4, bloco = (nome, pintura = 0) => M[nome] | pintura << 4;
