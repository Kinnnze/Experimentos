// O estado inteiro da partida, o histórico e o avanço de um instante.
import { DT, RAIO, MASSA, VIDA, clonar, clonarSobre, sorteio } from './base.js';
import { leis, ritmoDe, consciente } from './leis.js';
import { criarTerreno, mexerBloco, desfazerAte, marcaAgora, esquecerDiario, aqui } from './voxel.js';
import { moverTudo } from './fisica.js';
import { voltarArea, menorMarca } from './volta.js';

/* w = {
  semente, rng, tick, t,            // t em segundos do universo
  lado,                              // tamanho do mapa em metros (quadrado, de 0 a lado em x e z)
  terreno, est, props,               // cenário: vetores tipados, mudam só por `mexer*` (ficam no diário)
  lutadores, corpos, tiros, campos, itens, zona, tempo, // dado puro: copiado nas fotos do histórico
  eventos,                           // fatos deste instante, para som, efeitos e IA: { t:'nome', x,y,z, ... }
} */
export const PUROS = ['rng', 'tick', 't', 'proximo', 'lutadores', 'corpos', 'tiros', 'campos', 'itens', 'zona', 'tempo', 'partida', 'abalados', 'camadas'];

export function criarMundo({ semente = 1, lado = 128 } = {}) {
  return {
    semente, rng: semente >>> 0, tick: 0, t: 0, proximo: 1, lado,
    terreno: criarTerreno(lado), est: new Map(), grade: new Map(), props: [], // props: { id, tipo, x, y, z, giro, vivo }
    lutadores: [], corpos: [], tiros: [], campos: [], itens: [],
    zona: { x: lado / 2, z: lado / 2, r: lado, alvo: null, dano: 0 }, // área segura
    tempo: {}, partida: { viva: true, vencedor: null }, // `tempo`: leis globais de tempo em vigor, cada Stand escreve na própria chave
    abalados: {}, // estruturas que perderam bloquinhos e esperam a conferência da física
    camadas: {}, // lugares sem cenário (voxel.js)
    eventos: [], diario: [], diarioBase: 0, fotos: [], linha: 0, historico: 8,
  };
}
export const novoId = (w, p) => p + w.proximo++;
export const fato = (w, t, o = {}) => { const e = { t, tick: w.tick, ...o }; if (aqui() && e.camada === undefined) e.camada = aqui().id; w.eventos.push(e); return e; };

export function criarLutador(w, { x, y, z, nome = 'Fulano', bot = true, visual = {}, id = novoId(w, 'l') }) {
  const l = {
    id, tipo: 'lutador', nome, bot, visual, x, y, z, vx: 0, vy: 0, vz: 0, r: RAIO, m: MASSA, chao: false, ritmo: 1,
    vida: VIDA, vidaMax: VIDA, morto: false, mortoEm: 0, abates: 0, tonto: 0, folego: 1,
    olhar: sorteio(w) * 6.28, mira: 0, // direção do corpo (rad, 0 = +z) e inclinação
    cmd: comandoVazio(), antes: {},
    stand: null, // { id, nivel, rec: {botao: segundos}, d: {dados próprios} }
    s: null,     // corpo do Stand: { x,y,z, vx,vy,vz, r, m, fora, pose, poseT, alvo }
    ia: {},
  };
  w.lutadores.push(l); return l;
}
// mx/mz: direção no mundo, módulo até 1. b: botões apertados agora. mira: ponto do mundo para onde se aponta.
export const comandoVazio = () => ({ mx: 0, mz: 0, pulo: false, corre: false, b: {}, mira: null });
export const vivos = w => w.lutadores.filter(l => !l.morto);
// Quem levou qual item, por 90 s: numa volta no tempo o item só reaparece se quem o pegou também voltar.
export function anotarPego(w, i, l) { const L = w.partida.pegos ||= []; L.push({ id: i.id, quem: l.id, t: w.t }); while (L.length && L[0].t < w.t - 90) L.shift(); }
export const porId = (w, id) => w.lutadores.find(l => l.id === id) || w.corpos.find(c => c.id === id);

// ---------- histórico ----------
const REUSA = { corpos: 1, itens: 1, camadas: 1 }; // listas longas em que quase nada muda. O resto muda sempre: comparar custaria mais que copiar
// Uma foto é só de leitura: o que não mudou desde a anterior é o mesmo objeto nas duas. Para voltar a ela, `restaurar` copia.
// `leve`: sem a memória dos bots (l.ia = null), que é o que mais pesa. As do histórico são assim: quem volta por elas guarda a memória de agora.
export function fotografar(w, leve = false) {
  const f = {}, v = w.fotos[w.fotos.length - 1], ias = leve ? w.lutadores.map(l => l.ia) : null; if (leve) for (const l of w.lutadores) l.ia = null;
  for (const k of PUROS) f[k] = v && REUSA[k] ? clonarSobre(w[k], v[k]) : clonar(w[k]); if (leve) w.lutadores.forEach((l, i) => { l.ia = ias[i]; });
  f.leve = leve; f.marca = marcaAgora(w); return f;
}
// Volta o mundo inteiro a uma foto. O que as pessoas lembram e o que está fora do tempo é decisão de quem chama.
export function restaurar(w, f) { desfazerAte(w, f.marca); for (const k of PUROS) w[k] = clonar(f[k]); for (const l of w.lutadores) l.ia ||= {}; w.eventos = []; w.linha++; if (w.fotos.length && w.fotos[w.fotos.length - 1].tick > f.tick) w.fotos = w.fotos.filter(q => q.tick <= f.tick); } // fotos do futuro desfeito não valem mais
// Volta o mundo inteiro, com relógio e tudo. Os poderes usam `pedirVolta`, que volta só um círculo (volta.js); esta serve para ensaios e testes.
// Também esquece as fotos e âncoras de um futuro que deixou de existir.
// lembra(l) => true: a pessoa guarda a memória (l.ia) e os comandos de agora; só o corpo dela volta.
export function voltarPara(w, f, lembra = () => true) {
  const antes = new Map(w.lutadores.map(l => [l.id, l])); restaurar(w, f);
  for (const l of w.lutadores) { const a = antes.get(l.id); if (!a) continue; l.cmd = a.cmd; l.antes = a.antes; if (f.leve || lembra(a)) l.ia = a.ia; }
  w.fotos = w.fotos.filter(q => q.tick < f.tick); w.fotos.push(f); for (const k in w.ancoras) if (w.ancoras[k].foto.tick > f.tick) delete w.ancoras[k];
}
// Um poder pede a volta e ela acontece no fim do instante, quando ninguém mais segura referência a um lutador.
// pedido: { foto, area: {x,z,r}, lembra, antes(w), depois(w, { pessoas, segundos }) }. Imaginar para aqui: ninguém enxerga além de uma volta no tempo.
// O relógio não volta: w.t e w.tick seguem, e só o que está no círculo refaz o caminho.
export function pedirVolta(w, pedido) { if (w.simulando) { w.fimDoSonho = true; return; } w.volta ??= pedido; }
const PASSO_FOTO = 6;
function guardar(w) {
  if (w.simulando || w.tick % PASSO_FOTO) return;
  w.fotos.push(fotografar(w, true));
  while (w.fotos.length > w.historico * 60 / PASSO_FOTO) w.fotos.shift();
  let m = menorMarca(w.fotos[0]); for (const q of w.fotos) if (q.areas) m = Math.min(m, menorMarca(q)); for (const k in w.ancoras) m = Math.min(m, menorMarca(w.ancoras[k].foto)); // `w.ancoras`: { id: { foto } }, fotos que um poder guardou por mais tempo
  esquecerDiario(w, m); // uma foto mais velha que `w.historico` não pode mais ser usada
}
// Foto de `s` segundos atrás (ou a mais antiga que houver).
export const fotoDe = (w, s) => { const alvo = w.tick - Math.round(s / DT); let r = w.fotos[0]; for (const f of w.fotos) if (f.tick <= alvo) r = f; return r; };
// Roda `s` segundos à frente e desfaz tudo. `ver(w)` é chamado a cada instante.
export function imaginar(w, s, ver) {
  const f = fotografar(w), ev = w.eventos, linha = w.linha, antes = w.simulando; w.simulando = true; w.fimDoSonho = false;
  try { for (let i = 0, n = Math.round(s / DT); i < n; i++) { passo(w); if (ver?.(w, i) === false || w.fimDoSonho) break; } } finally { restaurar(w, f); w.eventos = ev; w.linha = linha; w.simulando = antes; }
}

// ---------- um instante ----------
export const sistemas = { pensar: null, agir: null, partida: null }; // preenchidos pela IA, pelos poderes e pela partida
export function passo(w) {
  w.eventos = []; guardar(w);
  sistemas.pensar?.(w, DT);
  for (const l of w.lutadores) { l.ritmo = l.morto ? 1 : ritmoDe(w, l); }
  for (const lista of [w.corpos, w.tiros]) for (const o of lista) o.ritmo = ritmoDe(w, o);
  for (const l of w.lutadores) if (!l.morto) for (const f of leis.comando) f(w, l, l.cmd);
  sistemas.agir?.(w, DT);
  moverTudo(w, DT);
  for (const f of leis.passo) f(w, DT);
  sistemas.partida?.(w, DT);
  if (w.volta) { const v = w.volta; w.volta = null; v.antes?.(w); const r = voltarArea(w, v.foto, v.area, v.lembra); v.depois?.(w, r); }
  w.tick++; w.t += DT;
}
// Avança para quem está jogando. O que ele não vive (tempo parado, apagado) é calculado sem mostrar:
// devolve quantos instantes foram pulados e se ainda falta (para continuar no próximo quadro).
export function avancarPara(w, eu, orcamentoMs = 12, agora = () => performance.now()) {
  const ini = agora(); let pulados = 0; const fatos = [];
  passo(w); fatos.push(...w.eventos);
  while (eu && !eu.morto && !consciente(w, eu)) { if (agora() - ini > orcamentoMs) return { pulados, falta: true, fatos }; passo(w); fatos.push(...w.eventos); pulados++; eu = porId(w, eu.id); }
  return { pulados, falta: false, fatos };
}
export { mexerBloco };
