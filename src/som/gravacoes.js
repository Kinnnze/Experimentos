// Baixa as gravações de sons/ em segundo plano e as abre aos poucos. Sem rede ou sem arquivo, o jogo segue: o que falta só não toca.
import { TOMADAS } from './receitas.js';
const TAXA = 32000; // as gravações foram feitas nesta taxa; abrir nela gasta um terço a menos de memória
export const arquivos = () => Object.entries(TOMADAS).flatMap(([n, q]) => q === 1 ? [n] : Array.from({ length: q }, (_, i) => n + (i + 1)));
export function criarGravacoes({ base = 'sons/', musica = () => true } = {}) {
  const prontos = {}, avesso = {}, faltou = []; let ligado = false, abridor = null, pediuMusica = false, acabou = false;
  const espera = ms => new Promise(r => setTimeout(r, ms));
  function abrir(dados) {
    abridor ||= (() => { const O = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; for (const h of [TAXA, 44100]) try { return new O(1, 1, h); } catch { /* aparelho que não aceita esta taxa */ } })();
    return new Promise((r, x) => { const p = abridor.decodeAudioData(dados, r, x); p?.then?.(r, x); });
  }
  async function pegar(n) {
    for (let i = 0; i < 2; i++) { try { const q = await fetch(base + n + '.mp3'); if (!q.ok) return; prontos[n] = await abrir(await q.arrayBuffer()); return; } catch { await espera(1500); } }
    faltou.push(n); if (acabou) ligado = false;
  }
  async function fila(lista) { let i = 0; const um = async () => { while (i < lista.length) { await pegar(lista[i++]); await espera(12); } }; await Promise.all([um(), um(), um()]); }
  const faixas = () => { if (acabou && !pediuMusica && musica()) { pediuMusica = true; pegar('musicaCalma').then(() => pegar('musicaTensa')); } };
  const repetir = async () => { await fila(faltou.splice(0)); ligado = !faltou.length; };
  return {
    prontos, faixas, async baixar() {
      if (ligado || !globalThis.fetch || !globalThis.document) return; ligado = true; if (acabou) return repetir(); await fila(arquivos()); acabou = true; faixas(); if (faltou.length) { await espera(8000); await repetir(); }
      ligado = !faltou.length; // caiu a rede de vez: a próxima partida tenta de novo o que faltou
    },
    // a mesma gravação de trás para frente, virada na primeira vez que faz falta
    rev(n) { if (avesso[n]) return avesso[n]; const b = prontos[n]; if (!b) return null; const o = new AudioBuffer({ length: b.length, sampleRate: b.sampleRate, numberOfChannels: 1 }); o.copyToChannel(b.getChannelData(0).slice().reverse(), 0); return avesso[n] = o; },
  };
}
