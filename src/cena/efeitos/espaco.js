// Poderes do espaço e do giro: Gojo e Tusk. Tudo sai dos campos, tiros, preparos e feridas que existem no mundo agora.
import { rumo } from '../../stands/comum.js';
import { U, NLUZ } from './glsl.js';
import { V } from './pos.js';
import { P, ao, acaso, rgb } from './particulas.js';
import { PL, ESF } from './energia.js';
const limitar = (v, a, b) => v < a ? a : v > b ? b : v, lisa = (a, b, v) => { v = limitar((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, TAU = Math.PI * 2, PHI = 1.618034;
const h1 = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export function criarEspaco({ part, frag, letras, fitas, esferas, placas, dia, pod }) {
  const luzes = [], tinge = { f: 0, alvo: 0, x: 0, y: 0, z: 0, c: [0, 0, 0] }, rastros = new Map(), solto = []; let abre = null, fecha = 0, flash = null, ultimoFlash = -9, branco = 0, brancoC = [1, 1, 1], cheia = 0;
  let camPos = { x: 0, y: 0, z: 0 };
  const luz = (p, alcance, cor, k = 1) => luzes.push([p.x, p.y, p.z, alcance, rgb(cor), k]);
  let escuro = 0, escuroA = 0; const vala = []; const tomar = (p, f, cor, e = 0) => { escuroA = Math.max(escuroA, e); if (f > tinge.alvo) { tinge.alvo = f; tinge.x = p.x; tinge.y = p.y; tinge.z = p.z; tinge.c = rgb(cor); } };
  // Dois eixos perpendiculares a uma direção
  function eixos(x, y, z) { let ax = z, ay = 0, az = -x, l = Math.hypot(ax, az); if (l < .05) { ax = 1; az = 0; l = 1; } ax /= l; az /= l; return [ax, ay, az, y * az - z * ay, z * ax - x * az, x * ay - y * ax]; }
  function raioTorto(p, d, L, semente, cor, larg, a = 1, estilo = 1) { // descarga elétrica: refaz o caminho poucas vezes por segundo
    const n = 9, s = semente + Math.floor(U.uT.value * (U.uCalmo.value ? 3 : 13)) * 17.3, pts = [], e = eixos(...d); let u = 0, v = 0;
    for (let i = 0; i <= n; i++) { const q = i / n * L; if (i) { u += (h1(s + i) - .5) * L * .24; v += (h1(s + i + 40) - .5) * L * .24; } pts.push(p.x + d[0] * q + e[0] * u + e[3] * v, p.y + d[1] * q + e[4] * v, p.z + d[2] * q + e[2] * u + e[5] * v); }
    fitas.por(pts, k => larg * (1 - k * .85), cor, { estilo, soma: estilo === 4 ? 0 : 1, livre: 1, a });
  }
  // Coisa em queda livre para o centro: r = R(1−u)^(2/3), girando cada vez mais depressa. `sai` = o mesmo caminho ao contrário.
  function quedas(c, n, R0, cor, larg, sai = false) {
    for (let i = 0; i < n; i++) {
      const f = U.uTp.value * (sai ? 1.9 : 1.25) + i * .618, u = f % 1, s = Math.floor(f) * 3.1 + i * 7.7, R = R0 * (.5 + .5 * h1(s)), inc = (h1(s + 1) - .5) * 2.2, a0 = h1(s + 2) * TAU, pts = [];
      for (let k = 0; k <= 6; k++) { const q = limitar(u - k * .035, 0, .985), w = sai ? q : 1 - q, r = R * Math.pow(w, .667), a = a0 - Math.log(w + .05) * 1.5, x = Math.cos(a) * r, y = Math.sin(a) * r; pts.push(c.x + x, c.y + y * Math.sin(inc), c.z + y * Math.cos(inc)); }
      fitas.por(pts, k => larg * (1 - k), cor, { estilo: 1, a: Math.sin(Math.min(1, u * 1.1) * Math.PI) * .9 });
    }
  }
  let visto = {};
  const CAMPO = {
    // Só o Gojo vê. As linhas ficam onde o caminho dobra de comprimento: cada uma na metade do que faltava, e nunca encostam.
    infinito(w, c, eu, dt) { for (const id in visto) if (!(id in c.presos)) delete visto[id];
      for (const id in c.presos) {
        const p = c.presos[id], x = p.x - c.x, y = p.y - c.y, z = p.z - c.z, d = Math.hypot(x, y, z) || 1, n = [x / d, y / d, z / d], s = Math.max(.02, d - c.r), novo = limitar((w.t - p.t) * 12, 0, 1);
        for (let k = 0; k < 6; k++) { const q = c.r + c.D * Math.pow(.62, k + 1) * .95, a = Math.exp(-Math.abs(q - d) * 2.4) * (1 - novo); placas.por(PL.anel, c.x + n[0] * q, c.y + n[1] * q, c.z + n[2] * q, .16 + (q - c.r) * .34, { cor: '#8fd4ff', a: .85 * a, n, q: .15, semente: k, livre: 1 }); }
        placas.por(PL.halo, p.x, p.y, p.z, .5, { cor: '#6fb8ff', a: .4 * (1 - novo), livre: 1 }); if (!(id in visto)) visto[id] = U.uT.value; const ha = U.uT.value - visto[id]; if (ha >= 0 && ha < .14) pod.lente(p, .34, .5 * (1 - ha / .14), 2);
      }
    },
    azul(w, c, eu, dt) {
      const k = Math.sqrt(c.GM / 150), vivo = limitar(c.trab / Math.max(1, c.total), 0, 1), r = c.r * (.72 + .28 * vivo); placas.por(PL.azul, c.x, c.y, c.z, r / .30, { a: 1, semente: .3, livre: 1 }); quedas(c, 16, 2.6 + 1.5 * k, '#3f7dff', .028 + .01 * k);
      luz(c, 9 + 4 * k, '#2050ff', 2.6 * k); tomar(c, .42 + .12 * k, '#4a78ff'); pod.lente(c, r * 3.6, .26 * Math.min(1.5, k), 0);
      if (acaso() < dt * 18 * pod.ritmo) { const a = acaso() * TAU, R = ao(1.5, 4), h = Math.max(c.y + ao(-1, .8), dia.chaoDe(w, c.x, c.y, c.z) + .1), v = R / .55; part.por(P.fumaca, c.x + Math.cos(a) * R, h, c.z + Math.sin(a) * R, { v: [-Math.cos(a) * v, (c.y - h) * 1.8, -Math.sin(a) * v], vida: .5, tam: .3, fim: .08, cor: '#c9d6f2', cor2: '#7f8fc0', op: .7 }); }
    },
    vermelho(w, c, eu, dt) {
      placas.por(PL.vermelho, c.x, c.y, c.z, .95, { semente: .7, livre: 1 }); luz(c, 13, '#ff1528', 4); tomar(c, .34, '#ff6a5a'); pod.lente(c, .55, -.22, 0); const pts = []; for (let i = 0; i <= 8; i++) pts.push(c.x - c.dx * i * .34, c.y - c.dy * i * .34, c.z - c.dz * i * .34); fitas.por(pts, u => .17 * (1 - u), '#ff1a2e', { estilo: 1, livre: 1, a: .9 });
    },
    roxo(w, c, eu, dt) {
      esfRoxa(c, c.r, c.k); const v = Math.hypot(c.vx, c.vy, c.vz) || 1, o = c.o0 ??= null; let R = rastros.get(c.id); if (!R) rastros.set(c.id, R = { tipo: 'roxo', r: c.r, x: c.x, y: c.y, z: c.z, t: 0 }); R.bx = c.x; R.by = c.y; R.bz = c.z; R.vivo = true; if (!R.vala) { vala.unshift(R.vala = { x: c.x, y: c.y, z: c.z, r: c.r }); vala.length = Math.min(2, vala.length); } Object.assign(R.vala, { bx: c.x, by: c.y, bz: c.z, t: 0 }); tomar(c, .85, '#8a55ff', .93 * lisa(85, 30, Math.hypot(c.x - camPos.x, c.y - camPos.y, c.z - camPos.z)));
      const pts = []; const L = Math.min(9, Math.hypot(c.x - R.x, c.y - R.y, c.z - R.z)); if (L > .5) { for (let i = 0; i <= 10; i++) pts.push(c.x - c.vx / v * L * i / 10, c.y - c.vy / v * L * i / 10, c.z - c.vz / v * L * i / 10); fitas.por(pts, u => c.r * .62 * (1 - u), '#6a1cff', { estilo: 1, livre: 1, a: .75 }); }
    },
    vazio(w, c, eu, dt) {
      const casca = c.casca > 1.001 ? c.casca / 6e4 : c.casca, sem = c.camada !== undefined;
      if (eu && (sem ? eu.camada === c.camada : Math.hypot(eu.x - c.x, eu.y - c.y, eu.z - c.z) < c.r)) {
        U.uDominio.value.set(c.x, c.y, c.z, sem ? 1e4 : c.r + .05); U.uPiso.value = w.camadas?.[c.camada]?.chao ?? c.y - eu.r; const P = w.lutadores.filter(l => !l.morto && (l.camada || 0) === (eu.camada || 0)).sort((a, b) => Math.hypot(a.x - eu.x, a.z - eu.z) - Math.hypot(b.x - eu.x, b.z - eu.z)); for (let i = 0; i < 4; i++) { const l = P[i]; U.uPes.value[i].set(l?.x ?? 0, l?.z ?? 0, l ? l.r * limitar(1.3 - (l.y - l.r - U.uPiso.value) * .3, .2, 1) : 0, l ? limitar(Math.hypot(l.vx, l.vy, l.vz) / 5, 0, 1) : 0); }
        if (abre?.id !== c.id) { abre = { id: c.id, t: 0 }; const o = camPos, x = eu.x - o.x, z = eu.z - o.z, n = Math.hypot(x, z) || 1; U.uFuro.value.set(x / n + z / n * .42,   .27, z / n - x / n * .42); } abre.visto = true; return; }
      const idade = c.total - c.vida, u = Math.min(1, idade / .38), r = c.r * (1 - Math.pow(1 - u, 3)) * (1 + .05 * Math.sin(u * Math.PI)); esferas.por(ESF.dominio, c.x, c.y, c.z, r, '#000000', 1, { livre: 1, semente: limitar(1 - casca, 0, 1) }); pod.lente(c, r * 1.05, .07, 1); luz({ x: c.x, y: c.y + c.r * .6, z: c.z }, c.r * 2.2, '#3a62ff', .8);
    },
    buraco(w, c) { placas.por(PL.buraco, c.x + c.nx * .012, c.y + c.ny * .012, c.z + c.nz * .012, c.r * 2.6, { n: [c.nx, c.ny, c.nz], q: -U.uTp.value * 11, a: limitar(c.vida * 2, 0, 1) }); if (acaso() < .25) part.por(P.fumaca, c.x, c.y + .04, c.z, { v: [ao(-.7, .7), .5, ao(-.7, .7)], vida: .4, tam: .07, fim: .2, cor: '#e8dfd6', cor2: '#a99fa6', op: .6 }); },
    portal(w, c) { placas.por(PL.buraco, c.x + c.nx * .015, c.y + c.ny * .015, c.z + c.nz * .015, c.r * 1.5, { n: [c.nx, c.ny, c.nz], q: -U.uTp.value * 8, a: limitar(c.vida * 3, 0, 1) }); },
  };
  function esfRoxa(p, r, k = 1) {
    placas.por(PL.roxo, p.x, p.y, p.z, r / .6, { semente: .2, livre: 1 }); luz(p, 12 + r * 9, '#7a1cff', 2.6 * Math.min(1.6, k)); pod.lente(p, r * 1.5, -.28, 0);
    for (let i = 0; i < 5; i++) { const a = h1(i + Math.floor(U.uT.value * 6) * 3) * TAU, y = h1(i * 3 + Math.floor(U.uT.value * 6)) * 2 - 1, c = Math.sqrt(1 - y * y), d = [Math.cos(a) * c, y, Math.sin(a) * c]; raioTorto({ x: p.x + d[0] * r * .8, y: p.y + d[1] * r * .8, z: p.z + d[2] * r * .8 }, d, r * ao(.9, 1.5), i * 31, i & 1 ? '#c050ff' : '#ff7cff', .035 + r * .025, .95); }
  }
  // O que cada lutador está preparando ou sofrendo agora
  function corpos(w, eu, dt, ve) {
    for (const l of w.lutadores) {
      if (l.morto) continue; const st = l.stand, d = st?.d; if (l.giroInf) girando(l); for (const f of l.feridas || []) if (f.tipo === 'buraco') { const s = +String(f.id).slice(1) || 1, a = h1(s) * TAU, y = h1(s + 5) - .3, c = Math.sqrt(1 - y * y), n = [Math.cos(a) * c, y, Math.sin(a) * c], k = l.r * 1.03; placas.por(PL.buraco, l.x + n[0] * k, l.y + n[1] * k, l.z + n[2] * k, .17, { n, q: -U.uTp.value * 11 }); }
      if (!st || st.id !== 'gojo' && st.id !== 'tusk') continue; if (ve({ x: l.x, y: l.y, z: l.z, quem: l.id, deStand: true, camada: l.camada }) !== true) continue; const q = rumo(l), e = eixos(q.x, q.y, q.z);
      if (st.id === 'gojo') {
        const pr = st.preparo; if (pr?.botao === 'vermelho') { const u = 1 - pr.resta / pr.total, p = { x: l.x + q.x * .78, y: l.y + q.y * .78 + .12, z: l.z + q.z * .78 }; placas.por(PL.vermelho, p.x, p.y, p.z, .12 + .30 * u * u, { livre: 1 }); luz(p, 8, '#ff1528', 3.2 * u); tomar(p, .3 * u, '#ff6a5a'); quedas(p, 8, 1.2, '#ff3040', .016); pod.lente(p, .5, -.3 * u, 0); }
        if (pr?.botao === 'vazio') { const u = 1 - pr.resta / pr.total; tomar(l, .75 * lisa(0, .8, u), '#9db8ff'); placas.por(PL.clarao, l.x + q.x * .55, l.y + .32, l.z + q.z * .55, .25 + .5 * u, { cor: '#bfe6ff', a: .8 * u, livre: 1 }); luz(l, 7, '#9fd0ff', 1.8 * u); quedas({ x: l.x, y: l.y + .2, z: l.z }, 12, 5, '#cfe6ff', .02); }
        if (d.carga > 0) { // as duas forças vêm uma de cada mão e se encontram; depois disso o Roxo só cresce
          const t = d.carga, u = lisa(0, 1.05, t), sep = 1.25 * (1 - u * u), p = { x: l.x + q.x * 1.25, y: l.y + q.y * 1.25 + .28, z: l.z + q.z * 1.25 }; tomar(l, .55 * u + (t > 1.1 ? .3 : 0), t > 1.1 ? '#9a6cff' : '#8f8fff', .93 * lisa(.1, 1.1, t));
          if (t < 1.1) { const g = t * 5, cx = Math.cos(g) * sep, cy = Math.sin(g) * sep * .35, A = { x: p.x + e[0] * cx, y: p.y + cy, z: p.z + e[2] * cx }, B = { x: p.x - e[0] * cx, y: p.y - cy, z: p.z - e[2] * cx }; placas.por(PL.azul, A.x, A.y, A.z, .85, { livre: 1 }); placas.por(PL.vermelho, B.x, B.y, B.z, .92, { livre: 1 }); luz(A, 8, '#2050ff', 1.5); luz(B, 8, '#ff1528', 1.5); pod.lente(A, .6, .4, 0); pod.lente(B, .6, -.4, 0); if (u > .45) for (let i = 0; i < 4; i++) { const n = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z) || 1; raioTorto(A, [(B.x - A.x) / n, (B.y - A.y) / n, (B.z - A.z) / n], n, i * 19, i & 1 ? '#c86cff' : '#ff9cff', .03, u); } }
          else { const k = limitar(1 + (t - 1.1) / 1.5, 1, 2); esfRoxa(p, .30 + .32 * (k - 1) + .25 * lisa(1.1, 1.25, t), k); quedas(p, 10, 2.8, '#b060ff', .022); if (t < 1.2) { placas.por(PL.clarao, p.x, p.y, p.z, 1.6 * (1.2 - t) / .1 + .6, { cor: '#f4c8ff', livre: 1 }); } } }
        if (d.zona > 0 && acaso() < dt * 8) raioTorto(l, [ao(-.5, .5), .8, ao(-.5, .5)], .7, acaso() * 99, '#d01010', .02, .9, 4);
      } else {
        if (d.segura || d.espiral > 0) { // a espiral se fecha na ponta do dedo, de frente para quem mira
          const p = { x: l.x + q.x * .75 + e[0] * .42, y: l.y + .30, z: l.z + q.z * .75 + e[2] * .42 }, k = d.espiral; placas.por(PL.aurea, p.x, p.y, p.z, .30 + .62 * k, { cor: '#ffd84a', a: d.referencia ? 1 : .55, n: [-q.x, -q.y, -q.z], giro: U.uTp.value * -(2 + 9 * k), q: k, livre: 1 }); luz(p, 5, '#ffcf40', 1.8 * k); if (k > .98) placas.por(PL.clarao, p.x, p.y, p.z, .35, { cor: '#fff0a0', a: .8, livre: 1 }); }
        if (d.patins > 0 && l.chao) { const v = Math.hypot(l.vx, l.vz) || 1; for (const s of [-1, 1]) { const x = l.x + e[0] * .3 * s, z = l.z + e[2] * .3 * s, y = l.y - l.r + .08; placas.por(PL.unha, x, y, z, .20, { cor: '#bfe2ff', n: [l.vz / v, 0, -l.vx / v], q: U.uTp.value * 40 }); for (let i = 0; i < 2; i++) if (acaso() < dt * 60) part.por(P.faisca, x, y, z, { v: [-l.vx * .5 + ao(-1.5, 1.5), ao(.8, 3.6), -l.vz * .5 + ao(-1.5, 1.5)], vida: ao(.2, .5), tam: .028, peso: 9.8, freio: 1, cor: '#ffc65a' }); } }
        if (d.ato4 > 0 && l.s) { placas.por(PL.aurea, l.s.x, l.s.y, l.s.z, 1.35, { cor: '#ffcf3a', a: .5, giro: -U.uTp.value * 5, q: 1, livre: 1 }); luz(l.s, 7, '#ffc23a', 1.5); }
        if (eu && l.id === eu.id && d.carga > .15) { const v = Math.hypot(l.vx, l.vy, l.vz); if (v > 4) for (let i = 0; i < 5; i++) { const pts = [], a0 = i / 5 * TAU + U.uTp.value * 6 * d.carga; for (let k = 0; k <= 10; k++) { const s = k * .26, a = a0 - s * 3.2, R = l.r * 1.15 * Math.pow(PHI, -s * .25); pts.push(l.x - l.vx / v * s + e[0] * Math.cos(a) * R, l.y - l.vy / v * s + Math.sin(a) * R, l.z - l.vz / v * s + e[2] * Math.cos(a) * R); } fitas.por(pts, u => .03 * (1 - u), '#ffd24a', { estilo: 1, livre: 1, a: d.carga * .8 }); } }
      }
    }
  }
  function girando(l) { // rotação que não acaba: as fitas passam por ele e seguem o eixo do próprio giro
    const g = l.giroInf, e = eixos(g.ex, g.ey, g.ez), t = U.uTp.value * g.w * .35 * g.sentido; for (let i = 0; i < 7; i++) { const a0 = i / 7 * TAU + t, pts = []; for (let k = 0; k <= 14; k++) { const s = (k / 14 - .5) * 2, a = a0 + s * 2.6 * g.sentido, R = l.r * (.55 + .75 * Math.sqrt(1 - s * s * .8) + (i % 3) * .10); pts.push(l.x + g.ex * s * l.r * 1.7 + (e[0] * Math.cos(a) + e[3] * Math.sin(a)) * R, l.y + g.ey * s * l.r * 1.7 + (e[1] * Math.cos(a) + e[4] * Math.sin(a)) * R, l.z + g.ez * s * l.r * 1.7 + (e[2] * Math.cos(a) + e[5] * Math.sin(a)) * R); } fitas.por(pts, u => .055 * Math.sin(u * Math.PI), i & 1 ? '#a9ddf2' : i % 4 ? '#ff9ad6' : '#ffd95a', { estilo: 2, soma: 0, livre: 1, a: .95 }); }
    placas.por(PL.aurea, l.x, l.y, l.z, l.r * 2.3, { cor: '#ffd84a', a: .7, n: [g.ex, g.ey, g.ez], giro: -t, q: 1, livre: 1 });
  }
  // O tiro pode nascer e bater dentro do mesmo quadro: o rastro nasce do fato, não do corpo que já sumiu.
  const UN = { unha: 1, unhaAurea: 2, unhaInfinita: 4 };
  function nasceTiro(w, e, lista) { const u = UN[e.tipo]; if (!u) return; const fim = lista.find(q => q.tiro === e.id || (q.t === 'acertou' || q.t === 'cravou') && q.tipo === e.tipo && q.dono === e.dono) || { x: e.x + e.vx * .03, y: e.y + e.vy * .03, z: e.z + e.vz * .03 }, t = w.tiros.find(q => q.id === e.id); rastros.set(e.id, { tipo: u, k: t?.d?.k ?? 1, x: e.x, y: e.y, z: e.z, bx: fim.x, by: fim.y, bz: fim.z, t: 0, s: t?.sentido || 1, vivo: true }); }
  // Unhas: o disco, a hélice que a ponta dele desenha no ar, e o rastro que some logo depois que ela para
  function tiros(w, dt, ve) {
    for (const t of w.tiros) { const u = t.tipo === 'unha' ? 1 : t.tipo === 'unhaAurea' ? 2 : t.tipo === 'unhaInfinita' ? 4 : 0; if (!u || ve({ ...t, quem: t.dono, deStand: true }) !== true) continue; const v = Math.hypot(t.vx, t.vy, t.vz) || 1; let R = rastros.get(t.id); if (!R) rastros.set(t.id, R = { tipo: u, k: t.d?.k ?? 1, x: t.origem?.x ?? t.x, y: t.origem?.y ?? t.y, z: t.origem?.z ?? t.z, t: 0, s: t.sentido || 1 }); R.bx = t.x; R.by = t.y; R.bz = t.z; R.vivo = true; const n = u === 1 ? null : [t.vx / v, t.vy / v, t.vz / v]; placas.por(PL.unha, t.x, t.y, t.z, u === 4 ? .34 : .15, { cor: u === 1 ? '#b2d8f8' : u === 2 ? '#fee05a' : '#ff9ae0', n, q: U.uTp.value * 90, livre: 1 }); luz(t, u === 4 ? 9 : 4, u === 1 ? '#8fc8ff' : '#ffd24a', u === 4 ? 3 : 1); }
    for (const t of w.tiros) if (!UN[t.tipo] && t.tipo !== 'vermelho' && t.tipo !== 'acido' && t.tipo !== 'sangue' && t.tipo !== 'estilhaco' && ve({ ...t, quem: t.dono }) === true) { // qualquer outro projétil: um risco do tamanho do que ele anda num instante
      const v = Math.hypot(t.vx, t.vy, t.vz) || 1, L = limitar(v * .022 * (t.ritmo ?? 1), .16, 1.6), r = Math.max(.02, t.r * .8), pre = w.campos.some(c => c.tipo === 'infinito' && c.presos[t.id]), l = pre ? .20 : L; fitas.por([t.x + t.vx / v * .06, t.y + t.vy / v * .06, t.z + t.vz / v * .06, t.x - t.vx / v * l * .5, t.y - t.vy / v * l * .5, t.z - t.vz / v * l * .5, t.x - t.vx / v * l, t.y - t.vy / v * l, t.z - t.vz / v * l], u => r * (1.1 - u), u => [1, .78 - .3 * u, .30 - .2 * u, 1 - u * .8], { estilo: pre ? 2 : 1, soma: pre ? 0 : 1 }); }
    for (const [id, R] of rastros) {
      if (R.bx === undefined) { rastros.delete(id); continue; } const dura = R.tipo === 'roxo' ? .7 : R.tipo === 4 ? 1.1 : .32; if (!R.vivo && (R.t += dt * Math.min(1, pod.ritmo)) > dura) { rastros.delete(id); continue; } R.vivo = false;
      const x = R.bx - R.x, y = R.by - R.y, z = R.bz - R.z, L = Math.hypot(x, y, z); if (L < .2) continue; const d = [x / L, y / L, z / L], e = eixos(...d), some = 1 - R.t / dura;
      if (R.tipo === 'roxo') { const pts = []; for (let i = 0; i <= 16; i++) { const s = L * i / 16; pts.push(R.x + d[0] * s, R.y + d[1] * s, R.z + d[2] * s); } fitas.por(pts, R.r * .9 * some, '#5a14ff', { estilo: 1, a: .30 * some }); for (let i = 0; i < 3; i++) { const s = L * h1(i * 9 + Math.floor(U.uT.value * 9)); raioTorto({ x: R.x + d[0] * s, y: R.y + d[1] * s, z: R.z + d[2] * s }, [e[0] * (i - 1), .7, e[2] * (i - 1)], R.r * 1.2, i * 50, '#c050ff', .03, some); } continue; }
      if (R.tipo === 4) { // a fenda: preta, com borda violeta, torta sempre do mesmo jeito porque é um rasgo no lugar
        const pts = [], N = 26; for (let i = 0; i <= N; i++) { const s = L * i / N, a = (h1(i + R.x) - .5) * .20, b = (h1(i * 3 + R.z) - .5) * .20; pts.push(R.x + d[0] * s + e[0] * a, R.y + d[1] * s + b, R.z + d[2] * s + e[2] * a); } fitas.por(pts, u => (.05 + .15 * h1(Math.round(u * N) * 5 + R.y)) * some * Math.min(1, u * 8), '#9a3cff', { estilo: 4, soma: 0, livre: 1 }); fitas.por(pts, .55 * some, '#ffb52a', { estilo: 1, livre: 1, a: .35 * some }); }
      const longo = Math.min(L, R.tipo === 1 ? 7 : R.tipo === 2 ? 11 : 16), n = R.tipo === 1 ? 1 : R.tipo === 2 ? 2 : 3; for (let j = 0; j < n; j++) { const pts = [], N = 44; for (let i = 0; i <= N; i++) { const q = i / N, s = L - longo * q, a = s * (R.tipo === 1 ? 5 : 3.6) * R.s + j / n * TAU, r = (R.tipo === 1 ? .055 : R.tipo === 2 ? .07 + .20 * R.k * Math.pow(q, .8) : .16 + .42 * Math.pow(q, .7)); pts.push(R.x + d[0] * s + (e[0] * Math.cos(a) + e[3] * Math.sin(a)) * r, R.y + d[1] * s + (e[1] * Math.cos(a) + e[4] * Math.sin(a)) * r, R.z + d[2] * s + (e[2] * Math.cos(a) + e[5] * Math.sin(a)) * r); } fitas.por(pts, u => (R.tipo === 1 ? .062 : R.tipo === 2 ? .078 : .088) * (1 - u), R.tipo === 1 ? '#b2d8f8' : R.tipo === 2 ? '#ffd23a' : j === 1 ? '#ff8ae0' : '#ffcf3a', { estilo: 1, livre: 1, a: some }); }
    }
  }
  const FATO = {
    repulsao(w, e, eu) { const k = Math.cbrt((e.E || 6e4) / 6e4); solto.push({ t: 0, dura: .55, tipo: 'onda', e, k }); if (eu && Math.hypot(e.x - eu.x, e.y - eu.y, e.z - eu.z) < 22) { branco = .55; brancoC = [1, .82, .80]; }
      for (let i = 0; i < 22; i++) { const s = ao(.25, 1) * 30 * k, x = e.dx + ao(-.7, .7), y = e.dy + ao(-.5, .7), z = e.dz + ao(-.7, .7), n = Math.hypot(x, y, z) || 1; part.por(P.risco, e.x, e.y, e.z, { v: [x / n * s, y / n * s, z / n * s], vida: ao(.25, .5), tam: .07, fim: 1.5, freio: 3, cor: i & 1 ? '#ff2438' : '#ffd0c8' }); } dia.poeira(e.x + e.dx, e.y, e.z + e.dz, 6, 9 * k, .75, undefined, .7, .7); },
    roxoNasceu(w, e, eu) { letras.escrever('茈', e.x, e.y + 1.6, e.z, { tam: .8, cor: '#c27cff', vida: 1.1, real: true, treme: .8 }); if (eu && Math.hypot(e.x - eu.x, e.z - eu.z) < 30) { branco = .45; brancoC = [.92, .75, 1]; } },
    blackflash(w, e, eu) { flash = { t: 0, e, tela: eu && Math.hypot(e.x - eu.x, e.z - eu.z) < 16 && U.uT.value - ultimoFlash > .5 && !U.uCalmo.value }; ultimoFlash = U.uT.value; letras.escrever('黒閃', e.x, e.y + 1.5, e.z, { tam: .6, cor: '#e01020', vida: 1, real: true, treme: 1 }); },
    passoAzul(w, e) { solto.push({ t: 0, dura: .3, tipo: 'passo', e }); }, saiuBuraco(w, e) { dia.poeira(e.x, e.y, e.z, 4, 2.4, .5); }, cargaCheia() { cheia = 1; },
    giroInfinito(w, e, eu) { solto.push({ t: 0, dura: .6, tipo: 'giro', e }); letras.escrever('オラァッ', e.x, e.y + 1.4, e.z, { tam: .35, cor: '#ffd23a', vida: 1, real: true, treme: 1 }); },
    unha(w, e) { if (e.ato !== 4) return; solto.push({ t: 0, dura: .55, tipo: 'ouro', e }); },
    casca(w, e) { const g = limitar(Math.cbrt((e.E || 400) / 2000), .5, 2); placas.por(PL.clarao, e.x + (e.nx || 0) * .1, e.y + (e.ny || 0) * .1, e.z + (e.nz || 0) * .1, .8 * g, { cor: '#bfe0ff', livre: 1 }); for (let i = 0; i < 5 * g; i++) frag.por(e.x, e.y, e.z, (e.nx || 0) * 3 + ao(-2, 2), (e.ny || 0) * 3 + ao(0, 3), (e.nz || 0) * 3 + ao(-2, 2), ao(.10, .24), ao(.7, 1.4), dia.chaoDe(w, e.x, e.y, e.z), i & 1 ? '#0a0d20' : '#6fa4ff'); solto.push({ t: 0, dura: .35, tipo: 'batida', e }); },
    dominio(w, e, eu) { if (e.fase === 'abre') return; solto.push({ t: 0, dura: .5, tipo: 'quebraV', e }); const n = 110; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.4, c = Math.sqrt(1 - y * y), k = e.fase === 'quebra' ? ao(4, 9) : ao(1, 3.5); if (e.y + y * e.r < 0) continue; frag.por(e.x + Math.cos(a) * c * e.r, e.y + y * e.r, e.z + Math.sin(a) * c * e.r, Math.cos(a) * c * k, y * k + 1, Math.sin(a) * c * k, ao(.3, 1.15), ao(1, 2), dia.chaoDe(w, e.x, e.y, e.z), ['#05060d', '#14204e', '#3b2a78', '#7fb0ff'][i % 4]); } },
  };
  function soltos(w, dt) {
    for (let i = solto.length - 1; i >= 0; i--) { const s = solto[i], e = s.e, u = s.t / s.dura; s.t += dt * (s.tipo === 'ouro' || s.tipo === 'giro' ? 1 : Math.min(1, pod.ritmo)); if (u >= 1) { solto.splice(i, 1); continue; }
      if (s.tipo === 'onda') { const r = .4 + 13 * s.k * (1 - (1 - u) * (1 - u)); pod.lente(e, r, .06 * (1 - u), 1); esferas.por(ESF.casca, e.x, e.y, e.z, r, '#ff3a48', .8 * (1 - u), { livre: 1 }); if (s.t < .2) placas.por(PL.clarao, e.x, e.y, e.z, 3.4 * s.k * (1 - s.t / .2) + .4, { cor: '#ff5a5a', livre: 1 }); luz(e, 18, '#ff2030', 6 * (1 - u) * (1 - u)); for (const k of [.35, .7, 1]) { const q = r * k; placas.por(PL.anel, e.x + e.dx * q, e.y + e.dy * q, e.z + e.dz * q, q * .62, { cor: '#ff6a6a', n: [e.dx, e.dy, e.dz], a: .8 * (1 - u), q: .5 }); } }
      else if (s.tipo === 'passo') { const pts = []; for (let k = 0; k <= 8; k++) pts.push(e.x + e.dx * e.d * k / 8, e.y + e.dy * e.d * k / 8, e.z + e.dz * e.d * k / 8); for (const [y, l] of [[0, .32], [.22, .07], [-.24, .05]]) fitas.por(pts.map((v, j) => j % 3 === 1 ? v + y : v), v => l * v * (1 - u), '#3a78ff', { estilo: 1, livre: 1, a: 1 - u }); }
      else if (s.tipo === 'batida') placas.por(PL.anel, e.x, e.y, e.z, .3 + 2.6 * u, { cor: '#8fc0ff', n: [e.nx || 0, e.ny || 1, e.nz || 0], a: 1 - u, q: .5, livre: 1 });
      else if (s.tipo === 'quebraV') { esferas.por(ESF.casca, e.x, e.y, e.z, e.r * (1 + u * .5), '#8fb8ff', .9 * (1 - u), { livre: 1 }); pod.lente(e, e.r * (1 + u), .05 * (1 - u), 1); if (u < .4) placas.por(PL.clarao, e.x, e.y, e.z, e.r * .8 * (1 - u / .4), { cor: '#cfe2ff', a: .7, livre: 1 }); }
      else if (s.tipo === 'ouro') { tomar(e, .8 * (1 - u), '#ffc020'); placas.por(PL.aurea, e.x + e.dx * .8, e.y + e.dy * .8, e.z + e.dz * .8, 1 + 2.4 * u, { cor: '#ffd23a', a: 1 - u, n: [e.dx, e.dy, e.dz], giro: -U.uT.value * 9, q: 1, livre: 1 }); }
      else { tomar(e, .75 * (1 - u), '#ffc020'); pod.lente(e, .5 + u * 5, .05 * (1 - u), 1); placas.por(PL.clarao, e.x, e.y, e.z, 2.2 * (1 - u) + .3, { cor: '#ffb0ea', a: 1 - u, livre: 1 }); }
    }
    if (flash) { const u = flash.t / .42, e = flash.e; if (flash.tela && flash.t < .075) V.uInverte.value = 1; if (u >= 1) flash = null; else { for (let i = 0; i < 9; i++) { const a = h1(i * 7) * TAU, y = (h1(i * 5 + 1) - .45) * 1.5, d = [Math.cos(a) + e.dx * .8, y, Math.sin(a) + e.dz * .8], n = Math.hypot(...d); raioTorto(e, d.map(v => v / n), (1.1 + 1.7 * h1(i)) * Math.min(1, .4 + u * 4), i * 23, '#e00c10', .10 * (1 - u) + .012, 1, 4); } luz(e, 9, '#ff1010', 4 * (1 - u)); placas.por(PL.clarao, e.x, e.y, e.z, .9 * (1 - u), { cor: '#ff2a20', livre: 1 }); flash.t += dt; } }
  }
  return {
    luz, tomar, raioTorto, quedas, limpar() { rastros.clear(); solto.length = vala.length = 0; abre = flash = null; ultimoFlash = -9; fecha = branco = cheia = escuro = tinge.f = 0; U.uDominio.value.w = U.uTinge.value.w = U.uEscuro.value = U.uEstica.value = U.uAbre.value = V.uInverte.value = 0; V.uClarao.value.w = 0; for (const v of U.uValaA.value) v.w = 0; }, claro(k, c) { if (k > branco) { branco = k; brancoC = c; } },
    passo(w, { eu, camera }, dt, lista, ve, extra) { // extra: outros poderes que também acendem luzes e tingem o ar
      camPos = camera.position; luzes.length = 0; tinge.alvo = 0; escuroA = 0; U.uDominio.value.w = 0; V.uInverte.value = 0; if (abre) abre.visto = false; branco = Math.max(0, branco - dt * 5.5); cheia = Math.max(0, cheia - dt * 1.6);
      for (const e of lista) if (e.t === 'tiro') nasceTiro(w, e, lista); else if (FATO[e.t] && e.x !== undefined) FATO[e.t](w, e, eu);
      for (const c of w.campos) { const f = CAMPO[c.tipo]; if (f && (c.tipo === 'vazio' || ve(c) === true)) f(w, c, eu, dt); }
      corpos(w, eu, dt, ve); tiros(w, dt, ve); soltos(w, dt); extra?.();
      // entrar: o mundo estica para longe até sumir. Sair: ele volta correndo pelo mesmo caminho
      if (abre) { if (abre.visto) { U.uAbre.value = abre.t; const u = Math.min(1, abre.t / .85); U.uEstica.value = u < 1 ? (U.uCalmo.value ? 3 : 45) * u * u * u + .001 : 0; abre.t += dt; } else { abre = null; fecha = .45; branco = .35; brancoC = [.8, .9, 1]; U.uEstica.value = 0; } }
      if (!abre) { if (fecha > 0) { fecha = Math.max(0, fecha - dt); U.uEstica.value = (U.uCalmo.value ? 3 : 45) * Math.pow(fecha / .45, 3); } else U.uEstica.value = 0; }
      if (eu?.inundado !== undefined && w.t - eu.inundado < .1) { V.uAber.value += .0035; V.uBorda.value.set(.8, .9, 1, .22); } // quem recebe tudo de uma vez não enxerga direito
      if (cheia > 0 && eu) placas.por(PL.aurea, eu.x, eu.y, eu.z, 1.6 - cheia * .5, { cor: '#ffd84a', a: cheia, giro: -U.uT.value * 6, q: 1, livre: 1 });
      V.uClarao.value.set(brancoC[0], brancoC[1], brancoC[2], U.uCalmo.value ? branco * .25 : branco);
      tinge.f += (tinge.alvo - tinge.f) * Math.min(1, dt * (tinge.alvo > tinge.f ? 14 : 5)); escuro += (escuroA - escuro) * Math.min(1, dt * (escuroA > escuro ? 10 : 6)); U.uEscuro.value = escuro < .004 ? 0 : escuro; for (let i = 0; i < 2; i++) { const v = vala[i]; if (v) v.t += dt * Math.min(1, pod.ritmo); U.uValaA.value[i].set(v?.x ?? 0, v?.y ?? 0, v?.z ?? 0, v?.r ?? 0); U.uValaB.value[i].set(v?.bx ?? 0, v?.by ?? 0, v?.bz ?? 0, v ? limitar(1 - v.t / 5, 0, 1) ** 1.5 : 0); } U.uTinge.value.set(tinge.x, tinge.y, tinge.z, tinge.f); U.uTingeC.value.set(tinge.c[0] * .75 + .10, tinge.c[1] * .75 + .10, tinge.c[2] * .75 + .10);
      const o = camera.position; luzes.sort((a, b) => b[5] * b[3] / (1 + Math.hypot(b[0] - o.x, b[1] - o.y, b[2] - o.z)) - a[5] * a[3] / (1 + Math.hypot(a[0] - o.x, a[1] - o.y, a[2] - o.z)));
      for (let i = 0; i < NLUZ; i++) { const l = luzes[i], p = U.uLuzP.value[i], c = U.uLuzC.value[i]; if (!l) { p.w = 0; continue; } p.set(l[0], l[1], l[2], l[3]); c.set(l[4][0] * l[5], l[4][1] * l[5], l[4][2] * l[5]); }
    },
  };
}
