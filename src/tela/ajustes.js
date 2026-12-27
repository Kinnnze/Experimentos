// Preferências salvas no aparelho. Dentro de um quadro restrito o armazenamento pode falhar: aí valem só na sessão.
const CHAVE = 'bolinhas.ajustes';
export const PADRAO = {
  volume: 80, musica: 55, sens: 100, sensMira: 80, inverterY: false, ajudaMira: 'normal', tremor: 100, qualidade: 'auto', autoQ: [],
  canhoto: false, tamanho: 100, hud: 100, opacidade: 90, fixo: false, campo: 62, zoom: 5.5, ombro: true,
  pos: { deitado: {}, empe: {} }, // peças mexidas (ver PECAS em hud.js): { x, y, ax, ay, k, o, off }, cada campo só se foi mudado
  nome: '', visual: null, dificuldade: 'dificil', viuGirar: false, viuToque: false, versao: 2,
};
const LIMITES = { volume: [0, 100], musica: [0, 100], sens: [20, 300], sensMira: [20, 200], tremor: [0, 100], tamanho: [70, 150], hud: [60, 160], opacidade: [30, 100], campo: [50, 85], zoom: [0, 14] };
const ESCOLHAS = { ajudaMira: ['nao', 'fraca', 'normal', 'forte'], qualidade: ['auto', 'baixa', 'media', 'alta'], dificuldade: ['facil', 'normal', 'dificil', 'pesadelo'] };
const FAIXA = { x: [-4000, 4000], y: [-4000, 4000], k: [.5, 2], o: [20, 100] };
function peca(p) {
  const r = {}; if (!p || typeof p !== 'object') return null;
  for (const k in FAIXA) if (Number.isFinite(p[k])) r[k] = Math.min(FAIXA[k][1], Math.max(FAIXA[k][0], p[k]));
  if (r.x === undefined || r.y === undefined) { delete r.x; delete r.y; } else { if (['e', 'm', 'd'].includes(p.ax)) r.ax = p.ax; if (['t', 'm', 'b'].includes(p.ay)) r.ay = p.ay; }
  if (p.off === true) r.off = true; return Object.keys(r).length ? r : null;
}
function arrumar(o) {
  const r = JSON.parse(JSON.stringify(PADRAO)); if (!o || typeof o !== 'object') return r;
  for (const k in r) {
    if (o[k] === undefined || o[k] === null) continue;
    if (LIMITES[k]) { const v = +o[k]; if (Number.isFinite(v)) r[k] = Math.min(LIMITES[k][1], Math.max(LIMITES[k][0], v)); }
    else if (k === 'pos') for (const q of ['deitado', 'empe']) { for (const [s, p] of Object.entries(o.pos[q] || {})) { const n = peca(p); if (n) r.pos[q][s] = n; } }
    else if (k === 'ajudaMira' && typeof o[k] === 'boolean') r[k] = o[k] ? 'normal' : 'nao'; // antes era só ligado ou desligado
    else if (ESCOLHAS[k]) { if (ESCOLHAS[k].includes(o[k])) r[k] = o[k]; }
    else if (k === 'autoQ') { const [q, e] = Array.isArray(o[k]) ? o[k] : []; if ([0, 1, 2].includes(q) && e >= .5 && e <= 1) r[k] = [q, e]; }
    else if (k === 'nome') r[k] = typeof o[k] === 'string' ? o[k].slice(0, 14) : '';
    else if (r[k] === null || typeof o[k] === typeof r[k]) r[k] = o[k];
  }
  return r;
}
export function criarAjustes(caixa) {
  let guarda = caixa; if (guarda === undefined) try { guarda = globalThis.localStorage; } catch { guarda = null; }
  let v; try { const g = JSON.parse(guarda?.getItem(CHAVE) || 'null'); if (g && !(g.versao >= 2)) { g.versao = 2; g.tamanho = 100; g.pos = null; } v = arrumar(g); } // a tela encolheu na versão 2: medidas antigas ficariam fora de lugar
  catch { v = arrumar(null); }
  const ouvintes = new Set();
  const salvar = () => { try { guarda?.setItem(CHAVE, JSON.stringify(v)); } catch { /* sem espaço ou sem permissão */ } };
  return {
    get v() { return v; },
    mudar(o) { v = arrumar({ ...v, ...o }); salvar(); for (const f of ouvintes) f(v, o); },
    guardar(o) { v = arrumar({ ...v, ...o }); salvar(); }, // sem avisar ninguém
    aoMudar(f) { ouvintes.add(f); return () => ouvintes.delete(f); },
  };
}
