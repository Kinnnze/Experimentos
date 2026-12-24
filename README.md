# Experimentos

## Experimento temporal

Como Stands de tempo de JoJo interagem entre si. King Crimson, The World, Mandom e Made in Heaven.

Para abrir: `index.html` em qualquer navegador.

| Ação | Teclado | Celular |
|---|---|---|
| Mover | WASD ou setas | Arrastar o direcional ou o mapa |
| Prever | Q | Botão Prever |
| Apagar o tempo | Espaço | Botão Apagar |
| Parar o tempo | E | Botão Parar |
| Voltar 6 segundos | R | Botão Voltar 6 s |
| Acelerar o tempo | F | Botão Acelerar |
| Todos juntos | T | Botão Todos |
| Trocar de bolinha | C | Botão Trocar |
| Cálculos ao vivo | X | Botão ƒ(t) |

### Regras

- **Visão:** o que foi previsto sempre acontece. O destino puxa cada coisa para o lugar visto, e só apagar o tempo escapa. Se o Mandom desfizer o passado da visão, ela se cumpre com uma cópia.
- **Ativação:** King Crimson na hora, The World e Mandom em 1 s, Made in Heaven dobra o ritmo a cada 1,6 s.
- **Paradoxos:** parar o tempo apagado, parar contra acelerar, voltar para antes de um poder ativo e entrar num tempo já apagado. Cada coisa ganha o próprio ritmo, até a realidade quebrar.
- **Física:** massa pela área, choques elásticos, impulso guardado no tempo parado e tempo próprio de cada coisa.

### Arquivos

- `sim.js`: regras do mundo e dos poderes
- `draw.js`: desenho
- `main.js`: controles e tela
- `sim.test.js` e `caos*.test.js`: testes (`node --test`)
