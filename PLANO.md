# Plano: battle royale das bolinhas com Stand

## O que é
Uma cidade grande e inteira quebrável. 30 bolinhas (1 pessoa + 29 bots difíceis) nascem em lugares aleatórios, sem Stand. Flechas espalhadas dão um Stand aleatório entre 10. Flecha normal **troca** o Stand; flecha **dourada** (rara) **melhora** o atual (nivel 0 → 1). Uma vida por partida, área segura fechando, o último de pé vence. Site estático (GitHub Pages e artifact do Claude), jogado principalmente em **celular Android na horizontal**, também em pé e no PC.

Decisões da usuária, que mandam em tudo:
- Só um personagem é controlado, e só com as próprias habilidades.
- Bolinha com Stand também bolinha, mais caprichados que os antigos. **O Stand tem que se mover com naturalidade**: ela odiou o Stand travado do Travessia.
- Aparência e efeitos fiéis às obras. Lógica física de verdade, **sem efeito nem evento pré-definido** e sem regra por par de poderes: o resultado sai da soma das leis.
- Tudo quebrável. Câmera livre. Dá para mover, olhar, pular e atacar ao mesmo tempo no toque.
- Poder de tempo vale para o mapa inteiro. Cada um só vê o que faria sentido ver (previsão só para King Crimson etc.).
- IA difícil, que entende as próprias habilidades, a hora certa e combos. Pode misturar estilos na cidade.
- Textos curtos, em português do Brasil, impessoais, nunca em primeira pessoa. Nada de texto sobre a construção do jogo na tela.

## Arquitetura
Módulos ES em `src/`, montados por `npm run montar` em um único `jogo.js` (script comum). three r170. Sem rede, sem arquivo externo: texturas, modelos e sons são gerados ou embutidos.
`src/sim/**`, `src/stands/**` e `src/ia/**` são **puros**: rodam no node, sem DOM, sem three, sem Math.random/Date (usar `sorteio(w)`), sem estado fora de `w`. Isso mantém previsão e volta no tempo exatas.
`src/cena/**` só **lê** o mundo. `src/tela/**` lê o mundo e escreve apenas em `eu.cmd`.

| Pasta | Dona | Conteúdo |
|---|---|---|
| `src/sim/base,materiais,leis,mundo,voxel` | líder | contrato. Pode pedir mudança; correção pequena de bug pode, avisando no relatório |
| `src/sim/fisica*.js`, `desabar.js` | Física | corpos, choques, quebra, desabamento, veículos, tiros |
| `src/sim/cidade/**`, `src/cena/cidade/**` | Cidade | gerador do mapa e desenho do cenário |
| `src/stands/<id>.js`, `src/stands/comum.js` | Poderes | os 10 Stands |
| `src/ia/**`, `src/sim/partida.js` | IA | bots, itens, área segura, fim da partida |
| `src/cena/bonecos/**` | Bonecos | bolinhas, Stands, animação, roupas |
| `src/cena/efeitos/**`, `src/cena/luz.js` | Efeitos | visual dos poderes, partículas, pós-efeito, céu |
| `src/tela/**`, `src/som/**`, `index.html`, `style.css` | Tela | controles, câmera, HUD, menus, som |
| `src/main.js` | líder | junta tudo |
| `antigo/` | ninguém | versão anterior, só para consulta (tem formas prontas dos 10 em `bonecos.js`) |

O projeto Travessia 1890, da mesma dona, pode ser reaproveitado: fonte em `/tmp/claude-0/s/722639434963/scratchpad/trav/index.html` (cabelos, chapéus, rostos, personalidades, tiros e mira, música e sons gerados).

## Contrato
Ler `src/sim/base.js`, `materiais.js`, `leis.js`, `mundo.js`, `voxel.js` antes de tudo. Pontos centrais:
- Unidades: m, s, kg, J. Bolinha: r 0,45 m, 60 kg, 100 de vida. Vida perdida = (energia − 200 J)/100. Soco humano ~300 a 500 J; soco de Stand forte 1 a 2 kJ em rajada, golpe carregado 5 kJ ou mais.
- `ritmo` por entidade: o tempo dela anda a esse múltiplo. Com 0, posição congela mas `vx,vy,vz` acumulam impulso e o dano fica em `guardado`: tudo aparece quando o tempo volta. Ninguém programa "dano depois do time stop".
- `leis.*`: um poder registra leis (ritmo, espaço, força, contato, dano, consciência, comando, visível, passo) que leem `w.tempo`, `w.campos` e `l.stand`. Registrar uma vez, ao carregar o módulo.
- `consciente(w, l)` falso = o lutador não vive o instante. `avancarPara` calcula tudo e quem joga vê só o salto. Vale igual para bots (memória da IA não aprende nada nesse intervalo).
- `enxerga(w, observador, coisa)`: cena, som e HUD perguntam antes de mostrar entidade, campo, efeito ou fato. `soDe: id` mostra só para aquele; `deStand: true` só para quem tem Stand.
- Histórico: 8 s de fotos (`fotoDe`, `restaurar`) e diário do cenário. `imaginar(w, s, ver)` roda o futuro e desfaz. Depois de `restaurar`, referências antigas a lutadores não valem: buscar por id.
- Eventos em `w.eventos`: `{t, x, y, z, ...}`, a ligação entre simulação, som, efeitos e IA. Já existem: dano, morreu, quebrou, explosao. Quem criar um novo anota na tabela no fim deste arquivo.
- Corpos (`w.corpos`): `{ id, tipo:'carro'|'pedaco'|'caco'|'prop'|..., x,y,z, vx,vy,vz, r, m, q:[x,y,z,w], wx,wy,wz, quica, parado, est? }`.
- Tiros (`w.tiros`): `{ id, tipo, dono, x,y,z, vx,vy,vz, r, m, vida, leve, deStand? }`.
- Itens (`w.itens`): `{ id, tipo:'flecha'|'flechaDourada'|'arma'|'cura', x,y,z, dados }`.
- Campos (`w.campos`): `{ id, tipo, dono, x,y,z, r, vida, ... }`.

### Módulo de Stand
```js
registrar({
  id: 'theworld', nome: 'The World', grito: '無駄', cor: '#ffb400', alcance: 10, // m que o corpo do Stand se afasta
  forca: 5000, // J do golpe carregado
  botoes: [ // até 6, o primeiro é sempre a rajada
    { id: 'rajada', nome: 'Muda', icone: 'soco', modo: 'segurar', recarga: 0, nivel: 0 },
    { id: 'parar', nome: 'Parar', icone: 'pausa', modo: 'toque', recarga: 25, nivel: 0, preparo: 1 },
  ],                                             // modo: 'toque' | 'segurar' | 'mira' (arrasta para mirar e solta)
  iniciar(w, l), usar(w, l, botao, mira), soltar(w, l, botao, mira), passo(w, l, dt), acabar(w, l),
  situacao(w, l) => [{ botao, ligado, progresso, texto, bloqueado }], // para o HUD
  ia: { distancia: [min, max], avaliar(w, l, ctx) => [{ botao, valor: 0..1, mira?, segura?, motivo }], combos: [...] },
})
```
`l.stand = { id, nivel, rec, d }`, tudo dado puro. `l.s` é o corpo do Stand, levado por força (mola com amortecimento) até a pose desejada; `l.s.pose` ('guarda','rajada','golpe','apontar','proteger','flutuar', ou própria) e `l.s.alvo` dizem à animação o que fazer.

## Orçamento
Um `passo` com 30 lutadores: até 1,5 ms no node desta máquina (celular é ~4× mais lento). Quadro: até ~250 chamadas de desenho e ~500 mil triângulos no celular, com ajuste automático de qualidade.

## Testes
`npm run teste` (node) e telas pelo Playwright já instalado (`chromium.launch()`; WebGL aqui é por software, então a taxa de quadros não representa um celular). Cada parte cria `testes/<parte>.test.js`, rápido (<20 s). Arquivos de rascunho só em `/tmp/claude-0/s/722639434963/scratchpad/<parte>/`. Ninguém além da líder faz commit, push, nem publica.

## Eventos
| t | campos | de quem |
|---|---|---|
| dano | alvo, autor, n, tipo | Física |
| morreu | alvo, autor, tipo | Física |
| quebrou | mat, vx, vy, vz | Física |
| explosao | E, R, autor, tipo | Física |
