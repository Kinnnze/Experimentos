# Stands do espaço e do acaso: D4C, Tusk, Wonder of U e Gojo

Marcas: **[F]** fato mostrado ou dito na obra ou em livro oficial. **[I]** interpretação (nossa ou de fãs). **[J]** decisão de jogo, sem base na obra.
Fontes lidas: resumos de capítulos e páginas do JoJo Wiki e do Jujutsu Kaisen Wiki, mais imagens do mangá colorido e quadros do anime hospedados lá. Os capítulos originais não foram lidos direto. "SBR 78" = Steel Ball Run, cap. 78, em `https://jojowiki.com/SBR_Chapter_78` (o mesmo vale para `JJL_Chapter_N`, JoJolion). "JJK 14" = `https://jujutsu-kaisen.fandom.com/wiki/Chapter_14`.
Cores com ◊ foram tiradas a olho de quadros do anime. As outras vêm das paletas do JoJo Wiki.

## 0. Base comum

Números feitos para o motor de `src/sim`: lutador de 60 kg e raio 0,45 m, 100 de vida, `vida perdida = (E − 200 J) / 100`, bloquinho de 0,5 m (vidro 60 J, madeira 500, tijolo 1.000, concreto 2.200, aço 9.000). `fôlego` vai de 0 a 1. São pontos de partida para equilibrar.

**O que estes quatro pedem do motor (mais importante que qualquer efeito):**
1. **Distância real, não reta.** `distReal(w, a, b) = ∫ n(s) ds` ao longo da linha. Explosão, atração, alcance de soco e raio devem usar isso. Hoje `explodir` usa `Math.hypot`: atravessaria o Infinito, que na obra segura explosão.
2. **Camada (mundo) por entidade.** `camada: 0` é o mundo base. Corpos só se tocam na mesma camada. Serve ao D4C, ao vão do Love Train e aos buracos do ACT 3.
3. **Rotação como energia.** `giro: { E, w, eixo, infinito }` em tiros e lutadores. O choque usa `½·m·v² + E do giro`.
4. **Origem.** `origem` diz de que mundo a coisa veio. Origem diferente da camada atual e presença do par ligam a atração de duplicatas.
5. **Ferida com posição** no corpo (`{ s: distância até o centro, E, v }`): serve ao buraco do ACT 2 e à ferida do Love Train.
6. **Saber é diferente de ver.** Separar `visivel` (o que é desenhado) de `sabe` (o que a IA e o texto na tela podem usar).

**Regra geral de percepção.** Stand é invisível para quem não tem Stand, e os efeitos também: a pessoa sente o calor do Magician's Red sem ver o fogo [F, [Stand](https://jojowiki.com/Stand), cap. 115]. Energia amaldiçoada só é vista por feiticeiros, embora uma pessoa comum possa enxergar quando a vida corre perigo [F, [Cursed Energy](https://jujutsu-kaisen.fandom.com/wiki/Cursed_Energy), JJK 0-3]. [J] Tratar a energia do Gojo como `deStand`: quem não achou flecha vê o carro se amassar sozinho.

**Gestos que evitam Stand travado (vale para todos):**
- O Stand segue o dono por mola amortecida (ω ≈ 9 rad/s, amortecimento 0,75), com flutuação lenta (3 a 6 cm, 0,4 Hz) e atraso de 80 a 150 ms na rotação. Nunca fica preso a um deslocamento fixo.
- Soco em três tempos: recuo (60 a 90 ms), estocada com esticamento (30 a 50 ms), volta com mola passando do ponto. Na rajada, os punhos seguem elipses fora de fase; o torso torce ±15° e a cabeça olha para o alvo.
- A pose muda por intenção: guarda, caça, desprezo, dor. Transição por mistura de 120 ms, com uma pose forte de 200 ms nos momentos grandes.

---

## 1. D4C (Dirty Deeds Done Dirt Cheap) e Love Train · Funny Valentine

Fontes: [D4C](https://jojowiki.com/Dirty_Deeds_Done_Dirt_Cheap), [Love Train](https://jojowiki.com/D4C_Love_Train), [Parallel World](https://jojowiki.com/Parallel_World), SBR 61 a 89.
### Mecânica real
- **Atravessar [F]:** o corpo precisa ficar **entre dois objetos**. Vale porta e parede, bandeira, chão, água, poeira e até vapor; só ar não serve. Basta uma parte mínima do corpo (SBR 61, 69, 75). No SBR 76, uns fios de cabelo entre a roda do trem e o trilho bastaram.
- **Saída [F]:** pode reaparecer em qualquer lugar próximo, até nas costas de outra pessoa (SBR 69).
- **Parcial [F]:** abre um furo no próprio rosto para a bola de aço passar (SBR 68) e prende alguém pela metade num objeto. O preso sai se outra pessoa usar o mesmo portal (SBR 69 e 70).
- **Ativação, custo e recarga:** nunca são ditos. Parece instantâneo e sem custo. O limite real é ter duas superfícies [F].
- **Duplicatas [F]:** só uma versão de cada pessoa ou coisa pode existir num mundo. As duas se atraem devagar; perto, pedaços em forma de esponja de Menger voam de uma para a outra; ao encostar, as duas somem com violência e ferem quem está perto (SBR 69, 70, 74). Diego usou **notas de dinheiro** duplicadas como arma (SBR 74). Só Valentine é exceção.
- **Fuga da duplicata [F]:** devolver a cópia pondo-a entre dois objetos. Diego fez isso batendo uma porta, **sem ajuda do Valentine** (SBR 74).
- **Outros Valentines [F]:** pode trazer vários. O D4C é único: as cópias vêm sem Stand, com arma e corpo normais (SBR 75, 79).
- **Trocar de corpo [F]:** ferido de morte, passa o D4C e as memórias a outro Valentine, que mantém a própria consciência (SBR 70, 77).
- **Limites [F]:** corpo a corpo, alcance de 2 m (SBR 79). Não consegue mandar embora um **buraco**, porque é ausência de matéria (ACT 2, SBR 78). A "gravidade" é o que mantém os átomos dele juntos entre os mundos, e é por ela que pode ser vencido (SBR 81).
- **Como quase perdeu [F]:** Diego lutou tirando dele qualquer superfície: Hot Pants pôs o braço entre a porta e a parede, e os destroços da janela foram afastados (SBR 75).

**Love Train [F]:** surge quando o Cadáver Sagrado se une à Lucy (SBR 77). É um **vão no espaço** com parede de raios verticais de luz.
- Tudo que faria mal a quem está no vão vai para outra pessoa em outro lugar do mundo. Unhas do Johnny viraram andaime caindo em Paris (SBR 78, 79). O destino aparece projetado no vão.
- O vão é plano e moldável: ele desliza, fica no ar, passa por baixo dos trilhos (SBR 79, 80).
- **Para atacar, o D4C precisa sair da luz**, e a parte que sai pode ser ferida: Gyro acertou a mão dele (SBR 79).
- Ferimento pequeno causado por ele **sobe pelo corpo até um ponto vital**: do dedo à carótida ou ao coração (SBR 78, 79). Johnny salvou-se engolindo a ferida com um buraco do ACT 3 (SBR 81).
- Coisas neutras (árvores, placas, o mar) escorrem para perto da Lucy (SBR 77, 82).
- Só funciona perto da Lucy. Se ela é levada, ele é puxado junto e tem de sair (SBR 79, 81).
- Não dá ar: escondido dentro da água, ele se afogaria (SBR 82).
- Só a Rotação Dourada com a força do cavalo atravessa: antes do golpe final, a bola do Gyro já voltava com cabelo e depois a orelha dele (SBR 79, 81).
### Percepção
| Quem | O que vê |
|---|---|
| Valentine | Os dois mundos. Usa um mundo vizinho para descobrir o que não viu (SBR 62) [F]. |
| Vítima com Stand | Vê o D4C. Na sobreposição, enxerga **mundos diferentes conforme o ângulo** em que olha (SBR 69) [F]. |
| Testemunhas comuns | Não veem o D4C, mas veem o resultado. No parque, cada grupo jurou ter visto um atirador diferente (SBR 68, 69) [F]. Ninguém tem memória apagada: cada um viu o próprio mundo. |
| Cópia trazida | Lembra a vida do mundo dela e se assusta como qualquer um [F]. |
| Luz do Love Train | Johnny, Gyro e Valentine veem (SBR 78, 79) [F]. Se alguém sem Stand veria, **não encontrei confirmação**. [J] Sem Stand: vê poeira dourada fraca, e não os raios. |
| Quem recebe a desgraça | Só vê o acidente; não sabe a origem [F]. |
### Golpes físicos
- D4C: força A, velocidade A, alcance C (2 m), duração A, precisão A, potencial A. Love Train: igual, potencial C [F]. Aguentou o ritmo do Diego transformado (SBR 75).
- Luta com **cutiladas** (mão aberta, golpe de lado e para baixo), estocada com os dedos e chutes. Os [jogos](https://jojowiki.com/Eyes_of_Heaven/Funny_Valentine) usam rajada de 6 a 7 cutiladas.
- Não achei grito de rajada próprio. Falas: "Dojyaaan!" ao reaparecer (memória de fãs, conferir) e "Itomo tayasuku okonawareru egetsunai kōi" (o nome).
- **Revólver** de seis tiros: matou o Axl RO (SBR 59), acabou com o Gyro (SBR 85) e puxou outro revólver de um mundo vizinho no duelo final. As duas armas **começaram a se fundir** (SBR 89) [F].
### Aparência
- **D4C bolinha:** corpo `#ACDEE5` ou `#A8F8FC`, costuras e ombros `#E48CB6`, olhos `#FFBDDE`. Marca principal: **duas orelhas-chifre altas** (altura de um corpo) para mudar a silhueta, e uma costura de bola de beisebol que dá a volta inteira [F, desenho inspirado em couro costurado]. Máscara no queixo com fendas. Na versão "envelhecida", perde os chifres e uma camada do rosto (SBR 83): ótima para vida baixa ou Love Train gasto.
- **Dono:** casaco rosa `#E796BF`, gola branca, luvas roxas `#A55EAE`, cachos loiros `#F9ECA3` em rolinhos, olhos `#123E8A`.
- **Movimento:** Valentine anda sem fazer som nenhum [F, SBR 49], ereto, sem pressa. O D4C fica atrás, braço cruzado na barriga, um pé à frente do outro como passarela [F, pose oficial]. No vão ele **desliza em pé, sem dar passos**, como recorte de papel. Orelhas com mola própria, atrasadas 120 ms: entregam a emoção.
### Efeitos
- **Bandeira:** tecido de 12×8 pontos no processador, cai girando e achata até o chão; o corpo encolhe em um eixo até 2 cm (achatar é o efeito certo, não sumir em fumaça).
- **Esponja de Menger:** o corpo se quebra em cubos com furos quadrados, que voam em linha para o par. Um cubo Menger de nível 2 instanciado (200 cópias), com raios dourados e `ババババーン`. Som: estalos secos em cascata que aceleram.
- **Sobreposição:** no plano que corta a cena, metade da tela desenhada com cor levemente trocada (matiz +8°) e pessoas em outros lugares. Só recorte de tela (`scissor`), com qualidade baixa no celular.
- **Love Train:** 24 lâminas verticais finas, mistura aditiva, `#FDF992` a `#FFFFCD`, altura 6 m, tremendo de leve; dentro, pontinhos subindo. No mangá, `ゴオオンン`. Som: coro grave contínuo com sino, abafa o resto.
- **Desgraça enviada:** o tiro que toca a luz vira risco dourado que entra e some; em outro lugar da cidade algo cai. Janelinha dentro da luz mostra o destino, só para o dono [F: projeção].
### Proposta de jogo
| Botão | O que faz | Números iniciais |
|---|---|---|
| **Soco / segurar: rajada** | Cutiladas do D4C | 900 J; rajada 7/s de 450 J, última 1.500 J; alcance 2 m |
| **Revólver** | 6 tiros, bala com queda real | 15 g a 260 m/s = 507 J; recarga de 3 s (ou troca de arma pela bandeira) |
| **Bandeira** (defesa e movimento) | Lei do sanduíche: some por uma superfície e sai por outra | 0,25 s de preparo; saída até 12 m; recarga 5 s; em outra camada no máximo 4 s |
| **Outro eu** | Traz um Valentine sem Stand | até 2; 40 de vida cada; −0,35 de fôlego |
| **Vizinho** (mirar) | Traz a duplicata do alvo ou de um objeto | alvo a até 15 m; −0,5 de fôlego; recarga 18 s |
| **Love Train** (flecha especial) | Abre o vão ancorado num ponto | 12 s; alcance de 25 m da âncora; recarga 45 s |

**Leis:**
- *Sanduíche.* Corpo com dois contatos em sentidos quase opostos (`n₁·n₂ < −0,7`), com folga menor que 0,15 m, e um D4C a até 2 m querendo → muda de `camada`. Sem superfície, o botão usa a bandeira, um objeto físico que pode ser queimado, rasgado (40 J) ou levado pelo Azul. Porta caindo, areia e destroço também servem.
- *Devolução.* Qualquer coisa fora da origem que seja espremida volta ao mundo dela, com ou sem o D4C. É a defesa de todo mundo.
- *Duplicatas.* Atração `a = 40/d²` m/s² (limite 25). A menos de 1 m, as duas perdem 30 de vida/s, em partes iguais. Ao encostar os centros, somem e soltam 40 kJ (`explodir`). Revólver com revólver e tijolo com tijolo também.
- *Vão.* Quem está nele tem camada própria. Energia nociva que entra é retirada e **reaparece inteira** junto de outro vivo sorteado, longe: mesmo tiro, mesma velocidade. O braço que ataca volta à camada 0 por 0,25 s e tem corpo que pode ser atingido.
- *Ferida que anda.* Golpe dado de dentro do vão começa com 500 J a 0,45 m do centro e anda 0,15 m/s; ao chegar, 2.800 J. Sai se engolida por um buraco, se o tempo voltar ou se for paga com a parte atingida (regra de arrancar, seção 2).
- *Escoar.* Coisas soltas a até 20 m da âncora ganham 0,8 m/s² na direção dela. Com o tempo isso ergue uma barricada sozinha.
- *Troca de corpo* [J, vale perguntar à dona]: morrer com um Outro eu vivo a até 10 m passa o controle a ele, com o D4C e a vida que ele tiver. Combina com "morreu, acabou", porque é outro corpo já em campo e que podia ter sido morto antes.

**Desempenho:** não duplicar a cidade. A camada vizinha usa os mesmos blocos, com lista de diferenças, e só cria os lutadores que forem vistos.
### Como joga quem é muito bom
- **Bandeira é resposta, não fuga à toa:** usar no instante em que o golpe grande sai (Roxo, unha dourada, tempo parando) e sair **nas costas**. Depois: 2 cutiladas, estocada, revólver enquanto o alvo voa.
- **Combo principal:** Vizinho num beco → empurrar o alvo para a própria cópia. O alvo gasta tudo fugindo, e a rajada pega.
- **Outro eu** em ângulo de 90° com revólver: obriga a escolher para onde olhar. Manter um escondido como corpo reserva.
- **Love Train:** abrir em lugar por onde o círculo vai passar. Atacar com toques curtos, porque a ferida anda e resolve sozinha. Nunca esticar o braço contra quem espera.
- **Erros:** lutar em praça aberta sem bandeira; trazer duplicata perto de si (os 40 kJ ferem o dono); ficar no vão debaixo d'água; perseguir para longe da âncora.
- **Contra ele:** campo aberto, queimar ou puxar a bandeira, quebrar a parede de apoio, bater no braço exposto, prensar a cópia com uma porta, buraco do ACT 2.

---

## 2. Tusk ACT 1 a 4 · Johnny Joestar

Fontes: [Tusk](https://jojowiki.com/Tusk), [Spin](https://jojowiki.com/Spin), SBR 19 a 95.
### Mecânica real
- **Rotação [F]:** energia passa do objeto que gira para o que ele toca. O retângulo áureo (1:1,618, cerca de 9:16) dá a espiral sem fim a imitar (SBR 43). É preciso **ver** a proporção em algo vivo ou natural; sem referência, falha. Gyro a encontrou em flocos de neve (SBR 54).
- **ACT 1 [F]:** unhas das mãos e dos pés giram e disparam. Alcance de cerca de 10 m, várias ao mesmo tempo, crescem em segundos (SBR 26, 27). Cortam carne e pedra; não cortaram os ganchos de metal do Wired (SBR 26). Girando sem atirar, são serras, e apoiadas no chão **empurram o corpo** (SBR 23, 26).
- **ACT 2 [F]:** giram no eixo do dedo como broca. Muito mais fortes, **um tiro por dedo**, e crescem devagar; com chá ou ervas, em dezenas de segundos (SBR 44, 45). O tiro deixa um **buraco que anda** pela superfície até o alvo e persegue por 7 a 8 s (SBR 44).
- O buraco passa pelo que se encosta: Johnny acertou uma borboleta que pousou no ombro do Soundman, e o buraco foi para o coração. Soundman sacrificou a mão (SBR 44) [F].
- **ACT 3 [F]:** atira em si mesmo e entra no buraco (SBR 58, 59). Pode pôr só partes do corpo, sair por outro buraco e atirar de ângulo impossível. Dura **pouco mais de 10 s**. Só ele passa inteiro: o resto é cortado.
- **ACT 4 [F]:** exige a força do **cavalo**. Correndo no passo natural, o cavalo forma o retângulo (SBR 72, 80), e um galho no caminho estragou a tentativa (SBR 80). Sem poder montar, Johnny fez o Slow Dancer lhe dar um coice para receber a força (SBR 85).
- A rotação infinita controla a gravidade e força a parede entre dimensões (SBR 86). A vítima gira até nas células. Se foge para outro mundo, é arrastada de volta **ao ponto onde foi atingida**, e o giro se espalha para o que toca (SBR 86, 87).
- **Como se livrar [F]:** rotação infinita igual e contrária (SBR 87, 88, 95), ou **cortar a parte atingida**. Diego cortou a perna e jogou em Johnny, que passou a girar (SBR 94).
- Quem se mete na frente recebe no lugar do alvo (SBR 93). No tempo parado, o ACT 4 e o braço do Johnny **se mexem um pouco** (SBR 92).
- **Mito a corrigir:** "ACT 4 é invencível" é fama de fã ("homem que mata com certeza", apelido japonês). A obra mostra três saídas.
### Percepção
| Coisa | Quem percebe |
|---|---|
| Corpo dos Tusk | Só quem tem Stand. O ACT 1 é meio independente e fala com o Johnny ("Movēre crūs", SBR 26) [F]. |
| Unhas | São unhas de verdade; [I] qualquer um vê, embora rápidas. O giro zumbe como vespa (SBR 23) [F]. |
| Buracos | Marcas escuras em coisas reais: [I] todos veem. Quem não conhece não entende; Soundman descobriu na luta que duram pouco [F]. |
| Johnny no buraco | O corpo parece partido em pedaços, mas segue ligado [F]. |
| Giro infinito | A vítima vê a própria mão torcer e sabe. Entender que o golpe a **seguiu** leva tempo (SBR 86, 87) [F]. |
### Golpes físicos
| | Força | Velocidade | Alcance | Duração | Precisão | Potencial |
|---|---|---|---|---|---|---|
| ACT 1 | E | E | E | B | E | A |
| ACT 2 | D | D | D | C | C | A |
| ACT 3 | D | D | D | D | C | A |
| ACT 4 | A | B | C | A | B | E |

- Gritos: ACT 1 a 3 "チュミミ～ン" (chumimi~n); o ACT 4 faz rajada com "ORA ORA ORA" (SBR 86) [F].
- Johnny luta **como pistoleiro**, com os três primeiros atos ao lado dele. Só o ACT 4 soca [F, JOJOVELLER].
- Corpo: tronco forte, pernas paralisadas, atira bem de qualquer ângulo. A arma branca é a serra das unhas.
### Aparência
- **ACT 1:** bichinho flutuante inspirado em axolote. Corpo `#FF95C4` (anime) ou `#F8A8EF`, estrelas `#F7D258`, corações `#E84165` nas pontas de quatro apêndices sobre a cauda, bico `#F9BB5C`, olhos pretos brilhantes, orelhas compridas caídas. 0,35 m.
- **ACT 2:** cabeça-capacete grande, carinha embaixo, boca de grade, haste curva com **duas esferas ocas** nas pontas, pinças, cintura em gomos. Rosa `#FF8AEA`, haste `#FCE29C`, esferas `#9B78CA`. 0,6 m.
- **ACT 3:** cabeça afundada no tronco com crista em lâmina, ombros esféricos lavanda `#AD95E6` com **estrela vermelha** `#FB582B` de borda amarela, braços de tubo com espinhos por baixo. Rosa `#FC7AEA`. 0,9 m.
- **ACT 4:** largo e alto, rosto no peito com **ferradura** dourada `#FBD265` e estrelas sob os olhos, cortina de placas ovais rosa `#F28EE4` até os tornozelos (é oca por dentro), ombros `#C39FF0`. 1,8 m. O rosto **corre de lado** como o olho de um Zaku [F, Araki].
- **Dono:** gorro azul `#AEE1FF` com ferradura e estrelas, cabelo `#F1CC9F`, batom azul `#82C5DF`.
- **Movimento:** ACT 1 nada no ar em S, curioso, encosta no ombro do dono e olha para onde ele mira. ACT 2 balança como sino, pinças abrindo e fechando. ACT 3 paira rígido e **dobra para dentro do buraco**, de cabeça. ACT 4 pesa: passo lento com as placas batendo em onda (corrente de 5 linhas com molas), e de repente avança. Johnny não anda: **desliza sobre as unhas**, inclinado, soltando faíscas.
### Efeitos
- **Unha:** disco fino com rastro em hélice. ACT 1 com brilho `#B2D8F8`; ACT 2 e acima com a espiral áurea dourada `#FEEE78` desenhada por 0,1 s no disparo (linha `r = a·φ^(2θ/π)`).
- **Buraco:** espiral preta enrolada, como vírgula grande, com aros azuis e fio laranja no centro [F, SBR 59]. Decalque com sombreador de espiral girando, sem recortar malha.
- **ACT 4 abrindo a luz:** as mãos afastam a parede como porta de elevador, `ガッシィィーン`, fundo amarelo e fenda violeta [F, SBR 86].
- **Vítima do giro:** listras do corpo torcem em saca-rolha, fitas azul-claras `#A9DDF2` em volta. No sombreador de vértices: `ângulo += giro·(altura + t)`.
- Som: zumbido de vespa cujo tom sobe com o giro; no ACT 4, galope e um grave que não para enquanto alguém girar.
### Proposta de jogo
Flecha comum: ACT 1 e 2. Flecha especial: ACT 3, Slow Dancer e, com ele, ACT 4 [J].

| Botão | O que faz | Números iniciais |
|---|---|---|
| **Serra / segurar: rajada** | Cortes com as unhas; com ACT 4 em campo, ele soca | 5/s de 400 J, 1,2 m. ACT 4: 7/s de 600 J, 2,5 m |
| **Unha** (toque) | ACT 1 | 4 g a 150 m/s (45 J) + giro 500 J; alcance 10 m; 10 unhas, 1 cresce a cada 0,8 s |
| **Unha dourada** (segurar 0,45 s) | ACT 2: broca e buraco | giro 500·φ² = 1.309 J; 25 m; a unha gasta leva 9 s para crescer |
| **Patins** (movimento) | Unhas no chão empurram o corpo | 11 m/s por 1,2 s; recarga 3 s; precisa de chão |
| **Buraco** (especial) | ACT 3: entra num buraco seu e sai por outro | até 10 s; saída a até 20 m; recarga 12 s |
| **Slow Dancer** (especial) | Chama e monta; galope limpo carrega o ACT 4 | 450 kg, até 12 m/s, 60 de vida |

**Leis:**
- *Áurea.* A cada quarto de volta o passo da espiral encolhe φ vezes, e a energia do giro se concentra: `E = E₀·φ²`. **Carregar exige referência** [J, tirado do SBR 54]: ver a menos de 15 m algo vivo ou natural (árvore, planta, pessoa, bicho). Em campo só de entulho, carrega em dobro do tempo.
- *Buraco.* É uma ausência: entidade sem massa grudada numa superfície, 0,12 m, anda 5 m/s pela superfície até o inimigo mais próximo do ponto mirado, por 7,5 s. **Só passa por contato**: chão → pé → corpo. Pular quebra o caminho; uma borboleta, um caco ou outro lutador encostado serve de ponte. No corpo, vira ferida que anda a 0,3 m/s e solta 2.000 J no centro. Sem massa, não sofre Azul, Vermelho nem bandeira.
- *ACT 3.* O corpo do Johnny muda de camada e aparece só o que ele puser para fora. Outro corpo que tente entrar é cortado: a borda dá 3.000 J por segundo de contato.
- *Cavalo.* Galope de 9 a 12 m/s com variação menor que 10% por 1,6 s forma o retângulo. A unha tira **3,2 kJ do próprio cavalo**, que cai de 12 para 11,4 m/s: a energia tem de onde vir. Bateu em algo, a carga some. Saída de emergência: levar o coice (12 de dano em si, um tiro).
- *Rotação infinita.* `giro.infinito`: não perde energia. Velocidade própria infinita: a conta do espaço dá passo inteiro mesmo onde `n → ∞`, e o ritmo dela nunca desce de 0,15. O atingido perde 4 de vida/s, gira sem controle fino da mira e fica preso por mola ao ponto do golpe (k = 60 N/m, vale entre camadas). Quem encostar por 0,5 s também recebe.
- *Arrancar.* Lei para todos: gastar 25 de vida solta a parte que gira (ou a ferida que anda), que vira objeto de 4 kg com o mesmo giro. **Pode ser jogada em alguém.** Giro contrário de mesma energia também zera.
### Como joga quem é muito bom
- **Distância de 8 a 20 m**, sempre deslizando de lado. ACT 1 para medir e quebrar vidro; ACT 2 só quando o alvo está no ar, encostado em parede ou preso em recarga. Contar unhas: guardar sempre 2.
- **Combo:** ACT 2 no chão na frente dele → o alvo pula → ACT 1 no ar → segundo ACT 2 na parede onde ele vai cair. O buraco fecha o chão, a unha fecha o céu.
- **ACT 3:** abrir buraco de saída **antes** da luta, acima ou atrás. Entrar na hora do golpe enorme e atirar com a mão fora do outro buraco. Sair antes dos 9 s.
- **ACT 4:** galopar em avenida, longe da luta, e entrar já carregado. O primeiro alvo é quem confia em barreira (Infinito, Love Train).
- **Erros:** gastar os dez dedos; carregar parado; galopar em rua com entulho; soltar ACT 4 com aliado de ocasião no meio, porque o corpo dele serve de escudo.
- **Contra ele:** matar ou assustar o cavalo, encher a rua de destroço, ficar pulando e longe de paredes por 7,5 s, colar nele quando as unhas acabarem, arrancar cedo e devolver a parte girando.

---

## 3. Wonder of U · Toru, sob o disfarce de Satoru Akefu

Fontes: [Wonder of U](https://jojowiki.com/Wonder_of_U), [Toru](https://jojowiki.com/Toru), [Go Beyond](https://jojowiki.com/Soft_%26_Wet:_Go_Beyond), JJL 84 a 108.
### Mecânica real
- **Gatilho [F]:** perseguir o Stand ou o dono. É automático e o limite é sensível: **a intenção basta** (JJL 90, 91). Ver as costas do diretor também conta, até por foto ou vídeo (JJL 96). Atacar conta: Kaato foi ferida ao esmagar o galho do Locacaca (JJL 108).
- **Efeito [F]:** sempre uma **colisão nociva**. Bituca que fura a mão (JJL 86), gota de chuva que atravessa o corpo (JJL 90), folha que corta dedos (JJL 104), painel de avião caindo do céu (JJL 103), caco que ricocheteia (JJL 103).
- **Tamanho [F]:** objeto maior machuca mais, e a ferida pode **demorar a aparecer**. Nesse meio tempo pode passar para outro: um paciente respingado com sangue do Josuke morreu no lugar dele (JJL 85, 86).
- **Alcance:** parece ilimitado [F: atinge longe do Stand e do dono]. Preparo, recarga e custo: nenhum mostrado.
- **Contágio [F]:** o que ele toca carrega a calamidade (JJL 103).
- **Projeções [F]:** cria visões de si, de costas, vistas só por quem ele escolhe, e passa por parede, vidro e reflexo (JJL 94, 96).
- **Escapes [F]:** ficar parado e fazer **ele vir até você** (JJL 97 em diante); agir sem pensamento de perseguir (Kaato, JJL 107); o que não existe neste mundo, como as bolhas do Go Beyond (JJL 104 a 108); acertar o dono interrompe o fluxo (JJL 106).
- **Mesmo colado nele não adianta:** Rai chegou a 2 cm do rosto, agarrou o pescoço e foi destroçado pelas bolhas escondidas do próprio aliado (JJL 100) [F].
- **Depois da morte [F]:** a calamidade é lei natural; o Toru só a usava. Continuou agindo sozinha (JJL 108).
- **Karma [I]:** Rai supõe que a gravidade depende dos atos da pessoa (JJL 96). É hipótese de personagem.
- **Fraqueza prática [I]:** é passivo. Sem ninguém agindo, quase nada acontece. Por isso ele provoca e usa insetos-pedra (Do Do Do De Da Da Da e Ob-La-Di Ob-La-Da), que são **criaturas à parte**, não poder do Stand.
### Percepção
| Quem | O que percebe |
|---|---|
| Qualquer pessoa, sem Stand | Vê o **diretor humano**. É dos poucos Stands visíveis a todos [F, JJL 99]. |
| Quem conhece o poder | Vê o rosto verdadeiro [F, JJL 101]. |
| Vítima | **Não vê azar nenhum.** Só acidentes. Mitsuba não sabia se era ataque ou descuido (JJL 91) [F]. |
| Terceiros | Veem uma pessoa azarada. A projeção dirigida a um não aparece para os outros (JJL 94) [F]. |
| Dono | Divide sentidos e pensamentos com o Stand [F, JJL 101], mas **não sabe qual será o acidente**: "nem eu sei" (JJL 100, 104) [F]. |

[J] Nada de barra de azar na tela da vítima. Só pistas: som ambiente abafa, rangidos perto, a silhueta de costas no reflexo de uma vitrine. O dono vê fios finos ligando-o a quem o persegue. A IA inimiga não pode "ler" o azar: tem de deduzir por acidentes seguidos (2 em 5 s → suspeita; 3 → muda de plano).
### Golpes físicos
- Não há estatísticas publicadas. Raramente bate. Usa a **bengala** para desviar e aparar; o cabo voou e se alojou no olho da Kei (JJL 104) [F]. Nos jogos: cotovelo, joelho, cabo da bengala, contra-ataque.
- Sem grito de rajada: fala o próprio nome, "Wonder of U". Frase: "Perseguir-me... é isso que pretende?" (JJL 97).
### Aparência
- **Stand bolinha:** corpo azul-escuro `#2B4498` com **anéis em relevo por igual**, placas `#F0B64B`, lâminas roxas `#966EC8` nos pulsos, cabeça oval achatada, olhos de moeda vermelhos `#D3444E`, duas hastes metálicas de cada lado do rosto. Por cima, a roupa do diretor: chapéu-coco `#312529`, terno vinho-escuro `#3E0A0C`, cachecol mostarda `#C49A2A` com rasgos, luvas `#5D337B`, bengala.
- **Disfarce:** velho pálido `#FAEDC5`, barba em pontinhas, monóculo no olho direito, cabelo dos lados em bolinhas.
- **Dono Toru:** cabelo redondo preto com espiral azul `#2B376D`, colete roxo `#613271`, sol amarelo no peito, ursinhos nos ombros, fones.
- **Movimento:** o contrário de todos. **Anda devagar e nunca corre**, sempre de costas ou de perfil, bengala marcando o passo. Fica imóvel num canto encarando a parede e **de repente volta à vida** (JJL 97) [F]. Não vira o corpo: o pescoço gira primeiro, o resto vem 0,3 s depois. A imobilidade é intencional, então precisa de vida mínima: respiração, cachecol ao vento, dedo batendo na bengala. Passa por vidro como imagem plana.
### Efeitos
- O poder **não tem brilho**. O que se vê é física normal com resultado cruel. Reforço discreto: 0,15 s de câmera mais lenta, só visual, e som seco quando a colisão recebe calamidade.
- Projeção: silhueta plana sempre de frente para a câmera da vítima, sem sombra, mais nítida em superfície lisa.
- Som: badalada distante quando o azar passa de 1, 2 e 3 (só para o dono); chuva, rangido e metal para a vítima.
### Proposta de jogo
| Botão | O que faz | Números iniciais |
|---|---|---|
| **Bengala / segurar: sequência** | Golpes curtos e elegantes | 2,5/s de 700 J; 1,6 m |
| **Aparar** (defesa) | 0,3 s de bengala: devolve o impulso; o cabo pode voar | até 3 kJ; o cabo sai com metade da energia; recarga 4 s |
| **Tocar** | Objeto ou chão próximo passa a carregar azar | 10 s; quem encostar ganha 0,8 |
| **Diretor** | Projeção de costas para um alvo só | até 60 m; 6 s; recarga 10 s |
| **Reflexo** (movimento) | Entra em vidro, água ou metal e sai em outro | até 25 m, superfície a menos de 3 m; recarga 9 s |
| **Lei natural** (flecha especial) | O fluxo passa a valer no mapa todo e para quem só mirar; após a morte, dura mais 12 s contra quem matou | passivo; perseguição sem limite de distância |

**Lei da calamidade (`azar`, de 0 a 3, um valor por perseguidor):**
- *Medir perseguição por atos, igual para gente e bot:* `dAzar/dt = 0,5·max(0, v·û)/v_corrida + 0,3·(mirando nele)`; cada ataque dirigido a ele soma 0,5; ver as costas a até 25 m soma 0,2/s. Decai 0,25/s parado ou afastando-se. No nível 1 vale até 45 m. **Se é ele quem se aproxima, não soma.**
- *Colisões:* em todo contato do perseguido com matéria, `E += azar·300·(m/1 g)^0,2`. Gota (0,05 g) 165 J, bituca 300 J, vaso (3 kg) 1,5 kJ, bloco de tijolo 3 kJ, carro 5,2 kJ, por ponto de azar. Cresce com o tamanho, como na obra, e **cada acréscimo gasta** `E/4.000` de azar: é um orçamento, não morte garantida.
- *Trajetória:* coisas soltas a até 12 m do perseguido ganham `6·azar` m/s² na direção dele. Blocos já danificados a até 8 m recebem 100·azar J/s, em pontos sorteados por `sorteio(w)`.
- *Demora:* em choque acima de 20 kg, a energia extra só vira ferida depois de 0,8 s. Nesse tempo, encostar em outro ser vivo divide a ferida com ele.
- *Nada em volta, nada acontece.* Campo limpo e perseguidor parado é a saída natural. O próprio soco da vítima também é colisão: acertar uma parede com azar 3 machuca a mão.
- *Fora do mundo:* o que não tem massa nem contato (buraco do ACT 2, bolha que não existe) não recebe acréscimo.
### Como joga quem é muito bom
- **Ficar no meio de coisas que quebram:** vidraça, andaime, estacionamento, posto. Tocar 2 objetos no caminho e **andar embora de costas**. A vontade do outro faz o resto.
- **Combo:** Diretor numa ponta da rua → o alvo se vira ou atira → azar sobe → sair pelo Reflexo atrás de vidro → bengala para empurrá-lo ao entulho.
- Aproximar-se de quem está parado é **perder a própria defesa**: só fazer isso com o alvo tonto. Aparar só o golpe óbvio.
- **Erros:** correr atrás de alguém; lutar em campo vazio; ficar longe de reflexos; achar que azar 1 já protege contra rajada de força A.
- **Contra ele:** parar e deixá-lo vir; limpar o chão antes; armar algo que já esteja em movimento **sem mirar nele**; usar parede inteira às costas; explosão grande de uma vez, antes de o azar subir; achar o corpo do dono.

---

## 4. Satoru Gojo · Limitless, Seis Olhos

Fontes: [Limitless](https://jujutsu-kaisen.fandom.com/wiki/Limitless), [Six Eyes](https://jujutsu-kaisen.fandom.com/wiki/Six_Eyes), [Blue](https://jujutsu-kaisen.fandom.com/wiki/Cursed_Technique_Lapse:_Blue), [Red](https://jujutsu-kaisen.fandom.com/wiki/Cursed_Technique_Reversal:_Red), [Purple](https://jujutsu-kaisen.fandom.com/wiki/Hollow_Technique:_Purple), [Unlimited Void](https://jujutsu-kaisen.fandom.com/wiki/Unlimited_Void), [Domain Expansion](https://jujutsu-kaisen.fandom.com/wiki/Domain_Expansion), [Black Flash](https://jujutsu-kaisen.fandom.com/wiki/Black_Flash), [RCT](https://jujutsu-kaisen.fandom.com/wiki/Reverse_Cursed_Technique).
### Mecânica real
- **Infinito [F]:** divide sem fim o espaço até ele. A coisa **desacelera** quanto mais perto e nunca chega; não é parede (JJK 14, 69; [Jump GIGA com a RIKEN](https://dexerto.com/anime/jujutsu-kaisen-akutami-brings-in-scientists-to-explain-gojos-infinity-2243171)). Pode crescer para afastar enxame ou gás e **esmagar contra a parede**: matou Hanami (JJK 13, 71, 85).
- **Antes de 2007 era manual e cansava** (JJK 70); Toji o feriu quando ele desligou. Depois ficou automático: julga massa, velocidade, forma e energia, com técnica reversa refrescando o cérebro sem parar (JJK 76) [F].
- **O que passa [F]:** acerto garantido de Domínio (JJK 15); Amplificação de Domínio, por contato (JJK 84); Lança Invertida do Céu, que cancela técnicas (JJK 71); corda preta (JJK 0-4); corte que mira o **próprio espaço** (JJK 236). E ele mesmo desligando.
- **Azul [F]:** converge o espaço para um ponto e atrai. Puxa pessoas, desmonta prédio, implode quem toca direto, puxa o próprio Gojo para andar rápido (JJK 69, 84) e reforça o soco (JJK 14, 231). Exige controle e cansa. Quando jovem, não fazia Azul grande perto de si.
- **Vermelho [F]:** energia positiva inverte a técnica e repele. Saída de **pelo menos o dobro** do Azul (JJK 84). Pode ser guiado e estourar com atraso (JJK 232). Só depois de aprender a técnica reversa (JJK 74).
- **Roxo [F]:** Azul e Vermelho colidem e criam massa imaginária que apaga o que toca (JJK 75). Abriu a floresta (JJK 52). A 200%, com cântico e ajuda, cerca de 4 km de prédios (JJK 223). Solto sem direção, feriu o próprio Gojo (JJK 235). Reforço forte do corpo protege em parte.
- **Vazio Ilimitado [F]:** percepção sem fim; a vítima não consegue agir (JJK 15). **Não afeta o Gojo nem quem estiver encostado nele** (JJK 227). 0,2 s bastou para meio ano de informação: todos apagaram em pé (JJK 89). Barreira forte por dentro e **fraca por fora** (JJK 225, 228). Depois, a técnica **queima** e falha por um tempo (Domain Expansion). O preço de refazer à força é dano no cérebro (JJK 230).
- **Técnica reversa [F]:** cura até membros; perde para cabeça destruída e veneno.
- **Seis Olhos [F]:** vê energia em detalhe e lê a técnica alheia, a quilômetros, mesmo de olhos cobertos; quase zera o gasto; cansam se descobertos. Não preveem o futuro. Toji, sem energia, foi difícil de ler (JJK 71). Roxo e Vazio pedem olhos descobertos.
- **Black Flash [F]:** energia aplicada a até 0,000001 s do impacto, golpe "elevado a 2,5". **Ninguém faz de propósito** (JJK 48, 256). Depois, fase a 120%. Gojo acertou no Sukuna.
### Percepção
| Coisa | Quem percebe |
|---|---|
| **Infinito** | **Invisível.** Jogo só entendeu ao estender a mão e ela não chegar (JJK 14) [F]. O adversário vê as coisas pararem no ar. O dono vê o campo. |
| Azul e Vermelho | Esfera colorida "às vezes" visível (Azul) [F]. Sem poder: vê só o carro se amassar [I]. |
| Vazio, por dentro | A vítima vê tudo e nada, sem agir. Lembra depois, confusa [F, Jogo]. |
| Vazio, por fora | Uma **esfera preta** (Domain Expansion, JJK 189) [F]. |
| Seis Olhos | [J] Só o dono vê contornos de lutadores através de paredes (até 40 m), a carga e a recarga do Stand à vista. Não mostra previsão, plano nem azar. Alguém sem Stand aparece fraco. |
### Golpes físicos
- Mestre em corpo a corpo, do nível do Kenjaku sem energia [F, entrevista na Jump GIGA]. Arrancou o braço do Jogo na mão e atordoou o Mahoraga com dois socos (JJK 85, 233).
- Estilo: mãos relaxadas, **aperta a mão do outro e bate com a livre** (JJK 14), chutes amplos, golpes a partir do ar. Sem grito de rajada: provoca. Fala: "Entre o céu e a terra, só eu sou o honrado" (JJK 75).
- No soco com Azul, o espaço some no impacto: descrito como **levar contragolpe esperando um golpe comum** (JJK 231) [F].
### Aparência
- Cabelo branco `#F4F4FA`◊ espetado com a venda, caído sem ela; olhos `#7CD0FF`◊ com brilho; venda preta; gola alta e jaqueta `#1C1B33`◊. Bolinha: a gola cobre a "boca", a venda é faixa única e o cabelo é a silhueta.
- Não tem Stand. [J] Em vez de um boneco parado ao lado, **o próprio corpo age**: duas mãos soltas com mola perto da bolinha.
- **Movimento:** preguiça total e de repente velocidade. Anda com mãos guardadas, corpo inclinado para trás. No ar, deita de lado ou de cabeça para baixo (JJK 75, 224) [F]. Nunca cai: pousa devagar. No golpe não há corrida: some em 2 quadros e já está lá, com o cabelo chegando depois.
### Efeitos (conferidos em quadros do anime)
- **Infinito:** nada até algo chegar. Aí: fragmento treme parado, cauda do rastro se comprime e a imagem atrás ondula de leve em faixas horizontais por 0,1 s. Som: o ruído do objeto fica cada vez mais grave até sumir (tom proporcional ao ritmo).
- **Azul:** centro quase branco `#E8FBFF`◊, corpo azul elétrico `#1238FF`◊, cacos girando para dentro em espiral, cenário escurecido em azul. Refração barata: esfera com textura da tela e deslocamento `∝ 1/r²`; no celular, só anéis aditivos.
- **Vermelho:** esfera **pequena** (5 cm) `#FF1530`◊ na ponta do dedo erguido, luz vermelha no cenário inteiro, fitas de tinta, **clarão branco** e só depois a onda. O contraste entre pouco e enorme é o efeito.
- **Roxo:** fundo preto, Gojo quase em branco e preto, violeta `#7A1CF5`◊ com núcleo `#E050FF`◊. Sai como esfera que deixa **vala lisa**, sem estilhaços: bloco apagado, não quebrado. Silêncio de 0,15 s antes, grave depois.
- **Vazio:** sinal com dois dedos cruzados, venda puxada, tela branca, túnel de riscos brancos, violeta e magenta, e enfim espaço com **buraco negro de anel dourado e ciano**. Para a vítima, isso ocupa a tela; é um fundo barato (um quadrado com sombreador).
- **Black Flash:** dois quadros em preto e branco invertidos, raios pretos com borda vermelha `#D01010`◊.
### Proposta de jogo
Flecha comum: o Gojo de 2006 (Infinito que cansa e Azul). Flecha especial: o despertar (técnica reversa, Vermelho, Vazio, e o Roxo nasce da soma) [J, fiel à ordem da obra].

| Botão | O que faz | Números iniciais |
|---|---|---|
| **Soco / segurar: sequência** | Azul no punho puxa o alvo na direção do golpe | 5/s de 550 J, último 1.600 J; 1,8 m |
| **Infinito** (defesa) | Liga e desliga | espessura D = 1,2 m; −0,07 de fôlego/s e −1 a cada 60 kJ segurados |
| **Azul** (segurar aumenta) | Esfera de atração que pode ser guiada | GM = 150 m³/s² (até 700); 30 kJ de trabalho; 2 s; recarga 6 s |
| **Passo azul** (movimento) | Azul à frente puxa só ele | 14 m em 0,35 s; −0,15 de fôlego; recarga 2,5 s |
| **Vermelho** (especial) | Esfera a 60 m/s, estoura no toque ou ao soltar | 60 kJ, 60% deles a até 45° do eixo do tiro; recarga 7 s |
| **Vazio Ilimitado** (especial) | Domínio esférico | preparo 1,1 s; raio 9 m; 2,5 s; recarga 60 s |

Com a especial, o Infinito passa a ser automático e o gasto cai a 0,01/s; a técnica reversa cura 1,5 de vida/s, gastando fôlego, e para com ele tonto.

**Leis:**
- *Infinito é métrica:* `n(s) = D/s` para `s < D`, com `s` = distância até a superfície dele. O caminho `∫ D/s ds` **diverge**: é infinito de verdade. Passo exato: `s' = s·e^(−v·h/D)`, sem risco de atravessar em velocidade alta. O momento do objeto não muda: ao desligar, tudo que estava parado **continua com a velocidade que tinha**. Usar escala igual nas três direções, para a coisa congelar e não escorrer em volta.
- *Filtro:* só entra na conta quem se aproxima com mais de 25 J, ou carrega giro, calor ou veneno. Chão, ar, luz e passo calmo passam. Alguém pode **andar devagar** até ele e só então atacar; o soco já é filtrado [I].
- *Golpe dele:* abre um cone na mão por 0,12 s. É a janela justa para acertá-lo [J].
- *Esmagar:* segurar Infinito aumenta D até 4 m; quem fica entre o campo e a parede sofre pressão `E = 40 J` por centímetro tirado, por instante.
- *Azul é gravidade:* `a = GM/r²`, igual para qualquer massa, limite 120 m/s² perto do centro. De 8 m até 1 m dá 16 m/s, e o choque fere pela energia comum. Um bloco se solta quando `m·a·0,5 m > aguenta`: com GM 150, vidro sai a 5,6 m, tijolo a 2,9 m, concreto a 2,3 m, aço a 1,3 m. Acaba quando o trabalho feito chega ao orçamento.
- *Vermelho é o sinal trocado, com o dobro de energia* (60 contra 30 kJ, como na obra). A 1 m, dentro do cone: cerca de 3,7 kJ no lutador (35 de vida, 11 m/s).
- *Roxo não tem botão.* Lei geral: onde convergência e divergência fortes ocupam o mesmo ponto (centros a menos de 0,8 m, ambas com mais de 40% da energia), o espaço não tem medida, e o que está ali é **apagado**. A região herda o momento do Vermelho: raio 1,2 m, 90 m/s, 2 MJ. Cada bloco apagado desconta o próprio `aguenta` (cerca de 25 m de concreto maciço, ou várias casas). Num lutador, 10 kJ vezes a fração do corpo coberta: raspar custa caro, em cheio mata. Se nascer parado, estoura para todos os lados e fere o dono.
- *Vazio:* quem está dentro recebe informação sem fim: `comando` zerado, e tonto por mais 1,5 s para cada segundo exposto. Livre quem **toca o Gojo**. Casca: aguenta 60 kJ por dentro, **6 kJ por fora**. Depois, 8 s sem nenhuma técnica, Infinito incluído. Quem tem ritmo 0 não vive o Vazio enquanto dura.
- *Black Flash:* sem botão. Se o soco e o pulso de energia (sorteio de fase, janela de 1 instante) coincidem, `E × 2,5` e +20% de energia por 20 s. Chance por volta de 1,5%, igual para quem joga e para o bot.
### Como joga quem é muito bom
- **Infinito é fôlego, não parede:** ligar no último instante, 0,1 s antes do impacto. Quem deixa ligado chega ao fim sem ar, que é como o Toji venceu.
- **Combo base:** Azul **atrás** do alvo → ele é puxado de costas → Passo azul para dentro → sequência → último soco na direção de uma parede. Azul entre dois inimigos faz um bater no outro (JJK 69).
- **Combo desperto:** Azul no alto → esconder o Vermelho por trás de um prédio (JJK 232) → os dois se cruzam no alvo. Se errar, ainda há o Vermelho sozinho.
- **Vazio** só com 2 ou mais dentro, ou para matar na hora: os 8 s seguintes são os mais frágeis do jogo. Sinal: usar com o círculo longe e nenhum inimigo a menos de 25 m do lado de fora.
- **Erros:** Azul grande perto de si; Roxo apontado para o prédio em que está; desligar o Infinito com objetos parados na frente (eles voltam a voar); atacar em cadência igual (o cone se abre sempre na mesma hora).
- **Contra ele:** gastar o fôlego com coisas baratas (tiros, entulho); golpear no cone de 0,12 s; ACT 4; segurar nele dentro do Vazio; quebrar a casca por fora; poder que não percorre espaço; veneno e cabeça na técnica reversa.

---

## 5. Interações que devem emergir (casos de teste, nunca escritos como regra de par)

| Caso | O que a obra diz | O que deve sair das leis |
|---|---|---|
| ACT 4 × Love Train | Abre a parede e acerta (SBR 86) [F] | Passo não depende de `n` nem de camada; o vão não retira a energia |
| ACT 1 ou 2 × Love Train | Vai para outra pessoa (SBR 78, 79) [F] | O tiro reaparece longe com a mesma velocidade |
| ACT 2 × bandeira | Buraco não pode ser mandado embora (SBR 78) [F] | Sem massa, o buraco não muda de camada e fica no corpo |
| ACT 4 × troca de corpo | Arrasta de volta cada novo Valentine (SBR 86, 87) [F] | Giro mora no Stand e no corpo; a mola age entre camadas |
| ACT 4 × tempo parado | Mexe um pouco (SBR 92) [F] | Ritmo mínimo 0,15 |
| ACT 4 devolvido | Perna cortada atinge Johnny (SBR 94) [F] | Parte arrancada leva o giro e passa por contato |
| Ferida do Love Train × ACT 3 | Buraco engole a ferida (SBR 81) [F] | Ferida é objeto com posição; muda de camada |
| Duplicatas × terceiros | Notas viraram arma; porta devolve (SBR 74) [F] | Vale para qualquer objeto e sem o D4C |
| Dois revólveres iguais | Começam a se fundir (SBR 89) [F] | Pegar arma de outro mundo perto da original custa a arma |
| Calamidade × Go Beyond | Bolha inexistente ignora a lei (JJL 105, 108) [F] | Sem contato de matéria, sem acréscimo |
| Calamidade × quem espera | Ficar parado evita (JJL 97) [F] | `v·û = 0` → azar cai |
| Calamidade × Infinito | Nunca aconteceu | Entulho atraído para no campo; o que já toca o Gojo (chão, a própria mão na parede) não passa pelo espaço e machuca |
| Calamidade × Love Train | Nunca aconteceu | Azar de quem persegue o Valentine não existe; se o Valentine persegue o U, o choque vai para outro enquanto ele estiver no vão |
| ACT 4 × Infinito | Nunca aconteceu. Lembra o corte no próprio espaço (JJK 236) [I] | Velocidade própria infinita percorre caminho infinito: acerta |
| Bandeira × Infinito | Nunca aconteceu | Sair do portal colado nele ainda deixa `s > 0`: o golpe não chega. Prensá-lo entre duas superfícies exige que elas o toquem: só devagar |
| Azul × bandeira, cavalo, buraco | Nunca aconteceu | Leva o pano, estraga o galope, não mexe no buraco |
| Roxo × Love Train | Nunca aconteceu | A energia entra no vão e reaparece longe: alguém azarado leva um Roxo |
| Vazio × calamidade | Nunca aconteceu | Quem não age não persegue: o azar da vítima cai |

**Ficou sem confirmação nas fontes lidas:** gente sem Stand ver a luz do Love Train; velocidade e custo da travessia do D4C; estatísticas do Wonder of U; quanto tempo a técnica fica queimada após o Vazio; cores do D4C em anime (o episódio dele ainda não consta no wiki).

**Vale perguntar à dona:** (1) a troca de corpo do Valentine como segunda chance; (2) o Slow Dancer como cavalo de verdade na cidade; (3) o Vermelho só vir com a flecha especial, já que hoje ele é básico.
