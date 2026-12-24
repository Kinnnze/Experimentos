# Experimentos

## Experimento temporal

Como Stands de JoJo interagem entre si, numa cidade que quebra. No tempo: King Crimson, The World, Mandom, Made in Heaven, Gold Experience Requiem e Killer Queen. No espaço e no acaso: D4C, Tusk, Wonder of U e o Gojo.

Para abrir: `index.html` em qualquer navegador.

| Ação | Teclado | Celular |
|---|---|---|
| Mover | WASD ou setas | Arrastar o direcional ou o mapa |
| Prever | Q | Botão Prever |
| Apagar o tempo | Espaço | Botão Apagar |
| Parar o tempo | E | Botão Parar |
| Voltar 6 segundos | R | Botão Voltar 6 s |
| Acelerar o tempo | F | Botão Acelerar |
| Levar a zero (Requiem) | G | Botão Zerar |
| Bites the Dust | B | Botão Explodir (de novo desarma) |
| Todos juntos | T | Botão Todos |
| D4C: trocar de dimensão, trazer outro eu | H, J | Aba Espaço |
| Tusk: unha, ACT 4 | K, L | Aba Espaço |
| Wonder of U: calamidade | U | Aba Espaço |
| Gojo: Infinito, Azul, Vermelho, Roxo | I, O, P, N | Aba Espaço |
| Ver da rua | V | Tocar no mapa pequeno |
| Trocar de bolinha | C, ou 1 a 0 | Tocar no Stand, ou no botão ao lado das abas |
| Zoom | Roda do mouse | Dois dedos |
| Cálculos ao vivo | X | Botão ƒ(t) |

### Regras

- **Visão:** o que foi previsto sempre acontece. O destino puxa cada coisa para o lugar visto, e só apagar o tempo escapa. Se o Mandom desfizer o passado da visão, ela se cumpre com uma cópia.
- **Ativação:** King Crimson na hora, The World e Mandom em 1 s, Made in Heaven dobra o ritmo a cada 1,6 s.
- **Made in Heaven:** sem limite. O bonde descarrila ao passar de 40 g, o muro quebra com a energia das batidas, as bolas brilham de calor e, com os séculos, tudo vira ruína.
- **Requiem:** o futuro visto acontece de verdade, mas em outra realidade, e o King Crimson volta ao ponto de partida. Apagar, parar e acelerar também voltam ao zero.
- **Bites the Dust:** tudo volta ao início, e a explosão se repete sempre na mesma hora. Escapa quem apagar essa hora com o King Crimson, ou quem desarmar. Contra o Requiem, zero e início se anulam num vaivém cada vez mais rápido.
- **Paradoxos:** parar o tempo apagado, parar contra acelerar, voltar para antes de um poder ativo e entrar num tempo já apagado. Cada coisa ganha o próprio ritmo, até a realidade quebrar.
- **Ver da rua:** a visão de quem mora na cidade. O tempo apagado ou parado é calculado inteiro entre dois quadros, então quem usou o poder parece teleportar.
- **D4C:** a outra dimensão tem tempo próprio e não sente o que acontece nesta. Duas versões da mesma coisa se atraem e, se encostam, somem: E = 2·m·c².
- **Tusk:** a unha faz uma espiral áurea até o alvo, encolhendo φ vezes a cada quarto de volta. O ACT 4 tem rotação infinita: atravessa prédio, Infinito, tempo parado e dimensão. Contra o Requiem, é paradoxo.
- **Wonder of U:** andar na direção dele junta azar. Quando enche, o carro, a bola ou o poste mais perto vira um acidente.
- **Infinito:** o espaço até o Gojo se divide sem parar. A distância segue g = g₀·e^(−s/D) e nunca chega a zero, em qualquer velocidade e até com o tempo parado.
- **Cidade:** cada pedaço de prédio aguenta 90 J de batida (½·m·v²).
- **Física:** massa pela área, choques elásticos, impulso guardado no tempo parado e tempo próprio de cada coisa.

### Arquivos

- `cidade.js`: ruas, prédios e trilhos
- `sim.js`: regras do mundo e dos poderes
- `draw.js` e `draw-cidade.js`: desenho
- `sons.js` e `sons-dados.js`: sons, com a origem em `SONS.md`
- `main.js`: controles e tela
- `sim.test.js`, `eras.test.js`, `espaco.test.js` e `caos-*.test.js`: testes (`node --test`)
