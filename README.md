# Bolinhas Bizarras

Battle royale 3D com 30 bolinhas numa cidade grande que quebra inteira. Quem fica por último vence. Flechas espalhadas dão um Stand por sorteio, e a flecha dourada melhora o Stand que a pessoa já tem.

**Para jogar:** https://kinnnze.github.io/Experimentos/

A versão anterior, com todos os Stands num mapa só, continua na pasta [`antigo`](antigo).

## Controles

| Ação | Celular | Teclado e mouse |
|---|---|---|
| Andar | Metade esquerda da tela | WASD |
| Olhar e mirar | Arrastar na metade direita | Mouse |
| Pular | Botão Pular | Espaço |
| Atacar | Botão grande | Botão esquerdo, 1 ou J |
| Poderes do Stand | Botões em volta | Q, E, R, C, V |
| Pegar, trocar de Stand | Botão que aparece perto do item | F |
| Usar a arma | Botão Arma | T |
| Mapa | Tocar no mapa pequeno | M ou Tab |
| Pausar | Botão no canto | P ou Esc |

Dá para andar, mirar e apertar botões ao mesmo tempo. Controle também funciona.

## Regras

- **Uma vida.** Quem cai está fora, a não ser que um Mandom volte o tempo.
- **Área segura.** Ela fecha aos poucos, e ficar fora tira vida.
- **Flecha comum:** dá ou troca o Stand. **Flecha dourada:** melhora o Stand atual.
- **Sem Stand** só dá para ver a sombra dos Stands dos outros.
- **Poderes de tempo valem para o mapa todo**, mas cada pessoa só percebe o que o próprio Stand permite.
- **Tudo quebra** com a energia do golpe: vidro com pouco, concreto com muito. Prédio sem apoio desaba.

## Stands

| Stand | O que faz | Com a flecha dourada |
|---|---|---|
| King Crimson | Prevê golpes e apaga o tempo | Apaga por até 10 s, e sozinho na hora da queda |
| The World | Para o tempo | Para por até 9 s (antes 5 s) e joga o rolo compressor |
| Mandom | Volta 6 segundos | Volta na hora, sem precisar girar o relógio |
| Whitesnake | Tira discos | Vira C-MOON e, no lugar certo, Made in Heaven |
| Gold Experience | Cria vida e cura | Requiem, que leva o ataque ao zero |
| Killer Queen | Transforma o que toca em bomba | Bites the Dust |
| D4C | Atravessa dimensões e traz outro eu | Love Train |
| Tusk | Atira unhas que giram | ACT 4, com velocidade acumulada |
| Wonder of U | Devolve azar a quem o persegue | Lei natural |
| Gojo | Infinito, Azul e Vermelho | Roxo e Vazio Infinito |

**Previsão (Epitaph):** o que foi visto acontece. Desviar deixa o golpe mais fraco, e só apagar aquele instante evita tudo.

**Bites the Dust:** quem chega perto da pessoa com a bomba explode, e o tempo volta até a hora em que ela foi plantada (no máximo 25 s, até 2 vezes). A vítima vai explodir de novo na mesma hora, a não ser que a Killer Queen caia ou recolha a bomba antes.

## Para mexer no código

```
npm install
npm run montar   # junta src/ em jogo.js
npm run teste
```

O plano e os contratos entre as partes estão em [`PLANO.md`](PLANO.md), e a pesquisa sobre os poderes em [`docs`](docs).
