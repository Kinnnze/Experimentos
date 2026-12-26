# Stands do tempo: pesquisa e proposta
King Crimson, The World, Mandom, Made in Heaven, Gold Experience (e Requiem), Killer Queen.

**Como ler.** `[C]` = confirmado na obra ou em databook, com fonte. `[A]` = só no anime. `[F]` = interpretação de fãs ou inferência. `[J]` = decisão de jogo, não vem da obra. `cap.` = numeração contínua da JoJo Wiki (Partes 3 a 5); `SO` = Stone Ocean, `SBR` = Steel Ball Run. A fonte de um capítulo fica em `https://jojowiki.com/Chapter_520`, `.../SO_Chapter_150` ou `.../SBR_Chapter_34`. Li resumos e citações da wiki, não as páginas do mangá. As cores e efeitos descritos como "visto" vêm de quadros e GIFs do anime e do mangá que abri nas galerias da wiki.

## 0. Base comum aos seis
### 0.1 Quem percebe o quê
- [C] Quem não tem Stand **não vê Stands nem os poderes deles**, mas sente o efeito no mundo real: não vê as chamas do Magician's Red, sente o calor. ([Stand](https://jojowiki.com/Stand), cap. 115)
- [C] Stand comum só é ferido por outro Stand. Dano no Stand aparece no corpo da usuária, e o contrário também. Exceção: automáticos, como o Sheer Heart Attack. ([Stand](https://jojowiki.com/Stand))
- [C] A usuária enxerga pelos olhos do Stand (Star Platinum, King Crimson e outros). ([Stand](https://jojowiki.com/Stand))
- [J] Antes da primeira flecha, a jogadora também não vê Stands: só marcas de soco, poeira, sangue, coisas quebrando. Ao pegar a flecha, eles "acendem". Tutorial de graça e fiel.

| Evento | Usuária | Vítima com Stand | Vítima sem Stand | Depois |
|---|---|---|---|---|
| Epitaph | Vê a imagem | Nada | Nada | Só a usuária sabe |
| Tempo apagado | Vive tudo | Não vive nem lembra; nota o salto | Igual | Pistas: gotas, posição, munição |
| Tempo parado | Vive tudo | Nada (só quem para o tempo percebe) | Igual | Vê DIO "teleportar" |
| Mandom | Lembra | **Lembra** | **Lembra** | Todo mundo fica desorientado |
| Made in Heaven | Rápida | Vê o mundo acelerar ao vivo | Igual | Todos lembram |
| Retorno a zero (GER) | Giorno não sabe | A vítima vê os próprios atos voltarem | Não documentado | A vítima lembra |
| Bites the Dust | Kira **não** lembra | Não lembra | **Só a hospedeira lembra** | Atos anteriores viram destino |

**Regra de motor.** Cada evento carrega `percebidoPor(entidade)`. Bot só decide com o que está na própria memória filtrada, nunca com o estado real. Consequência ótima: contra um bot DIO ou Diavolo, a jogadora **não espera congelada**. Os segundos do outro são calculados entre dois quadros e ela só vê o corte. É fiel e tira a frustração.
### 0.2 Leis (os poderes só mexem nestas variáveis)
1. **Ritmo.** Cada entidade tem `r` (tempo próprio por tempo do mundo): `dτ = r·dt`. Normal 1, parado 0, acelerado > 1.
2. **Impulso guardado.** Com `r = 0`, choques somam em `J` (N·s), com ponto de aplicação e energia. Quando `r` volta: `v = v₀ + ΣJ/m`. Nada se perde.
3. **Histórico.** Anel de estados por entidade (posição, velocidade, vida, munição, blocos quebrados). Um só mecanismo para três poderes: Mandom volta **tudo 6 s**; Bites the Dust volta **tudo até uma âncora**; GER volta **só um ator**.
4. **Contato.** Energia `E = ½·μ·v²`, com `v` relativa medida no mundo. Dano `D = (c·E − 150 J)/60`, com vida 100. `c`: contundente 1, cortante 3, perfurante 5. Bloqueio com o Stand absorve 70% da energia e gasta fôlego.
5. **Material.** Bloco quebra com: vidro 80 J, madeira 500 J, tijolo 1.800 J, concreto 8.000 J.
6. **Explosão.** Energia `Q` se espalha: cada corpo recebe `Q·A/(4π·r²)` (bolinha A = 0,5 m²). O raio de morte aparece sozinho.
7. **Destino.** Lista de fatos já vistos ou já vividos: `{quem, o quê, quando}`. Epitaph e Bites the Dust só escrevem nela.

Bolinha: 1 m, 40 kg, corre a 7 m/s. Todos os números são [J], ponto de partida para ajuste em simulação de bots.
### 0.3 Stand que não parece travado
Na obra, o Stand é uma pessoa ao lado: flutua, encosta, vira o rosto, posa com a usuária. Regras para todos:
- **Mola amortecida, nunca posição copiada.** Alvo: 0,7 m atrás e 0,4 m ao lado, na altura do ombro. Frequência 1,8 Hz e amortecimento 0,75: atrasa ao arrancar e passa um pouco do ponto ao frear.
- **Olhar independente.** Os olhos viram em 80 ms, a cabeça em 150 ms, o tronco em 300 ms. Olha para a ameaça, não para a frente da usuária.
- **Golpe em 4 tempos:** antecipação, disparo, contato com 40 a 70 ms de pausa, sobra do movimento. O punho sai por curva e o corpo gira junto.
- **Rajada:** 2 a 3 braços fantasmas com rastro e altura sorteada; o tronco balança em contrafase. Nunca dois socos iguais seguidos.
- **Parada viva:** respiração a 0,25 Hz, troca de pose a cada 4 a 7 s, e mãos soltas (bolinhas) com molas próprias.
- **Ligação:** ao invocar, sai de dentro da usuária em 0,2 s, com a aura dela.

## 1. King Crimson (com Epitaph)
Fontes: [King Crimson](https://jojowiki.com/King_Crimson), caps. 516 a 588; anime GW 20, 21, 28, 37.
### Mecânica
- [C] Apaga um trecho de **até uns 10 s**, a partir do instante da ativação (caps. 519 e 521). Pode ser minúsculo: **meio segundo** bastou para as balas do Aerosmith atravessarem Diavolo e matarem Risotto (cap. 548).
- [C] Ativação consciente e na hora. Nenhuma recarga é citada. Na luta com Bucciarati, apaga várias vezes seguidas (caps. 519 a 521).
- [C] No trecho apagado, os outros **seguem agindo como iam agir**. Só Diavolo muda o que faz. Eles não vivem nem lembram do trecho (cap. 520).
- [C] Ataques atravessam Diavolo (cap. 548). Segundo a wiki, ele **também não ataca** ali: se posiciona e golpeia no instante em que o tempo volta.
- [C] Exceção: o próprio sangue. Ele o lança nos olhos do inimigo durante o apagamento, e a cegueira vale depois (cap. 570).
- [F] A fronteira do "não toca" é debatida: há fãs que citam objetos mexidos no trecho apagado ([discussão](https://www.vsbattles.com/threads/king-crimson-and-interaction-with-time-skip.59583/)). Sigo a wiki.
- [C] **Epitaph:** vê "várias dezenas de segundos" à frente, como imagem projetada no cabelo (cap. 544). Mostra só o resultado, sem os passos, em volta da usuária. Doppio viu um pé voando e achou que era o dele; era do Risotto (cap. 545).
- [C] A previsão **é inevitável**, mas dá para reduzir o dano (arrancar a tesoura antes que ela abra) ou apagar o trecho certo. Só muda o destino dele, não o dos outros.
- Falhas [C]: alcance de 2 a 3 m; perde quando o inimigo faz algo cujo sentido ele leu errado (o zíper na coluna, cap. 521).
### Percepção
- Usuária: vê o vazio e os rastros. Vítimas: estão num lugar, depois em outro. Narancia já tem o chocolate na boca, Fugo já segura a garrafa, pássaros "teleportam" (cap. 519).
- [C] **Contra-medida canônica:** Polnareff fere o próprio dedo e conta as gotas. Se de repente há mais gotas, o tempo foi apagado, e ele varre em volta com a espada (cap. 570).
- Epitaph é privado. Outra pessoa vê, no máximo, alguém encarando a própria franja.
### Golpes
- Força A, velocidade A, alcance E. **Não é de rajada:** golpes únicos e quase sempre fatais, soco que atravessa e corte de mão. Quebra uma parede grande com um soco e atira tesouras a ponto de decepar um pé.
- Sem grito de rajada. Fala: "só o resultado permanece" (cap. 520).
### Aparência
- Corpo `#CF2F50`, grade diagonal em relevo e rosto `#E6E1E7`, olhos verdes `#6FDB75`, ombreiras brancas `#E9E2E8` com sombra `#958FA1`, detalhes `#93C44C`. **Testa com o rostinho Epitaph** `#F6B5D5`, borda `#71667E`.
- Bolinha: esfera carmim com grade branca em relevo, ombreiras grandes, dentes sempre à mostra, um segundo rosto na testa que repete o humor. Topo achatado.
- Jeito: maior que a dona, ombros à frente, imponente. Fala pela boca do Stand. Fica **parado por trás** e só então descarrega. Muita antecipação, um golpe só, punho que fica no ar 0,3 s.
### Efeitos
- [A] Visto: a cena escurece com **riscos horizontais magenta** e bordas de cor separadas (imagem corrompida); o cenário some num **vazio preto com estrelas avermelhadas**; King Crimson e Diavolo ganham aura carmim de chama. O inimigo vira **rastro translúcido vermelho-alaranjado** com as posições futuras sobrepostas, e só a parte real do corpo fica nítida.
- [C] Direção do anime: o mundo do King Crimson é "cheio de estrelas vermelhas" ([GW 37](https://jojowiki.com/GW_Episode_37)). O som foi reduzido de propósito até "dizer vagamente que algo deu errado" ([GW 20](https://jojowiki.com/GW_Episode_20)).
- Mangá: fundo azul de espaço, posições empilhadas como "Nu Descendo uma Escada".
- WebGL: trocar céu e chão por cor preta com 400 pontos instanciados; 6 a 8 cópias do inimigo ao longo da trajetória futura, material aditivo `#FF5A3C`, opacidade de 0,08 a 0,4; borda Fresnel carmim com ruído; tela com separação de cor de 3 px por 120 ms. **Vítima:** só corte seco, um quadro com faixa deslocada e um estalo curto no som.
### Botões
| Botão | Lei |
|---|---|
| **Soco** (3 golpes; segurar 0,35 s = corte de mão) | Golpe 2 kg × 35 m/s = 1,2 kJ, dano 18. Corte 4,5 kg × 45 m/s = 4,6 kJ, dano 73; quebra tijolo |
| **Apagar** (segurar 0,5 a 4 s; soltar encerra) | Mundo segue com a intenção já comprometida. Contato entre usuária e resto = 0 nos dois sentidos. Recarga = 3 s + 2 × duração |
| **Epitaph** (liga e desliga, gasta fôlego) | Clone barato da simulação corre 8 s à frente num raio de 40 m. Mostra 1 a 3 imagens paradas, sem legenda |
| **Sangue** | Gotas com massa e trajetória, custa 4 de vida. **Único projétil que colide durante o apagamento.** Olho atingido: visão do alvo cai a 10% por 1,5 s |
| **Aparar** | Mão do Stand desvia projéteis em cone de 60°, até 2 kJ |

**Flecha especial [J]:** de "Doppio" para "Diavolo". Apaga até **10 s**, Epitaph alcança 20 s e a janela de 0,5 s vira reflexo automático: se o Epitaph mostrar morte em menos de 1 s e houver fôlego, apaga sozinho. Não existe Requiem do King Crimson: a flecha **atravessou a mão** dele (cap. 584).

**Como simular.** Ao apagar, os outros continuam com a política e o plano que tinham e com um "fantasma" da usuária no lugar previsto. É contra ele que lutam. No fim, zere a memória do trecho e entregue as consequências: posição, munição gasta, socos no ar. Se o King Crimson for bot, calcule até 4 s em passos de 1/30 s dividido em 2 a 4 quadros, sob o efeito de corte, com a bolinha da jogadora repetindo a última intenção dela.

**Epitaph e verdade.** Grave a imagem como fato na lista do destino. Os outros são levados a cumpri-lo por uma correção pequena de rumo (até 3 m/s²); a usuária escapa só apagando aquele instante. Se a física não chegar lá, o fato se cumpre de outro jeito compatível com a imagem, porque a imagem é ambígua.
### Jogar muito bem
- Apagar **depois** que o inimigo se comprometeu (rajada, tiro, recarga), não antes. Meio segundo para esquivar, 2 a 4 s para matar.
- Combo: Epitaph → esperar o golpe previsto → apagar → sangue nos olhos → ponto cego a 1 m → corte de mão já carregado no quadro em que o tempo volta.
- Erros: apagar sem saber onde vai terminar; acabar dentro de uma rajada; confiar na leitura óbvia da imagem.
- Contra: gotas ou objetos em queda como relógio; ao notar o salto, varrer 360° **atrás de si**; explosões de área no fim; brigar a mais de 5 m; atacar durante a recarga. IA: se posição, munição e gotas não batem com a memória, supor salto e girar em 0,25 a 0,45 s.

## 2. The World (DIO, Parte 3)
Fontes: [The World](https://jojowiki.com/The_World), caps. 198 e 248 a 264; anime SC 45 a 48.
### Mecânica
- [C] Para o tempo de tudo, menos de DIO e de quem tem o mesmo poder (cap. 253). **5 s** com o corpo ainda não assentado (cap. 255), **9 s** no auge, após o sangue de Joseph (cap. 262). Cresceria até uma hora.
- [C] Alcance do Stand: cerca de **10 m** (cap. 252). Precisa ativar **por vontade**, então ataque surpresa impede (cap. 260).
- [C] **O impulso permanece.** O que DIO larga ou atira ainda anda um pouco no tempo parado, freia e só completa o voo quando o tempo volta: facas andaram alguns metros e pararam perto de Jotaro (cap. 258). Kakyoin só voou contra a caixa d'água quando o tempo voltou (cap. 254).
- [C] DIO move o que toca e quer mover.
- [C] Quem também para o tempo percebe o tempo parado e pode **entrar no meio** e continuar depois que o do outro acabou (cap. 264).
- [F] Recarga: nenhuma dita. O valor do jogo é invenção nossa.
### Percepção
- Vítimas não sentem nada: DIO "teleporta". Kakyoin só entendeu por lógica, ao ver que todos os fios da teia se romperam no mesmo instante, e avisou quebrando o relógio (caps. 253 e 254). Pista de jogo: **vários eventos no mesmo quadro.**
- Quem tem poder igual sem domínio vê, mas mal se mexe. Jotaro descreve a sensação de afundar na água (cap. 264).
### Golpes e armas
- Força A, velocidade A, alcance C, precisão B. Rajada **"MUDA MUDA MUDA"** e chutes ocasionais. Soco que atravessa (cap. 253).
- **Facas** em leque, dezenas, atiradas no tempo parado (caps. 258 e 259). Placa de rua como lâmina (cap. 259). **Rolo compressor** jogado de cima, "Rōdo rōrā da!", seguido de socos por cima dele (cap. 263).
- Vampiro: cura-se com sangue, anda em paredes. Fraco a dano grave na cabeça (cap. 261) e ao sol.
### Aparência
- Corpo cinza-esverdeado `#6F857D`, armadura amarela `#D2D64D`, detalhes `#9CD21C`, olhos `#BD7A2E`. Dois **cilindros de mergulho** nas costas, com cabos até a máscara; elmo inclinado em bico; corações no queixo e joelhos; **relógio no dorso das mãos**.
- Araki: os cilindros são para dar ar no tempo parado.
- Bolinha: esfera dourada com elmo pontudo, triângulo de rosto, dois tanques, mostrador nas mãos soltas.
- Jeito: arrogante e lento quando domina: braços cruzados que se **abrem de uma vez** ao parar o tempo, queixo erguido, inclinado para trás. Às vezes sorri enquanto bate. No ataque, vira borrão de braços.
### Efeitos
- [A] Visto: DIO em luz dourada cruza e abre os braços → **onda esférica** sai dele → a tela **inverte as cores** (roxo, verde, branco), com ondulação de lente → assenta num mundo **escuro e quase sem cor**, com fios brancos curvos no ar. **Só DIO e The World seguem dourados.** Facas ficam brancas e suspensas.
- Som: grito, golpe grave que sobe e desce, tique de relógio e silêncio abafado; na volta, o mesmo ao contrário. Texto "ドドド" e "ザ・ワールド！".
- WebGL: passe de tela com raio crescente em 0,35 s: dentro do anel, `1 − cor` e deslocamento radial de 12 px; depois saturação 0,1 e brilho 0,55; máscara de stencil mantém a cor de quem tem `r > 0`. Partículas e fumaça simplesmente param.
### Botões
| Botão | Lei |
|---|---|
| **Muda Muda** (toque = soco, segurar = rajada) | Rajada 1 kg × 28 m/s = 392 J, dano 4, 10 por segundo, impulso 28 N·s cada. Soco 4 kg × 40 m/s = 3,2 kJ, dano 51 |
| **Parar o tempo** | Preparo 0,6 s com o grito (interrompe se levar mais de 300 J). `r = 0` para todos por **5 s** próprios. Recarga 22 s |
| **Facas** (até 12, recolhe do chão) | 0,15 kg × 40 m/s = 120 J, corte 5, dano 7,5 cada |
| **Carregar e jogar** | O que The World segura herda o ritmo dele. Até 600 kg: placa, moto, poste |
| **Salto e guarda** | Impulso do Stand no chão, 8 m; braços cruzados absorvem 70% |

**Tempo emprestado.** Objeto solto por DIO no tempo parado mantém um resto de ritmo: `r = e^(−t/T)`, T = 0,15 s. Anda `v·T`: faca a 40 m/s para a **6 m**, sem regra especial. A velocidade verdadeira fica guardada. Dez socos num parado somam 280 N·s: 7 m/s de voo na volta, e o dano entra todo de uma vez.

**Flecha especial [J] (o "sangue Joestar"):** 5 → **9 s**, cura ao acertar, e a carga sobe para 10 t: **rolo compressor** de 8.000 kg solto a 12 m são 941 kJ. Esmaga prédio por energia, não por evento.
### Jogar muito bem
- Parar em **resposta** a algo já comprometido, com 8 m ou menos do alvo. Usar 1 s para ler, 2 a 3 s para golpear, 1 s para sair da linha.
- Combo: parar → leque de facas a 6 m em ângulos que fecham as saídas → contornar → rajada nas costas → soltar no segundo 5. O alvo voa **contra as facas**.
- Erros: gastar tudo e acabar parado na frente do alvo; parar com o alvo em movimento rápido sem calcular a volta; esquecer que o próprio objeto não anula massa.
- Contra: interromper o preparo; atacar da distância e de surpresa; ficar atrás de cobertura fechada dos dois lados; contar a recarga; armadilhas que ferem quem toca (o Ripple de Joseph fez DIO desistir do soco, cap. 255); fingir-se de morto para ele chegar perto (cap. 260).

## 3. Mandom (Ringo Roadagain)
Fontes: [Mandom](https://jojowiki.com/Mandom), [Ringo](https://jojowiki.com/Ringo_Roadagain), SBR caps. 33 a 35. O ep. 12 do anime (4/12/2026) só o apresenta dando corda no relógio; **o duelo ainda não foi animado**, então os efeitos vêm do mangá.
### Mecânica
- [C] Volta o tempo **exatamente 6 s**, "nem mais, nem menos", girando o ponteiro do relógio de pulso (SBR 34). Instantâneo.
- [C] O gatilho é **mexer no ponteiro**, por qualquer meio: Ringo, paralisado, atirou no próprio relógio (SBR 35).
- [C] O relógio é só um **interruptor psicológico**, em teoria dispensável (SBR vol. 8).
- [C] Ringo afirma não ter limite além de girar o ponteiro. Usava de tempos em tempos para prender gente na floresta (SBR 33 e 34).
- [F] "Precisa esperar 6 s entre usos" é leitura comum de fãs; a wiki não confirma.
- [C] Desfaz feridas, posições e tiros, inclusive os dele. Se ele morre ou não mexe no relógio, acabou.
### Percepção
- [C] **Todos os afetados lembram.** É o ponto central: ninguém perde a memória, só o corpo volta. Quem não sabe fica desorientado; Ringo usa isso (SBR 34).
- Ringo **explica o próprio poder** antes do duelo, por honra.
### Golpes e armas
- Stand **sem combate** (força nula, vigor E). A arma é um **Colt Single Action Army 1874**, 6 tiros. Lê a distância e o desvio da arma alheia com precisão (SBR 33).
- Fraqueza canônica: clavícula esquerda antiga; atingida, paralisa (SBR 35).
### Aparência
- Mandom: só **cabeça e ombros**, agarrado às costas de Ringo. Cabeça rosa `#DC85B2` cheia de **bolinhas douradas** `#EAD4A5` ligadas em losangos, ombreiras `#E7ACA4`, longos **tentáculos** que descem pelos braços.
- Ringo: casaco branco `#E8ECED`, luvas cinza `#777B7E`, relógio dourado `#E7CB6D`, cartucheira `#D0814A`, arma `#868893` com cabo `#6A4135`, cavanhaque fino.
- Bolinha: cabeça-de-polvo presa às costas, sem corpo, tentáculos com 5 a 6 elos de mola que se apertam quando ela gira o relógio.
- Jeito: contido, solene, curva-se antes e depois do duelo, mão que treme um pouco. O Stand quase não se move; quem se move são os tentáculos.
### Efeitos
- Visto no mangá colorido: fundo **magenta e vermelho**, pessoas em **silhueta roxa** refazendo o caminho para trás, um **ponteiro amarelo de relógio** sobreposto andando do 5 para o 60 (6 s), onomatopeias brancas e roxas.
- WebGL: 0,35 s de rebobinar de verdade, lendo o histórico em 8 poses por entidade; tela em dois tons (`#C2185B` e `#4A148C`); ponteiro dourado girando 36° no sentido anti-horário; som: clique da coroa, tique ao contrário, silêncio de 80 ms. **Todos veem**, porque todos lembram.
### Botões
| Botão | Lei |
|---|---|
| **Coronhada** (toque; segurar = 3 golpes) | Não há rajada de Stand. 1,2 kg × 22 m/s = 290 J, dano 2, empurra |
| **Atirar** (segurar = mirar) | 16,5 g × 280 m/s = 647 J, perfurante, **dano 51**. 6 balas, recarga de 0,5 s por bala |
| **Voltar 6 s** | Gesto de 0,25 s no relógio. Histórico de tudo volta 6,000 s. Memória de todos fica. Recarga 9 s [J] |
| **Passo do duelo** | Rolar 3 m; ao fim, mira firme por 0,6 s |
| **Olho de pistoleiro** | Mostra linha de tiro, desvio e alcance das armas próximas (cálculo real da balística) |

**Relógio é objeto físico.** Um golpe acima de 200 J no pulso gira o ponteiro e **dispara a volta**, mesmo sem querer. Quebrar o relógio impede a volta por 12 s na forma base.

**Flecha especial [J]:** o interruptor vira só mental, como a obra sugere. Volta sem gesto, mesmo atordoada, cega ou paralisada, e com recarga de 6 s. Continua sendo **6 s exatos**. Nunca aumentar.

**Impacto no projeto.** Morte dentro da janela de 6 s é reversível. "Morreu, acabou" precisa de um estado **pendente**: a tela de fim só fecha 6 s depois, e só se houver Mandom vivo. Para a cidade destrutível, grave **diferenças** (blocos quebrados, corpos em movimento), não cópias do mapa: 6 s a 20 Hz com interpolação. A câmera e a interface da jogadora não voltam.
### Jogar muito bem
- A volta é **informação**: gastar 6 s provocando, ver a resposta, voltar e atirar onde o alvo vai estar.
- Trocar golpes de propósito: os dois levam tiro, só ela sabe quando vai voltar. Voltar quando perdeu mais vida que causou, no segundo 5, não no 1.
- Combo: atirar para forçar a esquiva → voltar → atirar no lado da esquiva. Se voltar para um ponto com arma cheia, os 6 tiros também voltaram.
- Erros: voltar para antes de um bom acerto; voltar para dentro da linha de tiro; girar o relógio à toa, pois o inimigo também aprende.
- Contra: repetir **outra** ação; acertar a mão do relógio; dano que só chega depois (foi assim que Gyro venceu: a lasca de madeira caiu onde Ringo ia estar, SBR 35); morte instantânea; lutar com armadilha armada há mais de 6 s, que a volta não desfaz.

## 4. Made in Heaven (Enrico Pucci)
Fontes: [Made in Heaven](https://jojowiki.com/Made_in_Heaven), [C-MOON](https://jojowiki.com/C-MOON), SO caps. 148 a 158; anime SO 36 a 38.
### Mecânica
- [C] Acelera o tempo do universo pela **gravidade**, aos poucos, sem parar de subir. **Seres vivos não aceleram** (só Pucci). Poderes de Stand também não: os adesivos do Kiss seguem no ritmo normal.
- [C] Etapas: chuva que seca antes de ser notada, porta automática que esmaga (SO 149); sorvete derretido, rebatida de beisebol que arranca o queixo, helicópteros caindo (SO 150); sol cruzando o céu em segundos e virando **faixa de luz**, roupas e corpos se desfazendo, rocha erodida (SO 155 e 156); **singularidade** e universo novo (SO 156 e 157).
- [F] Sol cruzando o céu em ~3 s equivale a acelerar umas 14.000 vezes (12 h ÷ 3 s, conta minha). O "começa em 30×" que circula em wikis de fãs não tem fonte que eu tenha confirmado.
- [C] Pucci é absurdamente rápido, mas **continua humano**: cansa ao correr e nadar (SO 155) e o ambiente nocivo o fere **antes** dos outros: morreu envenenado por oxigênio puro numa sala fechada (SO 158).
- [C] Mortos antes do universo novo não atravessam. Sobreviventes chegam com pressentimento do próprio destino.
- Origem: Whitesnake → **C-MOON** (inverte a gravidade num raio de 3 km; soco vira a matéria do avesso) → Made in Heaven.
### Percepção
- [C] **Todos percebem, ao vivo, e lembram.** É o poder mais público dos seis. Pucci aparece como vulto. Jotaro só o viu parando o tempo (SO 150).
- Na forma C-MOON, Pucci mexeu os olhos dentro do tempo parado (SO 148). Não há prova de que Made in Heaven faça isso.
### Golpes
- Força B, velocidade **infinita**, alcance C. Sem grito de rajada. Corta gargantas com a mão, atravessa, usa o terreno como mola (palmeira, SO 151) e **facas** e o corpo de outra pessoa como isca (SO 153 e 154).
### Aparência
- Humano branco `#D3D5E1` fundido na frente de um **cavalo sem traseira**, de **duas patas**. Rosto preto `#1E232D` com velocímetro, relógios nos ombros, mãos e testa do cavalo (`#D6E4F5`, ponteiro `#EBCA54`, aro `#1D668C`). Penas verde-água `#DFF2F0` e rosa `#F4C0F2` no pescoço, rédeas `#A33153`, viseira e cascos dourados, cano arqueado nas costas.
- Bolinha: esfera branca montada numa bolinha-cavalo com duas patas; penas em leque; o ponteiro do rosto mostra o `k` real.
- Jeito: galope fluido, crinas e rédeas com inércia, some e reaparece **já em pose**. Pucci é calmo, mãos abertas, batina ondulando.
### Efeitos
- [A] Visto: rastro **roxo e ciano** curvo no lugar do corpo, com manchas que se apagam; aura roxa; ponteiros virando borrão; sol como cometa branco-laranja, depois **arco contínuo** do nascente ao poente enquanto o céu pisca entre dia e noite. No fim: galáxia em espiral rosa e azul que puxa seres vivos para uma luz.
- WebGL: sol e sombra são funções do tempo cósmico `T_c`; acima de 1 volta por segundo, trocar o sol por um anel com luz média (evita piscar e protege quem tem fotossensibilidade). Nuvens com deslocamento de textura × k. Rastro em fita de 24 pontos. Envelhecimento por máscara de ruído: ferrugem, hera, rachadura. Som: tudo sobe de tom com k, batida cada vez mais rápida.
### Botões
| Botão | Lei |
|---|---|
| **Cortes** (toque = 1; segurar = rajada em passagem) | 1 kg × 35 m/s = 612 J, cortante, dano 28; rajada 3 por segundo, cada uma numa passada |
| **Acelerar** (ligado) | `k = 2^(t/3 s)`. Relógio cósmico usa k inteiro; corpos soltos usam `min(k, 8)`. Seres vivos: 1. Usuária: `1 + log₂(k)/2`, até 6. Soltar: cai pela metade a cada 1 s |
| **Arranque** | 20 m em 0,3 s, com inércia real: não faz curva fechada, e atravessa vidro |
| **Mola** | Agarra poste, árvore ou viga, guarda energia elástica (até 20 kJ) e se lança |
| **Semear facas** | 4 facas soltas à mão; ganham ritmo k assim que largadas |

**Física que cuida do resto.** Energia cresce com **k²**: a 8×, um carro a 10 m/s bate com 64 vezes a energia. Trens descarrilam, quedas encurtam, fogo e bombas correm k vezes mais. A usuária paga: fôlego, fumaça, fogo e sangramento **nela** correm no ritmo dela.
**Limite técnico.** Não integrar corpos rígidos acima de 8×; além disso, decaimento por taxa (material perde resistência ∝ `T_c`). Aos 45 s, k ≈ 32.000 e o sol já é faixa.

**Flecha especial [J]:** sem teto e com fim: segurar 60 s chega à **singularidade**. Universo novo: cidade inteira refeita, vivos recolocados, mortos continuam mortos (canônico), tempo volta a 1, e a usuária ganha 10 s de pressentimento sobre os outros. Todos veem o céu avisando, então vira corrida para detê-la. Alternativa que a obra permite: base = C-MOON, flecha = Made in Heaven. Precisa de escolha da dona, porque muda o Stand.
### Jogar muito bem
- Ligar de longe e deixar a cidade ferir os outros; entrar para matar quando k passa de 8. Atacar de curva, do lado cego, e sair.
- Combo: facas largadas em volta → arranque pelo lado oposto → alvo tem de escolher qual evitar (foi o que matou Jotaro, SO 154).
- Erros: ficar em lugar fechado com fumaça; atravessar água; correr em linha reta repetida; brigar parada.
- Contra: The World anula a vantagem enquanto o tempo está parado; costas na parede e dentro de sala pequena; atrair para fogo ou gás; armadilha na trajetória (a velocidade dela **aumenta** o dano que recebe); sair das ruas com carros. IA: prever por onde o rastro se curva, não onde ela está.

## 5. Gold Experience e Gold Experience Requiem
Fontes: [Gold Experience](https://jojowiki.com/Gold_Experience), caps. 440 a 585; [Requiem](https://jojowiki.com/Gold_Experience_Requiem), caps. 585 a 589; GW 37 e 38.
### Gold Experience: mecânica
- [C] Alcance de **2 m**. Força C, velocidade A. Destrói carros e motos.
- [C] Dá **vida a objetos** ao tocar: mala vira sapo (cap. 441), helicóptero vira árvore quase na hora, com galhos rompendo metal (cap. 560). Planta é rápida, animal demora mais. Persiste longe dele e pode ser desfeito.
- [C] Os seres têm **vontade própria**: ele prevê, não comanda. Feito de um pedaço de algo, o ser **volta ao dono** (mosca rastreadora, cap. 458). Não nasce vida onde é impossível viver (−100 °C, cap. 509).
- [C] **Reflexo:** quem ataca a criatura recebe o dano de volta; ela sai ilesa (cap. 442). Não vale para fogo, dano indireto ou partes soltas de corpo (cap. 561).
- [C] **Soco de vida em gente:** a mente acelera e o corpo não acompanha; a dor parece durar minutos (cap. 445).
- [C] Cura criando partes de corpo com matéria, com muita dor (cap. 515). Sente vida pelo toque (cap. 516).
### Requiem: mecânica
- [C] Nasce quando a flecha perfura **Gold Experience**; a casca racha e ele emerge. A flecha fica na testa e depois cai (caps. 585 a 589).
- [C] **Anula ação e vontade** de quem se opõe: volta a zero e nunca vira realidade (caps. 587 e 588). Em seu mundo, os atos **voltam de trás para a frente**.
- [C] Age sozinho: "nem Giorno sabe disto". Entra no tempo apagado (cap. 587).
- [C] Quem ele **mata com golpe direto** morre sem fim, de formas diferentes (cap. 588).
- [C] Atira pedra com força para quebrar parte de um prédio; a pedra vira **escorpião** (cap. 586).
- [F] "Vence qualquer coisa" é fala do próprio Stand e de databook. Não há segundo adversário mostrado, nem limite de alcance ou duração.
### Percepção
- Vida: todos veem o bicho ou a planta (é matéria real); só usuários veem o Stand.
- Soco de vida: **só a vítima** vive a câmera lenta.
- Zero: a vítima **vive e lembra** o próprio retorno. Giorno não é avisado. Para terceiros [F]: a ação só não acontece. Jogo: veem a pessoa voltar ao ponto de partida.
### Golpes, aparência e jeito
- Rajada **"MUDA MUDA MUDA"**, mais fina e precisa que a de DIO.
- GE: dourado claro `#F0E09A`, armadura `#DCA042`, **joaninhas** roxas `#8E5AE5` no peito, mãos e quadril, asinhas `#E3E8E9` nos ombros, elmo com espirais. Bolinha: casca de escaravelho e duas asas que batem de leve. Jeito: elegante, sério, mão estendida como quem planta.
- GER: creme `#EEEBAA`, roxo `#A546C4`, olhos `#D02D8A` em cruz, círculos `#DD6A36`, listras `#64C24A`, **coroa aberta** como flor, flecha na testa. Jeito: **flutua imóvel**, dedo apontado, cabeça gira devagar, voz de máquina. O contraste entre parado e golpe instantâneo é a personalidade dele; ainda assim, a mola de 0.3 segue valendo.
### Efeitos
- Vida: brilho dourado, a matéria **amolece e se molda** direto na forma (não é troca de modelo). WebGL: morph por ruído + escala de malha em 0,3 a 1,2 s, folhas instanciadas.
- [A] GER visto: **nebulosas roxas, verdes e azuis** coloridas em vez do vazio vermelho, cacos vermelhos voltando, contorno branco. A direção confirma a reprodução invertida e as galáxias (GW 37).
- WebGL: na tela da vítima, céu de nebulosa em ruído de 3 oitavas, e ela vê o próprio corpo refazer o caminho pelo histórico. Som ao contrário, voz com eco metálico.
### Botões
| Botão | Lei |
|---|---|
| **Muda Muda** | Rajada 0,8 kg × 26 m/s = 270 J, dano 2, 12 por segundo. Soco 2,5 kg × 32 m/s = 1,3 kJ, dano 19 |
| **Soco de vida** (segurar 0,4 s) | Alvo: mente 4×, corpo 1×. Bot: controle do corpo cai a 25% por 1,5 s. Jogadora: mundo em câmera lenta com corpo pesado. Recarga 8 s |
| **Dar vida: planta** | Objeto ou chão vira árvore: cresce 6 m em 0,4 s, empurra com 15 kN, quebra tijolo. **Conserva a massa** do material usado |
| **Dar vida: bicho** | Escolhe pelo tamanho: sapo, cobra, mosca, ave. IA própria. Peça do inimigo = rastreador. Golpe devolve 100% de `E` ao agressor |
| **Curar** | 1,5 s parada e vulnerável, consome 2 kg de matéria, recupera 30 de vida |

**Flecha especial = Requiem** (o único caso literal da obra entre os seis). [J] Dura enquanto a flecha fica na testa: **25 s**, depois cai no chão e **outra pessoa pode pegar**. Libera:
- Rajada de 1 kg × 34 m/s = 578 J, dano 7, 12 por segundo.
- **Pedra-escorpião:** 0,05 kg × 280 m/s ≈ 2 kJ; quebra um bloco de tijolo e, ao parar, vira bicho.
- **Retorno a zero, automático:** quando um ato tem Giorno como alvo e o levaria a perder vida, o **ator** volta pelo próprio histórico até o início daquela intenção. Posição, momento e projéteis refazem o caminho; a energia volta à origem. É a Lei 3 aplicada a um ator, sem tabela de pares.
- Golpe final: a vítima vê 3 mortes curtas diferentes na tela de fim. Continua eliminada.
- Limite de jogo: 1 ator por vez e 0,5 s entre retornos. Vários atacantes, queda de prédio sem autor e gás ainda ferem.
### Jogar muito bem
- GE: preparar terreno antes. Bichos como **escudo de reflexo** na frente do corpo; mosca com pedaço do inimigo; árvore para subir, cortar rota ou arrancar alguém da cobertura.
- Combo: soco de vida → esperar 0,2 s (o alvo reage certo, o corpo não) → rajada → árvore por baixo → soco no ar.
- Erros: depender do bicho obedecer; curar em campo aberto; usar Requiem cedo demais.
- Contra GE: ficar a mais de 2 m, tiro, fogo, não bater em bicho. Contra GER: **não atacar**, fugir 25 s, derrubar estruturas por ação indireta, disputar a flecha quando cair. IA: ao ver a coroa, trocar o objetivo para distância e linha de visão quebrada.

## 6. Killer Queen
Fontes: [Killer Queen](https://jojowiki.com/Killer_Queen), [Sheer Heart Attack](https://jojowiki.com/Sheer_Heart_Attack), [Bites the Dust](https://jojowiki.com/Bites_the_Dust), [Stray Cat](https://jojowiki.com/Stray_Cat); caps. 345 a 439.
### Bomba primária
- [C] Tocar transforma qualquer coisa em bomba, até gente e Stand. Detona com o **polegar direito no indicador** (cap. 346), ou por contato de quem toca.
- [C] **Uma por vez** (cap. 429). Kira regula o tamanho (cap. 395). Quem vira bomba, ou a toca, é **vaporizado sem deixar nada**; explosão de objeto perto pode ser sobrevivida (cap. 346).
- [C] Falha se o dedo não puder apertar (Koichi e Jotaro o impediram assim, cap. 437) ou **sem ar** (cap. 394). Bomba-objeto fere a própria Kira (cap. 428).
### Sheer Heart Attack
- [C] Sai da **mão esquerda**. Autônomo, alcance A, busca **a coisa mais quente** da área e troca de alvo na hora (caps. 356 e 357). Só termina quando explode gente; se for outra coisa, continua (cap. 357).
- [C] Quase indestrutível, inclusive contra a rajada de Star Platinum (cap. 355). Rachou só ao ser forçado pela boca (cap. 356). Pode ser afundado, pesado ou distraído, e o efeito **reflete na mão** de Kira (cap. 359).
- [C] A primária **continua disponível** junto com ele (cap. 360).
### Bites the Dust
- [C] Nasce da **segunda perfuração** pela flecha, no desespero (cap. 418). Killer Queen em miniatura mora numa **pessoa sem Stand** (cap. 436).
- [C] Quem descobre o segredo pela hospedeira explode, e o tempo volta **cerca de 1 hora** (cap. 420). O que aconteceu vira **destino**: quem explodiu, explode de novo **na mesma hora**, mesmo sem novo gatilho (cap. 422).
- [C] Protege a hospedeira de tudo, até de Kira (caps. 423 e 425). Kira fica **sem Killer Queen** enquanto isso (cap. 426).
- [C] Desfeito se Kira recolhe ou morre. Recolhido antes da hora marcada, Rohan sobreviveu (cap. 426).
- [C] A última tentativa **não funcionou**: ACT3 pesou a mão, o tempo foi parado e o polegar, quebrado (cap. 437).
### Bolhas de ar (Stray Cat)
- [C] Bala de ar comprimido, quase invisível, guiada por cálculo, detona por contato ou por botão (caps. 428 a 430). Também amortece golpes (cap. 434). Depende de **luz**: forte ao sol, dormente no escuro (cap. 397).
### Percepção
- Explosão primária: a vítima ouve; quem está perto pode **não notar nada**, nem o som (wiki, sobre a morte de Shigechi, caps. 345 e 346). A do Sheer Heart Attack é **alta** e destrói em volta (cap. 355).
- Marcar bomba: **ninguém vê**. Hayato descobriu pelo rosto de Kira e pela lógica de "uma por vez" (cap. 429). Dica visual só para quem estiver olhando a mão da Kira.
- Bites the Dust: **só a hospedeira lembra**. Kira deduz.
### Golpes, aparência e jeito
- Força A, velocidade B, alcance D. Grito **"しばっ！" (SHIBA!)**. Luta corporal pior que a dos rivais; prefere armadilha.
- Corpo rosa-claro `#EFE1ED`, luvas e botas `#41284D`, cinto `#7D5936`, placas `#D0B26B`, olhos `#D8748F`. Orelhas de gato, espinhos nas costas, **caveiras de gato** nos ombros e mãos, polegar enfaixado, barriga oca.
- Sheer Heart Attack: tanquinho azul `#3B83A2`, caveira `#CEC9C9` com adaga `#C6AC76`, esteiras `#393A42`, olhos amarelos acesos. Grita **"コッチヲ見ロッ！"** (olha para cá!).
- Jeito: ereta, calma, rosto **imóvel** e corpo vivo. Anda como gato: apoio macio, cabeça parada, peso balançando no quadril. O gesto do polegar tem de ser lido de longe: mão sobe, pausa de 0,15 s, clique.
### Efeitos
- [A] Visto: detonação com aura **roxa** e raios brancos na mão; fogo **amarelo-alaranjado** em bolas densas; corpo se desfaz em brasas e cinza de dentro para fora. Sheer Heart Attack: faíscas em linhas curvas; visão térmica laranja sobre azul, com "ウイーン". Bites the Dust: a miniatura **entra no olho** da vítima, explode, e a tela vira **túnel magenta e branco** que suga a hospedeira de volta.
- WebGL: carga = anel luminoso percorrendo o corpo por 0,2 s; explosão com 40 sprites + 1 esfera de choque + luz curta; vaporização por limiar de ruído com borda `#FF9A2E`. Bolha: esfera com refração barata (Fresnel e deslocamento de tela).
### Botões
| Botão | Lei |
|---|---|
| **Soco** (toque; segurar = rajada) | 3 kg × 30 m/s = 1,35 kJ, dano 20. Rajada 1 kg × 24 m/s = 288 J, dano 2, 8 por segundo |
| **Marcar e detonar** (mesmo botão, dois toques) | 1 marca. Q = 40 a 200 kJ regulável. Encostado, acopla 100%: vaporiza. A 1,5 m dano 56, a 3 m dano 12. Gente marcada: precisa de 0,5 s de contato contínuo |
| **Sheer Heart Attack** | 60 kg, 9 m/s, Q = 400 kJ (2 m: 64; 3 m: 27). Persegue o maior `(T⁴ − T_ar⁴)·e^(−r/30 m)`. Mão esquerda ausente: rajada a 60%. Recolher exige estar a 10 m |
| **Bolha de ar** | 20 m/s, empuxo real, desviada por vento e explosões. Q = 60 kJ (1 m: 37). Usa **a mesma marca única**. Só com luz; à noite, metade |
| **Guarda de ar** | Colchão que absorve até 3 kJ e estoura; recarga 6 s |

**Flecha especial = Bites the Dust** (canônico). Escolhe uma **moradora sem Stand** da cidade e planta. Killer Queen **some** para a usuária. O instante vira âncora; escala: 1 hora vira **60 s** [J]. Quando um rival ataca ou interroga a hospedeira a menos de 3 m, explode e **tudo** volta à âncora. O fato `{rival, explode, hora}` entra no destino. Escapar: matar ou forçar a usuária a recolher antes da hora; ficar fora da realidade naquele instante. A cidade precisa ter moradores, e a memória dos bots volta junto. A jogadora humana lembra, então a tela não explica nada: mostra só um "você acordou aqui".
### Jogar muito bem
- Marcar o que o outro **quer tocar**: flecha, maçaneta, arma caída, corrimão. Detonar por visão, não por pressa.
- Combo: Sheer Heart Attack pela frente → alvo recua para a cobertura já marcada → polegar. Ou bolha lenta para tirar da toca + soco com marca por contato.
- Blefe: fazer o gesto sem marca. O inimigo esperto conta: se ela atirou bolha, a outra marca não existe.
- Erros: detonar a menos de 2 m de si; soltar Sheer Heart Attack perto de motores e incêndios; usar Bites the Dust sem esconderijo.
- Contra: não tocar em nada perto dela; golpear a mão direita; atacar enquanto a marca está gasta; **iscas quentes** (motor, fogueira, chaleira) para o tanquinho; enterrar ou jogar na água; ver flecha "abandonada" como armadilha. IA: manter probabilidade de "marcado" por objeto que ela tocou.

## 7. Interações que devem emergir (casos de teste)
Nenhuma linha pode virar `if` por par. Se a Lei não produzir o resultado, a Lei está errada.

| Par | O que a obra diz | O que o motor deve dar |
|---|---|---|
| **GER × King Crimson** | [C] A visão do Epitaph era verdadeira, mas ele nunca chega a ela. O tempo apagado é desfeito, os dois conscientes (cap. 587) | Apagar + atacar Giorno é uma intenção; o histórico do Diavolo volta ao início dela, inclusive o apagamento |
| **King Crimson × projéteis** | [C] Balas passam por ele e acertam quem está atrás (cap. 548) | Contato 0 com a usuária; o projétil segue com toda a energia |
| **King Crimson × relógio de gotas** | [C] Polnareff percebe o salto (cap. 570) | Contagem real maior que a memória, bot desconfia |
| **The World × quem para o tempo** | [C] O segundo age só pela própria cota e pode passar do fim do primeiro (cap. 264) | Dois campos de ritmo, cada um com relógio próprio |
| **Made in Heaven × tempo parado** | [C] Jotaro parou o tempo e ganhou segundos, mas perdeu para a isca das facas (SO 153 e 154). | `r = 0` vence k. Na volta, a velocidade guardada continua |
| **Made in Heaven × poderes** | [C] Kiss não acelera (SO 152 e wiki) | Stand e seus objetos-poder têm `r` da usuária. Faca solta, não |
| **Bites the Dust × tempo parado** | [C] Impedido por mão pesada + parada + polegar quebrado (cap. 437) | Sem gesto, sem detonação |
| **Bites the Dust × Stray Cat** | [C] A hospedeira usou o que lembrava para mudar tudo, menos o destino marcado (cap. 424) | Só fatos na lista se repetem; o resto é livre |
| **Mandom × dano atrasado** | [C] A lasca acerta depois da volta (SBR 35) | Física refeita, com memória nova |

**Sem resposta na obra [F], deixar a física decidir e registrar o que sair:**
- King Crimson × The World: não achei resposta oficial de Araki. Pela Lei 1, um trecho apagado que começa **antes** vence, porque DIO age como "ia agir"; se DIO para primeiro, Diavolo não consegue querer apagar.
- Mandom × King Crimson: voltar 6 s devolve o trecho apagado; as vítimas continuam sem lembrar dele.
- Mandom × Bites the Dust: se a morte marcada cair nos 6 s, desfaz a explosão, não o fato na lista.
- Made in Heaven × Mandom: 6 s de quem? Usar o tempo do mundo, não o cósmico; o sol recua o arco inteiro.
- GER × Bites the Dust: a explosão mira o rival, não Giorno em si; só zera se o ato o tiver como alvo. Limitar a 3 idas e vindas.
- Made in Heaven × Sheer Heart Attack: o tanque é Stand, não acelera; mas motores e incêndios esquentam mais rápido e viram iscas.

**Decisões que mudam bastante o jogo (levar à dona):** Requiem com 25 s e flecha que cai e pode ser roubada; morte pendente por 6 s com Mandom vivo; Made in Heaven base ou C-MOON que evolui; quem está sem Stand não enxergar Stands.
