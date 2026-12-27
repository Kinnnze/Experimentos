// Página sons/ouvir.html: toca cada som do jogo pelo nome, para escolher de ouvido.
import { criarSom } from './index.js';
import { arquivos } from './gravacoes.js';
const GRUPOS = {
  'Briga': { murro: 'Soco de Stand', murroLeve: 'Soco leve', murroForte: 'Soco pesado', '*rajada': 'Rajada de socos', pancada: 'Golpe que acertou', baque: 'Batida no corpo', fura: 'Bala ou faca no corpo', desviou: 'Defesa', aparou: 'Aparar', corte: 'Corte', chia: 'Queimadura da zona', coracao: 'Pouca vida', morreu: 'Morte' },
  'Andar': { passoConcreto: 'Passo na calçada', passoGrama: 'Passo na grama', passoTerra: 'Passo na terra', passoMadeira: 'Passo na madeira', passoMetal: 'Passo no metal', passoAgua: 'Passo na água', pulo: 'Pulo', cambalhota: 'Cambalhota', esquiva: 'Esquiva', pouso: 'Cair leve', pousoDuro: 'Cair pesado', agua: 'Mergulho' },
  'Armas e cidade': { bala: 'Tiro de revólver', municao: 'Recarregar', vazioArma: 'Arma sem bala', facas: 'Muitas facas', arremesso: 'Arremesso', ricochete: 'Ricochete', vidros: 'Vidro quebrando', vidro: 'Vidraça grande', madeiras: 'Madeira', pedras: 'Tijolo', concretos: 'Concreto', metais: 'Metal', terras: 'Terra', desabar: 'Prédio caindo', explosao: 'Explosão', buzina: 'Buzina', miau: 'Gato', cidade: 'Rua ao fundo' },
  'Trens': { tremRoda: 'Trem passando', trilho: 'Rodas na emenda do trilho', tremFreio: 'Trem freando', tremBuzina: 'Buzina do trem', cancela: 'Sino da cancela', tremBate: 'Trem batendo', descarrila: 'Descarrilamento' },
  'Partida e botões': { clique: 'Botão', pegar: 'Pegar item', cura: 'Cura', flecha: 'Ganhar Stand', melhorou: 'Melhorar Stand', gogo: 'Preparar poder', entrega: 'Entrega chegando', sinoLuta: 'Zona perto de fechar', aviso: 'Zona fechando', abate: 'Derrubar alguém', derrota: 'Ser derrubado', vitoria: 'Vitória' },
  'Tempo': { borda: 'Atravessar a borda do poder', '*parado': 'The World, inteiro', parar: 'Parar o tempo', soltar: 'Tempo volta a andar', apagar: 'King Crimson apaga', devolver: 'King Crimson devolve', epitafio: 'Ver o futuro', ponteiro: 'Mandom gira o ponteiro', voltar: 'Mandom volta 6 segundos', relogioQuebrou: 'Relógio quebrado', acelerar: 'Made in Heaven acelera' },
  'Whitesnake, Gold Experience e Killer Queen': { disco: 'Tirar disco', memoria: 'Disco de memória', acido: 'Ácido', ilusao: 'Ilusão', gravidade: 'C-MOON, gravidade', avesso: 'C-MOON, avesso', nasceu: 'Planta brotando', bicho: 'Bicho nascendo', zero: 'Requiem, volta ao zero', marcou: 'Marcar bomba', polegar: 'Apertar o detonador', detona: 'Bomba explode', vaporiza: 'Vaporizar', sheer: 'Sheer Heart Attack', bolha: 'Bolha', rolo: 'Rolo compressor' },
  'D4C, Tusk, Wonder of U e Gojo': { bandeira: 'Bandeira', dimensao: 'Passar de dimensão', aniquilar: 'Aniquilação', loveTrain: 'Love Train', unha: 'Tiro de unha', serra: 'Unha girando', buraco: 'Buraco da unha', act4: 'ACT 4, giro infinito', azar: 'Azar cumprido', calamidade: 'Calamidade', azul: 'Azul', vermelho: 'Vermelho', roxo: 'Roxo', infinito: 'Infinito', vazio: 'Vazio Ilimitado', relampago: 'Black Flash', repulsao: 'Repulsão' },
};
const som = criarSom({ ajustes: { v: { volume: 90, musica: 0 }, aoMudar() {} } }), $ = s => document.querySelector(s), total = arquivos().length, espera = ms => new Promise(r => setTimeout(r, ms));
som.atualizar(null, null, null, 9); // começa a baixar
let trocas = {}; try { trocas = JSON.parse(localStorage.getItem('sons-trocar') || '{}'); } catch { /* sem memória no aparelho */ }
async function tocar(n) {
  som.ligar(); await som.contexto?.resume?.(); const o = { livre: true, junto: 0, prio: 4 };
  if (n === '*rajada') { for (let i = 0; i < 14; i++) { som.tocar(i % 5 ? 'murroLeve' : 'murro', o); await espera(85); } return; }
  if (n === '*parado') { som.tocar('parar', o); let p = .4; await espera(900); while (p < 2.2) { som.tocar('tique', { ...o, v: 1.05 - p * .35, vel: 1.1 - p * .15 }); p *= 1.35; await espera(p * 1000); } await espera(500); som.tocar('soltar', o); return; }
  som.tocar(n, o);
}
function linha(n, nome) {
  const d = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button'); d.className = 'som'; b.className = 'toca'; b.type = x.type = 'button'; b.textContent = nome; x.className = 'nota'; x.textContent = 'Trocar'; x.setAttribute('aria-label', 'Trocar ' + nome); x.setAttribute('aria-pressed', !!trocas[n]);
  b.onclick = () => { b.classList.add('agora'); setTimeout(() => b.classList.remove('agora'), 250); tocar(n); };
  x.onclick = () => { if (trocas[n]) delete trocas[n]; else trocas[n] = nome; x.setAttribute('aria-pressed', !!trocas[n]); try { localStorage.setItem('sons-trocar', JSON.stringify(trocas)); } catch { /* segue sem guardar */ } }; d.append(b, x); return d;
}
for (const g in GRUPOS) { const h = document.createElement('h2'), l = document.createElement('div'); h.textContent = g; l.className = 'lista'; for (const n in GRUPOS[g]) l.append(linha(n, GRUPOS[g][n])); $('#grupos').append(h, l); }
for (const n of arquivos()) { const b = document.createElement('button'), d = document.createElement('div'); d.className = 'som'; b.type = 'button'; b.className = 'toca'; b.textContent = n; b.onclick = () => { const a = new Audio('sons/' + n + '.mp3'); a.play(); if (n === 'cidade') setTimeout(() => a.pause(), 8000); }; d.append(b); $('#cruas').append(d); }
$('#copiar').onclick = async e => { const t = Object.entries(trocas).map(([n, nome]) => `${nome} (${n})`).join('\n') || 'Nenhuma troca marcada'; try { await navigator.clipboard.writeText(t); e.target.textContent = 'Lista copiada'; } catch { prompt('Copie a lista:', t); } setTimeout(() => { e.target.textContent = 'Copiar lista de trocas'; }, 1600); };
const conta = setInterval(() => { const n = Math.min(total, som.prontos); $('#estado').textContent = n >= total ? 'Tudo pronto' : `Carregando ${n} de ${total}`; if (n >= total) clearInterval(conta); }, 250);
