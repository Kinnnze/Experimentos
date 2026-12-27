// The World: o tempo para, e só quem tem cota própria continua.
/* Estado para a tela, o som e a IA:
   w.tempo.parado[id] = { dono, resta, total, desde, novos, x, z, r }: um tempo parado em curso (cada dono com o próprio relógio). O círculo fica onde o tempo parou.
   Fora dele a vida segue; quem entra (pessoa, tiro, carro, entulho) para na borda. O dono que sai não ganha nada lá fora, e a cota dele segue correndo.
   paradoEm(w, coisa) (sim/area.js): em que tempo parado ela está.
   l.livreNoTempo (s): cota de quem se move no tempo parado. l.percebeParado: vê o tempo parado mesmo sem se mover (quem também pertence a ele).
   corpo/tiro .embalo (1 a 0): resto de ritmo de algo solto no tempo parado. corpo.seguradoPor = id de quem o carrega.
   l.stand.d: { facas, carga: id do corpo carregado, entrou }
   Eventos: tempoParou {quem, dur, entrou, x, y, z, r}, tempoVoltou {quem, x, y, z, r}, facas {quem, n}, ergueu {quem, corpo}, lancou {quem, corpo}, rolo {quem, corpo} */
import { limitar, dist } from '../sim/base.js';
import { criarAreaEm, dentroDe, paradoEm, alemDaArea } from '../sim/area.js';
import { fato } from '../sim/mundo.js';
import { alturaEm, raio } from '../sim/voxel.js';
import * as F from '../sim/fisica.js';
import { registrar, lei, chamar, estocada, rajada, rumo, miraDe, lutador, mirado, ameaca, atras, preparando, pronto, antecipar } from './comum.js';

const ID = 'theworld', T = 0.15; // T: em quantos segundos morre o embalo de um objeto solto
const parado = w => { const P = w.tempo.parado; if (P) for (const k in P) return P; return null; };
const nasceuDepois = (P, e) => { const n = +String(e.id).slice(1); for (const k in P) if (n >= P[k].novos) return true; return false; };
const nasceuDentro = (w, e) => { const o = e.origem?.x !== undefined ? e.origem : e.onde ? { x: e.onde[0], z: e.onde[1] } : e; return !!paradoEm(w, { x: o.x, y: e.y, z: o.z, camada: e.camada }); };
const embalado = (w, l) => l.livreNoTempo > 0 && paradoEm(w, l) ? 1 : undefined; // quem lança dentro do tempo parado empresta um resto de ritmo
lei('ritmo', (w, e, r) => {
  const P = parado(w); if (!P || e.foraDoTempo || e.tipo === 'zona' || e.tipo === 'relogio' || !paradoEm(w, e)) return r; if (e.tipo === 'lutador') return e.livreNoTempo > 0 ? r : 0;
  if (e.seguradoPor) return lutador(w, e.seguradoPor)?.livreNoTempo > 0 ? r : 0;
  if (e.embalo === undefined && nasceuDepois(P, e)) e.embalo = nasceuDentro(w, e) ? 1 : 0; // o que veio de fora não tem embalo aqui: para na borda
   return e.embalo > 0 ? r * e.embalo : 0;
}, 100);
lei('consciencia', (w, l) => l.livreNoTempo > 0 || !!l.percebeParado || !!l.foraDoTempo || !paradoEm(w, l));
lei('contato', (w, a, b) => !(a?.seguradoPor && a.seguradoPor === b?.id || b?.seguradoPor && b.seguradoPor === a?.id || a?.seguradoPor && b?.dono === a.seguradoPor && b.tipo === 'stand'));
function parar(w, l, entrou = false) {
  const total = l.stand.nivel ? 9 : 5, A = criarAreaEm(w, l); (w.tempo.parado ||= {})[l.id] = { dono: l.id, resta: total, total, desde: w.t, novos: w.proximo, ...A }; l.livreNoTempo = total; l.stand.d.entrou = entrou;
  fato(w, 'tempoParou', { x: l.x, y: l.y, z: l.z, quem: l.id, dur: total, entrou, r: A.r });
}
function soltarTempo(w, id) { const P = w.tempo.parado; const A = P?.[id]; if (!A) return; delete P[id]; const l = lutador(w, id); if (l) l.livreNoTempo = 0; fato(w, 'tempoVoltou', { x: A.x, y: l?.y ?? 0, z: A.z, r: A.r, quem: id }); }
lei('passo', (w, dt) => {
  const P = parado(w); if (!P) return;
  for (const L of [w.tiros, w.corpos]) for (const o of L) if (o.embalo > 0 && paradoEm(w, o)) { o.embalo *= Math.exp(-dt / T); if (o.embalo < 0.03) o.embalo = 0; }
  for (const k in P) { const l = lutador(w, k); if (!l || l.morto || l.stand?.id !== ID || (P[k].resta -= dt) <= 0) soltarTempo(w, k); else l.livreNoTempo = P[k].resta; }
  // Quem também para o tempo entra no meio com a própria cota: é o próprio reflexo, sem preparo.
  if (parado(w)) for (const l of w.lutadores) if (!l.morto && l.stand?.id === ID && !(l.livreNoTempo > 0) && paradoEm(w, l) && l.cmd.b.parar && !l.antes.parar && !(l.stand.rec.parar > 0) && !(l.tonto > 0)) { l.stand.rec.parar = 70; l.stand.preparo = null; l.antes.parar = true; parar(w, l, true); }
}, 30);

// Um bot não atravessa a borda de um tempo parado que não é dele; perto dela, corre para fora quando vê o gesto de quem vai parar.
lei('comando', (w, l, c) => {
  if (!l.bot || l.livreNoTempo > 0 || l.percebeParado || l.foraDoTempo) return; const P = parado(w); let A = null, m = 0;
  if (P) for (const k in P) { const d = alemDaArea(P[k], l); if (d > 0 && d < 5) { A = P[k]; m = 0; } }
  else for (const o of w.lutadores) if (o !== l && o.stand?.id === ID && o.stand.preparo?.botao === 'parar' && !o.morto) { const B = criarAreaEm(w, o), d = alemDaArea(B, l); if (d > -7 && d < 5 && dist(o, l) < 150) { A = B; m = d < 1 ? 1 : 0; } }
  if (!A) return; const x = l.x - A.x, z = l.z - A.z, n = Math.hypot(x, z) || 1, v = (c.mx * x + c.mz * z) / n; if (m) { c.mx = x / n; c.mz = z / n; c.corre = true; } else if (v < 0) { c.mx -= x / n * v; c.mz -= z / n * v; }
}, 10);

// ---------- carregar ----------
const alcancavel = (w, l) => { let r = null, m = 4; const g = miraDe(l); for (const c of w.corpos) { if (c.tipo === 'caco' || c.m > (l.stand.nivel ? 10000 : 1100) || c.seguradoPor || c.sheer) continue; const d = dist(c, l) - (c.rb || c.r) * 0.6, k = d + dist(c, g) * 0.08; if (d < 3.4 && k < m) { m = k; r = c; } } return r; };
function propPerto(w, l) { let k = -1, m = 2.8; w.props.forEach((p, i) => { if (p.vivo === false) return; const d = Math.hypot(p.x - l.x, p.z - l.z); if (d < m && Math.abs(p.y - l.y) < 3) { m = d; k = i; } }); return k; }
function erguer(w, l) { let c = alcancavel(w, l); if (!c) { const i = propPerto(w, l); if (i >= 0) c = F.derrubarProp?.(w, i, 0, 0, 0, null, l.id); } if (!c) return false; c.seguradoPor = l.id; c.autor = l.id; F.acordar?.(c); l.stand.d.carga = c.id; fato(w, 'ergueu', { x: c.x, y: c.y, z: c.z, quem: l.id, corpo: c.id }); return true; }
const cargaDe = (w, l) => l.stand.d.carga && w.corpos.find(c => c.id === l.stand.d.carga);
function lancar(w, l, mira) {
  const c = cargaDe(w, l); l.stand.d.carga = null; if (!c) return; delete c.seguradoPor; const E = c.m > 2000 ? 90000 : 32000, v = Math.min(26, Math.sqrt(2 * E / c.m)), x = mira.x - c.x, z = mira.z - c.z, d = Math.hypot(x, z) || 1, t = d / v;
  c.vx = x / d * v; c.vz = z / d * v; c.vy = limitar((mira.y - c.y) / t + 4.9 * t, -20, 12); c.embalo = embalado(w, l); c.autor = l.id; if (c.wx !== undefined) c.wy += 3; fato(w, 'lancou', { x: c.x, y: c.y, z: c.z, quem: l.id, corpo: c.id }); chamar(l, 'golpe', mira, 0.7);
}
function facas(w, l, mira) {
  const d = l.stand.d, n = Math.min(d.facas, l.stand.nivel ? 9 : 6); if (n < 1) return false; d.facas -= n; const o = l.s && l.s.fora > 0.4 ? l.s : l, m = rumo(l, o, mira), v = 40, sobe = Math.min(0.12, m.d / v * 4.9 / v);
  const lado = { x: m.z, z: -m.x }; for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.055, b = ((i % 2) - 0.5) * 0.05 + sobe; const x = m.x + lado.x * a, y = m.y + b, z = m.z + lado.z * a, q = Math.hypot(x, y, z); F.atirar(w, l, { tipo: 'faca', x: o.x + m.x * 0.7 + lado.x * a * 4, y: o.y + m.y * 0.7, z: o.z + m.z * 0.7 + lado.z * a * 4, vx: x / q * v, vy: y / q * v, vz: z / q * v, r: 0.06, m: 0.15, vida: 5, dano: 7.5, corta: true, embalo: embalado(w, l) }); }
  fato(w, 'facas', { x: o.x, y: o.y, z: o.z, quem: l.id, n }); chamar(l, 'golpe', mira, 0.6); return true;
}
// Rolo compressor: 8 toneladas trazidas do alto. O estrago é só o peso e a queda.
function rolo(w, l, mira) {
  const x = limitar(l.x + limitar(mira.x - l.x, -16, 16), 3, w.lado - 3), z = limitar(l.z + limitar(mira.z - l.z, -16, 16), 3, w.lado - 3); let y = Math.max(alturaEm(w, x, z), l.y - 1) + 12; const teto = raio(w, x, y + 25, z, 0, -1, 0, 60); if (teto && teto.y + 5 > y) y = teto.y + 6;
  const c = F.criarCaixa(w, { tipo: 'rolo', x, y, z, giro: l.olhar, m: 8000, h: [1.1, 1.2, 2.2], quica: 0.02, autor: l.id, vy: -6, embalo: embalado(w, l) }); fato(w, 'rolo', { x, y, z, quem: l.id, corpo: c.id }); fato(w, 'grito', { x: l.x, y: l.y, z: l.z, quem: l.id, txt: 'ロードローラーだッ！' }); chamar(l, 'golpe', { x, y: y - 3, z }, 1.2); return true;
}
const podeSangue = (w, l, r) => { if (l.stand.nivel && r) for (const a of r.alvos) if (lutador(w, a.id)) l.vida = Math.min(l.vidaMax, l.vida + 0.5); };

registrar({
  id: ID, nome: 'The World', grito: '無駄', cor: '#D2D64D', alcance: 10, forca: 5200,
  botoes: [
    { id: 'rajada', nome: 'Muda', icone: 'soco', modo: 'segurar' },
    { id: 'parar', nome: 'Parar', icone: 'pausa', modo: 'toque', recarga: 70, preparo: 0.8, folego: 0.1 },
    { id: 'facas', nome: 'Facas', icone: 'faca', modo: 'mira', recarga: 0.7 },
    { id: 'golpe', nome: 'Soco', icone: 'golpe', modo: 'toque', recarga: 2.6, preparo: 0.25 },
    { id: 'carregar', nome: 'Carregar', icone: 'erguer', modo: 'mira', recarga: 0.6 },
    { id: 'rolo', nome: 'Rolo', icone: 'rolo', modo: 'mira', recarga: 45, nivel: 1 },
  ],
  iniciar(w, l) { l.stand.d.facas = 12; l.percebeParado = true; },
  impedido(w, l, b) { return b === 'parar' && l.livreNoTempo > 0 || b === 'facas' && l.stand.d.facas < 1; },
  usar(w, l, b, mira) {
    if (b === 'parar') parar(w, l); else if (b === 'facas') return facas(w, l, mira); else if (b === 'rolo') return rolo(w, l, mira);
    else if (b === 'golpe') { podeSangue(w, l, estocada(w, l, l.stand.nivel ? 7000 : 4000, { alcance: 5 })); }
    else if (b === 'carregar') { if (cargaDe(w, l)) lancar(w, l, mira); else return erguer(w, l); }
  },
  passo(w, l, h) {
    const d = l.stand.d; if (l.stand.preparo?.botao === 'parar') { if (!d.gritou) { d.gritou = true; fato(w, 'grito', { x: l.x, y: l.y, z: l.z, quem: l.id, txt: 'ザ・ワールド！' }); } chamar(l, 'abrir', null, 0.4); } else d.gritou = false;
    if (d.facas < 12 && !(l.livreNoTempo > 0)) { d.volta = (d.volta || 0) + h; if (d.volta > 1.6) { d.volta = 0; d.facas++; } }
    const c = cargaDe(w, l); if (d.carga && (!c || l.tonto > 0.5 || c.camada !== l.camada)) { if (c) delete c.seguradoPor; d.carga = null; }
    else if (c) { const y = l.y + 1.3 + (c.h ? c.h[1] : c.rb || c.r), q = Math.min(14, 14 * Math.cbrt(600 / Math.max(600, c.m))); c.parado = false; c.sono = 0; c.vx = limitar((l.x + l.vx * 0.05 - c.x) * q, -18, 18); c.vy = limitar((y - c.y) * q, -14, 14) + 0.16; c.vz = limitar((l.z + l.vz * 0.05 - c.z) * q, -18, 18); if (c.wx !== undefined) { c.wx *= 0.8; c.wy *= 0.8; c.wz *= 0.8; } chamar(l, 'erguer', c, 0.4); }
    if (!c) { const antes = d.rajA || 0; if (rajada(w, l, h, { E: l.stand.nivel ? 1050 : 950, cadencia: 11 }) && l.stand.nivel && (d.rajA || 0) < antes && mirado(w, l, 3)) l.vida = Math.min(l.vidaMax, l.vida + 0.12); }
  },
  acabar(w, l) { soltarTempo(w, l.id); const c = cargaDe(w, l); if (c) delete c.seguradoPor; delete l.percebeParado; },
  situacao(w, l) { const d = l.stand.d, p = w.tempo.parado?.[l.id]; return [{ botao: 'parar', ligado: !!p, progresso: p ? p.resta / p.total : undefined, texto: p ? p.resta.toFixed(1) : '' }, { botao: 'facas', texto: String(d.facas), bloqueado: d.facas < 1 }, { botao: 'carregar', ligado: !!d.carga, bloqueado: !d.carga && !alcancavel(w, l) && propPerto(w, l) < 0 }]; },
  ia: {
    distancia: [2, 9],
    avaliar(w, l, ctx) {
      const r = [], a = ctx.alvo, D = ctx.dist ?? 99, p = ameaca(ctx, 1.1), d = l.stand.d, resta = l.livreNoTempo || 0, outroParou = !resta && !!paradoEm(w, l), dentro = !w.tempo.parado?.[l.id] || !a || dentroDe(w, w.tempo.parado[l.id], a); // fora do círculo o alvo já vive de novo
      if (outroParou) { if (pronto(l, 'parar')) r.push({ botao: 'parar', valor: 1, motivo: 'entrar no tempo parado' }); return r; }
      const quebrado = a && (a.guardado?.reduce((s, g) => s + g.dano, 0) || 0) > a.vida; // o que já bateu nele basta: sair da linha
      if (resta > 0 && dentro) {
        if (!a) return r; if (resta < 0.9 || quebrado) { r.push({ botao: 'facas', valor: d.facas ? 0.7 : 0, mira: a, mover: 'longe', motivo: 'fechar a saída' }); return r; }
        if (D > 3 && D < 22 && d.facas >= 6 && resta > 2.5) r.push({ botao: 'facas', valor: 0.9, mira: a, motivo: 'facas suspensas' });
        if (l.stand.nivel && pronto(l, 'rolo') && D < 15 && resta < 4) r.push({ botao: 'rolo', valor: 0.97, mira: a, mover: 'longe' });
        if (D < 4) { r.push({ botao: 'golpe', valor: 0.85, mira: a, mover: atras(a) }); r.push({ botao: 'rajada', valor: 0.8, mira: a, segura: Math.min(1.2, resta - 0.8), mover: atras(a) }); } return r;
      }
      if (pronto(l, 'parar') && l.folego > 0.3) {
        // resposta a algo já comprometido, ou para matar de perto; nunca longe demais nem sem alvo
        if (p && p.chegaEm > 0.7 && p.E > 1500) r.push({ botao: 'parar', valor: limitar(0.6 + p.E / 9000, 0, 0.97), motivo: 'sair do ataque' });
        const abate = a && ctx.vis && D < 10 && ((ctx.vidaAlvo ?? a.vida) > 22 || l.vida < 45); if (abate) r.push({ botao: 'parar', valor: limitar(0.42 + (a.cmd.b.rajada || preparando(a) ? 0.2 : 0) + (100 - (ctx.vidaAlvo ?? a.vida)) / 260 + (l.vida < 45 ? 0.2 : 0) - (p && p.chegaEm < 0.6 ? 0.4 : 0), 0, 0.96), motivo: 'atacar' });
        if (l.vida < 30 && (ctx.perto?.length || 0) > 1) r.push({ botao: 'parar', valor: 0.85, motivo: 'fugir', mover: 'longe' });
      }
      if (d.carga && a) { r.push({ botao: 'carregar', valor: D < 25 && ctx.vis ? 0.85 : 0.2, mira: antecipar(l, a, 14) }); return r; }
      if (!a || !ctx.vis) return r;
      if (D < 5) r.push({ botao: 'rajada', valor: 0.72, mira: a, segura: 0.9 }); if (D < 6) r.push({ botao: 'golpe', valor: a.tonto > 0 ? 0.85 : 0.6, mira: a });
      if (D > 4 && D < 28 && d.facas >= 4) r.push({ botao: 'facas', valor: 0.62, mira: antecipar(l, a, 40) });
      if (D > 5 && D < 22 && alcancavel(w, l)) r.push({ botao: 'carregar', valor: 0.5, mira: a, motivo: 'pegar objeto' });
      if (l.stand.nivel && pronto(l, 'rolo') && D < 15 && (a.tonto > 0.4 || Math.hypot(a.vx, a.vz) < 1.5)) r.push({ botao: 'rolo', valor: 0.7, mira: a }); return r;
    },
    combos: [
      { nome: 'chuva de facas', quando: (w, l, c) => c.vis && c.dist < 10 && (c.vidaAlvo ?? c.alvo.vida) > 22 && pronto(l, 'parar') && l.folego > 0.45 && l.stand.d.facas >= 6 && !ameaca(c, 0.7) ? 0.88 : 0,
        passos: [{ botao: 'parar' }, { botao: 'facas', espera: 1, mira: (w, l, c) => c.alvo, se: (w, l) => l.livreNoTempo > 0 }, { botao: 'rajada', espera: 0.5, segura: 1.6, mover: (w, l, c) => atras(c.alvo), mira: (w, l, c) => c.alvo }, { botao: 'golpe', espera: 0.1, mira: (w, l, c) => c.alvo }, { botao: 'facas', espera: 0.4, mover: 'longe', mira: (w, l, c) => c.alvo }] },
      { nome: 'rolo compressor', quando: (w, l, c) => l.stand.nivel && c.vis && c.dist < 12 && pronto(l, 'parar') && pronto(l, 'rolo') ? 0.93 : 0,
        passos: [{ botao: 'parar' }, { botao: 'rajada', espera: 1, segura: 2.5, mover: (w, l, c) => atras(c.alvo), mira: (w, l, c) => c.alvo, se: (w, l) => l.livreNoTempo > 0 }, { botao: 'facas', espera: 0.1, mira: (w, l, c) => c.alvo }, { botao: 'rolo', espera: 0.6, mover: 'longe', mira: (w, l, c) => c.alvo, se: (w, l) => l.livreNoTempo > 0.5 }] },
    ],
  },
});
