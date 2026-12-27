// Pontaria: transforma "o dedo apontou mais ou menos ali" no ponto exato que o golpe precisa. Só para quem joga; bot nenhum passa por aqui.
//   ATAQUES     como cada golpe à distância voa (as mesmas contas do Stand; testes/tela.test.js compara com o tiro de verdade)
//   resolver    o ponto da mira que faz o golpe encontrar uma coisa em movimento
//   prever      o caminho, onde cai, e se uma parede fica na frente
//   criarPontaria().comando   gatilho: rápido repete segurando, pesado mira segurando e dispara ao soltar
import { G, DT, RAIO, limitar, mistura } from '../sim/base.js';
import { raio, alturaEm, noLugar, solidoEm } from '../sim/voxel.js';
import { ARMAS } from '../sim/partida.js';
import { enxerga, mesmaCamada } from '../sim/leis.js';
import { podeUsar, moduloDe } from '../stands/comum.js';

const rumo = (o, m) => { const x = m.x - o.x, y = m.y - o.y, z = m.z - o.z, d = Math.hypot(x, y, z) || 1; return { x: x / d, y: y / d, z: z / d, d }; };
const doStand = l => l.s && l.s.fora > .4 ? l.s : l;
const sai = (o, m, f, sobe, v, g, y0 = 0) => ({ x: o.x + m.x * f, y: o.y + y0 + m.y * f, z: o.z + m.z * f, vx: m.x * v, vy: m.y * v + sobe, vz: m.z * v, g });
/* tipo 'tiro': sai(l, mira) => { x,y,z, vx,vy,vz, g (gravidade) }; vida em s; alc: distância útil.
   tipo 'chao': onde(w, l, mira) => ponto, R do círculo, em: s até acontecer.
   tipo 'pessoa': age em quem está na mira; alc.
   repete: segurar continua atirando. solta: segurar mira, soltar dispara. guia: segue a mira depois de solto. */
export const ATAQUES = {
  'mandom:atirar': { tipo: 'tiro', repete: 1, vida: 1.5, alc: 70, linha: 0, sai: (l, m) => { const o = { x: l.x, y: l.y + .08, z: l.z }, r = rumo(o, m); return sai(o, r, .62, 4.9 * r.d / 280, 280, G); } },
  'd4c:revolver': { tipo: 'tiro', repete: 1, vida: 2, alc: 70, sai: (l, m) => sai(l, rumo(l, m), .65, 0, 330, G, .08) },
  'madeinheaven:revolver': { tipo: 'tiro', repete: 1, vida: 1.5, alc: 70, sai: (l, m) => sai(l, rumo(l, m), .6, 0, 250, G, .08) },
  'tusk:leque': { tipo: 'tiro', repete: 1, vida: .13, alc: 20, sai: (l, m) => unha(l, m, 150) },
  'tusk:rajada': { tipo: 'tiro', vida: .13, alc: 20, perto: 1, quando: l => !(l.stand.d.ato4 > 0), sai: (l, m) => unha(l, m, 150) },
  'tusk:dourada': { tipo: 'tiro', solta: 1, vida: .2, alc: 30, vidaDe: l => l.stand.d.espiral < .35 ? .13 : .2, sai: (l, m) => unha(l, m, 150) },
  'tusk:infinita': { tipo: 'tiro', solta: 1, vida: 1, alc: 90, sai: (l, m) => unha(l, m, 120) },
  // seis facas abertas em leque e nenhuma no meio: a mira leva em conta uma das duas centrais
  'theworld:facas': { tipo: 'tiro', solta: 1, vida: 5, alc: 45, quando: l => l.stand.d.facas > 0, sai: (l, m) => { const o = doStand(l), r = rumo(o, m), n = Math.min(l.stand.d.facas, l.stand.nivel ? 9 : 6), i = n >> 1, a = (i - (n - 1) / 2) * .055, b = (i % 2 - .5) * .05 + Math.min(.12, r.d / 40 * 4.9 / 40), x = r.x + r.z * a, y = r.y + b, z = r.z - r.x * a, q = Math.hypot(x, y, z); return { x: o.x + r.x * .7 + r.z * a * 4, y: o.y + r.y * .7, z: o.z + r.z * .7 - r.x * a * 4, vx: x / q * 40, vy: y / q * 40, vz: z / q * 40, g: G }; } },
  'theworld:carregar': { tipo: 'tiro', solta: 1, vida: 4, alc: 40, quando: (l, w) => !!cargaDe(w, l), sai: (l, m, w) => { const c = cargaDe(w, l) || l, E = c.m > 2000 ? 90000 : 32000, v = Math.min(26, Math.sqrt(2 * E / c.m)), x = m.x - c.x, z = m.z - c.z, d = Math.hypot(x, z) || 1, t = d / v; return { x: c.x, y: c.y, z: c.z, vx: x / d * v, vz: z / d * v, vy: limitar((m.y - c.y) / t + 4.9 * t, -20, 12), g: G }; } },
  'theworld:rolo': { tipo: 'chao', solta: 1, alc: 22, R: 2.4, em: 1.05, onde: (w, l, m) => ({ x: l.x + limitar(m.x - l.x, -16, 16), z: l.z + limitar(m.z - l.z, -16, 16) }) },
  'kingcrimson:sangue': { tipo: 'tiro', solta: 1, vida: 1.5, alc: 20, sai: (l, m) => { const r = rumo(l, m), t = sai(l, r, .6, 9.8 * Math.min(.5, (r.d - 1) / 34), 17, G); t.y = l.y + .25; return t; } },
  'goldexperience:pedra': { tipo: 'tiro', solta: 1, vida: 2, alc: 70, sai: (l, m) => sai(doStand(l), rumo(doStand(l), m), .7, 0, 280, G) },
  'goldexperience:arvore': { tipo: 'chao', solta: 1, alc: 13, R: 1.6, em: .5, onde: (w, l, m) => aoLongo(l, m, 13) },
  'killerqueen:bolha': { tipo: 'tiro', guia: 'bolha', vida: 7, alc: 60, v: 13.5, sai: (l, m) => { const o = doStand(l), t = sai(o, rumo(o, m), .9, 0, 13.5, 0); t.y = o.y + .1 + (t.y - o.y); return t; } },
  'madeinheaven:acido': { tipo: 'tiro', solta: 1, vida: 3, alc: 26, sai: (l, m) => { const o = doStand(l), r = rumo(o, m), t = sai(o, r, .7, Math.min(6, 4.9 * r.d / 17), 17, G); t.y = o.y + .1; return t; } },
  'gojo:azul': { tipo: 'chao', guia: 'azul', ar: 1, alc: 14, R: 1.6, em: .15, onde: (w, l, m) => { const r = rumo(l, m), n = Math.min(r.d, 14); return { x: l.x + r.x * n, y: l.y + r.y * n, z: l.z + r.z * n }; } },
  'gojo:vermelho': { tipo: 'tiro', solta: 1, vida: 1.3, alc: 70, sai: (l, m) => { const r = rumo(l, m), o = { x: l.x + r.x * .7, y: l.y + .25 + r.y * .7, z: l.z + r.z * .7 }; return sai(o, rumo(o, m), 0, 0, 60, 0); } },
  'gojo:roxo': { tipo: 'tiro', solta: 1, vida: 2, alc: 90, quando: l => l.stand.d.carga > 0, sai: (l, m) => { const r = rumo(l, m), t = sai(l, r, 2, 0, 90, 0); t.y = Math.max(t.y, l.y - .1); return t; } },
  'd4c:vizinho': { tipo: 'pessoa', solta: 1, alc: 15 }, 'wonderofu:diretor': { tipo: 'pessoa', solta: 1, alc: 60 }, 'madeinheaven:baixo': { tipo: 'pessoa', solta: 1, alc: 24 },
  'arma:faca': { tipo: 'tiro', repete: 0, vida: 6, alc: 30, sai: (l, m) => arma(l, m, 'faca', 0) }, 'arma:revolver': { tipo: 'tiro', repete: 0, vida: 2, alc: 70, sai: (l, m) => arma(l, m, 'revolver', 0) },
  'arma:granada': { tipo: 'tiro', solta: 1, vida: 4, alc: 26, R: 4, sai: (l, m) => arma(l, m, 'granada', .22) },
};
const cargaDe = (w, l) => w && l.stand.d.carga && w.corpos.find(c => c.id === l.stand.d.carga);
const aoLongo = (l, m, max) => { const x = m.x - l.x, z = m.z - l.z, d = Math.hypot(x, z) || 1, k = Math.min(max, d) / d; return { x: l.x + x * k, z: l.z + z * k }; };
function unha(l, m, v) { const d = l.stand.d, o = d.dentro, b = o ? { x: o.sx + o.nx * .25, y: o.sy + o.ny * .25, z: o.sz + o.nz * .25 } : { x: l.x - Math.cos(l.olhar) * .3 * (d.mao || 1), y: l.y + .1, z: l.z + Math.sin(l.olhar) * .3 * (d.mao || 1) }, t = sai(b, rumo(b, m), .45, 0, v, G * .2); if (!o) { t.vx += l.vx * .3; t.vz += l.vz * .3; } return t; } // a mão troca antes de atirar
function arma(l, m, tipo, up) { const r = rumo(l, m), v = ARMAS[tipo].v, f = RAIO + .25; return { x: l.x + r.x * f, y: l.y + .1 + r.y * f, z: l.z + r.z * f, vx: r.x * v + l.vx, vy: (r.y + up) * v + l.vy, vz: r.z * v + l.vz, g: G }; }

// Que golpe à distância este botão solta agora (null: de perto, ou não mira).
export function ataqueDe(w, l, botao) {
  let a = null, id = botao; if (l.arma && (botao === 'arma' || botao === 'rajada' && !l.stand)) a = ATAQUES['arma:' + l.arma.tipo]; else if (l.stand) a = ATAQUES[l.stand.id + ':' + botao];
  return a && (!a.quando || a.quando(l, w)) ? { ...a, botao: id, vida: a.vidaDe ? a.vidaDe(l) : a.vida } : null;
}
// Golpe que a pessoa tem à mão sem apertar nada: diz se o alvo está ao alcance.
export function principal(w, l) { if (l.arma) { const a = ataqueDe(w, l, 'arma'); if (a) return a; } let m = null; for (const b of moduloDe(l)?.botoes || []) if (b.nivel <= l.stand.nivel) { const a = ataqueDe(w, l, b.id); if (a?.tipo === 'tiro' && (!m || a.alc > m.alc) && !(l.stand.rec[b.id] > 1)) m = a; } return m; }

// Onde uma pessoa vai estar daqui a `t`, se continuar assim. Quem muda de rumo desvia.
const ADIANTE = .9; // s: além disso ninguém adivinha
export function daqui(w, a, t, v = a) {
  t = Math.min(t, ADIANTE) * (a.ritmo ?? 1); const x = a.x + v.vx * t, z = a.z + v.vz * t; let y = a.y;
  if (!a.chao && a.vy !== undefined) y = Math.max(Math.min(a.y, alturaEm(w, x, z) + (a.r || RAIO)), a.y + a.vy * t - G / 2 * t * t); return { x, y, z };
}
// Ponto da mira para o golpe `a` de `l` encontrar `alvo(t)`. Devolve { mira, t, erro }.
export function resolver(w, l, a, alvo) {
  if (a.tipo === 'pessoa') { const p = alvo(0); return { mira: p, t: 0, erro: 0 }; }
  if (a.tipo === 'chao') { const p = alvo(a.em); const q = a.onde(w, l, p); return { mira: p, t: a.em, erro: Math.hypot(q.x - p.x, q.z - p.z) }; }
  const p0 = alvo(0), mira = { ...p0 }; let t = 0, erro = 0;
  for (let i = 0; i < 7; i++) {
    const s = a.sai(l, mira, w); if (i === 0) t = Math.hypot(p0.x - s.x, p0.y - s.y, p0.z - s.z) / (Math.hypot(s.vx, s.vy, s.vz) || 1);
    let p = alvo(t); const vh = Math.hypot(s.vx, s.vz); for (let k = 0; k < 2; k++) { t = Math.max(0, vh > 1 ? ((p.x - s.x) * s.vx + (p.z - s.z) * s.vz) / vh / vh : Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) / (Math.hypot(s.vx, s.vy, s.vz) || 1)); p = alvo(t); }
    const ex = p.x - s.x - s.vx * t, ey = p.y - s.y - s.vy * t + s.g / 2 * t * (t + DT), ez = p.z - s.z - s.vz * t; erro = Math.hypot(ex, ey, ez); if (erro < .02) break;
    mira.x += ex; mira.y += ey; mira.z += ez;
  }
  return { mira, t, erro };
}
// Caminho do golpe até bater. { pts, fim: { x,y,z,nx,ny,nz }, bateu: 'parede'|'pessoa'|null, quem, d }
export function prever(w, l, a, mira) {
  if (a.tipo === 'pessoa') return null;
  if (a.tipo === 'chao') { const p = a.onde(w, l, mira); if (a.ar) { const r = rumo(l, p), b = raio(w, l.x, l.y, l.z, r.x, r.y, r.z, r.d); return { pts: [], fim: b ? { x: b.x, y: b.y, z: b.z } : p, d: b ? b.d : r.d, bateu: null }; } let y0 = Math.max(l.y, mira.y ?? l.y) + 1.5, x = p.x, z = p.z; if (solidoEm(w, x, y0, z) || solidoEm(w, x, y0 - 1.4, z)) { const r = rumo(l, { x, y: l.y, z }); x -= r.x * .4; z -= r.z * .4; } /* mira numa parede: o chão ao pé dela */ const y = chaoEm(w, x, y0, z); return { pts: [], fim: { x, y, z, ny: 1 }, d: Math.hypot(p.x - l.x, p.z - l.z), bateu: null }; }
  const s = a.sai(l, mira, w), pts = [{ x: s.x, y: s.y, z: s.z }], v = Math.hypot(s.vx, s.vy, s.vz), passo = Math.max(DT, Math.min(.05, 6 / v)); let vy = s.vy, d = 0, p = pts[0], fim = null, bateu = null, quem = null;
  for (let t = 0; t < a.vida && pts.length < 60 && d < a.alc * 1.3; t += passo) {
    const n = { x: p.x + s.vx * passo, y: p.y + vy * passo - s.g / 2 * passo * passo, z: p.z + s.vz * passo }, r = rumo(p, n); vy -= s.g * passo; let ate = r.d;
    const b = raio(w, p.x, p.y, p.z, r.x, r.y, r.z, r.d); if (b) { ate = b.d; fim = { x: b.x, y: b.y, z: b.z, nx: b.nx, ny: b.ny, nz: b.nz }; bateu = 'parede'; }
    for (const o of w.lutadores) { if (o === l || o.id === l.id || o.morto || !mesmaCamada(o, l)) continue; const x = o.x - p.x, y = o.y - p.y, z = o.z - p.z, k = x * r.x + y * r.y + z * r.z; if (k < 0 || k > ate + o.r) continue; if (x * x + y * y + z * z - k * k < (o.r + .05) ** 2) { ate = Math.max(0, k - o.r); fim = { x: p.x + r.x * ate, y: p.y + r.y * ate, z: p.z + r.z * ate }; bateu = 'pessoa'; quem = o.id; } }
    d += ate; if (fim) { pts.push(fim); break; } pts.push(n); p = n;
  }
  return { pts, fim: fim || pts[pts.length - 1], bateu, quem, d };
}
const chaoEm = (w, x, y, z) => { const b = raio(w, x, y, z, 0, -1, 0, 80); return b ? b.y : alturaEm(w, x, z); };

export function criarPontaria({ ajustes }) {
  const G1 = {}, V = { id: null, vx: 0, vz: 0, vy: 0 }; let ultimo = null, ultimoT = 0, tempo = 0, seguro = 0, solto = null;
  const api = {
    ataque: null, previa: null, estado: '', apontando: false, mirando: null,
    zerar() { for (const k in G1) delete G1[k]; ultimo = solto = null; api.ataque = api.previa = null; api.estado = ''; api.apontando = false; seguro = 0; V.id = null; },
    // Lê o que os dedos pedem (t.b) e escreve em `c` (o comando) os botões e o ponto da mira.
    comando(w, l, cam, t, c, dt = DT) { return w ? noLugar(w, l, () => ler(w, l, cam, t, c, dt)) : c; },
  };
  function gatilhos(w, l, t, c) {
    const b = c.b; t.repetindo = null;
    // arma de arremesso: segurar mira, soltar joga
    if (l.arma?.tipo === 'granada') for (const id of l.stand ? ['arma'] : ['arma', 'rajada']) { const g = G1['g' + id]; if (b[id]) { G1['g' + id] = 1; delete b[id]; t.pesado = id; } else if (g) { delete G1['g' + id]; if (!b['nao_' + id]) { b.arma = true; solto = id; } } }
    for (const q of moduloDe(l)?.botoes || []) {
      const a = ATAQUES[l.stand.id + ':' + q.id]; if (!a?.repete || q.nivel > l.stand.nivel) continue; const g = G1[q.id];
      if (b[q.id]) {
        const s = G1[q.id] ||= { n: 0, disse: false, espera: 0 }; t.repetindo = q.id; s.espera -= dt0;
        const vazio = l.stand.d.balas < 1, pode = !vazio && podeUsar(w, l, q); if (vazio) { delete b[q.id]; b['nao_' + q.id] = true; s.disse = false; } // mão livre recarrega
        else if (s.disse && pode && s.espera <= 0) { delete b[q.id]; s.disse = false; s.n++; s.espera = .1; } else s.disse = true;
      } else if (g) { delete G1[q.id]; if (g.disse && g.n) b['nao_' + q.id] = true; if (!g.n && g.disse) solto = q.id; } // já atirou enquanto segurava: levantar o dedo não gasta outra
    }
  }
  let dt0 = DT; const CRUS = { mola: 1, cair: 1, reflexo: 1, buraco: 1 }; // levam a pessoa: vão para onde se olha, não para o alvo
  function ler(w, l, cam, t, c, dt) {
    dt0 = dt; tempo += dt; solto = null; t.pesado = null; gatilhos(w, l, t, c);
    // que golpe está em jogo: o que se segura, o que acabou de ser solto, ou o que ainda está saindo
    let id = t.pesado || t.repetindo || t.mirando, seg = !!id; const b = c.b;
    if (!id) for (const k in b) if (b[k] === true && !k.startsWith('nao_') && ataqueDe(w, l, k)) { id = k; seg = true; if (!ATAQUES[l.stand?.id + ':' + k]?.perto) break; }
    if (id) { ultimo = id; ultimoT = tempo; } else if (l.stand?.preparo && ATAQUES[l.stand.id + ':' + l.stand.preparo.botao]) id = l.stand.preparo.botao; else if (ultimo && tempo - ultimoT < .3) id = ultimo; // o disparo acontece no instante seguinte ao dedo sair
    const a = id && ataqueDe(w, l, id); api.ataque = a; seguro = seg && a && (a.solta || a.repete || a.guia || t.pesado || a.botao === 'arma') ? seguro + dt : 0; api.apontando = seguro > .16; api.mirando = seg && a ? id : null; cam.apontar = api.apontando; t.apontando = api.apontando;
    const alvo = cam.alvo && w.lutadores.find(q => q.id === cam.alvo && !q.morto); api.estado = ''; api.previa = null;
    if (alvo) { if (V.id !== alvo.id) Object.assign(V, { id: alvo.id, vx: alvo.vx, vy: alvo.vy, vz: alvo.vz }); const k = 1 - Math.exp(-dt / .07); V.vx += (alvo.vx - V.vx) * k; V.vz += (alvo.vz - V.vz) * k; V.vy = alvo.vy; } else V.id = null;
    const cru = cam.miraFundo || cam.miraCrua || cam.mira, usado = a || principal(w, l), D = alvo ? Math.hypot(alvo.x - l.x, alvo.y - l.y, alvo.z - l.z) : cam.alcance || 0;
    if (!cam.mira) return c; let m = cam.mira; for (const k in CRUS) if (b[k] || t.mirando === k || l.antes?.[k]) { m = cam.miraCrua || cam.mira; if (seguro === 0 && t.mirando === k) cam.apontar = false; }
    let org = a; if (a) {
      const puxa = alvo ? cam.puxa ?? 1 : 0, fonte = a.guia && guiado(w, l, a); org = fonte && seg ? { ...a, sai: (_, q) => sai(fonte, rumo(fonte, q), 0, 0, a.v || 14, 0) } : a;
      // a ajuda chega perto da pessoa sem apagar o erro da mão; o adiantamento entra inteiro
      const e = 1 - puxa, dx = alvo ? (cru.x - alvo.x) * e : 0, dy = alvo ? (cru.y - alvo.y) * e : 0, dz = alvo ? (cru.z - alvo.z) * e : 0, adianta = cam.toque ? Math.min(1, puxa * 2) : 0;
      m = resolver(w, l, org, alvo && puxa > 0 ? s => { const p = daqui(w, alvo, s * adianta, V); p.x += dx; p.y += dy; p.z += dz; return p; } : () => cru).mira;
    }
    c.mira = { x: m.x, y: m.y, z: m.z };
    // o que a tela mostra
    if (a && api.apontando && a.tipo !== 'pessoa') api.previa = prever(w, l, org, c.mira);
    if (alvo || a) {
      let longe = usado && D > usado.alc; if (a?.tipo === 'chao') { const q = a.onde(w, l, c.mira); longe = Math.hypot(q.x - c.mira.x, q.z - c.mira.z) > 1.4; } let tapa = false;
      if (alvo && usado && usado.tipo !== 'chao' && D > 1.6) { const o = doStand(l), r = rumo(o, alvo); tapa = barrado(w, o, r, r.d - .55) && barrado(w, { x: o.x, y: o.y + .1, z: o.z }, rumo(o, { x: alvo.x, y: alvo.y + .3, z: alvo.z }), r.d - .55); }
      else if (a && api.previa && !alvo && a.tipo === 'tiro') tapa = api.previa.bateu === 'parede' && api.previa.d < (cam.alcance || 0) - 1.6 && api.previa.d < 12;
      api.estado = tapa ? 'tapado' : !usado ? '' : longe ? 'longe' : alvo ? 'certo' : '';
    }
    return c;
  }
  const barrado = (w, o, r, d) => d > 0 && !!raio(w, o.x, o.y, o.z, r.x, r.y, r.z, d);
  const guiado = (w, l, a) => a.guia === 'bolha' ? w.corpos.find(q => q.tipo === 'bolha' && q.dono === l.id && !q.fim) : null;
  return api;
}
// Pessoa que a ajuda pode marcar: à vista, no mesmo lugar, e não uma cópia da própria pessoa.
export const marcavel = (w, e, l) => l !== e && l.id !== e.id && !l.morto && !(l.copia?.dono === e.id && l.copia.papel === 'outroEu') && enxerga(w, e, l) === true;
