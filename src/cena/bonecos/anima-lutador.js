// Movimento da bolinha. Nada é desenho pronto: passos saem da distância andada, o corpo estica e achata por mola,
// e mãos, cabelo, pano e chapéu são massas soltas que correm atrás.
import { Mola, Pendulo, Q, limitar, mistura, suave, angulo, macio } from './ossos.js';
const { sin, cos, abs, min, max, hypot, PI, atan2, exp } = Math;
const PEND = [['cabelo', [0, .7, -.1], { w: 24, z: .32, max: .5 }], ['tras1', [0, -.6, -.15], { w: 12, z: .35, g: .05, ar: .06, max: .9 }], ['tras2', [0, -.8, -.05], { w: 9, z: .32, g: .08, ar: .1, max: 1.1 }], ['ladoE', [.5, -.3, 0], { w: 13, z: .3, ar: .05, max: 1 }], ['ladoD', [-.5, -.3, 0], { w: 13, z: .3, ar: .05, max: 1 }], ['chapeu', [0, .7, 0], { w: 28, z: .4, max: .35 }], ['pano1', [0, -.4, -.18], { w: 10, z: .42, g: .02, ar: .1, max: 1.3 }], ['pano2', [0, -.4, -.17], { w: 8, z: .38, g: .04, ar: .16, max: 1.2 }], ['pano3', [0, -.5, -.1], { w: 7, z: .34, g: .05, ar: .22, max: 1.2 }], ['pend', [0, -.5, .05], { w: 16, z: .25, g: .03, max: .9 }]];
export function criarAnimaLutador(rig, semente = Math.random()) {
  const L = [1, -1], maos = L.map(() => new Mola([0, 0, 0], 15, .55)), pes = L.map(() => new Mola([0, 0, 0], 26, .7)), est = new Mola([0], 17, .27), tomb = new Mola([0, 0], 11, .5), alt = new Mola([0], 20, .5), amassa = { t: 9, x: 0, y: 0, z: 1 };
  const pend = PEND.filter(([n]) => rig.tem(n)).map(([n, p, o]) => new Pendulo(rig, n, p, o)); let yaw = null, passo = semente * 6, chao = true, vyA = 0, rolo = [0, 0, 0, 1], rolando = 0, novo = true, tempo = semente * 50, noAr = 0, vA = [0, 0, 0], olhaT = 0, olhaX = 0, olhaY = 0, socoA = 0, socoL = 0, anda = 0, sustoT = 0;
  const A = {
    face: { expr: 'normal', gx: 0, gy: 0, estado: 0, fala: 0 }, yaw: () => yaw || 0,
    bater(x, y, z, f = 1) { amassa.t = 0; amassa.x = x; amassa.y = y; amassa.z = z; amassa.f = min(1.5, f); est.v[0] -= 3 * f; }, socar() { socoA = 0; socoL ^= 1; }, susto() { sustoT = .8; },
    passo(l, dt, R, { dx = 0, dy = 0, dz = 0, salto = false, agua = 0, venceu = false, foco = null, gritando = false, pend: comPend = true }) {
      const vx = l.vx || 0, vy = l.vy || 0, vz = l.vz || 0, v = hypot(vx, vz), t = tempo += dt, tonto = l.tonto > 0, morto = !!l.morto, olhar = l.olhar ?? 0; if (novo || salto) { yaw = olhar; for (const m of [...maos, ...pes]) m.novo = true; for (const p of pend) p.novo = true; tomb.por([0, 0]); vA = [vx, vy, vz]; novo = false; } else { for (const p of pend) p.m.andar(dx, dy, dz); for (const m of maos) m.andar(dx * .42, dy * .42, dz * .42); for (const m of pes) m.andar(dx * .3, dy * .3, dz * .3); } // mãos e pés ficam só um pouco para trás: com o atraso inteiro, correndo, eles se soltavam do corpo
      if (dt > 0) yaw += angulo(olhar - yaw) * macio(dt, 16); const fx = sin(yaw), fz = cos(yaw), vf = vx * fx + vz * fz, vs = vx * fz - vz * fx, k = macio(dt, 9), ax = dt ? (vx - vA[0]) / dt : 0, az = dt ? (vz - vA[2]) / dt : 0; vA = [vx, vy, vz]; const af = ax * fx + az * fz, as = ax * fz - az * fx;
      // chão: aterrissar achata, decolar estica
      const pisa = l.chao !== false && !agua; if (pisa && !chao && dt) { est.v[0] -= min(11, abs(vyA) * 1.15); noAr = 0; } if (!pisa && chao && vy > 1 && dt) est.v[0] += min(7, vy * .9); chao = pisa; vyA = vy; if (!pisa) noAr += dt; else noAr = 0;
      const caido = !morto && !agua && (tonto && (v > 2.2 || !pisa) || !pisa && noAr > .25 && hypot(v, vy) > 17); rolando += ((caido ? 1 : 0) - rolando) * macio(dt, caido ? 18 : 6);
      if (rolando > .01 && dt) { const w = pisa ? v : max(4, v * .8), q = Q.eixo(vz, 0, -vx || 1e-6, w * dt); rolo = Q.vezes(q, rolo); if (!caido) { rolo = rolo.map((c, i) => mistura(c, i === 3 ? 1 : 0, macio(dt, 9))); const n = hypot(...rolo) || 1; rolo = rolo.map(c => c / n); } } else if (!caido) rolo = [0, 0, 0, 1];
      // passo: anda conforme a distância, em qualquer direção
      const corre = suave(5.5, 9, v); anda += ((pisa && !caido && v > .35 ? 1 : 0) - anda) * macio(dt, 12); const larg = mistura(.5, 1.15, corre) * (R / .45) * 1.05; passo += v * dt / larg * PI; const p = passo, pulinho = abs(sin(p)) * mistura(.10, .3, corre) * anda * min(1, v / 2.5), resp = sin(t * 1.9) * .018 + .004;
      alt.ir([pulinho], dt); const e0 = 1 + resp + (cos(p * 2) * -.05 * anda) + (!pisa && !agua ? limitar(vy * .012, -.1, .16) : 0); est.ir([e0 - 1], dt); const es = limitar(1 + est.x[0], .5, 1.6); // 0.5: panqueca
      const incl = tonto ? 0 : limitar(vf * .038 + af * .006, -.4, .5) * (pisa ? 1 : .6), rola = limitar(-vs * .035 - as * .004, -.4, .4) + sin(p) * mistura(.10, .05, corre) * anda; tomb.ir([incl + (agua ? .55 : 0) + (venceu ? -.18 : 0), rola], dt);
      let qc = Q.euler(yaw + (tonto && !caido ? sin(t * 2.2) * .25 : 0) + cos(p) * .10 * anda * -1, tomb.x[0] - (l.mira || 0) * .25, tomb.x[1] + (tonto && !caido ? sin(t * 3.1) * .22 : 0)); if (rolando > .01) qc = Q.vezes(rolo, qc);
      let y0 = alt.x[0] * 1 - (1 - es) * .95 * (pisa ? 1 : .3); if (agua) y0 += sin(t * 2.4) * .08; let some = 0;
      if (morto) { const m = max(0, A.morteT = (A.morteT || 0) + dt), c = suave(.05, .5, m); qc = Q.vezes(qc, Q.eixo(1, 0, 0, -1.35 * c + .12 * sin(m * 14) * exp(-m * 5))); y0 = .55 * sin(min(1, m / .42) * PI) - .12 * c; some = suave(3.2, 4.4, m); } else A.morteT = 0;
      rig.comecar(); const r = rig.i('raiz'), c = rig.i('corpo'); rig.em(r, -1, 0, y0 * R, 0, Q.euler(yaw, 0, 0), R); const qy = Q.euler(-yaw, 0, 0); rig.em(c, r, 0, 0, 0, Q.vezes(qy, qc));
      { const u = rig.dentro(c, rig.M[c * 12 + 3], rig.M[c * 12 + 7] + 1, rig.M[c * 12 + 11]); if (rolando < .5) rig.esticar(c, ...u, es); if (!pisa && !tonto || caido) { const w = hypot(v, vy); if (w > 5) { const d = rig.dentro(c, rig.M[c * 12 + 3] + vx, rig.M[c * 12 + 7] + vy, rig.M[c * 12 + 11] + vz); rig.esticar(c, ...d, 1 + min(.22, (w - 5) * .014)); } } }
      if (amassa.t < .5) { amassa.t += dt; const q = -.42 * (amassa.f || 1) * exp(-amassa.t * 9) * cos(amassa.t * 26), d = rig.dentro(c, rig.M[c * 12 + 3] + amassa.x, rig.M[c * 12 + 7] + amassa.y, rig.M[c * 12 + 11] + amassa.z); rig.esticar(c, ...d, max(.55, 1 + q)); }
      // mãos e pés: alvo no corpo, massa no mundo
      socoA += dt; const bate = socoA < .34 ? socoA / .34 : 1;
      L.forEach((s, i) => {
        const pe = rig.i(s > 0 ? 'peE' : 'peD'), mao = rig.i(s > 0 ? 'maoE' : 'maoD'), f = p + (i ? PI : 0), sf = sin(f), cf = cos(f); let P, qp, H, wm = 15, zm = .55, qh = null, livre = 0;
        const dxl = v > .1 ? vs / v : 0, dzl = v > .1 ? vf / v : 1, lp = larg / R * .32 * anda, sobe = max(0, cf) * mistura(.28, .5, corre) * anda; P = [s * .42 + dxl * -sf * -lp, -.92 + sobe - y0 * .0, .06 + dzl * sf * lp]; qp = -max(0, cf) * .9 * anda + (sf < 0 ? -sf * .5 * anda : 0);
        if (!pisa) { P = [s * (.46 + .06 * sin(t * 9 + i)), -.95 + limitar(-vy * .02, -.12, .3), .05 + (vy > 0 ? -.25 : .18) * (i ? 1 : .4)]; qp = vy > 0 ? .7 : -.2; } if (agua) { P = [s * .4, -.75 + .12 * sin(t * 9 + i * PI), -.45]; qp = 1.2; }
        // mãos
        H = [s * (1.27 + .02 * sin(t * 1.9)), -.22 + .05 * sin(t * 1.9 + i * .7), .28]; if (anda > .05) H = [s * mistura(1.27, 1.2, anda), -.18 + abs(sf) * .16 * anda, .2 + -sf * mistura(.45, .85, corre) * anda * dzl];
        if (!pisa) H = vy > 0 ? [s * 1.25, .15, .35] : [s * 1.42, .55 + .12 * sin(t * 22 + i), .1]; if (agua) { const g = t * 5 + i * PI; H = [s * 1.1, .1 + .35 * sin(g), .7 + .5 * cos(g)]; wm = 20; }
        if (l.cmd?.b && Object.values(l.cmd.b).some(Boolean) && l.stand) { H = i ? [s * .95, .12, 1.05] : [s * 1.25, -.35, .35]; if (gritando) H = [s * 1.12, -.02, .55 + .1 * sin(t * 30 + i * 2)]; wm = 20; }
        if (bate < 1 && socoL === i) { H = bate < .28 ? [s * 1.25, .05, -.5] : bate < .6 ? [s * .25, .02, 2.1] : [s * .9, -.1, .9]; wm = bate < .28 ? 26 : 46; zm = .75; } if (l.stand?.preparo) { H = i ? [s * .55, .2, 1.15] : [s * .7, -.35, 1.05]; wm = 22; }
        if (tonto && !caido) { H = [s * (1.2 + .1 * sin(t * 4 + i)), -.35 + .12 * sin(t * 3 + i * 2), .4]; wm = 9; } if (caido) { H = [s * 1.45, .3 * sin(t * 13 + i), .1]; livre = 1; } if (venceu) { H = i ? [s * 1.15, .95 + .05 * sin(t * 6), .3] : [s * 1.08, -.45, .55]; } if (morto) { H = [s * 1.3, -.55, .2]; wm = 8; } if (l.vida < 25 && !tonto && !morto && pisa && !anda && i) H = [s * .5, -.45, 1.0];
        const b = livre || morto ? c : r, al = rig.ponto(b, ...H), ap = rig.ponto(b, ...P), m = maos[i], q = pes[i]; if (m.novo) { m.por(al); q.por(ap); m.novo = q.novo = false; } m.ir(al, dt, wm, zm); q.ir(ap, dt, pisa && !caido ? 40 : 18, .7);
        const lim = (o, a, x) => { const X = o.x[0] - a[0], Y = o.x[1] - a[1], Z = o.x[2] - a[2], d = hypot(X, Y, Z), z = x * R; if (d > z) { const e = z / d; o.x[0] = a[0] + X * e; o.x[1] = a[1] + Y * e; o.x[2] = a[2] + Z * e; } }; lim(m, al, 1.1); lim(q, ap, .55); if (pisa && !morto) q.x[1] = max(q.x[1], -.93 * R);
        const vm = m.v, dir = hypot(vm[0], vm[2]) > .5 ? limitar((vm[0] * fz - vm[2] * fx) * .05, -.5, .5) : 0, pr = rig.dentro(r, ...m.x), pq = rig.dentro(r, ...q.x), qb = b === c ? Q.vezes(qy, qc) : [0, 0, 0, 1]; rig.em(mao, r, ...pr, Q.vezes(qb, Q.euler(-s * .25, limitar(-vm[1] * .06, -.8, .8) + (bate < 1 && socoL === i ? 0 : .25), s * .15 + dir)), 1 + min(.25, hypot(...vm) * .008)); rig.em(pe, r, ...pq, Q.vezes(qb, Q.euler(s * .18, qp, 0)));
      });
      if (comPend) for (const q of pend) q.passo(rig, dt, t, R, vx, vy, vz);
      // olhos: alvo, ou curiosidade
      let gx, gy; if (foco) { const d = rig.dentro(c, foco[0], foco[1], foco[2]), h = hypot(d[0], d[2]) || 1; gx = limitar(atan2(d[0], d[2]) * 1.3, -1, 1); gy = limitar(atan2(d[1], h) * 1.4, -1, 1); if (d[2] < -h * .6) gx = 0; } else { if ((olhaT -= dt) < 0) { olhaT = .7 + Math.random() * 2.4; const q = Math.random(); olhaX = q < .4 ? 0 : (Math.random() * 2 - 1) * .8; olhaY = q < .4 ? 0 : (Math.random() - .4) * .6; } gx = olhaX; gy = olhaY; }
      sustoT = max(0, sustoT - dt); const F = A.face; F.gx = gx; F.gy = gy; F.estado = morto ? 2 : tonto ? 1 : 0; F.fala = gritando ? 1 : 0; F.expr = morto ? 'morto' : amassa.t < .35 ? 'dor' : tonto ? 'tonto' : venceu ? 'sorriso' : gritando ? 'gritando' : sustoT > 0 || !pisa && vy < -8 ? 'susto' : l.stand?.preparo ? 'esforco' : bate < .6 ? 'gritando' : l.cmd?.b && Object.values(l.cmd.b).some(Boolean) ? 'bravo' : l.vida < 25 ? 'esforco' : corre > .5 ? 'serio' : 'normal';
      rig.acabar(); return some;
    },
  }; return A;
}
