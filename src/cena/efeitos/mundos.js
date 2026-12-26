// D4C, Love Train e Wonder of U. Cópias, vão, azar: tudo lido dos campos, das duplicatas e dos fatos do mundo.
import { U } from './glsl.js';
import { V } from './pos.js';
import { P, ao, acaso } from './particulas.js';
import { PL, ESF } from './energia.js';
const limitar = (v, a, b) => v < a ? a : v > b ? b : v, lisa = (a, b, v) => { v = limitar((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, TAU = Math.PI * 2, CIMA = [0, 1, 0];
const h1 = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); }, PANO = ['#d8203c', '#f7f3ea', '#2c49b8', '#f7f3ea', '#d8203c', '#f7f3ea'], OURO = '#ffe9a6';
export function criarMundos({ part, frag, letras, fitas, esferas, placas, dia, pod, esp, coisas }) {
  const solto = []; let fora = 0, pres = 0, olho = { x: 0, y: 0, z: 0 };
  const quem = (w, id) => w.lutadores.find(l => l.id === id), coisa = (w, id) => quem(w, id) || w.corpos.find(c => c.id === id), claro = (e, r, cor, a = 1) => placas.por(PL.clarao, e.x, e.y, e.z, r, { cor, a });
  // Dois eixos no plano de uma normal
  function plano(x, y, z) { const a = Math.abs(y) > .8 ? [1, 0, 0] : [0, 1, 0]; let ux = y * a[2] - z * a[1], uy = z * a[0] - x * a[2], uz = x * a[1] - y * a[0]; const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; return [ux, uy, uz, y * uz - z * uy, z * ux - x * uz, x * uy - y * ux]; }
  const cor = l => l?.visual?.corCabelo || l?.visual?.corRoupa || '#c9b6a4';
  // Cubinhos de esponja: a matéria das duas cópias se desmancha em cubos
  function cubos(a, b, n, cores) { for (let i = 0; i < n; i++) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; frag.por(a.x + ao(-.35, .35), a.y + ao(-.3, .4), a.z + ao(-.35, .35), x * ao(1, 2.4) + ao(-1.2, 1.2), y * 2 + ao(1.2, 3.6), z * ao(1, 2.4) + ao(-1.2, 1.2), ao(.05, .13), ao(.7, 1.3), a.y - .5, cores[i % cores.length]); } }
  const CAMPO = {
    // O vão: uma fresta de luz em volta dele. As linhas são as bordas do espaço dobrado, sempre no mesmo lugar, e correm para cima.
    lovetrain(w, c, eu, dt) {
      const l = quem(w, c.dono); if (!l) return; const a = limitar(Math.min((c.total - c.vida) * 2.5, c.vida * 1.5), 0, 1), dentro = c.dentro, x = l.x, y = l.y, z = l.z, tm = U.uTp.value, meu = eu?.id === l.id, k = meu ? .75 : 1;
      if (dentro) {
        esferas.por(ESF.vao, x, y + .15, z, c.r, OURO, a * k); esp.luz(l, 9, '#ffe3a0', 1.5 * a);
        for (let i = 0; i < 9; i++) { const g = i / 9 * TAU + tm * .22, q = h1(i * 3.3), R = c.r * (.98 + .28 * q), A = 3 + 5 * q, X = x + Math.cos(g) * R, Z = z + Math.sin(g) * R; fitas.por([X, y - .5, Z, X, y + A * .3, Z, X, y + A, Z], u => (.06 + .09 * q) * (1 - u) * (.7 + .3 * Math.sin(tm * 3 + i * 2)), i % 3 ? '#fff3c9' : '#ffc6e2', { estilo: 1, a: a * k * .8 }); }
      }
      // a âncora: até onde o vão vai, e o que é neutro escorrendo para ela
      const yc = dia.chaoDe(w, c.x, c.y + 1, c.z) + .06; if (meu || !dentro) placas.por(PL.anel, c.x, yc, c.z, c.R, { cor: dentro ? OURO : '#ff9a7a', n: CIMA, a: a * .55, q: -.2, livre: 1 });
      for (let i = 0; i < 12; i++) { const f = tm * .32 + i * .618, u = f % 1, s = Math.floor(f) * 3.7 + i * 5.1, g = h1(s) * TAU, R0 = 7 + 14 * h1(s + 1), q0 = R0 * Math.pow(1 - u, 1.3) + 1.2, q1 = q0 + 1.3 + q0 * .12, ys = yc + .10 + .25 * h1(s + 2); fitas.por([c.x + Math.cos(g) * q0, ys, c.z + Math.sin(g) * q0, c.x + Math.cos(g) * q1, ys, c.z + Math.sin(g) * q1], v => .022 * (1 - v), OURO, { estilo: 1, a: a * Math.sin(u * Math.PI) * .7 }); }
      if (c.exposto && w.t < c.exposto.ate && dentro) { const e = c.exposto, u = (e.ate - w.t) / .25; placas.por(PL.anel, e.x, e.y, e.z, .62, { cor: '#ffffff', a: u, q: .35 }); placas.por(PL.halo, e.x, e.y, e.z, .5, { cor: '#ffd2e6', a: .6 * u }); } // o braço que sai do vão: é ali que ele pode ser ferido
    },
    // Só o dono sente o azar juntando em quem o persegue
    calamidade(w, c, eu) {
      const l = quem(w, c.dono), o = l?.s?.fora > .3 ? l.s : l || c; for (const id in c.alvos) { const t = c.alvos[id], v = quem(w, id); if (!v || v.morto || t.azar < .08) continue; const k = t.azar / 3, d = Math.hypot(v.x - olho.x, v.y - olho.y, v.z - olho.z), r = limitar(d * .05, .32, 1.7);
        placas.por(PL.azar, v.x, v.y + .62 + r, v.z, r, { cor: k > .66 ? '#ff5a2a' : '#f0b83a', a: .95, q: k, livre: 1 }); if (d > 60) continue;
        const N = 12, pts = [], q = U.uTp.value; for (let i = 0; i <= N; i++) { const u = i / N, s = Math.sin(u * Math.PI); pts.push(o.x + (v.x - o.x) * u + Math.sin(u * 9 + q * 1.3) * .22 * s, o.y + (v.y - o.y) * u + (Math.sin(u * 7 - q) * .15 - .35) * s, o.z + (v.z - o.z) * u + Math.cos(u * 8 + q) * .22 * s); } fitas.por(pts, .010 + .022 * k, k > .66 ? '#ff7a3a' : '#e0b04a', { estilo: 1, livre: 1, a: .35 + .5 * k }); }
      for (const b of w.corpos) if (b.maldito?.dono === c.dono && b.maldito.ate > w.t) placas.por(PL.anel, b.x, b.y, b.z, (b.rb || b.r) * 1.15 + .12, { cor: '#e0a83a', a: .8, q: .3, semente: h1(+String(b.id).slice(1)), livre: 1 });
    },
    // A calamidade em área: uma corrente escura e dourada que anda atrás de alguém, vista só por ele
    fluxo(w, c, eu) {
      const a = limitar(Math.min((9 - c.vida) * 2, c.vida), 0, 1), tm = U.uTp.value; const y0 = dia.chaoDe(w, c.x, c.y + 1, c.z) + .08; placas.por(PL.anel, c.x, y0, c.z, c.r, { cor: '#c4922c', n: CIMA, a: .7 * a, q: -.1, livre: 1 });
      for (let i = 0; i < 9; i++) { const pts = [], R = c.r * (.25 + .75 * h1(i * 4.7)), g0 = h1(i * 2.3) * TAU + tm * (1.5 - R / c.r); for (let k = 0; k <= 14; k++) { const g = g0 + k / 14 * 2.1, q = R * (1 - .10 * Math.sin(k * .6 + tm * 2 + i)); pts.push(c.x + Math.cos(g) * q, y0 + .25 + .55 * h1(i) + .18 * Math.sin(k * .7 + tm * 3), c.z + Math.sin(g) * q); } fitas.por(pts, u => .10 * Math.sin(u * Math.PI), i % 3 ? '#4a3414' : '#e0a83a', { estilo: i % 3 ? 3 : 1, soma: i % 3 ? 0 : 1, livre: 1, a: a * .75 }); }
    },
    // O doutor de costas, visto por uma pessoa só. Nunca se vira
    projecao(w, c) { const a = limitar(Math.min((6 - c.vida) * 3, c.vida * 2), 0, 1); if (a < .05) return; coisas.mais('doutor', c.x, c.y + .02 + Math.abs(Math.sin(w.t * 3.2)) * .03, c.z, coisas.girado(c.giro || 0, Math.sin(w.t * 3.2) * .05), a); },
  };
  function duplicatas(w, eu, dt, ve) { // o par se chama: fios de papel esticando entre as duas
    for (const c of [...w.lutadores, ...w.corpos]) { if (c.origem === undefined || c.entreMundos || c.morto) continue; if (ve(c) !== true) continue; const L = c.tipo === 'lutador' ? w.lutadores : w.corpos, o = L.find(q => q !== c && !q.morto && (q.identidade || q.id) === c.identidade && (q.origem || 0) !== c.origem); if (!o) continue;
      const x = o.x - c.x, y = o.y - c.y, z = o.z - c.z, n = Math.hypot(x, y, z); if (n > 14 || n < .05) continue; const k = lisa(14, 1.2, n), tm = U.uTp.value;
      for (let i = 0; i < 6; i++) { const f = tm * (.6 + 1.6 * k) + i * .37, u = f % 1, lado = i & 1, p = lado ? 1 - u * .5 : u * .5, s = h1(Math.floor(f) + i * 9), g = s * TAU, R = .42 * (1 - Math.abs(u - .3)), ax = plano(x / n, y / n, z / n), px = c.x + x * p + (ax[0] * Math.cos(g) + ax[3] * Math.sin(g)) * R, py = c.y + y * p + (ax[1] * Math.cos(g) + ax[4] * Math.sin(g)) * R, pz = c.z + z * p + (ax[2] * Math.cos(g) + ax[5] * Math.sin(g)) * R, e = (lado ? -1 : 1) * Math.min(.9, n * .2) / n; fitas.por([px, py, pz, px + x * e, py + y * e, pz + z * e], v => .028 * Math.sin(v * Math.PI), PANO[i], { estilo: 0, a: k * Math.sin(u * Math.PI) }); }
      if (n < 2.2) for (const q of [c, o]) placas.por(PL.halo, q.x, q.y, q.z, (q.rb || q.r) * 1.7, { cor: '#ffffff', a: .5 * lisa(2.2, .8, n) }); if (n < 1.6 && acaso() < dt * 40) cubos(c, o, 1, [cor(c)]), cubos(o, c, 1, [cor(o)]); }
  }
  const FATO = {
    // de volta de outro mundo: é a entrada mais famosa dele, e a única vez em que ele fala
    grito(w, e) { if (!e.deStand && quem(w, e.quem)?.stand?.id === 'd4c') letras.escrever(e.txt, e.x, e.y + 2.1, e.z, { tam: .46, cor: '#8fe0ff', vida: 1.3, treme: .5, sobe: .25 }); },
    bandeira(w, e) { solto.push({ t: 0, dura: .45, tipo: 'pano', e, fecha: 1 }); },
    atravessou(w, e, eu) { solto.push({ t: 0, dura: .5, tipo: 'pano', e, fecha: e.entra ? 1 : 0 }); if (!e.entra || eu?.id !== e.quem) dia.poeira(e.x, e.y - .3, e.z, 3, 2, .5, ['#ffffff', '#b9c4e6'], .7, .7); },
    trouxe(w, e) { solto.push({ t: 0, dura: .6, tipo: 'fresta', e }); }, voltou(w, e) { solto.push({ t: 0, dura: .4, tipo: 'fresta', e, sai: 1 }); cubos(e, e, 8, ['#f7f3ea', '#d8203c', '#2c49b8']); },
    desfazendo(w, e) { const a = quem(w, e.a), b = quem(w, e.b); cubos(e, { x: e.px, y: e.py, z: e.pz }, 7, [cor(a), '#e8d8c4']); cubos({ x: e.px, y: e.py, z: e.pz }, e, 7, [cor(b), '#e8d8c4']); },
    aniquilou(w, e) { cubos(e, { x: e.x, y: e.y + .6, z: e.z }, 44, ['#f7f3ea', '#e8b9a0', '#d8203c', '#2c49b8', '#8f7a6a']); solto.push({ t: 0, dura: .5, tipo: 'nada', e }); },
    desviou(w, e, eu) { const d = { x: e.px - e.x, y: e.py - e.y, z: e.pz - e.z }, n = Math.hypot(d.x, d.y, d.z) || 1, k = limitar(Math.cbrt(e.E / 1500), .9, 2.2); solto.push({ t: 0, dura: .4, tipo: 'vao', e, k, d: [d.x / n, d.y / n, d.z / n], sai: 0 }); solto.push({ t: 0, dura: .5, tipo: 'vao', e: { x: e.px, y: e.py + .2, z: e.pz }, k: k * 1.3, d: [-d.x / n, -d.y / n, -d.z / n], sai: 1 }); },
    trocouCorpo(w, e) { solto.push({ t: 0, dura: .7, tipo: 'troca', e }); solto.push({ t: 0, dura: .5, tipo: 'pano', e: { x: e.px, y: e.py, z: e.pz, nx: 0, ny: 1, nz: 0 }, fecha: 0 }); },
    loveTrain(w, e, eu) { solto.push({ t: 0, dura: e.ligado ? .9 : .5, tipo: 'trem', e, liga: e.ligado }); if (e.ligado && eu && Math.hypot(eu.x - e.x, eu.z - e.z) < 30) esp.claro(.35, [1, .95, .8]); },
    // o acidente é seco e sem culpado: um baque, lascas, nada de luz
    acidente(w, e) { const k = limitar(Math.cbrt(e.E / 1200), .5, 2); part.por(P.fios, e.x, e.y, e.z, { vida: .16, tam: .5 * k, fim: 1.1 * k, cor: '#f4ead6' }); for (let i = 0; i < 3 + 3 * k; i++) frag.por(e.x, e.y, e.z, ao(-3, 3), ao(1, 3.5), ao(-3, 3), ao(.04, .10), ao(.8, 1.6), dia.chaoDe(w, e.x, e.y, e.z), i & 1 ? '#8d8480' : '#c9beb2'); },
    calamidade(w, e) { solto.push({ t: 0, dura: .45, tipo: 'azar', e, k: limitar(Math.cbrt(e.E / 1200), .6, 1.8) }); }, tropecou(w, e) { dia.poeira(e.x, e.y + .08, e.z, 4, 2.2, .5, undefined, .75, .7); },
    aparou(w, e) { solto.push({ t: 0, dura: .28, tipo: 'bengala', e }); dia.faiscas(e.x, e.y + .1, e.z, 9, 6, '#ffdf9a', .35, [e.dx * 4, 0, e.dz * 4]); },
    refletiu(w, e) { for (const [q, sai] of [[e, 0], [{ x: e.px, y: e.py, z: e.pz }, 1]]) solto.push({ t: 0, dura: .45, tipo: 'espelho', e: q, sai }); }, projetou(w, e) { solto.push({ t: 0, dura: .4, tipo: 'azar', e, k: .7 }); }, fluxo(w, e) { solto.push({ t: 0, dura: .8, tipo: 'lei', e }); }, tocou(w, e) { solto.push({ t: 0, dura: .4, tipo: 'azar', e, k: .6 }); },
  };
  const DES = {
    // listras da bandeira sugadas para dentro da superfície (ou jorrando dela)
    pano(s, u, v) { const e = s.e, A = plano(e.nx || 0, e.ny ?? 1, e.nz || 0), q = s.fecha ? 1 - u : u, w = Math.sin(Math.min(1, v * 1.4) * Math.PI / 2); for (let i = 0; i < 12; i++) { const g = i / 12 * TAU + q * 1.8, R0 = .15 + 1.25 * q, pts = []; for (let k = 0; k <= 6; k++) { const m = k / 6, r = R0 * (1 - m * .75), a = g + m * 1.1, h = -.42 + .75 * m * q; pts.push(e.x + (A[0] * Math.cos(a) + A[3] * Math.sin(a)) * r + (e.nx || 0) * h, e.y + (A[1] * Math.cos(a) + A[4] * Math.sin(a)) * r + (e.ny ?? 1) * h, e.z + (A[2] * Math.cos(a) + A[5] * Math.sin(a)) * r + (e.nz || 0) * h); } fitas.por(pts, m => .11 * (1 - m * .7) * w, PANO[i % 6], { estilo: 2, soma: 0, a: w }); } if (u < .4) placas.por(PL.clarao, e.x, e.y, e.z, .9 * (1 - u * 2.5), { cor: '#e6efff' }); },
    // uma linha em pé que se abre: do outro lado, alguém sai
    fresta(s, u, v, cam) { const e = s.e, A = s.sai ? v : Math.sin(Math.min(1, u * 1.6) * Math.PI), L = .55 * A, H = .95, dx = e.x - cam.x, dz = e.z - cam.z, n = Math.hypot(dx, dz) || 1, lx = dz / n, lz = -dx / n; for (const k of [-1, 1]) for (let j = 0; j < 3; j++) { const pts = []; for (let i = 0; i <= 8; i++) { const m = i / 8 * 2 - 1, o = k * (L + j * .09 * A) * (1 - m * m); pts.push(e.x + lx * o, e.y + .2 + m * H, e.z + lz * o); } fitas.por(pts, .034 * (.4 + A), ['#f7f3ea', '#d8203c', '#2c49b8'][j], { estilo: 0, soma: 0, a: Math.min(1, A * 2) }); } placas.por(PL.halo, e.x, e.y + .2, e.z, .9 * A, { cor: '#dfe9ff', a: .55 * A }); },
    nada(s, u, v) { claro(s.e, 2.4 * v, '#ffffff'); pod.lente(s.e, .5 + 5 * u, .06 * v, 1); placas.por(PL.anel, s.e.x, s.e.y, s.e.z, .4 + 4 * Math.sqrt(u), { cor: '#dfe9ff', a: v, q: .5 }); },
    // o golpe entra pela fresta de luz e sai pela outra
    vao(s, u, v) { const e = s.e, d = s.d; if (u < .5) claro(e, .8 * s.k * (1 - u * 2), '#fff6d8'); for (let i = 0; i < 2; i++) placas.por(PL.anel, e.x, e.y, e.z, s.k * (.3 + (s.sai ? 1.1 * Math.sqrt(u) : 1.1 * v)) * (1 - i * .35), { cor: i ? '#ffc6e2' : OURO, n: d, a: v, q: .4, semente: i }); const L = 5 * s.k; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, r = .25 * s.k, x = Math.sin(a) * r, y = Math.cos(a) * r, q0 = s.sai ? L * v : L * u, q1 = q0 * .35; fitas.por([e.x + d[0] * q1 + d[2] * x, e.y + d[1] * q1 + y, e.z + d[2] * q1 - d[0] * x, e.x + d[0] * q0 + d[2] * x * .4, e.y + d[1] * q0 + y * .4, e.z + d[2] * q0 - d[0] * x * .4], m => .06 * Math.sin((.1 + m * .9) * Math.PI), '#fff3c9', { estilo: 1, a: v }); } esp.luz(e, 6, '#ffe3a0', 2.4 * v * v); },
    troca(s, u, v) { const e = s.e, pts = [], q = lisa(0, .7, u); for (let i = 0; i <= 14; i++) { const m = q * i / 14, a = m * 9; pts.push(e.x + (e.px - e.x) * m + Math.cos(a) * .3, e.y + (e.py - e.y) * m + Math.sin(m * Math.PI) * 1.6 + Math.sin(a) * .3, e.z + (e.pz - e.z) * m); } PANO.slice(0, 3).forEach((c, i) => fitas.por(pts.map((p, k) => k % 3 === 1 ? p + (i - 1) * .10 : p), m => .055 * m, c, { estilo: 0, soma: 0, a: v })); if (u > .6) claro({ x: e.px, y: e.py, z: e.pz }, 1.6 * v, '#e6efff'); },
    trem(s, u, v) { const e = s.e, q = Math.sqrt(u); placas.por(PL.anel, e.x, e.y - .4, e.z, 1 + (s.liga ? 24 * q : 6 * v), { cor: OURO, n: CIMA, a: v, q: .3 }); if (s.liga) { pod.lente(e, 1 + 14 * q, .05 * v, 1); if (u < .5) claro(e, 3.4 * (1 - u * 2), '#fff3c9'); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + .2, R = 1.2 + 1.5 * q, H = 14 * Math.min(1, u * 3); fitas.por([e.x + Math.cos(a) * R, e.y - .5, e.z + Math.sin(a) * R, e.x + Math.cos(a) * R * 1.3, e.y + H * .5, e.z + Math.sin(a) * R * 1.3, e.x + Math.cos(a) * R * 1.8, e.y + H, e.z + Math.sin(a) * R * 1.8], m => .10 * v * (1 - m), i % 3 ? '#fff3c9' : '#ffc6e2', { estilo: 1, a: v }); } } esp.luz(e, 16, '#ffe3a0', 3 * v); },
    azar(s, u, v) { const e = s.e; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + h1(i) * .5, d = [Math.cos(a), Math.sin(a * 2) * .5, Math.sin(a)], R = s.k * (.25 + .7 * Math.sqrt(u)), L = s.k * .5 * v; fitas.por([e.x + d[0] * R, e.y + d[1] * R, e.z + d[2] * R, e.x + d[0] * (R + L), e.y + d[1] * (R + L), e.z + d[2] * (R + L)], m => .05 * (1 - m), i & 1 ? '#f0b83a' : '#2a1a08', { estilo: 0, soma: 0, livre: 1, a: v }); } },
    // o arco da bengala
    bengala(s, u, v) { const e = s.e, q = Math.min(1, u * 2.2), pts = [], g = Math.atan2(e.dz, e.dx); for (let i = 0; i <= 14; i++) { const a = g - 1.5 + 3 * q * i / 14; pts.push(e.x - e.dx * .5 + Math.cos(a) * .95, e.y + .35 - .5 * i / 14, e.z - e.dz * .5 + Math.sin(a) * .95); } fitas.por(pts, m => .14 * m * v, '#f6e6bd', { estilo: 1, a: v }); fitas.por(pts, m => .035 * m, '#2a2230', { estilo: 0, soma: 0, a: v }); claro(e, .9 * v, '#fff0c8'); },
    // lascas de espelho em volta de quem entra ou sai do reflexo
    espelho(s, u, v) { const e = s.e; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = h1(i * 5), R = (s.sai ? .3 + 1.1 * u : .3 + 1.1 * v) * (.7 + .5 * h), x = e.x + Math.cos(a) * R, y = e.y + (h - .3) * 1.1, z = e.z + Math.sin(a) * R, L = .16 + .22 * h; fitas.por([x - Math.sin(a) * L * .4, y - L, z + Math.cos(a) * L * .4, x, y, z, x + Math.sin(a) * L * .4, y + L, z - Math.cos(a) * L * .4], m => .10 * Math.sin(m * Math.PI), i & 1 ? '#e9f7ff' : '#8fb8d8', { estilo: 0, soma: .5, a: v * .9 }); } if (u < .4) claro(e, 1.3 * (1 - u * 2.5), '#e9f7ff'); },
    lei(s, u, v) { const e = s.e; for (let i = 0; i < 3; i++) placas.por(PL.anel, e.x, e.y - .35 + i * .1, e.z, .5 + (8.5 - i) * Math.sqrt(u), { cor: i ? '#5a3c10' : '#f0b83a', n: CIMA, a: v, q: .3, semente: i, livre: 1 }); },
  };
  return {
    limpar(tudo) { solto.length = 0; if (tudo) fora = pres = 0; },
    passo(w, { eu, camera }, dt, lista, ve) {
      const cam = olho = camera.position; for (const e of lista) if (FATO[e.t] && e.x !== undefined) FATO[e.t](w, e, eu);
      for (const c of w.campos) { const f = CAMPO[c.tipo]; if (f && ve(c) === true) f(w, c, eu, dt); } duplicatas(w, eu, dt, ve);
      for (let i = solto.length - 1; i >= 0; i--) { const s = solto[i], u = s.t / s.dura; if (u >= 1) { solto.splice(i, 1); continue; } s.t += dt * Math.max(.0001, Math.min(1, pod.ritmo ?? 1)); DES[s.tipo](s, u, 1 - u, cam); }
      // No outro mundo a mesma rua, sem ninguém: cores trocadas e a borda feita de pano
      const la = typeof eu?.camada === 'string' && eu.camada.startsWith('mundo:'); fora += ((la ? 1 : 0) - fora) * Math.min(1, dt * 9); U.uCamada.value = fora < .01 ? 0 : fora;
      // Quem carrega azar sente que algo está errado: a beira da vista escurece em respirações lentas. Nada diz de quem vem
      let az = 0; if (eu && !eu.morto) for (const c of w.campos) if (c.tipo === 'calamidade' && c.alvos[eu.id]) az = Math.max(az, c.alvos[eu.id].azar); pres += (lisa(.35, 2.4, az) - pres) * Math.min(1, dt * 1.6); if (pres > .02 && V.uBorda.value.w < .3) { const res = U.uCalmo.value ? .5 : .5 + .5 * Math.sin(U.uT.value * 1.7); V.uBorda.value.set(.075, .040, .014, pres * (.80 + .18 * res)); }
      if (fora > .05) { V.uBorda.value.set(.55, .68, 1, .30 * fora); if (!U.uCalmo.value) V.uAber.value += .0016 * fora; }
    },
  };
}
