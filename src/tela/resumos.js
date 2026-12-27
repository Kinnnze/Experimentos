// Uma linha por botão, para o cartão da flecha e a ajuda. Um `resumo` no próprio módulo vale mais.
export const SOBRE = {
  kingcrimson: 'Vê o que vai acontecer e apaga o tempo. Quem não percebe só vê o relógio saltar.',
  theworld: 'Para o tempo em volta. O que for lançado enquanto isso só anda quando ele volta.',
  mandom: 'Volta 6 segundos tudo o que está em volta. Todos se lembram do que viveram.',
  madeinheaven: 'Rouba Stands em disco. Com a flecha dourada vira C-MOON, e no lugar certo, com a lua alta, vira Made in Heaven.',
  goldexperience: 'Dá vida às coisas. Com a flecha dourada vira Requiem e leva um ataque por vez de volta a zero.',
  killerqueen: 'Transforma em bomba o que toca.',
  d4c: 'Passa entre dimensões e chama o outro eu de quem está por perto.',
  tusk: 'Atira as unhas girando. Cada ato gira melhor que o anterior.',
  wonderofu: 'Quem persegue sofre calamidade. Tudo em volta conspira contra.',
  gojo: 'Infinito: nada chega de verdade. Azul puxa, Vermelho empurra, e os dois juntos apagam.',
};
const R = {
  kingcrimson: { rajada: 'Golpes únicos e pesados.', golpe: 'Corte forte que atravessa.', apagar: 'Apaga o tempo em volta. Outro toque encerra.', epitaph: 'Mostra os golpes que vão chegar. Desviar enfraquece, só apagar evita.', sangue: 'Joga sangue nos olhos e cega.', aparar: 'Segura golpes de frente.' },
  theworld: { rajada: 'Socos em sequência.', parar: 'O tempo para em volta. Longe dali, tudo segue.', facas: 'Lança facas na direção da mira.', golpe: 'Um soco só, com toda a força.', carregar: 'Pega algo pesado e arremessa.', rolo: 'Traz um rolo compressor do alto.' },
  mandom: { rajada: 'Coronhada de perto.', atirar: 'Revólver de seis balas.', voltar: 'Tudo em volta retorna 6 segundos.', voltarJa: 'Volta 6 segundos sem preparo, até caído.', rolar: 'Rola para escapar.', capa: 'Névoa que esconde.' },
  madeinheaven: { rajada: 'Socos em sequência.', disco: 'De perto, arranca o Stand de alguém em disco.', memoria: 'De perto, arranca a memória e a pessoa para.', acido: 'Joga ácido que derrete.', ilusao: 'Faz o alvo viver um sonho.', revolver: 'Tiro comum, ótimo com discos.', avesso: 'Vira do avesso o que tocar.', gravidade: 'Tudo em volta cai para longe.', baixo: 'Muda para onde o alvo cai.', cair: 'Cai na direção da mira.', acelerar: 'Em volta, o tempo corre cada vez mais.', arranque: 'Avança num piscar.', mola: 'Salto com a gravidade a favor.', facas: 'Facas que o tempo acelera.' },
  tusk: { rajada: 'Unhas giratórias, uma atrás da outra.', leque: 'Cinco unhas abertas em leque.', dourada: 'Segurar aperfeiçoa o giro antes de atirar.', patins: 'Desliza girando pelo chão.', buraco: 'Entra num buraco e sai por outro.', infinita: 'Giro sem fim. Exige muita velocidade: correr, deslizar ou cair.' },
  d4c: { rajada: 'Golpes de mão aberta em sequência.', revolver: 'Seis balas, e recarrega sozinho.', bandeira: 'O pano prensa contra o chão ou a parede e leva a outra dimensão. De novo, volta.', outroeu: 'Traz outro Valentine para lutar junto. Se cair, continua nele.', vizinho: 'Traz a outra versão do alvo. Se as duas se tocam, somem.', lovetrain: 'Parede de luz: o golpe que entra sai em outra pessoa.' },
  goldexperience: { rajada: 'Socos em sequência.', soco: 'A mente do alvo corre e o corpo não acompanha.', arvore: 'Uma árvore cresce no ponto da mira.', bicho: 'Vira bicho o que está perto. Bater nele machuca quem bateu.', curar: 'Refaz o corpo aos poucos.', pedra: 'Pedra que vira escorpião no caminho.' },
  killerqueen: { rajada: 'Socos fortes de perto.', bomba: 'Um toque marca, outro detona.', sheer: 'Tanque que persegue o calor.', bolha: 'Segurar enche uma bolha que explode.', guarda: 'Segura golpes de frente.', poeira: 'Planta a bomba em alguém. Quem chega perto explode, e tudo em volta retorna à hora do plantio.' },
  wonderofu: { rajada: 'Golpes de bengala.', aparar: 'Desvia o golpe na hora certa.', tocar: 'Passa o azar para um objeto.', diretor: 'Mostra o doutor de costas. Quem olha, persegue.', reflexo: 'Aparece adiante, pelo reflexo.', lei: 'A calamidade se espalha e vai atrás de quem persegue por perto.' },
  gojo: { rajada: 'Socos puxados pelo Azul.', infinito: 'Segurar mantém: nada encosta.', azul: 'Puxa tudo para um ponto.', passo: 'Encurta o espaço e aparece adiante.', vermelho: 'Empurra tudo com força.', roxo: 'Apaga o que estiver no caminho.', vazio: 'Domínio: quem está dentro não consegue agir.' },
};
export const resumoDe = (id, b) => b.resumo || R[id]?.[b.id] || '';
export const semResumo = S => S.botoes.filter(b => !resumoDe(S.id, b)).map(b => b.id);

// Como cada tipo de dano aparece em "Últimos golpes". O que faltar aqui aparece como "Golpe".
const GOLPES = { zona: 'Fora da área', queda: 'Queda', batida: 'Batida', choque: 'Objeto arremessado', caco: 'Estilhaço de prédio', esmagado: 'Esmagado', carro: 'Atropelado', explosao: 'Explosão', soco: 'Soco', golpe: 'Soco forte', stand: 'Socos de Stand', bala: 'Tiro', faca: 'Faca', corte: 'Corte', cutilada: 'Cutilada', unha: 'Unha', giroInfinito: 'Giro sem fim', buraco: 'Buraco', roxo: 'Roxo', vermelho: 'Vermelho', azul: 'Azul', calamidade: 'Calamidade', bengala: 'Bengala', bomba: 'Bomba', sheer: 'Sheer Heart Attack', bolha: 'Bolha', destino: 'Bites the Dust', btd: 'Bites the Dust', aniquilacao: 'Outro eu encontrado', duplicata: 'Outro eu encontrado', desgraca: 'Desgraça do Love Train', reflexo: 'Golpe devolvido', acido: 'Ácido', avesso: 'Virado do avesso', coronha: 'Coronhada', granada: 'Granada', bastao: 'Bastão', arrancar: 'Parte arrancada', estilhaco: 'Previsão cumprida', fogo: 'Fogo' };
export const nomeGolpe = t => GOLPES[t] || 'Golpe';
