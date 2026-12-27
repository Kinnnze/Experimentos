// Mandom: seis segundos, nem mais, nem menos. Volta tudo o que está no círculo em volta dela; o resto da cidade e o relógio seguem. Todos lembram.
/* Estado para a tela, o som e a IA:
   l.stand.d: { memoria: { em: w.t da última volta },  balas, carrega (s), firme (s de mira firme), relogio (s até o relógio funcionar; 0 = inteiro), linha: {de, ate, desvio, d} enquanto mira }
   campo { tipo: 'poeira', dono, x, y, z, r, vida }: a capa levanta a terra; quem está dentro some para quem está fora
   Eventos: girouPonteiro {quem}, voltouTempo {quem, s, de, ate, x, y, z, r, pessoas: [ids que voltaram]} (já com o círculo no estado de `ate`; w.t não volta), relogioQuebrou {quem}, rolou {quem}, vazio {quem}
   Quem quiser desenhar o retrocesso lê w.fotos ANTES da volta: o evento 'girouPonteiro' sai um instante antes. */
import { limitar, dist, sorteio } from '../sim/base.js';
import { fato, fotoDe, pedirVolta, novoId } from '../sim/mundo.js';
import { criarAreaEm, paradoEm } from '../sim/area.js';
import { raio } from '../sim/voxel.js';
import * as F from '../sim/fisica.js';
import { registrar, lei, chamar, rumo, miraDe, lutador, mirado, ameaca, pronto, antecipar } from './comum.js';

const ID = 'mandom', S = 6;
function voltar(w, l) {
  const f = fotoDe(w, S); if (!f || w.tick - f.tick < 30) return false; const id = l.id, ate = f.t, de = w.t, nivel = l.stand.nivel, x = l.x, y = l.y, z = l.z, area = criarAreaEm(w, l);
  fato(w, 'girouPonteiro', { x, y, z, quem: id, r: area.r });
  pedirVolta(w, { foto: f, area, lembra: () => true, depois: (q, v) => {
    const e = lutador(q, id); if (e?.stand?.id === ID) { e.stand.rec.voltar = e.stand.rec.voltarJa = nivel ? 35 : 45; e.stand.preparo = null; e.stand.d.memoria = { em: q.t }; }
    fato(q, 'voltouTempo', { ...area, y, quem: id, s: S, de, ate, pessoas: v.pessoas });
  } }); return true;
}
// O relógio é um objeto no pulso esquerdo: uma pancada ali gira o ponteiro, mesmo sem querer. Pancada forte o quebra.
const pulso = l => ({ x: l.x - Math.cos(l.olhar) * 0.42, y: l.y - 0.05, z: l.z + Math.sin(l.olhar) * 0.42 });
lei('dano', (w, l, d) => {
  if (l.stand?.id !== ID || !(d.E > 200) || d.x === undefined || l.stand.d.relogio > 0 || dist(d, pulso(l)) > 0.24) return;
  if (d.E > 4500) { l.stand.d.relogio = 12; fato(w, 'relogioQuebrou', { x: l.x, y: l.y, z: l.z, quem: l.id }); } else if (pronto(l, 'voltar')) voltar(w, l);
}, 80);
// Poeira da capa: de fora só se vê um vulto; de dentro, a linha de tiro dele não dá para ler.
const naPoeira = (w, o) => { for (const c of w.campos) if (c.tipo === 'poeira' && Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z) < c.r) return c; return null; };
lei('visivel', (w, o, c) => { if (c.tipo !== 'lutador' || c === o || !w.campos.length) return; const p = naPoeira(w, c); return p && p.dono !== o.id && dist(o, c) > 2.5 && !(dist(o, p) < p.r) ? false : undefined; });
lei('sabe', (w, l, assunto, alvo) => { if (assunto !== 'mira' && assunto !== 'intencao' || !alvo || alvo.tipo !== 'lutador') return; const p = naPoeira(w, alvo); return p && p.dono === alvo.id && l !== alvo ? false : undefined; });
lei('passo', (w, dt) => { let fim = false; for (const c of w.campos) if (c.tipo === 'poeira') { const h = dt * (c.ritmo ?? 1) * (paradoEm(w, c) ? 0 : 1); c.vida -= h; c.r = Math.min(c.max, c.r + h * 9); if (c.vida <= 0) fim = true; } if (fim) w.campos = w.campos.filter(c => c.tipo !== 'poeira' || c.vida > 0); });

const cano = l => { const m = rumo(l); return { m, x: l.x + m.x * 0.62, y: l.y + 0.08 + m.y * 0.62, z: l.z + m.z * 0.62 }; };
const desvio = l => { const v = Math.hypot(l.vx, l.vz); return l.stand.d.firme > 0 ? 0.002 : 0.006 + v * 0.0035 + (l.chao ? 0 : 0.03) + (l.tonto > 0 ? 0.1 : 0) + Math.max(0, 0.02 - (l.stand.d.mirou || 0) * 0.03); };
function atirar(w, l, mira) {
  const d = l.stand.d; if (d.balas < 1) { fato(w, 'vazio', { x: l.x, y: l.y, z: l.z, quem: l.id }); d.carrega = Math.max(d.carrega || 0, 0.01); return false; }
  d.balas--; d.carrega = 0; const s = desvio(l), o = { x: l.x, y: l.y + 0.08, z: l.z }, m = rumo(l, o, mira), a = (sorteio(w) + sorteio(w) - 1) * s, b = (sorteio(w) + sorteio(w) - 1) * s, v = 280; // Colt Single Action: 16,5 g a 280 m/s
  const x = m.x + m.z * a, y = m.y + b + 4.9 * m.d / v / v, z = m.z - m.x * a, q = Math.hypot(x, y, z);
  F.atirar(w, l, { tipo: 'bala', x: o.x + m.x * 0.62, y: o.y + m.y * 0.62, z: o.z + m.z * 0.62, vx: x / q * v, vy: y / q * v, vz: z / q * v, r: 0.03, m: 0.0165, vida: 1.5, fura: 420, dano: l.stand.nivel ? 38 : 30, corta: true }); F.empurrar(w, l, -m.x * 14, 0, -m.z * 14); d.mirou = 0; return true;
}
function rolar(w, l, mira) {
  const c = l.cmd, n = Math.hypot(c.mx, c.mz); let x = c.mx / n, z = c.mz / n; if (n < 0.2) { const m = rumo(l, l, mira), s = sorteio(w) < 0.5 ? -1 : 1; x = m.z * s; z = -m.x * s; }
  l.vx = x * 10.5; l.vz = z * 10.5; if (l.chao) l.vy = Math.max(l.vy, 1.5); l.stand.d.rola = 0.32; fato(w, 'rolou', { x: l.x, y: l.y, z: l.z, quem: l.id, dx: x, dz: z });
}

registrar({
  id: ID, nome: 'Mandom', grito: '', cor: '#DC85B2', alcance: 0.6, forca: 300, desfazMortes: true,
  botoes: [
    { id: 'rajada', nome: 'Coronhada', icone: 'soco', modo: 'segurar' },
    { id: 'atirar', nome: 'Atirar', icone: 'pistola', modo: 'mira', recarga: 0.42 },
    { id: 'voltar', nome: 'Voltar 6 s', icone: 'voltar', modo: 'toque', recarga: 45, preparo: 1, ateNivel: 0 },
    { id: 'voltarJa', nome: 'Voltar 6 s', icone: 'voltar', modo: 'toque', recarga: 35, nivel: 1, tonto: true, livre: true },
    { id: 'rolar', nome: 'Rolar', icone: 'salto', modo: 'toque', recarga: 2.4, folego: 0.14 },
    { id: 'capa', nome: 'Capa', icone: 'capa', modo: 'toque', recarga: 18, folego: 0.1 },
  ],
  iniciar(w, l) { l.stand.d.balas = 6; l.stand.d.relogio = 0; },
  impedido(w, l, b) { return (b === 'voltar' || b === 'voltarJa') && l.stand.d.relogio > 0; },
  usar(w, l, b, mira) {
    if (b === 'atirar') return atirar(w, l, mira); if (b === 'voltar' || b === 'voltarJa') return voltar(w, l);
    if (b === 'rolar') rolar(w, l, mira); else if (b === 'capa') { w.campos.push({ id: novoId(w, 'k'), tipo: 'poeira', dono: l.id, x: l.x, y: l.y, z: l.z, r: 0.8, max: 4.2, vida: 5 }); chamar(l, 'capa', null, 0.8); }
  },
  passo(w, l, h) {
    const d = l.stand.d; if (d.relogio > 0) d.relogio = Math.max(0, d.relogio - h); if (d.firme > 0) d.firme -= h; if (d.coronha > 0) d.coronha -= h;
    if (d.rola > 0 && (d.rola -= h) <= 0) { l.vx *= 0.25; l.vz *= 0.25; d.firme = 0.6; }
    const mira = !!l.cmd.b.atirar; d.mirou = mira ? (d.mirou || 0) + h : Math.max(0, (d.mirou || 0) - h * 2);
    if (mira) { const c = cano(l), b = raio(w, c.x, c.y, c.z, c.m.x, c.m.y, c.m.z, 70); d.linha = { x: c.x, y: c.y, z: c.z, dx: c.m.x, dy: c.m.y, dz: c.m.z, d: b ? b.d : 70, desvio: desvio(l) }; chamar(l, 'apontar', miraDe(l), 0.3); } else d.linha = null;
    if (l.stand.preparo?.botao === 'voltar') chamar(l, 'relogio', null, 0.4);
    // recarrega bala por bala quando a mão está livre
    if (d.balas < 6 && !mira && !l.cmd.b.rajada && !l.stand.preparo && !(l.tonto > 0)) { d.carrega = (d.carrega || 0) + h; if (d.carrega > 0.5) { d.carrega = 0; d.balas++; fato(w, 'bala', { x: l.x, y: l.y, z: l.z, quem: l.id, n: d.balas }); } }
    if (l.cmd.b.rajada && !(d.coronha > 0) && !(l.tonto > 0) && !l.stand.preparo) { d.coronha = 0.36; const m = rumo(l), a = mirado(w, l, 2.8, 0.9); if (a && l.chao && dist(a, l) > 1.1) F.empurrar(w, l, m.x * l.m * 4.5, 0, m.z * l.m * 4.5); /* entra com o corpo */ F.socar(w, l, { x: l.x, y: l.y, z: l.z }, m, 1.7, 0.55, 1900, { tipo: 'coronha', impulso: 0.4 }); fato(w, 'soco', { x: l.x + m.x, y: l.y + m.y, z: l.z + m.z, quem: l.id, E: 1500, dx: m.x, dy: m.y, dz: m.z, arma: 'revolver' }); }
  },
  situacao(w, l) { const d = l.stand.d, q = d.relogio > 0; return [{ botao: 'atirar', texto: String(d.balas), bloqueado: d.balas < 1, progresso: d.balas < 6 && d.carrega ? d.carrega / 0.5 : undefined }, { botao: l.stand.nivel ? 'voltarJa' : 'voltar', bloqueado: q, texto: q ? Math.ceil(d.relogio) + '' : '' }]; },
  ia: {
    distancia: [9, 24],
    // `l.ia` atravessa a volta: a conta de vida de 6 s atrás sai das fotos, que são o próprio poder dela.
    avaliar(w, l, ctx) {
      const r = [], a = ctx.alvo, D = ctx.dist ?? 99, d = l.stand.d, p = ameaca(ctx, 0.5), bt = l.stand.nivel ? 'voltarJa' : 'voltar', gesto = l.stand.nivel ? 0 : 1;
      if (pronto(l, bt) && !(d.relogio > 0)) {
        const f = fotoDe(w, S), eu = f?.lutadores.find(o => o.id === l.id); if (eu && w.tick - f.tick > 300) {
          const perdi = eu.vida - l.vida, foe = a && f.lutadores.find(o => o.id === a.id), causei = foe ? Math.max(0, foe.vida - (ctx.vidaAlvo ?? a.vida)) + (a.morto ? 60 : 0) : 0, matei = Math.max(0, l.abates - eu.abates) * 70, vale = perdi - causei * 0.8 - matei, morrendo = l.vida < 28 && perdi > 12;
          const parede = p && p.chegaEm < gesto && p.E > 800 && l.vida - p.E / 100 > 0 ? -0.15 : 0; if (vale > 24 || morrendo) r.push({ botao: bt, valor: limitar(0.36 + vale / 80 + (morrendo ? 0.35 : 0) + parede, 0, 1), motivo: 'trocar o resultado', mover: 'longe' });
          if (p && p.chegaEm > gesto && p.E / 100 >= l.vida) r.push({ botao: bt, valor: 0.99, motivo: 'última chance' });
        }
      }
      if (p && pronto(l, 'rolar') && l.folego > 0.2) r.push({ botao: 'rolar', valor: limitar(0.55 + p.E / 6000, 0, 0.92), motivo: 'esquivar', mover: 'lado' });
      if (!a) return r; const perto = D < 6 && a.stand;
      if (ctx.vis && d.balas > 0) { const mov = Math.hypot(a.vx, a.vz), chance = limitar(1.15 - D / 60 - mov * 0.025 + (d.firme > 0 ? 0.2 : 0), 0, 1); r.push({ botao: 'atirar', valor: 0.35 + chance * 0.55, mira: antecipar(l, a, 280), segura: d.firme > 0 ? 0.08 : limitar(D / 60, 0.12, 0.4) }); }
      if (perto && pronto(l, 'capa')) r.push({ botao: 'capa', valor: 0.72, motivo: 'sumir', mover: 'longe' }); if (perto && pronto(l, 'rolar')) r.push({ botao: 'rolar', valor: 0.58, motivo: 'abrir distância', mover: 'longe' });
      if (d.balas < 2 && pronto(l, 'capa') && D < 18) r.push({ botao: 'capa', valor: 0.6, motivo: 'recarregar', mover: 'longe' }); if (ctx.vis && D < 1.8) r.push({ botao: 'rajada', valor: 0.5, mira: a, segura: 0.4 }); return r;
    },
    combos: [
      { nome: 'rolar e acertar', quando: (w, l, c) => c.vis && c.dist > 4 && c.dist < 26 && l.stand.d.balas >= 2 && pronto(l, 'rolar') && l.folego > 0.3 ? 0.68 : 0,
        passos: [{ botao: 'rolar', mover: 'lado' }, { botao: 'atirar', espera: 0.36, segura: 0.08, mira: (w, l, c) => antecipar(l, c.alvo, 280), se: (w, l, c) => c.vis }, { botao: 'atirar', espera: 0.45, segura: 0.08, mira: (w, l, c) => antecipar(l, c.alvo, 280), se: (w, l, c) => c.vis && l.stand.d.balas > 0 }] },
      // gastar 6 s vendo a resposta, voltar e atirar no lado da esquiva
      { nome: 'mundo dos homens', quando: (w, l, c) => c.vis && c.dist < 22 && l.stand.d.memoria && w.t - l.stand.d.memoria.em < 2.5 && l.stand.d.balas > 1 ? 0.95 : 0,
        passos: [{ botao: 'atirar', segura: 0.1, mira: (w, l, c) => antecipar(l, c.alvo, 280) }, { botao: 'atirar', espera: 0.45, segura: 0.06, mira: (w, l, c) => antecipar(l, c.alvo, 280), se: (w, l, c) => c.vis }] },
    ],
  },
});
