# Experimentos

## Experimento temporal

Como Stands de tempo de JoJo interagem entre si. King Crimson, The World, Mandom, Made in Heaven, Gold Experience Requiem e Killer Queen.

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
| Trocar de bolinha | C, ou 1 a 6 | Tocar no Stand, ou no último botão |
| Zoom | Roda do mouse | Dois dedos |
| Cálculos ao vivo | X | Botão ƒ(t) |

### Regras

- **Visão:** o que foi previsto sempre acontece. O destino puxa cada coisa para o lugar visto, e só apagar o tempo escapa. Se o Mandom desfizer o passado da visão, ela se cumpre com uma cópia.
- **Ativação:** King Crimson na hora, The World e Mandom em 1 s, Made in Heaven dobra o ritmo a cada 1,6 s.
- **Made in Heaven:** sem limite. O trem descarrila ao passar de 40 g, a cerca quebra com a energia das batidas, as bolas brilham de calor e, com os séculos, tudo vira ruína.
- **Requiem:** o futuro visto acontece de verdade, mas em outra realidade, e o King Crimson volta ao ponto de partida. Apagar, parar e acelerar também voltam ao zero.
- **Bites the Dust:** tudo volta ao início, e a explosão se repete sempre na mesma hora. Escapa quem apagar essa hora com o King Crimson, ou quem desarmar. Contra o Requiem, zero e início se anulam num vaivém cada vez mais rápido.
- **Paradoxos:** parar o tempo apagado, parar contra acelerar, voltar para antes de um poder ativo e entrar num tempo já apagado. Cada coisa ganha o próprio ritmo, até a realidade quebrar.
- **Física:** massa pela área, choques elásticos, impulso guardado no tempo parado e tempo próprio de cada coisa.

### Arquivos

- `sim.js`: regras do mundo e dos poderes
- `draw.js`: desenho
- `main.js`: controles e tela
- `sim.test.js`, `eras.test.js` e `caos-*.test.js`: testes (`node --test`)
