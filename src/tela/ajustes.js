// Preferências salvas no aparelho. Dentro de um quadro restrito o armazenamento pode falhar: aí valem só na sessão.
const CHAVE = 'bolinhas.ajustes';
export const PADRAO = {
  volume: 80, musica: 55, sens: 100, sensMira: 80, inverterY: false, ajudaMira: true, tremor: 100, qualidade: 'auto', autoQ: [],
  canhoto: false, tamanho: 100, opacidade: 90, campo: 62, zoom: 5.5, ombro: true,
  pos: { deitado: {}, empe: {} }, // botões mexidos: { slot: { x, y, k } } a partir do canto do polegar
  nome: '', visual: null, dificuldade: 'dificil', viuGirar: false, viuToque: false,
};
const LIMITES = { volume: [0, 100], musica: [0, 100], sens: [20, 300], sensMira: [20, 200], tremor: [0, 100], tamanho: [70, 150], opacidade: [30, 100], campo: [50, 85], zoom: [0, 14] };
function arrumar(o) {
  const r = JSON.parse(JSON.stringify(PADRAO)); if (!o || typeof o !== 'object') return r;
  for (const k in r) {
    if (o[k] === undefined || o[k] === null) continue;
    if (LIMITES[k]) { const v = +o[k]; if (Number.isFinite(v)) r[k] = Math.min(LIMITES[k][1], Math.max(LIMITES[k][0], v)); }
    else if (k === 'pos') for (const q of ['deitado', 'empe']) { for (const [s, p] of Object.entries(o.pos[q] || {})) if (Number.isFinite(p?.x) && Number.isFinite(p?.y)) r.pos[q][s] = { x: p.x, y: p.y, k: Number.isFinite(p.k) ? p.k : 1 }; }
    else if (r[k] === null || typeof o[k] === typeof r[k]) r[k] = o[k];
  }
  return r;
}
export function criarAjustes(caixa) {
  let guarda = caixa; if (guarda === undefined) try { guarda = globalThis.localStorage; } catch { guarda = null; }
  let v; try { v = arrumar(JSON.parse(guarda?.getItem(CHAVE) || 'null')); } catch { v = arrumar(null); }
  const ouvintes = new Set();
  const salvar = () => { try { guarda?.setItem(CHAVE, JSON.stringify(v)); } catch { /* sem espaço ou sem permissão */ } };
  return {
    get v() { return v; },
    mudar(o) { v = arrumar({ ...v, ...o }); salvar(); for (const f of ouvintes) f(v, o); },
    guardar(o) { v = arrumar({ ...v, ...o }); salvar(); }, // sem avisar ninguém
    aoMudar(f) { ouvintes.add(f); return () => ouvintes.delete(f); },
  };
}
