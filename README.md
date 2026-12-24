# Experimentos

## Experimento temporal

Como Stands de JoJo interagem entre si, numa cidade 3D que quebra e desaba. No tempo: King Crimson, The World, Mandom, Made in Heaven, Gold Experience Requiem e Killer Queen. No espaço e no acaso: D4C, Tusk, Wonder of U e o Gojo.

Para abrir: `index.html` em qualquer navegador.

| Ação | Teclado | Celular |
|---|---|---|
| Mover | WASD ou setas | Direcional |
| Pular | Espaço | Botão Pular |
| Girar a câmera | Arrastar o mouse | Arrastar a tela |
| Prever | Q | Botão Prever |
| Apagar o tempo | Enter | Botão Apagar |
| Parar o tempo | E | Botão Parar |
| Voltar 6 segundos | R | Botão Voltar 6 s |
| Acelerar o tempo | F | Botão Acelerar |
| Levar a zero (Requiem) | G | Botão Zerar |
| Bites the Dust | B | Botão Explodir (de novo desarma) |
| Todos juntos | T | Botão Todos |
| Soco, ataque de longe | J, K (segurar repete) | Botões Soco e o do lado |
| D4C: dimensão, outro eu, Love Train | H, M, Y | Aba Espaço |
| Tusk: ACT 4 (a unha é o ataque de longe) | L | Aba Espaço |
| Wonder of U: calamidade | U | Aba Espaço |
| Gojo: Infinito, Azul, Vermelho, Roxo, Vazio | I, O, P, N, Z | Aba Espaço |
| Virar NPC, ou voltar a Stand | V | Tocar no mapa pequeno |
| Como NPC: provocar um Stand | T | Botão Provocar |
| Trocar de bolinha | C, ou 1 a 0 | Tocar no Stand, ou no botão ao lado das abas |
| Zoom | Roda do mouse | Dois dedos |
| Cálculos ao vivo | X | Botão ƒ(t) |

### Física

Cinco leis valem para tudo. Os poderes só mexem nelas, então vários podem agir ao mesmo tempo.

1. **Espaço:** todo movimento passa por `deslocar`. O Infinito divide o caminho, Azul encolhe, Vermelho estica e o Love Train fura.
2. **Contato:** todo choque conserva momento, com energia ½·μ·v².
3. **Dano:** vida perdida = 0,6 × (energia − 2,5 J), seja soco, carro, entulho ou explosão.
4. **Ritmo:** cada coisa tem o próprio tempo. Com ritmo zero, ela guarda o impulso que recebe.
5. **Peso:** tudo cai a 9,8 m/s². Prédio é uma pilha de blocos: um bloco sem nada embaixo só se segura se estiver colado numa coluna inteira. Fora disso, cai com o próprio peso.

### Regras

- **Visão:** o que foi previsto sempre acontece. O destino puxa cada coisa para o lugar visto, e só apagar o tempo escapa. Se o Mandom desfizer o passado da visão, ela se cumpre com uma cópia.
- **Ativação:** King Crimson na hora, The World e Mandom em 1 s, Made in Heaven dobra o ritmo a cada 1,6 s.
- **Made in Heaven:** sem limite. O bonde descarrila ao passar de 40 g, o muro quebra com a energia das batidas, as bolas brilham de calor e, com os séculos, tudo vira ruína.
- **Requiem:** o futuro visto acontece de verdade, mas em outra realidade, e o King Crimson volta ao ponto de partida. Apagar, parar e acelerar também voltam ao zero.
- **Bites the Dust:** tudo volta ao início, e a explosão se repete sempre na mesma hora. Escapa quem apagar essa hora com o King Crimson, ou quem desarmar. Contra o Requiem, zero e início se anulam num vaivém cada vez mais rápido.
- **Paradoxos:** parar o tempo apagado, parar contra acelerar, voltar para antes de um poder ativo e entrar num tempo já apagado. Cada coisa ganha o próprio ritmo, até a realidade quebrar.
- **Vida:** quem cai renasce em 5 segundos, em outro lugar. Os Stands lutam entre si.
- **NPC:** controla um morador. O tempo apagado ou parado é calculado inteiro entre dois quadros, e os Stands usam os poderes sozinhos.
- **D4C:** a outra dimensão tem tempo próprio. Duas versões da mesma coisa se atraem e, se encostam, somem: E = 2·m·c². No Love Train, o que entra na luz sai na frente de outra pessoa, com a mesma velocidade.
- **Tusk:** a unha faz uma espiral áurea, encolhendo φ vezes a cada quarto de volta, e passa fraca pelo Love Train. O ACT 4 atravessa prédio, luz, Infinito, tempo parado e dimensão. Contra o Requiem, é paradoxo.
- **Wonder of U:** andar ou atirar na direção dele junta azar. O azar puxa o que estiver solto por perto, com força que cresce com o quadrado dele.
- **Gojo:** no Infinito, a distância segue g = g₀·e^(−s/D). Azul e Vermelho fazem o espaço escorrer, para dentro e para fora, igual para qualquer massa. Quando os dois se encontram, nasce o Roxo. O Vazio paralisa quem está dentro.
- **Cidade:** cada bloco de prédio aguenta 90 J de batida (½·m·v²) e tem 0,8 m de lado.
- **Altura:** o pulo sobe 1 m, e as pernas absorvem quedas de até 2 m. O Infinito e o Love Train valem também para o que vem de cima.
- **Física:** massa pela área, choques elásticos, impulso guardado no tempo parado e tempo próprio de cada coisa.

### Arquivos

- `cidade.js`: ruas, prédios e trilhos
- `fisica.js`: as cinco leis, calamidade e luta
- `sim.js`: mundo, tempo e poderes
- `tres.js`: [three.js](https://threejs.org) r170, licença MIT, só com as partes usadas
- `bonecos.js`: as bolinhas em 3D
- `cena.js`: cidade, poderes, luz e câmera em 3D
- `draw.js` e `draw-cidade.js`: chão, rostos e avisos por cima da cena
- `sons.js` e `sons-dados.js`: sons, com a origem em `SONS.md`
- `main.js`: controles e tela
- `sim.test.js`, `eras.test.js`, `espaco.test.js` e `caos-*.test.js`: testes (`node --test`)
