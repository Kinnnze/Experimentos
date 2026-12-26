// Dificuldade é leitura, reação e mira. Nunca vida nem dano.
/* reacao: s até notar algo novo · erro: rad de desvio da mira ao começar · foco: s para a mira assentar · giro: s de atraso ao virar a mira
   hz: decisões por segundo · combo: passos de sequência que consegue emendar · leitura: chance de entender e explorar o que o outro faz · ruido: escolhas piores */
export const NIVEIS = {
  facil: { nome: 'Fácil', reacao: [0.42, 0.62], erro: 0.16, piso: 0.05, foco: 1.8, giro: 0.17, hz: 3.5, combo: 2, leitura: 0.1, ruido: 0.4, esquiva: 0.2, passoLuta: 0.45 },
  normal: { nome: 'Normal', reacao: [0.27, 0.38], erro: 0.085, piso: 0.026, foco: 1.1, giro: 0.11, hz: 5, combo: 3, leitura: 0.45, ruido: 0.2, esquiva: 0.5, passoLuta: 0.75 },
  dificil: { nome: 'Difícil', reacao: [0.15, 0.22], erro: 0.04, piso: 0.01, foco: 0.65, giro: 0.065, hz: 7, combo: 99, leitura: 0.9, ruido: 0.06, esquiva: 0.88, passoLuta: 1 },
  pesadelo: { nome: 'Pesadelo', reacao: [0.11, 0.15], erro: 0.022, piso: 0.005, foco: 0.4, giro: 0.045, hz: 8, combo: 99, leitura: 1, ruido: 0.02, esquiva: 1, passoLuta: 1 },
};
export const nivelDe = l => NIVEIS[l.ia.dificuldade] || NIVEIS.dificil;
// Pesos ajustados em testes/torneio.mjs (evolução simples em lutas sem tela).
export const PESOS = {
  limiar: 0.3,     // valor mínimo para apertar um botão
  combo: 1.12,     // quanto uma sequência pronta vale mais que o botão solto
  recuo: 0.33,     // abaixo desta vantagem estimada, sai da luta
  volta: 0.52,     // acima desta, volta
  lateral: 0.9,    // quanto anda de lado dentro da distância ideal
  troca: 1.05,     // s médios entre trocas de lado
  pulo: 0.1,       // pulos por segundo sem motivo, para não ser previsível
  reserva: 0.2,    // fôlego guardado para defesa
  punir: 0.22,     // coragem a mais enquanto o poder grande do outro recarrega
  respeito: 0.5,   // o quanto evita a distância preferida do outro
  parede: 0.35,    // o quanto busca prender o alvo contra a parede
  aprende: 0.35,   // peso do que já deu certo ou errado nesta partida
  colar: 0.55,     // avanço extra quando o outro está tonto, preparando ou de costas
};
export const pesosDe = l => l.ia.pesos || PESOS;
