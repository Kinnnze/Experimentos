// O que dá para escolher numa bolinha, e o sorteio de visuais. Só dado puro: serve para guardar e mandar por aí.
export const OPCOES = {
  pele: ['#ffe0cc', '#ffd2b3', '#f6bd95', '#e8a679', '#c98257', '#a5633d', '#7d4a2f', '#5a3423', '#cfe3ff', '#ffc9dd', '#c9efc4', '#d9c8f5'],
  cabelo: [['curto', 'Curto'], ['espetado', 'Espetado'], ['bagunca', 'Bagunçado'], ['franjao', 'Franjão'], ['longo', 'Longo'], ['ondulado', 'Ondulado'], ['chanel', 'Chanel'], ['rabo', 'Rabo de cavalo'], ['chiquinhas', 'Chiquinhas'], ['coques', 'Coques'], ['tranca', 'Trança'], ['cachos', 'Três cachos'], ['afro', 'Black power'], ['topete', 'Topete'], ['torre', 'Torre'], ['moicano', 'Moicano'], ['careca', 'Sem cabelo']],
  corCabelo: ['#2a1c22', '#4a2f22', '#7a4a2a', '#b5703a', '#e6b457', '#f6e3a1', '#c43a2c', '#ef7f3c', '#f58fb8', '#a86be0', '#4a6fe0', '#39b6c9', '#4cb86a', '#f3f1f6', '#8d8a98'],
  olhos: [['redondo', 'Redondos'], ['gentil', 'Gentis'], ['afiado', 'Afiados'], ['gato', 'De gato'], ['sono', 'Sonolentos'], ['bravo', 'Bravos'], ['grande', 'Grandões']],
  corOlhos: ['#6b3d1f', '#2f7fd6', '#2fa35a', '#c23a3a', '#8a4fd0', '#d98a1c', '#e0559a', '#3a3f55', '#17b5b5'],
  chapeu: [['nenhum', 'Nenhum'], ['bone', 'Boné'], ['quepe', 'Quepe'], ['gorro', 'Gorro'], ['cartola', 'Cartola'], ['cowboy', 'Vaqueiro'], ['palha', 'Palha'], ['boina', 'Boina'], ['bandana', 'Bandana'], ['fone', 'Fones'], ['gatinho', 'Orelhas de gato'], ['coelho', 'Orelhas de coelho'], ['chifres', 'Chifrinhos'], ['laco', 'Laço'], ['coroa', 'Coroa'], ['capacete', 'Capacete']],
  roupa: [['camiseta', 'Camiseta'], ['jaqueta', 'Jaqueta'], ['uniforme', 'Uniforme escolar'], ['marinheiro', 'Marinheiro'], ['moletom', 'Moletom'], ['terno', 'Terno'], ['quimono', 'Quimono'], ['macacao', 'Macacão'], ['regata', 'Regata'], ['sobretudo', 'Sobretudo']],
  corRoupa: ['#2b2f55', '#c7324a', '#f2f0ee', '#26262e', '#e9a13b', '#3f8f5f', '#5fa8d8', '#8450b8', '#f28db2', '#7a4a34', '#1f7a7a', '#e2d24a'],
  padrao: [['liso', 'Liso'], ['listraH', 'Listras'], ['listraV', 'Listras em pé'], ['bolinha', 'Bolinhas'], ['xadrez', 'Xadrez'], ['losango', 'Losangos'], ['estrela', 'Estrelas'], ['quadro', 'Quadriculado'], ['risco', 'Rabiscos'], ['chama', 'Chamas']],
  costas: [['nada', 'Nada'], ['capa', 'Capa'], ['cachecol', 'Cachecol'], ['mochila', 'Mochila'], ['asinhas', 'Asinhas']],
  acess: [['nada', 'Nada'], ['oculos', 'Óculos'], ['escuros', 'Óculos escuros'], ['tapaolho', 'Tapa-olho'], ['brincos', 'Brincos'], ['mascara', 'Máscara'], ['bigode', 'Bigode'], ['cavanhaque', 'Cavanhaque'], ['colar', 'Colar']],
  marca: [['nada', 'Nada'], ['sardas', 'Sardas'], ['cicatriz', 'Cicatriz'], ['curativo', 'Curativo'], ['pinta', 'Pinta'], ['riscos', 'Riscos'], ['estrela', 'Estrela'], ['faixa', 'Faixa pintada']],
};
export const VISUAL_PADRAO = { pele: '#ffd2b3', cabelo: 'curto', corCabelo: '#4a2f22', mecha: null, olhos: 'redondo', corOlhos: '#6b3d1f', chapeu: 'nenhum', corChapeu: '#c7324a', roupa: 'jaqueta', cor1: '#c7324a', cor2: '#f2f0ee', cor3: '#2b2f55', padrao: 'liso', costas: 'nada', corCostas: '#c7324a', acess: 'nada', marca: 'nada', presa: 0, sapato: '#26262e', cilios: 0 };
// rng: função que devolve 0..1 (por exemplo () => sorteio(w)).
export function visualAleatorio(rng = Math.random) {
  const um = l => l[Math.floor(rng() * l.length) % l.length], id = l => um(l)[0], O = OPCOES, p = q => rng() < q, corR = () => um(O.corRoupa);
  const v = { ...VISUAL_PADRAO, pele: p(.88) ? O.pele[Math.floor(rng() * 8)] : um(O.pele), cabelo: O.cabelo[Math.floor(rng() * (O.cabelo.length - (p(.75) ? 1 : 0)))][0], corCabelo: um(O.corCabelo), mecha: p(.2) ? um(O.corCabelo) : null, olhos: id(O.olhos), corOlhos: um(O.corOlhos), chapeu: p(.45) ? id(O.chapeu.slice(1)) : 'nenhum', corChapeu: corR(), roupa: id(O.roupa), cor1: corR(), padrao: p(.42) ? id(O.padrao.slice(1)) : 'liso', costas: p(.34) ? id(O.costas.slice(1)) : 'nada', corCostas: corR(), acess: p(.36) ? id(O.acess.slice(1)) : 'nada', marca: p(.3) ? id(O.marca.slice(1)) : 'nada', presa: p(.16) ? 1 : 0, cilios: p(.45) ? 1 : 0, sapato: um(['#26262e', '#f2f0ee', '#7a4a34', '#c7324a', '#2b2f55']) };
  do v.cor2 = corR(); while (v.cor2 === v.cor1); do v.cor3 = corR(); while (v.cor3 === v.cor1 || v.cor3 === v.cor2); return v;
}
export const completar = v => ({ ...VISUAL_PADRAO, ...v });
