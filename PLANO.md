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

Decisões de 26/12, depois da pesquisa:
- **Mandom desfaz mortes** dos últimos 6 s. Com um Mandom vivo, a queda só é definitiva após 6 s (a partida só declara vencedor depois disso, e a tela de quem caiu diz que ainda há chance).
- **Requiem é permanente, com limite:** recarga longa, e o retorno ao zero age sobre um ataque (um agressor) por vez.
- **Made in Heaven começa como Whitesnake** (nivel 0: discos de Stand e de memória, ilusão, ácido, revólver). A flecha dourada faz o papel do osso do DIO e do bebê verde: vira **C-MOON** (nivel 1: gravidade). O C-MOON evolui para **Made in Heaven** (nivel 2) de um jeito parecido com a obra: precisa ir a um lugar e momento certos (um ponto do mapa que só ele sente, onde a gravidade é ideal, com a lua) e resistir ali. id do módulo: `madeinheaven`.
- **Sem Stand, os Stands dos outros são um vulto** transparente (`enxerga` devolve `'vulto'`).
- **Epitaph nunca puxa quem joga.** A previsão se cumpre pela ameaça: o golpe procura a pessoa, e se ela saiu do lugar chega só um estilhaço, mais fraco (até 18 de dano). Parede e aparo seguram, apagar aquele instante evita tudo.
- **Bites the Dust não reinicia a partida:** volta só até a hora em que a bomba foi plantada (até 25 s, no máximo 2 vezes, depois 45 s de descanso). Quem explodiu está destinado a explodir de novo na mesma hora, a não ser que a Killer Queen caia ou recolha a bomba antes. Quem joga lembra e vê a contagem.
- **D4C, segunda chance:** só para quem trouxe antes outra versão de si, que é um corpo vulnerável no mundo.
- **Tusk ACT 4:** carrega com qualquer velocidade acumulada (correr, cair, carro, explosão). Sem cavalo.
- Vermelho é básico do Gojo. O Roxo nasce sempre que Azul e Vermelho ocupam o mesmo ponto; a flecha dourada libera o botão Roxo e o Vazio.

## Arquitetura
Módulos ES em `src/`, montados por `npm run montar` em um único `jogo.js` (script comum). three r170. Texturas e modelos são gerados no código. Os sons são gravações reais em `sons/` (créditos em `sons/CREDITOS.md`), baixadas depois que o menu aparece; se faltarem, o jogo segue mudo. Todo material novo precisa existir na cena desde a tela de carga (`aquecer`, em `pos.js`), senão a luta congela quando ele aparece.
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
- `camada` (dimensão) por entidade, `distReal(w,a,b)` para tudo que se espalha ou atrai (explosão, campo, alcance de golpe), `sabe(w,l,assunto,alvo)` antes de a IA usar uma informação.
- `l.giro3 = { x,y,z }` (rad/s) é a rotação do corpo, com energia ½·I·ω², I = 0,4·m·r². Tiros e corpos podem trazer `wx,wy,wz`, e o contato transfere giro. `d.origem` em `ferir` diz de onde veio o golpe; `tiro.origem` idem.
- Histórico: 8 s de fotos (`fotoDe`, `restaurar`) e diário do cenário. `imaginar(w, s, ver)` roda o futuro e desfaz. Depois de `restaurar`, referências antigas a lutadores não valem: buscar por id.
- Fotos são só de leitura e dividem entre si o que não mudou. As de `w.fotos` são leves: `l.ia` vem null (quem volta por elas guarda a memória de agora); quem precisa da memória antiga guarda a própria com `fotografar(w)`.
- Eventos em `w.eventos`: `{t, x, y, z, ...}`, a ligação entre simulação, som, efeitos e IA. Já existem: dano, morreu, quebrou, explosao. Quem criar um novo anota na tabela no fim deste arquivo.
- Corpos (`w.corpos`): `{ id, tipo:'carro'|'pedaco'|'caco'|'prop'|..., x,y,z, vx,vy,vz, r, m, q:[x,y,z,w], wx,wy,wz, quica, parado, est? }`.
- Tiros (`w.tiros`): `{ id, tipo, dono, x,y,z, vx,vy,vz, r, m, vida, leve, deStand? }`.
- Itens (`w.itens`): `{ id, tipo:'flecha'|'flechaDourada'|'arma'|'cura', x,y,z, dados }`.
- Campos (`w.campos`): `{ id, tipo, dono, x,y,z, r, vida, ... }`.

- Corpo rígido (tem `I`): `h` (meias medidas, carro e prop) ou `est` + `c` (pedaço: `w.est.get(est)` é a grade de bloquinhos, `c` o centro de massa nela). Ponto do mundo = posição + q · (ponto da grade − c). `pts, I, h, c, dim` são congelados: trocar inteiros, nunca mexer por dentro.
- `mexerBloco`/`tirarBlocos` já registram o abalo em `w.abalados`; a física confere a construção alguns instantes depois. `e.abalo` não existe mais.
- Carro: `casco` (J acumulados; acima de 45 kJ o tanque explode), `queimado`, `freio`, `motor: { v, dir }`. Lutador: `agil` (velocidade), `leve` (gravidade), `baixo` (para onde a gravidade dele aponta), `camada`, `ar` (s fora do chão), `semChoque`.
- Água: onde `SUP.agua` e o chão está abaixo de `w.cidade.nivelAgua` (0 se não houver).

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
**O que a IA passa e espera** (`src/ia`). Tudo em `ctx` é o que o bot *percebe* (atrasado, com erro, só o que `enxerga`/`sabe` deixam); não procurar inimigos em `w.lutadores` dentro de `avaliar`.
- `ctx.alvo` (ou `null`): `{ id, x,y,z, vx,vy,vz, dist, visto, idade, vida, stand, nivel, chao, preparo, tonto, costas, parede }`: `visto` agora, `idade` s desde que foi visto, `stand` só se já foi descoberto, `preparo` id do botão que está preparando, `costas` true se está de costas para o bot, `parede` m até uma parede atrás dele.
- `ctx.inimigos`: lista no mesmo formato, do mais perto ao mais longe. `ctx.ameacas`: `[{ tipo, t, x,y,z, vx,vy,vz, E, autor }]`, `t` = segundos até acertar.
- `ctx.dist`, `ctx.ve` (linha livre até o alvo), `ctx.vida` e `ctx.folego` (0..1), `ctx.perigo` (0..1), `ctx.fuga` (quer sair), `ctx.pronto(botao)`, `ctx.prever(alvo, t)` → ponto, `ctx.mirar(alvo, velocidade, cai)` → ponto já com antecipação e erro de mira.
- `avaliar` devolve `[{ botao, valor: 0..1, mira?: ponto, segura?: s, motivo }]`. Valor acima de ~0,35 vale a pena; 0,9 = agora ou nunca. `mira` ausente = o alvo.
- `combos: [{ nome, valor: 0..1, quando(w,l,ctx) => bool, passos: [{ botao?, segura?: s, mira?(w,l,ctx) => ponto, espera?: s, ate?(w,l,ctx) => bool, max?: s, andar?: 'perto'|'longe'|'lado'|'parado'|'tras'|ponto, pulo? }], aborta?(w,l,ctx) => bool }]`. Cada passo aperta `botao` por `segura` s, depois espera `espera` s ou até `ate` (no máximo `max`).
- `ia.distancia` pode ser função `(w,l,ctx) => [min,max]`. `ia.passiva(w,l,ctx)` opcional: ponto aonde o Stand quer ir (ex.: lugar do C-MOON).

**Partida na tela**: botões `arma`, `pegar`, `trocar` em `cmd.b`. `l.oferta` é o item ao alcance que pede confirmação (a flecha normal só troca o Stand com `trocar`), `l.arma` a arma na mão, `l.colocacao` o lugar final. `w.partida.pendente`: venceu, mas um Mandom vivo ainda pode desfazer a última morte (6 s).

`l.stand = { id, nivel, rec, d }`, tudo dado puro. `l.s` é o corpo do Stand, levado por força (mola com amortecimento) até a pose desejada; `l.s.pose` ('guarda','rajada','golpe','apontar','proteger','flutuar', ou própria) e `l.s.alvo` dizem à animação o que fazer.

## Orçamento
Um `passo` com 30 lutadores: até 1,5 ms no node desta máquina (celular é ~4× mais lento). Quadro: até ~250 chamadas de desenho e ~500 mil triângulos no celular, com ajuste automático de qualidade.

## Testes
`npm run teste` (node) e telas pelo Playwright já instalado (`chromium.launch()`; WebGL aqui é por software, então a taxa de quadros não representa um celular). Cada parte cria `testes/<parte>.test.js`, rápido (<20 s). Arquivos de rascunho só em `/tmp/claude-0/s/722639434963/scratchpad/<parte>/`. Ninguém além da líder faz commit, push, nem publica.

## Eventos
| t | campos | de quem |
|---|---|---|
| dano | alvo, autor, n, tipo | Física |
| stand / usou / preparou / interrompido | quem, stand, nivel, botao | comum.js |
| soco / grito | quem, E, dx,dy,dz / txt | comum.js |
| morreu | alvo, autor, tipo | Física |
| quebrou | mat, vx, vy, vz, n (quantos bloquinhos este fato representa) | Física |
| explosao | E, R, autor, tipo | Física |
| tiro / cravou / furou / ricochete | tiro, tipo, dono, vx,vy,vz / alvo, mat / mat / mat | Física |
| acertou / rebateu / bloqueou | alvo, dono, tiro, E, stand / autor, tiro / quem, E absorvida | Física |
| baque / cratera / apagou | E, corpo, m / R / R, n, autor | Física |
| estalo / desabou / rachou | est, n (apoio esmagado, aviso de queda) / corpo, est, m, n / corpo, m, E | Física |
| propCaiu / sumiu | prop, id, corpo / corpo (entulho retirado) | Física |
| pulou / pousou / escalou / mergulhou | quem (pousou: E da queda) | Física |
| infinito / parouNoAr / passoAzul / azul / vermelho / repulsao / roxoNasceu / dominio / blackflash | campos no topo de `src/stands/gojo.js` | Gojo |
| unha / buraco / buracoEntrou / patins / entrouBuraco / saiuBuraco / cortou / cargaCheia (soDe) / giroInfinito / giroAnulado | campos no topo de `src/stands/tusk.js` | Tusk |
| bandeira / atravessou / semSuperficie (soDe) / trouxe / voltou / desfazendo / aniquilou / desviou / trocouCorpo / loveTrain | campos no topo de `src/stands/d4c.js` | D4C |
| calamidade (soDe) / acidente / tropecou / aparou / tocou / projetou (soDe) / refletiu / fluxo (soDe) | campos no topo de `src/stands/wonderofu.js` | Wonder of U |
| feridaAnda / arrancou | feridas que andam em `l.feridas` | comum.js |
| pegou / trocou / curou | quem, item, tipo, acao, dados / quem, de, para / alvo, n | Partida |
| zonaAviso / zonaPerto / zonaFecha | x, z, r, fase, falta / falta / fase, r | Partida |
| entrega / caiu / fim | item, tipo / quem, autor, lugar, restam / vencedor | Partida |
| gesto | quem, para, gesto (trégua entre bots) | IA |

## Contrato acrescentado pelos poderes de espaço
- `leis.morte: (w, l, d) => bool`. `false`: a queda não acontece e a lei já deixou `l` vivo. O D4C usa para a troca de corpo; o id do lutador não muda.
- `l.feridas` (feridas que andam até o centro) e `l.giroInf` (ACT 4). `podeArrancar(l)` e `cmd.b.arrancar` em comum.js: a tela mostra o botão quando pode.
- Duplicatas são lutadores com `copia: { de, dono, papel }`, `origem`, `identidade` e sem `participa`: não contam para a vitória.
- `l.s.paraTodos` + `l.s.disfarce`: um Stand que todos veem, como pessoa.
- Assuntos de `sabe` usados aqui: stand, autor, infinito, energia, posicao, copia, desvio, azar.

### Stands de tempo: eventos
Todos levam `x,y,z`. `soDe` = só esse lutador vê e ouve. O estado contínuo está no comentário do topo de cada `src/stands/<id>.js`.

| t | campos | Stand |
|---|---|---|
| tempoApagado | quem, fase 'inicio' ou 'fim', dur | King Crimson |
| visao / cegou / aparou | quem, soDe, em (s até acontecer) / alvo, autor / quem | King Crimson |
| tempoParou / tempoVoltou | quem, dur, entrou (entrou no tempo parado de outro) / quem | The World |
| facas / ergueu / lancou / rolo | quem, n / quem, corpo (os três) | The World, MiH (facas) |
| girouPonteiro / voltouTempo | quem / quem, s, de, ate (já no passado) | Mandom |
| relogioQuebrou / rolou / vazio / bala | quem / quem, dx, dz / quem / quem, n | Mandom |
| disco / pegouDisco / memoria | quem, alvo, stand / quem, stand / quem, alvo | Whitesnake |
| ilusao / acido | quem | Whitesnake |
| gravidade / inverteu / avesso | quem, liga / quem, alvo / quem, n | C-MOON |
| subindo / ceu | quem, k 0..1 / quem, fase | C-MOON → MiH |
| acelerou / arranque / mola | quem, liga / quem, dx, dz / quem, E | Made in Heaven |
| vida / reflexo / consciencia / curou | quem, especie, de / alvo, autor, E / quem, alvo / alvo, n | Gold Experience |
| zero / zerado | quem, alvo, dur / alvo | Requiem |
| prendeu | quem, alvo, de 'arvore' ou 'cobra' (estado em `l.raizes`) | Gold Experience |
| marcou / polegar / detonou / vaporizou | quem, soDe, tipo / quem / quem / alvo, autor | Killer Queen |
| sheer / sheerMira / sheerVoltou / bolha | quem, corpo / corpo, alvo, dono / quem / quem, corpo | Killer Queen |
| plantou / poeira / destino | quem, host, soDe / quem, host, alvo, s (já no passado) / alvo | Bites the Dust |

### Stands de tempo: contrato
- `l.foraDoTempo`: nada toca nem é tocado (tempo apagado). `l.percebeApagado` / `l.percebeParado`: vive aquele tempo mesmo sem mandar nele. `l.livreNoTempo` (s): cota de quem se move no tempo parado.
- `corpo.embalo` (1 a 0): ritmo emprestado a algo solto no tempo parado. `corpo.seguradoPor`: id de quem carrega. `l.baixo` / `corpo.baixo` `{x,y,z,resta}`: para onde é o chão.
- `w.tempo`: `apagado`, `parado`, `acelerado` (por id do dono), `destino` (fatos a cumprir), `cosmico` (s de céu ganhos).
- `pedirVolta(w, { foto, lembra(l), antes(w), depois(w) })`: pede a volta; ela acontece no fim do `passo`. Nunca chamar `restaurar` no meio de um passo. `lembra` diz quem guarda a memória (`l.ia`), que pode então ter horários no futuro.
- `w.ancoras[id] = { foto, host, voltas, fatos }`: fotos que precisam durar mais que o histórico; ficam fora das fotos e seguram o diário do cenário.

## Camadas sem cenário (Vazio Ilimitado, e o que mais precisar)
- `w.camadas = { [id]: { id, chao, semCenario: true, porFora: { x, y, z, r } } }`: dado puro, vai nas fotos. Quem tem `camada` igual ao id vive num lugar sem prédios, objetos nem terreno, só um chão plano em `y = chao`, sem fim.
- `noLugar(w, coisa, f)` (voxel.js) roda `f` no lugar da coisa: `alturaEm`, `superficieEm`, `solidoEm`, `perto`, `raio` e `propsPerto` passam a ver só o chão plano, e corpos, tiros e fatos criados ali nascem nessa camada. Física, botões e IA já usam. **Câmera e tela precisam chamar com o próprio lutador**, senão a câmera bate em prédios que não existem lá dentro.
- `lugarDe(w, o)`: a camada sem cenário de `o`, ou null. `posFora(w, o)`: onde ele está para quem ficou fora, `R·tanh(d/R)` do centro (área segura e minimapa usam esta).
- `enxerga`: de dentro não se vê a cidade, de fora não se vê quem está dentro. Coisa com `casca` se vê dos dois lados. Fatos de dentro trazem `camada`; os efeitos devem filtrar por `enxerga(w, eu, fato)`.
- Campo do Gojo: `{ tipo: 'vazio', x, y, z, r (de fora, 9), camada, desde, ate, casca: 0..1 }`. Está dentro quem tem `l.camada === campo.camada` (não medir distância: lá dentro ela passa de r).
- Fato `casca` { quem, E, k (o que resta, 0..1), nx, ny, nz }: batida por fora. `dominio` { fase: abre, fecha, quebra }.
- `leis.ideia: (w, l, ctx, r) => void`: sugestões de botão para bots que valem com qualquer Stand (arrancar a parte ferida, atacar ou fugir da casca).

